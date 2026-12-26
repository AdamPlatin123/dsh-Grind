// @vitest-environment jsdom
/** 今日回顾、小抄和「拿去学」的界面。真实组件配假的接口。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseBoard } from '../src/client/course/index.js'
import { getCourse, resetCourseForTests, showNotes } from '../src/client/course/state.js'
import type { ChatSnapshotLike } from '../src/client/host-types.js'
import { LearnFromFile, LearnFromReply, replyOf } from '../src/client/layout/learn-from.js'
import { Home } from '../src/client/study/home.js'
import { RecallPage, RecallTeaser } from '../src/client/study/recall.js'
import { orderFor, resetRecallForTests, roundOf } from '../src/client/study/recall-state.js'
import { bindStudyHost, getStudy, resetStudyForTests } from '../src/client/study/state.js'
import { setLocale } from '../src/client/text.js'
import { courseView } from '../src/model/course/guide.js'
import type { Course } from '../src/model/course/types.js'
import type { RecallCard, RecallView } from '../src/model/recall.js'
import type { StudyTopic } from '../src/model/study.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const card = (id: string, question: string, sessionId = 'a'): RecallCard => ({ id, sessionId, lessonId: 'l1', topic: '极限和导数', lesson: '极限', question, options: ['甲', '乙', '丙', '丁'] })
const TODAY = '2026-12-24'
/** 每一题都是原来的第二项对。 */
const RIGHT = 1
const COURSE: Course = {
  v: 1, sessionId: 'a', kind: 'review', topic: '极限和导数', locale: 'zh', createdAt: '', basics: [], rounds: [{ id: 'r', askedAt: '', questions: [], answers: [], answeredAt: '' }], lastLesson: 1, confirmedAt: '', startOn: TODAY,
  plan: { rev: 1, note: '', by: 'tutor', lessons: [{ id: 'l1', kind: 'lesson', title: '极限', goal: '会求', points: ['要点'], minutes: 20, day: 1 }] },
}
const NOTES = [{ id: 'l1', no: 1, title: '极限', slips: [{ kind: 'key', text: '**极限**是越来越近', part: 's1' }], pauses: [], missed: [{ question: '1 + 1 = ?', answer: '2', why: '数一数' }] }]

let recall: RecallView
let posts: { path: string; body: Record<string, unknown> }[]
let conflict: boolean
let topics: StudyTopic[]
let saved: { status: number; body: object }
const cleanup: (() => void)[] = []
const ask = (view: Partial<RecallView>): void => { recall = { today: TODAY, cards: [], coming: [], ...view } }

beforeEach(() => {
  ask({}); posts = []; conflict = false; topics = []; saved = { status: 200, body: { ok: true, path: '学习笔记/极限和导数.md' } }
  setLocale('zh'); resetStudyForTests(); resetCourseForTests(); resetRecallForTests(); localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  Element.prototype.scrollTo = () => {}
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = new URL(url, 'http://localhost').pathname.replace('/diagnostic-tutor/', '')
    const send = (status: number, body: object) => ({ ok: status < 400, status, json: async () => body })
    if (init?.method === 'POST') posts.push({ path, body: JSON.parse(String(init.body)) as Record<string, unknown> })
    if (path === 'study/recall' && init?.method === 'POST') {
      const { id, choice } = posts.at(-1)!.body
      if (conflict) return send(409, { ok: false, error: { code: 'conflict' } })
      recall = { ...recall, cards: recall.cards.filter((one) => one.id !== id) }
      return send(200, { ok: true, right: RIGHT, why: '因为乙', correct: choice === RIGHT, due: choice === RIGHT ? '2026-12-31' : '2026-12-25' })
    }
    if (path === 'study/recall') return send(200, { ok: true, ...recall })
    if (path === 'study/topics') return send(200, { ok: true, topics })
    if (path === 'study/arrange') {
      const away = posts.at(-1)!.body.away === true
      // 后台：收起来的不问
      if (away) ask({})
      return send(200, { ok: true, topic: { ...topics[0], away } })
    }
    if (path === 'study/activity') return send(200, { ok: true, days: [], firstAt: null })
    if (path === 'course/notes') return send(200, { ok: true, notes: NOTES, markdown: '# 极限和导数' })
    if (path === 'course/notes/save') return send(saved.status, saved.body)
    if (path.startsWith('course/')) return send(200, { ok: true, view: courseView({ course: COURSE, quizzes: [], lectureOf: () => undefined }), tutorRunning: false })
    return send(200, { ok: true, view: null, topic: null })
  })
})
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }); vi.unstubAllGlobals() })

