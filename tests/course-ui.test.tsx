// @vitest-environment jsdom
/** 课程界面：摸底一题一题答、路线自己改、小测当场看对错。真实组件配假的接口。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseBoard } from '../src/client/course/index.js'
import { getCourse, loadCourse, resetCourseForTests, showRoute } from '../src/client/course/state.js'
import { CourseToolCard } from '../src/client/course/toolcard.js'
import { CMU, familyOf, setBoardPrefs, SYSTEM } from '../src/client/lecture/prefs.js'
import { Tune } from '../src/client/lecture/views/controls.js'
import { setLocale } from '../src/client/text.js'
import { courseView } from '../src/model/course/guide.js'
import type { Course, PlanLesson, Quiz } from '../src/model/course/types.js'
import type { LectureView } from '../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const at = '2026-12-24T01:00:00.000Z'
const lesson = (id: string, title: string, day = 1, kind: PlanLesson['kind'] = 'lesson'): PlanLesson => ({ id, kind, title, goal: `会做${title}`, points: ['要点一'], minutes: 20, day })
const BASE: Course = { v: 1, sessionId: 'a', kind: 'review', topic: '极限和导数', locale: 'zh', createdAt: at, rounds: [], lastLesson: 0 }
const ROUND = { id: 'r-1', askedAt: at, questions: [{ question: '哪一步你能自己做完？', options: ['求极限', '求导', '都不行'], multi: true }] }
const PLAN = { rev: 1, note: '先补极限', by: 'tutor' as const, lessons: [lesson('l1', '极限'), lesson('l2', '导数', 2), lesson('l3', '模拟考', 3, 'test')] }
const quiz = (answers: (number | null)[]): Quiz => ({ v: 1, sessionId: 'a', lessonId: 'l3', no: 1, createdAt: at, answers, questions: [
  { question: '1 + 1 = ?', options: ['1', '2'], right: 1, why: '数一数' }, { question: '2 + 2 = ?', options: ['4', '5'], right: 0, why: '再数一数' },
] })

let course: Course
let quizzes: Quiz[]
let running: boolean
let posts: { path: string; body: Record<string, unknown> }[]
let broken: boolean
let lecture: LectureView | undefined
const cleanup: (() => void)[] = []

beforeEach(() => {
  course = BASE; quizzes = []; running = false; posts = []; broken = false; lecture = undefined
  setLocale('zh'); resetCourseForTests(); localStorage.clear(); setBoardPrefs({ font: CMU, size: 'medium' })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  // jsdom 没有画布；量不出宽度，就当这些字体都没装
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.includes('/diagnostic-tutor/lecture')) {
      if (init?.method === 'POST') posts.push({ path: new URL(url, 'http://localhost').pathname, body: JSON.parse(String(init.body)) as Record<string, unknown> })
      return { ok: true, status: 200, json: async () => ({ ok: true, view: lecture ?? null, tutorRunning: running }) }
    }
    const path = new URL(url, 'http://localhost').pathname.replace('/diagnostic-tutor/course', '')
    if (init?.method === 'POST') {
      if (broken) return { ok: false, status: 500, json: async () => ({ ok: false, error: { code: 'internal' } }) }
      const { sessionId: _, ...body } = JSON.parse(String(init.body)) as Record<string, unknown>
      posts.push({ path, body })
      if (path === '/basics') course = { ...course, basics: body.answers as Course['basics'] & {}, way: body.way as string | undefined, rounds: [ROUND] }
      if (path === '/way') course = { ...course, way: (body.way as string | null) ?? undefined }
      if (path === '/answers') course = { ...course, rounds: [{ ...ROUND, answers: body.answers as string[], answeredAt: at }] }
      if (path === '/plan/confirm') course = { ...course, confirmedAt: at, startOn: '2026-12-24' }
      if (path === '/quiz/answer') quizzes = quizzes.map((one) => ({ ...one, answers: [...one.answers, body.choice as number | null] }))
    }
    return { ok: true, status: 200, json: async () => ({ ok: true, view: courseView({ course, quizzes, lectureOf: (id) => (id === 'l1' ? lecture : undefined) }), tutorRunning: running }) }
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
const board = (props: Partial<Parameters<typeof CourseBoard>[0]> = {}): Promise<HTMLElement> => render(<CourseBoard sessionId="a" onHome={() => {}} {...props} />)
const $ = (from: HTMLElement, selector: string): HTMLElement => { const el = from.querySelector<HTMLElement>(selector); if (!el) throw new Error(`no ${selector} in ${from.textContent}`); return el }
const press = (el: HTMLElement): Promise<void> => act(async () => { el.click() })
const options = (from: HTMLElement): HTMLElement[] => [...from.querySelectorAll<HTMLElement>('.dt2-choice')]
const settle = (ms = 250): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })

describe('下课以后', () => {
  it('没找到对应讲解的知识点照实说，旁边能补讲；讲过的照样点得回去', async () => {
    Element.prototype.scrollTo = (() => {}) as never
    const part = (n: number, more: object = {}) => ({ v: 1 as const, id: `s${n}`, sessionId: 'a--l1', seq: n, kind: 'lesson' as const, title: `第 ${n} 段`, steps: [{ say: '看' }], covers: [n], createdAt: at, ...more })
    lecture = { lecture: { v: 1, sessionId: 'a--l1', topic: '生产可能性', locale: 'zh', createdAt: at, finishedAt: at, heardTo: 2, cursor: { segmentId: 's2', step: 0 } }, segments: [part(1), part(2, { last: true })] }
    course = { ...BASE, basics: [], rounds: [{ ...ROUND, answers: [null] }], confirmedAt: at, startOn: '2026-12-24', open: 'l1', plan: { ...PLAN, lessons: [{ ...lesson('l1', '生产可能性'), points: ['两个方向：各代表什么', '图上的点：说明什么', '整条线移动：为什么'] }, lesson('l2', '导数', 2)] } }
    const it = await board()
    // 小测还没做，打开就停在这一节的白板上；先回到课程页
    await act(async () => { showRoute() })
    if (!it.querySelector('.dt2-points')) await press($(it, '[data-dt2-lesson="l1"]'))
    const rows = [...it.querySelectorAll<HTMLElement>('.dt2-points > li')]
    expect(rows.map((row) => [row.dataset.point, row.querySelector('small')!.textContent])).toEqual([['heard', '讲过了'], ['heard', '讲过了'], ['unfound', '没找到对应讲解']])
    expect(rows.map((row) => row.querySelector('button')!.textContent)).toEqual(['回到这里', '回到这里', '补讲'])
    expect($(it, '.dt2-legend').textContent).toContain('没找到对应讲解')
    await press($(it, '[data-dt2-make-up="3"]'))
    await settle(50)
    expect(posts.filter(({ path }) => /lesson|question/.test(path))).toEqual([{ path: '/lesson', body: { lessonId: 'l1' } },
      { path: '/diagnostic-tutor/lecture/question', body: { sessionId: 'a--l1', text: '这一节的第 3 个知识点「整条线移动」，我没找到是在哪一段讲的。请给我补讲一下。', known: true, point: 3 } }])
    expect(getCourse()).toMatchObject({ lesson: 'l1', tab: 'board', question: null, point: null })
  })
})

describe('摸底', () => {
  it('一次只问一题；选、自己写、交给导师都行，答完才一起交', async () => {
    const it = await board()
    expect($(it, '.dt2-grill-q').textContent).toBe('什么时候考？')
    await press(options(it)[1]!)
    await settle()
    expect(posts).toEqual([])
    const total = Number(/共 (\d)/.exec(it.textContent!)![1])
    // 退回去，上一题还能改
    await press($(it, '[data-dt2-action="previous"]'))
    expect($(it, '.dt2-grill-q').textContent).toBe('什么时候考？')
    for (let i = 0; i < total; i += 1) await press($(it, '[data-dt2-action="you-decide"]'))
    expect(posts.map(({ path }) => path)).toEqual(['/basics'])
    expect((posts[0]!.body.answers as { answer: string | null }[]).every(({ answer }) => answer === null)).toBe(true)
    // 接着就是导师按主题出的题
    expect($(it, '.dt2-grill-q').textContent).toBe('哪一步你能自己做完？')
  })

  it('最后分开问讲法和学法：选了记哪一种，自己写的照原话记，不混进别的回答里', async () => {
    for (const [answer, way, learn] of [['pick', 'story', 'try'], ['多举工作里的例子', '多举工作里的例子', undefined], [null, undefined, undefined]] as const) {
      course = BASE; posts = []; resetCourseForTests()
      const it = await board()
      for (let i = 0; i < 3; i += 1) await press($(it, '[data-dt2-action="you-decide"]'))
      expect($(it, '.dt2-grill-q').textContent).toBe('讲法你想让导师怎么讲？')
      // 先说几种的共同点；每一项都说清楚区别，讲法还带一句真话打样
      expect($(it, '.dt2-grill-card > .dt2-muted').textContent).toMatch(/讲清来龙去脉/)
      expect(options(it).every((el) => el.querySelector('.dt2-choice-hint')?.textContent && el.querySelector('.dt2-choice-sample')?.textContent)).toBe(true)
      if (answer === 'pick') { await press(options(it)[1]!); await settle() } else if (answer === null) await press($(it, '[data-dt2-action="you-decide"]'))
      else {
        const field = $(it, 'textarea') as HTMLTextAreaElement
        await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, answer); field.dispatchEvent(new Event('input', { bubbles: true })) })
        await press($(it, '.dt2-answer-row button[type="submit"]'))
      }
      expect($(it, '.dt2-grill-q').textContent).toBe('学法你想怎么学？')
      expect($(it, '.dt2-grill-card > .dt2-muted').textContent).toMatch(/有讲、有问、有练/)
      if (learn) { await press(options(it)[1]!); await settle() } else await press($(it, '[data-dt2-action="you-decide"]'))
      expect(posts[0]!.body.way, String(answer)).toBe(way)
      expect(posts[0]!.body.learn, String(answer)).toBe(learn)
      expect(posts[0]!.body.answers).toHaveLength(3)
      await act(async () => { while (cleanup.length) cleanup.pop()!() })
    }
  })

  it('能多选的题，选好再确认；答完就等排课，并把说过的话摆出来', async () => {
    course = { ...BASE, basics: [{ question: '什么时候考？', answer: '明天' }], rounds: [ROUND] }
    running = true
    const it = await board()
    await press(options(it)[1]!)
    await press(options(it)[0]!)
    await press($(it, '[data-dt2-action="picked"]'))
    expect(posts).toEqual([{ path: '/answers', body: { roundId: 'r-1', answers: ['求极限、求导'] } }])
    expect($(it, '[data-dt2-course="waiting"]').textContent).toContain('明天')
  })

  it('选了几个又自己写了几个字，点「选好了」一起交；只写字也能点', async () => {
    const write = async (it: HTMLElement, text: string): Promise<void> => {
      const field = $(it, 'textarea') as HTMLTextAreaElement
      await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, text); field.dispatchEvent(new Event('input', { bubbles: true })) })
    }
    for (const [pick, answer] of [[true, '求极限、会一点积分'], [false, '会一点积分']] as const) {
      course = { ...BASE, basics: [{ question: '什么时候考？', answer: '明天' }], rounds: [ROUND] }; posts = []; resetCourseForTests()
      const it = await board()
      const done = $(it, '[data-dt2-action="picked"]') as HTMLButtonElement
      expect(done.disabled).toBe(true)
      if (pick) await press(options(it)[0]!)
      await write(it, '会一点积分')
      await press(done)
      expect(posts.at(-1)!.body.answers).toEqual([answer])
      await act(async () => { while (cleanup.length) cleanup.pop()!() })
    }
  })
  it('标准题里，想学到什么地步可以选好几个', async () => {
    course = { ...BASE, kind: 'long' }
    const it = await board()
    expect(it.querySelector('[data-dt2-action="picked"]')).toBeNull()
    await press($(it, '[data-dt2-action="you-decide"]'))
    expect($(it, '.dt2-grill-q').textContent).toBe('想学到什么地步？')
    await press(options(it)[1]!)
    await press(options(it)[2]!)
    await press($(it, '[data-dt2-action="picked"]'))
    expect(getCourse().answers.given).toEqual([null, '能自己动手做点东西、能用在学习或工作里'])
  })

  it('键盘按 A、B 也能选，正在打字时不算', async () => {
    const it = await board()
    const field = $(it, 'textarea, input')
    await act(async () => { field.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })) })
    expect(options(it).some((el) => el.getAttribute('aria-pressed') === 'true')).toBe(false)
    await act(async () => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true })) })
    await settle()
    expect(getCourse().answers.given).toEqual(['明天'])
  })

  it('没交成功时说出来，答案还在，再点一次就行', async () => {
    course = { ...BASE, basics: [{ question: '什么时候考？', answer: '明天' }], rounds: [{ ...ROUND, questions: [{ question: '最怕哪种题？', options: ['计算', '证明'] }] }] }
    broken = true
    const it = await board()
    await press($(it, '[data-dt2-action="you-decide"]'))
    expect($(it, '[role="alert"]').textContent).not.toBe('')
    broken = false
    await press($(it, '[data-dt2-action="you-decide"]'))
    expect(posts).toEqual([{ path: '/answers', body: { roundId: 'r-1', answers: [null] } }])
  })
})

describe('路线', () => {
  const told = { basics: [{ question: '什么时候考？', answer: '明天' }], rounds: [{ ...ROUND, answers: ['求导'], answeredAt: at }], plan: PLAN, lastLesson: 3 }
  it('草稿要学习者点头才开始', async () => {
    course = { ...BASE, ...told }
    const it = await board()
    expect(it.textContent).toContain('先补极限')
    expect([...it.querySelectorAll('.dt2-btn-accent')]).toHaveLength(1)
    await press($(it, '[data-dt2-action="confirm-plan"]'))
    expect(posts).toEqual([{ path: '/plan/confirm', body: { rev: 1, today: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) as string } }])
  })

  const units = ['向量', '向量', '矩阵', '矩阵', '矩阵']
  const long = { ...PLAN, lessons: units.map((unit, i) => ({ ...lesson(`l${i + 1}`, `第${i + 1}课`, i + 1), unit, points: ['怎么算', '坐标（coordinate）：$u = (2, 1)$ 里的两个数'], ...(i === 0 ? { en: 'Vector', ask: '它朝哪边、有多长？' } : {}) })) }
  it('分单元列成目录，一节一行；点开看到它的每个知识点；也能换成地图', async () => {
    course = { ...BASE, ...told, plan: long, confirmedAt: at, startOn: '2026-12-24' }
    quizzes = [{ ...quiz([0, 0]), lessonId: 'l1', questions: quiz([]).questions.map((question, i) => ({ ...question, point: i + 1 })) }]
    const it = await board()
    expect([...it.querySelectorAll('.dt2-unit-head h2')].map((el) => el.textContent)).toEqual(['向量', '矩阵'])
    expect(it.querySelectorAll('[data-dt2-lesson]')).toHaveLength(5)
    // 名字是专业名词，后面跟英文，下面一行小字是要弄明白的问题
    expect($(it, '[data-dt2-lesson="l1"] .dt2-line-name').textContent).toBe('第1课Vector它朝哪边、有多长？')
    // 每一行后面的小点就是知识点：第一课两题，错一题对一题
    expect([...$(it, '[data-dt2-lesson="l1"]').querySelectorAll<HTMLElement>('.dt2-pips > i')].map((el) => el.dataset.point)).toEqual(['missed', 'right'])
    // 轮到的那一节已经展开；点别的换一节，再点一次收起
    await press($(it, '[data-dt2-lesson="l2"]'))
    expect([...it.querySelectorAll<HTMLElement>('[data-dt2-detail]')].map((el) => el.dataset.dt2Detail)).toEqual(['l2'])
    await press($(it, '[data-dt2-lesson="l2"]'))
    expect(it.querySelectorAll('[data-dt2-detail]')).toHaveLength(0)
    await press($(it, '[data-dt2-lesson="l1"]'))
    const points = [...$(it, '[data-dt2-detail="l1"]').querySelectorAll<HTMLElement>('.dt2-points > li')]
    expect(points[0]!.textContent).toContain('答对 0/1')
    // 知识点里的公式排好版，不会把 $ 露出来
    expect(points[1]!.querySelector('.katex, math')).not.toBeNull()
    expect(points[1]!.textContent).not.toContain('$')
    expect(points[1]!.querySelector('b')!.textContent).toBe('坐标（coordinate）')
    expect(it.querySelectorAll('.dt2-btn-accent')).toHaveLength(1)
    await press($(it, '[data-dt2-view="map"]'))
    expect(it.querySelectorAll('.dt2-stop')).toHaveLength(5)
    expect(it.querySelectorAll('[data-dt2-detail]')).toHaveLength(1)
  })

  it('想多学：在单元里挑一样，说清加在哪；加好了标出新的，问的那块收起来', async () => {
    const own = (id: string, unit: string, day: number) => ({ ...lesson(id, `课${id}`, day), unit })
    course = { ...BASE, basics: [], confirmedAt: at, startOn: '2026-12-24', plan: { ...PLAN, lessons: [own('l1', '向量', 1), own('l2', '向量', 2), own('l3', '矩阵', 3), own('l4', '矩阵', 4), own('l5', '矩阵', 5)] } }
    const it = await board()
    expect(it.querySelector('.dt2-more:not(.dt2-more-end)')).toBeNull()
    await press($(it, '[data-dt2-more="矩阵"]'))
    expect($(it, '.dt2-more').textContent).toContain('这个单元想怎么学细一点')
    running = true
    await press($(it, '.dt2-more [data-dt2-more-way]'))
    expect(posts.at(-1)).toMatchObject({ path: '/plan/ask', body: { request: expect.stringMatching(/^「矩阵」这个单元我想学细一点：.+只在这个单元里加课/) as string } })
    expect(it.querySelector('.dt2-more-busy')).not.toBeNull()
    running = false
    course = { ...course, plan: { ...course.plan!, rev: 2, lessons: [...course.plan!.lessons, own('l6', '矩阵', 6)] } }
    await act(async () => { await loadCourse('a') })
    expect(it.querySelector('.dt2-more:not(.dt2-more-end)')).toBeNull()
    expect([...it.querySelectorAll('.dt2-new')].map((tag) => tag.closest('.dt2-line')!.querySelector('b')!.textContent)).toEqual(['课l6'])
  })

  it('改单元的名字，这个单元里的每一节一起改', async () => {
    course = { ...BASE, ...told, plan: long }
    const it = await board()
    await press($(it, '[data-dt2-action="edit-plan"]'))
    const name = it.querySelector<HTMLInputElement>('.dt2-edit-unit input')!
    expect(it.querySelectorAll('.dt2-edit-unit')).toHaveLength(2)
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(name, '向量入门')
      name.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await press([...it.querySelectorAll<HTMLElement>('.dt2-btn-accent')].at(-1)!)
    expect((posts.at(-1)!.body.lessons as PlanLesson[]).map(({ unit }) => unit)).toEqual(['向量入门', '向量入门', '矩阵', '矩阵', '矩阵'])
  })

  it('重新打开时，测试答到一半就直接回到那一题', async () => {
    course = { ...BASE, ...told, confirmedAt: at, startOn: '2026-12-24', open: 'l3' }
    quizzes = [quiz([1])]
    const it = await board()
    expect($(it, '[data-dt2-quiz-item]').dataset.dt2QuizItem).toBe('1')
  })
})

describe('小测', () => {
  beforeEach(() => {
    course = { ...BASE, basics: [{ question: '什么时候考？', answer: '明天' }], rounds: [{ ...ROUND, answers: ['求导'], answeredAt: at }], plan: PLAN, lastLesson: 3, confirmedAt: at, startOn: '2026-12-24', open: 'l3' }
    quizzes = [quiz([])]
  })
  it('答一题看一题的对错和原因，点了才往下走；最后只报对了几题', async () => {
    const it = await board()
    await press(options(it)[0]!)
    expect(posts).toEqual([{ path: '/quiz/answer', body: { lessonId: 'l3', no: 1, index: 0, choice: 0 } }])
    expect($(it, '[data-dt2-quiz-item]').dataset.dt2QuizItem).toBe('0') // 停在这一题
    expect(options(it).map((el) => el.dataset.mark)).toEqual(['wrong', 'right'])
    expect($(it, '.dt2-verdict').textContent).toContain('数一数')
    await press($(it, '[data-dt2-action="next-question"]'))
    await press(options(it)[0]!)
    await press($(it, '[data-dt2-action="next-question"]'))
    expect($(it, '[data-dt2-quiz-result]').dataset.dt2QuizResult).toBe('1/2')
    expect($(it, '.dt2-cq-result').textContent).not.toMatch(/%|掌握/)
  })
  it('说不准也是一种回答', async () => {
    const it = await board()
    await press($(it, '[data-dt2-action="unsure"]'))
    expect(posts[0]!.body.choice).toBeNull()
    expect($(it, '.dt2-verdict').dataset.right).toBe('false')
  })
})

describe('对话里的卡片', () => {
  const block = (body: unknown): object => ({ phase: 'result', block: { content: [{ type: 'text', text: JSON.stringify(body) }] } })
  it('说清楚做了什么，点一下就到那一页', async () => {
    const open = vi.fn()
    const it = await render(<CourseToolCard {...{ ...block({ ok: true, lessonCount: 6 }), tool: 'course_plan', onOpen: open } as unknown as Parameters<typeof CourseToolCard>[0]} />)
    expect(it.textContent).toContain('6 节课')
    await press($(it, 'button'))
    expect(open).toHaveBeenCalled()
  })
})

describe('白板的字体和字号', () => {
  const tune = <Tune player={{ setRate: () => {}, setMuted: () => {}, setVoice: () => {} } as never} view={{ rate: 1, pace: 'flow' } as never} sound locale="zh" onSound={() => {}} />
  it('选了就记住，自己填的名字不会混进别的样式', async () => {
    const it = await render(tune)
    if (!it.querySelector('[data-dt2-size]')) await press($(it, 'button'))
    await press($(it, '[data-dt2-size="large"]'))
    const pick = $(it, '[data-dt2-font]') as HTMLSelectElement
    await act(async () => { pick.value = SYSTEM; pick.dispatchEvent(new Event('change', { bubbles: true })) })
    expect(JSON.parse(localStorage.getItem('dsh-diagnostic-tutor:board')!)).toEqual({ font: SYSTEM, size: 'large', voice: '', trying: 'ask' })
    expect(familyOf(CMU)).toMatch(/^dt2-cmu, dt2-small, "Songti SC"/)
    expect(familyOf('x"; } body { color: red')).not.toMatch(/[;{}]/)
  })
})
