/** 长期课：上过的课留下了什么，导师在状态里看得到；提前备的课，要是过几天才打开，也先说好。 */
import { describe, expect, it } from 'vitest'

import { pageText } from '../src/model/book/find.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { leftBy } from '../src/model/course/carry.js'
import { courseSummary, courseView } from '../src/model/course/guide.js'
import { lessonKey } from '../src/model/course/types.js'
import type { Course, PlanLesson, Quiz } from '../src/model/course/types.js'
import type { LectureView } from '../src/model/lecture/types.js'
import { heard, planned, quiz, TEACH } from './course-flow.js'

const stateOf = (text: string): string => text.slice(text.lastIndexOf('[Course State]\nTopic'))
const NOTES = { words: [{ word: '极限', en: 'limit', def: '自变量靠近某个数时，函数值靠近的那个数。', tex: '\\lim_{x\\to a}f(x)' }], learned: ['靠近 2 的时候，值靠近 4'] }

describe('接着上过的课讲', () => {
  it('上过的课留下的词、情境和结论都在；错题写着正确答案；隔天的课提前备时就按隔天来开头', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', notes: NOTES })
    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    const { view } = await it.post('/lesson', { lessonId: 'l1' })
    const [first] = view.lessons[0]!.quiz!.items
    await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: first!.options.indexOf('1') })
    await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 1, choice: null })
    const text = stateOf((await it.sees(it.a)).text)
    expect(text).toMatch(/- l1 .*taught: .*极限/)
    // 错题收在一处，课表里不重复写
    expect(text).toMatch(/Still wrong in quizzes[^\n]*\n- l1 [^\n]*\(chose "1"; right: "2"\)\nUncertain in quizzes[^\n]*\n- l1 [^\n]*"not sure"/)
    expect(text.match(/chose "1"/g)).toHaveLength(1)
    expect(text).toContain('Lesson to prepare ahead: l2')
    expect(text).toContain('They open l2 on a later day than l1')
    expect(text).toMatch(/Earlier lessons that l2 most likely stands on[^]*- l1 "极限"[^]*limit\) = 自变量靠近[^]*靠近 2 的时候，值靠近 4/)
  })

  it('学习者还没打开，导师就把整节连小测都备好了：打开、听完、做完，照样算上完', async () => {
    const it = await planned()
    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    for (const index of [0, 1]) await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: 0 })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l2' })
    await it.use(it.a, 'course_quiz', quiz('l2'))
    await heard(it, 'l2')
    let view = (await it.post('/quiz/answer', { lessonId: 'l2', no: 1, index: 0, choice: 0 })).view
    view = (await it.post('/quiz/answer', { lessonId: 'l2', no: 1, index: 1, choice: 0 })).view
    expect(view).toMatchObject({ next: 'l3', lessons: [{ done: true }, { taught: true, done: true }, {}] })
  })

  it('备好的几段推倒重写：作废那几段的编号可以再用', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1' })
    await expect(it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1' })).rejects.toThrow('already used')
    expect(await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', replan: true })).toMatchObject({ ok: true, discarded: ['s1'] })
    const { segments } = (await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}`)).body.view as { segments: { id: string; dropped?: boolean }[] }
    expect(segments.filter(({ dropped }) => !dropped).map(({ id }) => id)).toEqual(['s2'])
  })
})

it('表格里的几格读给导师时空开，挨着的字不拆', () => {
  const lines = [{ y: 0.1, h: 0.01, runs: [[0.1, 0.1, 'Next day'], [0.25, 0.04, '71.8'], [0.32, 0.04, '72.6']] as [number, number, string][] }, { y: 0.2, h: 0.01, runs: [[0.1, 0.05, '第二'], [0.15, 0.02, 'day']] as [number, number, string][] }]
  expect(pageText({ lines })).toBe('Next day   71.8   72.6\n第二day')
})

describe('跳着上课', () => {
  const time = (hour: number): string => `2026-12-24T${hour}:00:00.000Z`
  const course = (lessons: PlanLesson[]): Course => ({
    v: 1, sessionId: 'a', locale: 'zh', kind: 'long', topic: '通识', rounds: [], lastLesson: lessons.length,
    createdAt: time(10), confirmedAt: time(10), plan: { rev: 1, by: 'tutor', note: '', lessons },
  })
  const part = (id: string, title: string, kind: PlanLesson['kind'] = 'lesson'): PlanLesson =>
    ({ id, title, kind, points: [title], goal: title, minutes: 15, day: 1 })

  it('同一天先听第 3 节再听第 1 节，即使小测还没做，次日的课也接上第 1 节', () => {
    const plan = course([part('l1', '光学'), { ...part('l2', '气候'), day: 2 }, part('l3', '雕塑')])
    const lectureOf = (id: string): LectureView | undefined => id === 'l2' ? undefined : {
      lecture: { v: 1, sessionId: id, topic: id, locale: 'zh', createdAt: time(10), finishedAt: time(id === 'l1' ? 12 : 11) },
      segments: [{ v: 1, id: 's1', sessionId: id, seq: 1, kind: 'lesson', title: id, steps: [{ say: id }], last: true, createdAt: time(10), sheet: { words: [{ word: id, def: id }], learned: [id === 'l1' ? '水中的筷子' : '大理石'] } }],
    }
    const view = courseView({ course: { ...plan, open: 'l1' }, quizzes: [], lectureOf })
    expect(view.lessons[0]).toMatchObject({ taught: true, done: false })
    const text = courseSummary(view, lectureOf('l1'), '2026-12-27', 'l2', undefined, ({ id, points }) => leftBy(lectureOf(id), points))
    expect(text).toContain('Last lesson heard: l1')
    expect(text).toContain('They open l2 on a later day than l1')
    expect(text).toContain('水中的筷子')
    expect(text).not.toContain('大理石')
  })

  it('已讲的要点提到另一个术语，不算已经讲了那个术语', () => {
    const points = ['向量空间：一组满足约定的向量', '向量（Vector）：有方向和大小的量']
    const plan = course([{ ...part('l1', '线性代数'), points }, part('l2', '基底')])
    const first = { v: 1 as const, sessionId: 'a--l1', createdAt: time(10) }
    const sheet = { words: [{ word: '向量空间', def: '一组满足约定的向量' }, { word: '向量', en: 'vector', def: '有方向和大小的量' }], learned: points }
    const board: LectureView = {
      lecture: { ...first, topic: '线性代数', locale: 'zh', finishedAt: time(11) },
      segments: [{ ...first, id: 's1', seq: 1, kind: 'lesson', title: '向量空间', steps: [{ say: '向量空间' }], last: true, covers: [1], sheet }],
    }
    const lectureOf = (id: string) => id === 'l1' ? board : undefined
    const view = courseView({ course: plan, quizzes: [], lectureOf })
    const text = courseSummary(view, undefined, '2026-12-24', 'l2', undefined, () => leftBy(board, points))
    expect(text).toContain('; taught: 向量空间; no part covers: "向量（Vector）：有方向和大小的量"')
    expect(text).not.toContain('向量 (vector) =')
  })

  it('没讲到的要点不当成上过的课，补讲听完才算。没标过编号的老课照旧', () => {
    const points = ['反射', '折射']
    const plan = course([{ ...part('l1', '光学'), points }, part('l2', '透镜')])
    const first = { v: 1 as const, sessionId: 'a--l1', createdAt: time(10) }
    const board: LectureView = {
      lecture: { ...first, topic: '光学', locale: 'zh', finishedAt: time(11) },
      segments: [{ ...first, id: 's1', seq: 1, kind: 'lesson', title: '光学', steps: [{ say: '反射' }], last: true }],
    }
    const lectureOf = (id: string) => id === 'l1' ? board : undefined
    const summary = () => courseSummary(courseView({ course: plan, quizzes: [], lectureOf }), undefined, '2026-12-24', 'l2', undefined, ({ id, points }) => leftBy(lectureOf(id), points))
    expect(summary()).toContain('It established: 反射; 折射')
    board.segments[0]!.covers = [1]
    expect(summary()).toContain('no part covers: "折射"')
    expect(summary()).toContain('反射')
    expect(summary().match(/折射/g)).toHaveLength(1)
    // 一份写过头的课后笔记，不能替代听过补讲的证据。
    board.segments[0]!.sheet = { words: [{ word: '反射', def: '光返回原介质' }, { word: '折射', def: '光进入另一介质时传播方向的改变' }], learned: points }
    board.segments.push({ ...first, id: 's2', seq: 2, kind: 'answer', title: '补讲', steps: [{ say: '折射' }], covers: [2], anchor: 's1:0' })
    expect(summary().match(/折射/g)).toHaveLength(1)
    expect(summary()).toContain('反射 = 光返回原介质')
    board.segments[1]!.heard = true
    expect(summary()).not.toContain('no part covers')
    expect(summary()).toContain('It established: 反射; 折射')
  })

  it('13 道未订正，备课只列最近 12 道一次；答疑时仍有原题', () => {
    const plan = course([part('l1', '甲', 'test'), part('l2', '乙', 'test'), part('l3', '丙')])
    const paper = (lessonId: string, made: number, answered: number): Quiz => ({
      v: 1, sessionId: 'a', lessonId, no: 1, createdAt: time(made), answeredAt: time(answered),
      questions: Array.from({ length: 7 }, (_, i) => ({ question: `${lessonId}-${i}`, options: ['错', '对'], right: 1, why: '理由' })),
      answers: [0, 0, 0, 0, 0, 0, null],
    })
    // 先出的卷子后交，甲卷第 1 题已经在每日回顾里答对。
    const view = courseView({ course: { ...plan, open: 'l1' }, quizzes: [paper('l1', 10, 13), paper('l2', 11, 12)], lectureOf: () => undefined })
    const summary = (ahead?: string): string => courseSummary(view, undefined, '2026-12-24', ahead, (id, no, index) => id === 'l1' && no === 1 && index === 0)
    const order = (text: string) => [...text.matchAll(/"(l\d-\d)" \(chose/g)].map(([, question]) => question)
    const preparing = summary('l3')
    const [mistakes, uncertain] = preparing.split('Uncertain in quizzes')
    expect(order(mistakes!)).toEqual(['l2-1', 'l2-2', 'l2-3', 'l2-4', 'l2-5', 'l1-1', 'l1-2', 'l1-3', 'l1-4', 'l1-5'])
    expect(order(uncertain!)).toEqual(['l2-6', 'l1-6'])
    expect(order(preparing)).toHaveLength(12)
    expect(preparing).toContain('1 earlier omitted')
    expect(preparing.match(/chose "not sure"/g)).toHaveLength(2)
    expect(order(summary())).toHaveLength(13)
    expect(summary()).toContain('"l2-0"')
    expect(summary()).not.toContain('"l1-0"')
    // 全部说没把握也用同一个限额；答疑保留 13 个原题，不能认定为做错。
    const uncertainPaper = (id: string, done: number) => ({ ...paper(id, 10, done), answers: Array<null>(7).fill(null) })
    const other = courseView({ course: { ...plan, open: 'l1' }, quizzes: [uncertainPaper('l1', 13), uncertainPaper('l2', 12)], lectureOf: () => undefined })
    const all = (ahead?: string) => courseSummary(other, undefined, '2026-12-24', ahead, (id, _no, i) => id === 'l1' && i === 0)
    expect(all('l3')).not.toContain('Still wrong in quizzes')
    expect(order(all('l3'))).toEqual(['l2-1', 'l2-2', 'l2-3', 'l2-4', 'l2-5', 'l2-6', 'l1-1', 'l1-2', 'l1-3', 'l1-4', 'l1-5', 'l1-6'])
    expect(order(all())).toHaveLength(13)
  })
})