async function render(element: ReactElement): Promise<HTMLElement> {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  cleanup.push(() => { root.unmount(); container.remove() })
  await act(async () => { root.render(element) })
  return container
}
const $ = (from: HTMLElement, selector: string): HTMLElement => { const el = from.querySelector<HTMLElement>(selector); if (!el) throw new Error(`no ${selector} in ${from.textContent}`); return el }
const press = (el: HTMLElement): Promise<void> => act(async () => { el.click() })
const pick = (from: HTMLElement, text: string): Promise<void> => press([...from.querySelectorAll<HTMLElement>('.dt2-choice')].find((el) => el.textContent!.endsWith(text))!)
const all = (): boolean => true
const host = () => {
  const it = { currentSession: () => 'a', isBlank: () => false, canOpen: () => true, openSession: vi.fn<(id: string) => void>(), ready: async () => {}, newSession: async () => 'fresh', showPanel: vi.fn<() => void>() }
  cleanup.push(bindStudyHost(it))
  return it
}

describe('主页上的入口', () => {
  it('把一门课收起来，回顾的题数马上跟着变，不用离开再回来', async () => {
    host()
    topics = ['a', 'b'].map((sessionId) => ({ sessionId, title: sessionId === 'a' ? '极限和导数' : '唐诗', mode: 'course', createdAt: '', lastAt: '2026-12-24T01:00:00.000Z' }) as unknown as StudyTopic)
    ask({ coming: [{ sessionId: 'a', date: '2026-12-25', count: 4 }] })
    const home = await render(<Home openable={all} />)
    expect($(home, '[data-dt2-recall]').textContent).toContain('4 题')
    const row = [...home.querySelectorAll<HTMLElement>('.dt2-topic')].find((el) => el.textContent!.includes('极限和导数'))!
    await press($(row, '.dt2-row-menu > button'))
    await press($(home, '[data-dt2-do="box"]'))
    expect(posts.map(({ path }) => path)).toEqual(['study/arrange'])
    expect(home.querySelector('[data-dt2-recall]')).toBeNull()
  })

  it('没做过题的人看不到；今天没有就说哪天有；有题才给按钮', async () => {
    expect((await render(<RecallTeaser openable={all} />)).textContent).toBe('')
    ask({ coming: [{ sessionId: 'a', date: '2026-12-26', count: 2 }, { sessionId: 'gone', date: '2026-12-25', count: 9 }] })
    const later = await render(<RecallTeaser openable={(id) => id !== 'gone'} />)
    expect(later.textContent).toContain('2 天后有 2 题')
    expect(later.querySelector('button')).toBeNull()
    ask({ cards: [card('q1', '第一题'), card('q2', '第二题', 'gone')] })
    const due = await render(<RecallTeaser openable={(id) => id !== 'gone'} />)
    // 对话已经删掉的那题不算
    expect($(due, '[data-dt2-recall]').dataset.dt2Recall).toBe('1')
    await press($(due, '[data-dt2-action="recall"]'))
    expect(getStudy().place).toBe('recall')
  })

  it('一轮最多十题；选项的顺序每天换，同一天不变，一项不少', () => {
    const cards = Array.from({ length: 23 }, (_, i) => card(`q${i}`, `第 ${i} 题`))
    expect(roundOf({ today: TODAY, cards, coming: [] }, all).cards).toHaveLength(10)
    expect(orderFor(`${TODAY}q1`, 4)).toEqual(orderFor(`${TODAY}q1`, 4))
    const orders = cards.map(({ id }) => orderFor(TODAY + id, 4))
    expect(orders.every((order) => [...order].sort().join() === '0,1,2,3')).toBe(true)
    // 四个位置都会放到正确答案
    expect(new Set(orders.map((order) => order.indexOf(RIGHT))).size).toBe(4)
  })
})

