// @vitest-environment jsdom
/** 看看忘了多少、带着过一遍的界面：一块一块答、分三堆自己挪、快点慢点、过完直接下一节、考前那一页。真实组件配假的接口。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseBoard } from '../src/client/course/index.js'
import { getCourse, openLesson, resetCourseForTests, showNotes, showRoute } from '../src/client/course/state.js'
import { setLocale } from '../src/client/text.js'
import { answerBlock, moveBlock, setPace, settleGauge, skipGauge } from '../src/host/course/gauge.js'
import type { Block, Heap } from '../src/model/course/gauge.js'
import { firstSteps } from '../src/model/course/gauge.js'
import { courseView } from '../src/model/course/guide.js'
import type { Course, CourseView, PlanLesson, Quiz } from '../src/model/course/types.js'
import type { LectureView } from '../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const at = '2026-12-28T01:00:00.000Z'
const block = (id: string, name: string, more: Partial<Block> = {}): Block => ({ id, name, question: `${name}：第一步做什么？`, options: [`${name}对的`, `${name}错的`], right: 0, why: `${name}的道理`, ...more })
const BLOCKS = [block('b1', '极限'), block('b2', '求导', { needs: ['b1'] }), block('b3', '积分'), block('b4', '级数')]
const BASE: Course = { v: 1, sessionId: 'a', kind: 'review', topic: '高数上', locale: 'zh', createdAt: at, rounds: [], lastLesson: 0, basics: [{ question: '现在是什么感觉？', answer: '学过一些' }] }
const walk = (id: string, title: string, depth: PlanLesson['depth'], blocks: string[]): PlanLesson => ({ id, kind: 'lesson', title, goal: '会选第一步', points: ['要点'], minutes: 10, day: 1, depth, blocks })

let course: Course
let quizzes: Quiz[]
let lecture: LectureView | undefined
let running: boolean
let posts: { path: string; body: Record<string, unknown> }[]
const cleanup: (() => void)[] = []
const view = (): CourseView => courseView({ course, quizzes, lectureOf: (id) => (id === 'l1' ? lecture : undefined) })

beforeEach(() => {
  course = BASE; quizzes = []; lecture = undefined; running = false; posts = []
  setLocale('zh'); resetCourseForTests(); localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  Element.prototype.scrollTo = (() => {}) as never
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = new URL(url, 'http://localhost').pathname
    const { sessionId: _, ...body } = init?.body ? JSON.parse(String(init.body)) as Record<string, unknown> : {}
    if (init?.method === 'POST') posts.push({ path: path.replace(/^\/diagnostic-tutor\/(?:course)?/, ''), body })
    if (path.endsWith('/efforts')) return { ok: true, status: 200, json: async () => ({ ok: true, efforts: [] }) }
    if (url.includes('/diagnostic-tutor/lecture')) return { ok: true, status: 200, json: async () => ({ ok: true, view: lecture ?? null, tutorRunning: running, prompted: true }) }
    const id = body.block as string
    if (path.endsWith('/gauge/answer')) course = { ...course, ...answerBlock(view(), id, body.choice as number | null) }
    if (path.endsWith('/gauge/move')) course = { ...course, ...moveBlock(view(), id, body.to as Heap) }
    if (path.endsWith('/gauge/skip')) course = { ...course, ...skipGauge(view()) }
    if (path.endsWith('/gauge/settle')) course = { ...course, ...settleGauge(view(), body.more as string | undefined) }
    if (path.endsWith('/gauge/pace')) course = { ...course, ...setPace(view(), view().lessons[0]!, body.to as 'faster') }
    if (path.endsWith('/lesson')) course = { ...course, open: body.lessonId as string }
    if (path.endsWith('/notes')) return { ok: true, status: 200, json: async () => ({ ok: true, notes: [], steps: firstSteps(view()), markdown: '' }) }
    return { ok: true, status: 200, json: async () => ({ ok: true, view: view(), tutorRunning: running, prompted: true }) }
  })
})
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }); vi.useRealTimers(); vi.unstubAllGlobals() })

async function render(element: ReactElement): Promise<HTMLElement> {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  cleanup.push(() => { root.unmount(); container.remove() })
  await act(async () => { root.render(element) })
  return container
}
const board = (): Promise<HTMLElement> => render(<CourseBoard sessionId="a" onHome={() => {}} />)
const $ = (from: HTMLElement, selector: string): HTMLElement => { const el = from.querySelector<HTMLElement>(selector); if (!el) { from.querySelectorAll('style').forEach((one) => one.remove()); throw new Error(`no ${selector} in ${from.innerHTML.slice(0, 1500)}`) }; return el }
const press = (el: HTMLElement): Promise<void> => act(async () => { el.click() })
const settle = (ms = 250): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })
const pick = async (it: HTMLElement, index: number): Promise<void> => { await press(it.querySelectorAll<HTMLElement>('.dt2-choice')[index]!); await settle() }
const heaps = (it: HTMLElement) => Object.fromEntries([...it.querySelectorAll<HTMLElement>('[data-dt2-heap]')].map((heap) => [heap.dataset.dt2Heap, [...heap.querySelectorAll('.dt2-strip-open')].map(({ textContent }) => textContent)]))

describe('普通复习和速通复习', () => {
  const asks = async (it: HTMLElement, words: readonly string[]): Promise<string[]> => {
    const seen: string[] = []
    for (const word of words) {
      seen.push($(it, '.dt2-grill-q').textContent!)
      await press([...it.querySelectorAll<HTMLElement>('.dt2-choice')].find((one) => one.textContent!.includes(word))!); await settle()
    }
    return seen
  }
  it('头一句问是哪一种，两种各说一句差在哪；速通多问有几小时，不问讲法学法', async () => {
    const { basics: _, ...fresh } = BASE
    course = fresh
    const it = await board()
    expect([...it.querySelectorAll('.dt2-choice')].map((one) => one.textContent)).toEqual(['A普通复习时间够，每一块都带你过一遍', 'B速通复习时间紧，先过分多的，来不及的先放下'])
    expect(await asks(it, ['速通', '明天', '2 小时', '没学过', '及格'])).toEqual(['这次怎么复习？', '什么时候考？', '一共能拿出几小时？', '现在是什么感觉？', '想考到什么程度？'])
    expect(posts.at(-1)!.body).toEqual({ answers: ['速通复习', '明天', '大约 2 小时', '没学过，第一次接触', '及格就行'].map((answer, i) => ({ question: ['这次怎么复习？', '什么时候考？', '一共能拿出几小时？', '现在是什么感觉？', '想考到什么程度？'][i], answer })) })
  })

  it('速通的结果只分「这次过」和「先放下」，写着大概几分；点开能换', async () => {
    const said = (feel: string) => [{ question: '这次怎么复习？', answer: '速通复习' }, { question: '一共能拿出几小时？', answer: '半小时' }, { question: '现在是什么感觉？', answer: feel }]
    course = { ...BASE, basics: said('学过一些'), gauge: { blocks: BLOCKS.map((one, i) => ({ ...one, marks: [10, 40, 30, 20][i]!, said: [0, 1, null, 1][i]! })) } }
    const it = await board()
    const rows = () => Object.fromEntries([...it.querySelectorAll<HTMLElement>('[data-dt2-row]')].map((row) => [row.dataset.dt2Row, [...row.querySelectorAll('.dt2-strip-open')].map(({ textContent }) => textContent)]))
    expect($(it, 'h1').textContent).toBe('30 分钟，先过这 3 块')
    expect(rows()).toEqual({ now: ['求导有点忘 · 值 40 分 · 讲 6 分钟', '级数有点忘 · 值 20 分 · 讲 6 分钟', '积分忘光了 · 值 30 分 · 讲 12 分钟'], later: ['极限还记得 · 值 10 分 · 讲 2 分钟'] })
    expect(it.querySelector('[data-dt2-heap]')).toBeNull()
    await press($(it, '[data-dt2-strip="b4"] button'))
    await press($(it, '[data-dt2-strip="b4"] [data-dt2-move="later"]'))
    expect(posts.at(-1)).toEqual({ path: '/gauge/move', body: { block: 'b4', to: 'later' } })
    expect(rows().later).toHaveLength(1)
    expect(rows().now!.map((text: string | null) => text!.slice(0, 2))).toEqual(['求导', '积分', '极限'])

    // 没学过的：不出题，直接看单子，也不说「忘光了」
    await act(async () => { while (cleanup.length) cleanup.pop()!() }); resetCourseForTests()
    course = { ...BASE, basics: said('没学过，第一次接触'), gauge: { blocks: BLOCKS.map((one) => ({ ...one, marks: 25 })) } }
    const fresh = await board()
    expect(fresh.querySelector('[data-dt2-block]')).toBeNull()
    expect($(fresh, '[data-dt2-row="now"]').textContent).toContain('值 25 分 · 讲 18 分钟')
    expect(fresh.textContent).not.toMatch(/忘光了|没答/)
  })
})

describe('看看忘了多少', () => {
  it('题还没出好，照实说要等多久，也能不看了直接过', async () => {
    const it = await board()
    expect(it.textContent).toContain('一般一两分钟')
    await press($(it, '[data-dt2-action="skip-gauge"]'))
    expect(posts.at(-1)!.path).toBe('/gauge/skip')
    expect(view().phase).toBe('planning')
  })

  it('一块一块答，不说对错；想不起来的，靠它的那块就不问了；答错了还能回头改', async () => {
    course = { ...BASE, gauge: { blocks: BLOCKS } }
    const it = await board()
    expect(it.textContent).toContain('不是考试，不打分')
    expect(it.querySelectorAll('.dt2-choice')).toHaveLength(3)
    expect(it.querySelector('[data-dt2-action="previous"]')).toBeNull()
    await pick(it, 2)
    expect(posts.at(-1)).toEqual({ path: '/gauge/answer', body: { block: 'b1', choice: null } })
    // 求导要靠极限，跳过去
    expect($(it, '[data-dt2-block]').dataset.dt2Block).toBe('b3')
    expect($(it, '[data-dt2-passed]').textContent).toContain('「求导」先不问了')
    await pick(it, 1)
    expect(it.textContent).not.toContain('积分的道理')
    // 回头改成对的，改完回到没答的那块
    await press($(it, '[data-dt2-action="previous"]'))
    expect([...it.querySelectorAll('.dt2-choice')].map((one) => one.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
    await pick(it, 0)
    expect($(it, '[data-dt2-block]').dataset.dt2Block).toBe('b4')
    await pick(it, 1)
    expect(heaps(it)).toEqual({ kept: ['积分'], rusty: ['级数'], lost: ['极限', '求导'] })
  })

  it('分好了堆：点开看当时选了什么、第一步是什么；能挪；写上还考什么再排课', async () => {
    course = { ...BASE, gauge: { blocks: BLOCKS.map((one, i) => ({ ...one, said: [0, 0, 1, null][i]! })) } }
    const it = await board()
    expect(it.textContent).toContain('这不是成绩')
    expect($(it, '.dt2-gauge-foot').textContent).toContain('22')
    await press($(it, '[data-dt2-strip="b3"] button'))
    const open = $(it, '[data-dt2-strip="b3"]')
    expect(open.textContent).toContain('你选的积分错的')
    expect(open.textContent).toContain('第一步积分对的')
    expect(open.textContent).toContain('积分的道理')
    await press($(open, '[data-dt2-move="out"]'))
    expect(heaps(it)).toEqual({ kept: ['极限', '求导'], rusty: [], lost: ['级数'], out: ['积分'] })
    const more = $(it, '.dt2-gauge-foot input') as HTMLInputElement
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(more, '微分方程'); more.dispatchEvent(new Event('input', { bubbles: true })) })
    await press($(it, '[data-dt2-action="settle-gauge"]'))
    expect(posts.at(-1)).toEqual({ path: '/gauge/settle', body: { more: '微分方程' } })
    expect(it.textContent).toContain('忘光了')
  })
})

const segment = (n: number, more: object = {}) => ({ v: 1 as const, id: `s${n}`, sessionId: 'a--l1', seq: n, kind: 'lesson' as const, title: `第 ${n} 段`, steps: [{ say: '看' }], covers: [1], createdAt: at, ...more })
const learning = (): Course => ({ ...BASE, gauge: { blocks: BLOCKS.map((one, i) => ({ ...one, said: i })).map((one) => ({ ...one, said: one.said > 1 ? null : one.said })), settledAt: at }, confirmedAt: at, startOn: '2026-12-28', open: 'l1',
  plan: { rev: 1, note: '照忘得多少排', by: 'tutor', lessons: [walk('l1', '极限', 'rusty', ['b1', 'b2']), walk('l2', '积分', 'lost', ['b3'])] } })

describe('带着过', () => {
  it('课表上写着带多深；听完算过完，不叫他去做小测', async () => {
    course = learning()
    lecture = { lecture: { v: 1, sessionId: 'a--l1', topic: '极限', locale: 'zh', createdAt: at, finishedAt: at, heardTo: 1, cursor: { segmentId: 's1', step: 0 } }, segments: [segment(1, { last: true })] }
    const it = await board()
    expect([...it.querySelectorAll('.dt2-depth')].map(({ textContent }) => textContent)).toEqual(expect.arrayContaining(['有点忘', '忘光了']))
    expect(it.textContent).not.toContain('去做小测')
    await act(async () => { await openLesson(view().lessons[0]!) })
    await settle(50)
    expect(getCourse().tab).toBe('board')
    const end = $(it, '[data-dt2-wb-end]')
    expect(end.textContent).toContain('这一节过完了')
    expect(end.textContent).toContain('来一道自己做')
    await press($(end, '[data-dt2-wb-act="review"]'))
    expect($(end.isConnected ? end : it, 'button')).toBeTruthy()
    expect(posts.at(-1)).toEqual({ path: '/lesson', body: { lessonId: 'l2' } })
    await act(async () => { showRoute() })
  })

  it('讲的时候随时能说快点、慢点：快点只换深浅；慢点先记下，再替他举手问；还记得的那种没有「快点」', async () => {
    course = learning()
    lecture = { lecture: { v: 1, sessionId: 'a--l1', topic: '极限', locale: 'zh', createdAt: at, heardTo: 1, cursor: { segmentId: 's1', step: 0 } }, segments: [segment(1, { steps: [{ say: '看这里' }, { say: '第二步' }, { say: '第三步' }] })] }
    const it = await board()
    await act(async () => { await openLesson(view().lessons[0]!) })
    await settle(50)
    const play = it.querySelector<HTMLElement>('[data-dt2-wb-act="play"]')
    if (play) await press(play)
    await settle(50)
    const acts = (): (string | undefined)[] => [...it.querySelectorAll<HTMLElement>('[data-dt2-wb-quick-act]')].map((one) => one.dataset.dt2WbQuickAct)
    expect(acts()).toEqual(['faster', 'slower', 'one'])
    await press($(it, '[data-dt2-wb-quick-act="faster"]'))
    await settle(50)
    expect(course.plan!.lessons[0]!.pace).toBe('kept')
    expect($(it, '[data-dt2-wb-quick]').textContent).toContain('后面只留一段收尾')
    expect(acts()).toEqual(['slower', 'one'])
    posts = []
    await press($(it, '[data-dt2-wb-quick-act="slower"]'))
    await settle(50)
    expect(posts.filter(({ path }) => /pace|question/.test(path)).map(({ path, body }) => [path, body.to ?? body.text])).toEqual([['/gauge/pace', 'slower'], ['lecture/question', expect.stringContaining('拆成更小的几步') as never]])
    expect(course.plan!.lessons[0]!.pace).toBe('rusty')
  })

  it('考前那一页写着过完的几块第一步做什么', async () => {
    course = learning()
    lecture = { lecture: { v: 1, sessionId: 'a--l1', topic: '极限', locale: 'zh', createdAt: at, finishedAt: at, heardTo: 1, cursor: { segmentId: 's1', step: 0 } }, segments: [segment(1, { last: true })] }
    const it = await board()
    await act(async () => { showNotes() })
    await settle(50)
    const page = $(it, '[data-dt2-exam-page]')
    expect(page.textContent).toContain('考前这一页')
    expect(page.textContent).toContain('极限对的')
    expect(page.textContent).toContain('当时选成了 求导错的')
    expect(page.textContent).not.toContain('积分')
  })
})
