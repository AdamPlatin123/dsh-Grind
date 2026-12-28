// @vitest-environment jsdom
/** 听课时换个讲法、说「讲错了吧」：点一下就问出去；真错了就划掉、写上对的，小抄和发给别人的文件也跟着改。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sharedOf } from '../../src/host/lecture/share.js'
import { checkTex } from '../../src/host/lecture/tools.js'
import { checkSteps, elementsOf } from '../../src/model/lecture/check.js'
import { stateSummary } from '../../src/model/lecture/guide.js'
import type { Action, LectureView, Segment, Step } from '../../src/model/lecture/types.js'
import { notesOf } from '../../src/model/course/notes.js'
import type { CourseView } from '../../src/model/course/types.js'
import type { LectureApi } from '../../src/client/lecture/api.js'
import { foldBoard } from '../../src/client/lecture/fold.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import { sharedApi } from '../../src/client/share/api.js'
import { setLocale } from '../../src/client/text.js'

const at = '2026-12-25T00:00:00.000Z'
const steps = (...actions: Action[]): Step[] => actions.map((action) => ({ say: '看这里。', do: action }))
const segment = (seq: number, part: Partial<Segment>): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'sess', seq, kind: 'lesson', title: `第 ${seq} 段`, steps: [], createdAt: at, ...part })
const lesson = segment(1, { steps: steps({ type: 'write', id: 'rule', style: 'key', text: '水在 **90 度**烧开' }, { type: 'plot', id: 'g', fn: 'x^2', xMin: 0, xMax: 2 }), last: true })
const fix = segment(2, {
  kind: 'answer', correction: true, title: '是 100 度', anchor: 's1:0',
  steps: steps({ type: 'cross', target: 'rule', snippet: '90 度' }, { type: 'cross', target: 'g' }, { type: 'write', id: 'right', style: 'key', text: '在海平面，水 100 度烧开' }),
})
const lecture = (segments: Segment[], cursor = { segmentId: 's1', step: 1 }): LectureView => ({ lecture: { v: 1, sessionId: 'sess', topic: '烧水', locale: 'zh', createdAt: at, cursor }, segments })

describe('划掉', () => {
  const issues = (action: Action): string[] => checkSteps({ kind: 'answer', steps: steps(action), onBoard: elementsOf([lesson]), checkTex }).map(({ message }) => message)
  it('便签里的字要照抄；整样划掉哪一种都行；板上没有的退回', () => {
    expect(issues({ type: 'cross', target: 'rule', snippet: '90 度' })).toEqual([])
    expect(issues({ type: 'cross', target: 'g' })).toEqual([])
    expect(issues({ type: 'cross', target: 'rule', snippet: '80 度' })[0]).toContain('copy it exactly')
    expect(issues({ type: 'cross', target: 'g', snippet: 'x' })[0]).toContain('not a write')
    expect(issues({ type: 'cross', target: 'nope' })[0]).toContain('"rule", "g"')
  })
  it('退回上一步，划掉的又恢复原样', () => {
    const player = new LecturePlayer()
    player.load([lesson, fix], { segmentId: 's2', step: 1 })
    const items = () => foldBoard(player.getView().beats).flatMap((group) => group.items)
    expect(items().find(({ kind }) => kind === 'write')).toMatchObject({ marks: [{ action: { type: 'cross' } }] })
    // 图排在更正后面，还没讲到，这时划它等于没划
    expect(foldBoard(player.getView().beats).map(({ correction }) => correction)).toEqual([false, true])
    const late = new LecturePlayer()
    late.load([lesson, { ...fix, anchor: 's1:1' }], { segmentId: 's2', step: 2 })
    expect(foldBoard(late.getView().beats)[0]!.items[1]).toMatchObject({ kind: 'plot', crossed: 3 })
    late.back(); late.back()
    expect(foldBoard(late.getView().beats)[0]!.items[1]!.crossed).toBeUndefined()
  })
  it('导师往后讲时，知道哪些已经划掉了', () => {
    const summary = stateSummary(lecture([lesson, fix]))
    expect(summary).toContain('g (plot, crossed out as wrong)')
    expect(summary).toContain('s2 [answer] "是 100 度", 3 steps, correction')
  })
  it('备好的勘误不抢先露出，讲到后保留划线和新结论，退回原步还原', () => {
    const view = (segmentId: string, step: number) => lecture([lesson, fix], { segmentId, step })
    const facts = (s: string, i: number) => stateSummary(view(s, i)).split('On the board: ')[1]!.split('\n')[0]
    expect(facts('s1', 0)).toBe('rule (write)')
    expect(facts('s2', 0)).toBe('rule (write, crossed out as wrong)')
    expect(facts('s2', 1)).not.toContain('right (write)')
    expect(facts('s2', 2)).toContain('right (write)')
    expect(facts('s1', 1)).toContain('right (write)')
    const player = new LecturePlayer()
    player.load([lesson, fix], { segmentId: 's1', step: 1 })
    const picture = () => foldBoard(player.getView().beats).flatMap(g => g.items).find(i => i.kind === 'plot')
    expect(picture()?.crossed).toBeDefined()
    player.back()
    expect(picture()).toBeUndefined()
    expect(facts('s1', 0)).toBe('rule (write)')
  })
  it('小抄不收划掉的，收更正里写的', () => {
    const course = { lessons: [{ id: 'l1', title: '烧水', taught: true, pauses: [] }] } as unknown as CourseView
    expect(notesOf(course, () => lecture([lesson, fix]))[0]!.slips.map(({ text }) => text)).toEqual(['在海平面，水 100 度烧开'])
  })
})

describe('存成文件', () => {
  const none = { read: async () => undefined }
  it('更正跟着走，放在它更正的那一步；普通的回应不带', async () => {
    const plain = segment(3, { kind: 'answer', title: '你问的海拔', anchor: 's1:1', steps: steps({ type: 'write', id: 'own', text: '高原上低一些' }) })
    const shared = await sharedOf(lecture([lesson, fix, plain]), none)
    expect(shared.parts).toEqual([{ title: lesson.title, steps: lesson.steps, fixes: [{ step: 0, title: '是 100 度', steps: fix.steps }] }])
    const { view } = await sharedApi(shared).state()
    const player = new LecturePlayer()
    player.load(view!.segments)
    for (let i = 0; i < 9 && player.getView().phase !== 'done'; i += 1) { player.play(); player.skip() }
    expect(player.getView().beats.map(({ key }) => key)).toEqual(['shared-1:0', 'fix-1-1:0', 'fix-1-1:1', 'fix-1-1:2', 'shared-1:1'])
    expect(player.getView().phase).toBe('done')
  })
  it('旧版答疑只划掉了私人的错例，即便锚点在正文也不随课分享', async () => {
    const own = segment(3, { kind: 'answer', correction: true, title: '错例', anchor: 's1:1',
      steps: steps({ type: 'write', id: 'own', text: '学生的例子' }, { type: 'cross', target: 'own' }) })
    const result = await sharedOf(lecture([lesson, own]), none)
    expect(result.parts[0]!.fixes).toBeUndefined()
    const spoken = { ...own, title: '口误更正', steps: [{ say: '刚才念错了单位。' }] }
    expect((await sharedOf(lecture([lesson, spoken]), none)).parts[0]!.fixes?.[0]?.title).toBe('口误更正')
  })
  it('只更正某次单独的回答，别人没看过，就不带；更正到课里的东西，就带上', async () => {
    const plain = segment(3, { kind: 'answer', title: '你问的海拔', anchor: 's1:1', steps: steps({ type: 'write', id: 'own', text: '高原上高一些' }) })
    const own = segment(4, { kind: 'answer', correction: true, title: '说反了', anchor: 's3:0', steps: steps({ type: 'cross', target: 'own' }) })
    expect((await sharedOf(lecture([lesson, plain, own]), none)).parts[0]!.fixes).toBeUndefined()
    const both = { ...own, steps: steps({ type: 'cross', target: 'rule' }) }
    expect((await sharedOf(lecture([lesson, plain, both]), none)).parts[0]!.fixes).toEqual([{ step: 1, title: '说反了', steps: both.steps }])
  })
})

describe('画面没画出来的那一步', () => {
  let root: Root
  beforeEach(() => {
    ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
    window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never
    Element.prototype.scrollTo = (() => {}) as never
    setLocale('zh')
    root = createRoot(document.body.appendChild(document.createElement('div')))
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
  const settle = async (ms = 0): Promise<void> => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) }) }

  it.each(['hand', 'text', 'promise'])('末步重进仍有未结事项 %s，能手动接续且不提前结课', async kind => {
    const last = segment(1, { last: true, steps: [{ say: '第一步。' }], ...(kind === 'text' ? { reply: '这样算', owed: true } : {}) })
    const start = lecture([last], { segmentId: 's1', step: 0 })
    if (kind === 'hand') start.lecture.raised = true
    if (kind === 'promise') {
      start.segments.push(segment(2, { kind: 'answer', steps: [{ say: '先说一点。' }], more: true, anchor: 's1:0' }))
      start.lecture.cursor = { segmentId: 's2', step: 0 }
    }
    const state = async () => ({ view: start, tutorRunning: false })
    const api = { state, more: vi.fn(state), cursor: state, anchor: state }
    const finished = vi.fn()
    await act(async () => { root.render(<Stage api={api as unknown as LectureApi} onFinished={finished} />) })
    await settle(10)
    expect(finished).not.toHaveBeenCalled()
    const more = document.querySelector<HTMLElement>('[data-dt2-wb-act="more"]')
    expect(more?.textContent).toBe('请接着回答')
    await act(async () => { more!.click() })
    expect(api.more).toHaveBeenCalledOnce()
  })

  it('照实说没画出来，点一下就请导师重画；补过了就不再提；存成的文件里没有导师，不给按钮', async () => {
    const asked = vi.fn()
    const broken = { ...lesson, lost: [0] }
    let view = { ...lecture([broken]), lecture: { ...lecture([broken]).lecture, cursor: { segmentId: broken.id, step: 0 } } }
    const now = async () => ({ view, tutorRunning: true })
    const api = { state: now, start: now, more: now, cursor: now, anchor: now, guess: now, reply: now, question: async (...args: unknown[]) => { asked(...args); return now() } } as unknown as LectureApi
    const draw = async (signal: number, shared = false): Promise<void> => { await act(async () => { root.render(<Stage key={String(shared)} api={api} signal={signal} shared={shared} />) }); await settle(20) }
    await draw(0, true)
    expect(document.querySelector('[data-dt2-wb-lost]')!.textContent).toBe('这一步少了画面。')
    await draw(0)
    const button = document.querySelector<HTMLElement>('[data-dt2-wb-act="redraw"]')!
    await act(async () => { button.click() })
    await settle(20)
    // 是画面坏了，不算学习者没懂
    expect(asked.mock.calls).toEqual([['刚才这一步的画面没画出来，我看不到。请换个简单点的画法重新画一次。', undefined, true, undefined]])
    expect(document.querySelector('[data-dt2-wb-lost]')).toBeNull()
    view = { ...view, segments: [broken, segment(2, { kind: 'answer', title: '重画', anchor: `${broken.id}:0`, steps: steps({ type: 'write', id: 'again', text: '重新画的' }) })] }
    await draw(1)
    await settle(60)
    await act(async () => { document.querySelector<HTMLElement>('[data-dt2-wb-act="resume"], [data-dt2-wb-act="back"]')?.click() })
    await settle(20)
    expect(document.querySelector('[data-dt2-wb-lost]')).toBeNull()
  })
})

describe('举手面板', () => {
  let root: Root
  beforeEach(() => {
    ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
    window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never
    Element.prototype.scrollTo = (() => {}) as never
    setLocale('zh')
    root = createRoot(document.body.appendChild(document.createElement('div')))
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
  const settle = async (ms = 0): Promise<void> => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) }) }
  const press = async (selector: string): Promise<void> => { const el = document.querySelector<HTMLElement>(selector); if (!el) throw new Error(`没有 ${selector}`); await act(async () => { el.click() }); await settle(20) }
  const open = async (question: (text: string) => Promise<void>): Promise<(next: LectureView) => Promise<void>> => {
    let view = lecture([lesson])
    const now = async () => ({ view, tutorRunning: true })
    const api = { state: now, start: now, more: now, cursor: now, anchor: now, guess: now, reply: now, question: async (text: string) => { await question(text); return now() } } as unknown as LectureApi
    const draw = async (signal: number): Promise<void> => { await act(async () => { root.render(<Stage api={api} signal={signal} />) }); await settle(20) }
    await draw(0)
    await press('[data-dt2-wb-act="interrupt"]')
    return (next) => { view = next; return draw(1) }
  }

  it('点一下就问出去，不用打字；更正来了，错的那样划掉，标明是更正', async () => {
    const asked = vi.fn(async () => {})
    const update = await open(asked)
    expect([...document.querySelectorAll('[data-dt2-wb-way]')].map((el) => el.textContent)).toEqual(['打个比方', '举个例子', '画给我看', '讲简单点', '讲深一点', '这里讲错了吧？'])
    await press('[data-dt2-wb-way="doubt"]')
    expect(asked).toHaveBeenCalledExactlyOnceWith('刚才这里好像讲错了。请从头核对一遍，再告诉我对不对。')
    expect(document.querySelector('[data-dt2-wb-question]')).toBeNull()
    expect(document.querySelector('.dt2-wb-caption')!.textContent).toContain('正在回答你')
    expect(document.querySelector('[data-crossed]')).toBeNull()
    await update(lecture([lesson, { ...fix, anchor: 's1:1' }]))
    expect(document.querySelector('[data-fix] .dt2-wb-tag')!.textContent).toBe('导师的更正')
    await press('[data-dt2-wb-act="skip"]')
    expect(document.querySelector('[data-crossed]')!.textContent).toContain('这里讲错了，看更正')
  })
  it('没发出去，选项还在，能再点一次', async () => {
    let tries = 0
    await open(async () => { tries += 1; if (tries === 1) throw new Error('断了') })
    await press('[data-dt2-wb-way="打个比方"]')
    expect(document.querySelector('[role="alert"]')!.textContent).toContain('没有成功')
    await press('[data-dt2-wb-way="打个比方"]')
    expect(tries).toBe(2)
    expect(document.querySelector('[data-dt2-wb-question]')).toBeNull()
  })
})