describe('一张一张答', () => {
  async function begin(...cards: RecallCard[]): Promise<HTMLElement> {
    ask({ cards, coming: [{ sessionId: 'a', date: '2026-12-25', count: 1 }] })
    await press($(await render(<RecallTeaser openable={all} />), '[data-dt2-action="recall"]'))
    return render(<RecallPage openable={all} />)
  }

  it('交上去的是原来的第几项；对错、原因和下次哪天都说出来', async () => {
    const at = await begin(card('q1', '第一题'))
    expect(at.textContent).toContain('极限和导数 · 极限')
    await pick(at, '乙')
    expect(posts).toEqual([{ path: 'study/recall', body: { id: 'q1', choice: RIGHT } }])
    expect($(at, '.dt2-verdict').dataset.right).toBe('true')
    expect($(at, '[data-mark="right"]').textContent).toContain('乙')
    expect(at.textContent).toContain('因为乙')
    expect(at.textContent).toContain('7 天后再问你')
    await press($(at, '[data-dt2-action="next-question"]'))
    expect($(at, '[data-dt2-recall-done]').dataset.dt2RecallDone).toBe('1/1')
  })

  it('答错的这一轮最后再来一次；那一次不再交，也不改对了几题', async () => {
    const at = await begin(card('q1', '第一题'), card('q2', '第二题'))
    await pick(at, '丙')
    expect($(at, '[data-mark="wrong"]').textContent).toContain('丙')
    expect(at.textContent).toContain('明天再问你')
    await press($(at, '[data-dt2-action="next-question"]'))
    await pick(at, '乙')
    await press($(at, '[data-dt2-action="next-question"]'))
    expect($(at, 'h2').textContent).toBe('第一题')
    expect(at.textContent).toContain('刚才没答对，再试一次')
    await pick(at, '乙')
    expect(posts).toHaveLength(2)
    await press($(at, '[data-dt2-action="next-question"]'))
    expect($(at, '[data-dt2-recall-done]').dataset.dt2RecallDone).toBe('1/2')
    expect($(at, '.dt2-week').textContent).toContain('接下来七天')
    await press($(at, '[data-dt2-action="home"]'))
    expect(getStudy().place).toBe('home')
  })

  it('在别处答过的那题跳过去，不算错', async () => {
    const at = await begin(card('q1', '第一题'), card('q2', '第二题'))
    conflict = true
    await pick(at, '乙')
    expect($(at, 'h2').textContent).toBe('第二题')
    expect(at.querySelector('.dt2-error')).toBeNull()
  })

  it('想回去看：打开那门课的那一节，并告诉导师开的是哪一节', async () => {
    const it = host()
    const at = await begin(card('q1', '第一题'))
    await pick(at, '甲')
    await press($(at, '[data-dt2-action="recall-lesson"]'))
    expect(getStudy().place).toBe('study')
    expect(it.showPanel).toHaveBeenCalled()
    await render(<CourseBoard sessionId="a" onHome={() => {}} />)
    expect(posts.at(-1)).toEqual({ path: 'course/lesson', body: { sessionId: 'a', lessonId: 'l1' } })
    expect(getCourse().lesson).toBe('l1')
  })
})

describe('小抄', () => {
  async function open(): Promise<HTMLElement> {
    const at = await render(<CourseBoard sessionId="a" onHome={() => {}} />)
    await act(async () => { showNotes() })
    return at
  }

  it('能挡住重点考自己：点一下看这一块，全部打开就都回来', async () => {
    const at = await open()
    expect($(at, '.dt2-slip strong').textContent).toBe('极限')
    expect(at.querySelector('.dt2-cloze')).toBeNull()
    await press($(at, '[data-dt2-action="cover-notes"]'))
    const blocks = [...at.querySelectorAll<HTMLElement>('.dt2-cloze')]
    expect(blocks.map((el) => el.getAttribute('aria-expanded'))).toEqual(['false', 'false'])
    // 挡住的字不会被读屏念出来，也不会提前给出原因
    expect(blocks[0]!.firstElementChild!.getAttribute('aria-hidden')).toBe('true')
    expect(at.textContent).not.toContain('数一数')
    await press(blocks[0]!)
    expect(blocks.map((el) => el.getAttribute('aria-expanded'))).toEqual(['true', 'false'])
    await act(async () => { blocks[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
    expect(blocks[1]!.getAttribute('aria-expanded')).toBe('true')
    await press($(at, '[data-dt2-action="cover-notes"]'))
    expect(at.querySelector('.dt2-cloze')).toBeNull()
  })

  it('存好了说存在哪；没有文件夹就照实说', async () => {
    const at = await open()
    await press($(at, '[data-dt2-action="save-notes"]'))
    expect($(at, '[role="status"]').textContent).toBe('存好了：学习笔记/极限和导数.md')
    saved = { status: 409, body: { ok: false, error: { code: 'no-workspace' } } }
    await press($(at, '[data-dt2-action="save-notes"]'))
    expect($(at, '[role="status"]').textContent).toContain('没有打开的文件夹')
    saved = { status: 409, body: { ok: false, error: { code: 'read-only' } } }
    await press($(at, '[data-dt2-action="save-notes"]'))
    expect($(at, '[role="status"]').textContent).toContain('改成「工作区内修改」')
  })

  it('点小喇叭回到白板的那一段', async () => {
    const at = await open()
    await press($(at, '[data-dt2-action="hear-slip"]'))
    expect(getCourse()).toMatchObject({ notes: false, lesson: 'l1', part: 's1' })
  })
})

describe('从 DSH 别的地方过来学', () => {
  const nodes: Record<string, { kind: string; data: unknown }> = {
    u1: { kind: 'user', data: { content: [{ type: 'text', text: '更早的问题' }] } },
    t1: { kind: 'turn-tail', data: { closing: { finalNode: { messageId: 'm1' }, blocks: [{ kind: 'text', text: '更早的回答' }] } } },
    u2: { kind: 'user', data: { content: [{ type: 'text', text: '## 为什么 0.1 + 0.2 不等于 0.3？\n帮我看看' }] } },
    x: { kind: 'tool', data: {} },
    t2: { kind: 'turn-tail', data: { closing: { finalNode: { messageId: 'm2' }, blocks: [{ kind: 'thinking', text: '不该带走' }, { kind: 'text', text: '因为二进制' }] } } },
  }
  const chat: ChatSnapshotLike = { order: Object.keys(nodes), nodes: { get: (key) => nodes[key] } }
  const useChat = (<T,>(selector: (value: ChatSnapshotLike) => T): T => selector(chat))

  it('拿的是那一段回答，题目是它前面问的那句；想的过程不带走', () => {
    expect(replyOf(chat, 'm2')).toEqual({ name: '为什么 0.1 + 0.2 不等于 0.3？', text: '因为二进制' })
    expect(replyOf(chat, 'm1')).toEqual({ name: '更早的问题', text: '更早的回答' })
    expect(replyOf(chat, 'nope')).toBeNull()
    expect(replyOf(null, 'm1')).toBeNull()
  })

  it('点了只是带着材料回主页，按了开始才开始；不想用可以去掉', async () => {
    const it = host()
    await press($(await render(<LearnFromReply sessionId="plain" messageId="m2" useChat={useChat} />), 'button'))
    expect(posts).toEqual([])
    expect(it.showPanel).toHaveBeenCalled()
    const home = await render(<Home />)
    expect($(home, '[data-dt2-material]').textContent).toContain('为什么 0.1 + 0.2')
    await press($(home, '[data-dt2-action="start-topic"]'))
    expect(posts[0]).toMatchObject({ path: 'course/start', body: { sessionId: 'fresh', topic: '为什么 0.1 + 0.2 不等于 0.3？', source: { kind: 'chat', text: '因为二进制' } } })

    await press($(await render(<LearnFromFile absolutePath="/w/课本/第三章 导数.md" />), 'button'))
    expect(getStudy().draft).toMatchObject({ topic: '第三章 导数', source: { kind: 'file', name: '第三章 导数.md', path: '/w/课本/第三章 导数.md' } })
    const again = await render(<Home />)
    await press($(again, '[data-dt2-action="drop-material"]'))
    expect(getStudy().draft.source).toBeUndefined()
    expect(getStudy().draft.topic).toBe('第三章 导数')
  })

  it('正看着的是课本：点「学这份」就放进资料里，等着勾章节，不直接开课', async () => {
    const it = host()
    await press($(await render(<LearnFromFile absolutePath="/w/课本/高等数学.pdf" />), 'button'))
    expect(posts).toEqual([{ path: 'book/import', body: { path: '/w/课本/高等数学.pdf' } }])
    expect(it.showPanel).toHaveBeenCalled()
    expect(getStudy().draft.source).toBeUndefined()
  })

  it('已经是学习对话的，回答下面不放这个按钮', async () => {
    resetStudyForTests({ topics: { a: { sessionId: 'a' } as StudyTopic } })
    expect((await render(<LearnFromReply sessionId="a" messageId="m2" useChat={useChat} />)).querySelector('button')).toBeNull()
  })
})
