/** 停下来的地方，走真的接口和工具：课上记下来，下课学习者点了才考，导师只能围着这几处出题。 */
import { describe, expect, it } from 'vitest'

import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import type { CourseView, LessonView } from '../src/model/course/types.js'
import { planned, quiz } from './course-flow.js'
import type { Started } from './course-flow.js'

const PLOT = { type: 'plot', id: 'tea', fn: '20 + 70 * e^(-0.09 * x)', xMin: 0, xMax: 40, label: '茶的温度', guess: '它会怎么凉下来？先画一笔。' }
const TEACH = { kind: 'lesson', title: '热茶', covers: [1], last: true, steps: [{ say: '桌上有一杯茶。', do: { type: 'write', id: 'cup', text: '茶 90 度，屋里 20 度' } }, { say: '一开始掉得最猛。', do: PLOT }, { say: '讲完了。' }] }
const LINE = Array.from({ length: 41 }, (_, i) => 90 - i * 1.7)
const CIRCLED = { at: 's1:0', spots: ['u2-3'], words: '「90」', within: '茶 90 度，屋里 20 度' }

const board = (it: Started, path: string, body: Record<string, unknown>) => it.call(`${LECTURE_PREFIX}${path}`, { sessionId: lessonKey('a', 'l1'), ...body })
const now = async (it: Started): Promise<CourseView> => (await it.post('/nudge')).view
const first = (view: CourseView): LessonView => view.lessons[0]!
const answerWith = (title: string) => ({ kind: 'answer', title, steps: [{ say: '是这样的。' }] })
/** 上完一节课：把线猜成直的，圈着 90 问了一句，又举手问了一句。 */
async function paused(): Promise<Started> {
  const it = await planned()
  await it.post('/lesson', { lessonId: 'l1' })
  await it.use(it.a, 'whiteboard_teach', TEACH)
  await board(it, '/cursor', { cursor: { segmentId: 's1', step: 1 } })
  await board(it, '/guess', { segmentId: 's1', target: 'tea', guess: LINE })
  await board(it, '/question', { text: '这是什么意思？', circled: CIRCLED })
  await it.use(it.a, 'whiteboard_teach', answerWith('90 是一开始的温度'))
  await board(it, '/anchor', { segmentId: 's2', anchor: 's1:0' })
  await board(it, '/question', { text: '为什么不会低过 20 度？' })
  await it.use(it.a, 'whiteboard_teach', answerWith('最后和屋里一样'))
  await board(it, '/anchor', { segmentId: 's3', anchor: 's1:1' })
  await board(it, '/cursor', { cursor: { segmentId: 's1', step: 2 } })
  return it
}
const about = (place: number, n = place) => ({ question: `第 ${n} 题？`, options: ['对', '错'], answer: '对', why: '看板书', place })

describe('课上记下来', () => {
  it('猜偏的、圈着问的、举手问的，照上课的先后排；说得出是什么、差在哪、导师在哪回答的', async () => {
    const it = await paused()
    expect(first(await now(it)).pauses).toEqual([
      { id: 's2', kind: 'circle', at: 's1:0', during: '热茶', what: '「90」', said: '这是什么意思？', answer: { id: 's2', title: '90 是一开始的温度' } },
      { id: 's1:1', kind: 'guess', at: 's1:1', during: '热茶', what: '茶的温度', said: '你画得差不多是一条直线。其实它降得先快后慢。' },
      { id: 's3', kind: 'ask', at: 's1:1', during: '热茶', what: '为什么不会低过 20 度？', said: '', answer: { id: 's3', title: '最后和屋里一样' } },
    ])
  })

  it('问的是已经记下来的事，不再多记一处；上一个问题也不会算到后面的回答头上', async () => {
    const it = await paused()
    await board(it, '/question', { text: '请讲讲我是哪里想错了。', known: true })
    await it.use(it.a, 'whiteboard_teach', answerWith('你画的那条线'))
    await it.use(it.a, 'whiteboard_teach', answerWith('再补一句'))
    expect(first(await now(it)).pauses).toHaveLength(3)
  })
})

describe('只考这几处', () => {
  it('学习者点了才考：把这几处原样告诉导师；题出好了和小测分开放，不算上完', async () => {
    const it = await paused()
    await it.use(it.a, 'course_quiz', quiz('l1'))
    const { view } = await it.post('/check', { lessonId: 'l1' })
    expect(view.course.checking).toEqual({ lessonId: 'l1', pauses: ['s2', 's1:1', 's3'] })
    const told = it.asked().at(-1)!
    for (const line of ['请只围着它们出题考我', '1. 我圈住了「90」，问：这是什么意思？', '2. 看图之前我先猜了「茶的温度」，猜偏了。你画得差不多是一条直线', '3. 讲到「热茶」时，我问过：为什么不会低过 20 度？']) expect(told).toContain(line)

    expect(await it.use(it.a, 'course_quiz', { lesson: 'l1', questions: [about(1), about(2), about(3)] })).toMatchObject({ ok: true })
    const lesson = first(await now(it))
    expect(lesson.check).toMatchObject({ no: 2, answered: 0, done: false })
    expect(lesson.check!.items.map(({ pause, right }) => [pause, right])).toEqual([['s2', undefined], ['s1:1', undefined], ['s3', undefined]])
    expect(lesson.quiz).toMatchObject({ no: 1, answered: 0 })
    expect((await now(it)).course.checking).toBeUndefined()
  })

  it('答对和没答对分开记；再考只考没答对的；怎么答都不影响这一节算没算上完', async () => {
    const it = await paused()
    await it.use(it.a, 'course_quiz', quiz('l1'))
    await it.post('/check', { lessonId: 'l1' })
    await it.use(it.a, 'course_quiz', { lesson: 'l1', questions: [about(1), about(2), about(3)] })
    const right = (view: CourseView, at: number): number => first(view).check!.items[at]!.options.indexOf('对')
    let { view } = await it.post('/quiz/answer', { lessonId: 'l1', no: 2, index: 0, choice: right(await now(it), 0) })
    ;({ view } = await it.post('/quiz/answer', { lessonId: 'l1', no: 2, index: 1, choice: 1 - right(view, 1) }))
    // 答到一半再点，接着答，不重新出题
    const before = it.asked().length
    expect(first((await it.post('/check', { lessonId: 'l1' })).view).check).toMatchObject({ no: 2, answered: 2 })
    expect(it.asked()).toHaveLength(before)
    ;({ view } = await it.post('/quiz/answer', { lessonId: 'l1', no: 2, index: 2, choice: null }))
    expect(first(view).pauses.map(({ result }) => result)).toEqual(['right', 'missed', 'missed'])
    expect(first(view)).toMatchObject({ done: false, check: { done: true, correct: 1 } })
    expect((await it.post('/check', { lessonId: 'l1' })).view.course.checking).toEqual({ lessonId: 'l1', pauses: ['s1:1', 's3'] })
  })

  it('导师漏了一处、没说考的是哪一处、说了没有的一处，都退回去说清楚', async () => {
    const it = await paused()
    await it.use(it.a, 'course_quiz', quiz('l1'))
    await it.post('/check', { lessonId: 'l1' })
    const make = (questions: object[]): Promise<string> => it.use(it.a, 'course_quiz', { lesson: 'l1', questions }).then(String, (error: Error) => error.message)
    expect(await make([about(1), about(3)])).toContain('no question about place 2')
    expect(await make([about(1), about(2), { ...about(3), place: undefined }])).toContain('question 3: \\"place\\" must be the number'.replaceAll('\\', ''))
    expect(await make([about(1), about(2), about(3), about(4)])).toContain('1 to 3')
    expect(first(await now(it)).check).toBeUndefined()
  })

  it('小测还没出就点了：导师先交来的小测照收，这几处接着等；没点过，写了也不算', async () => {
    const it = await paused()
    await it.post('/check', { lessonId: 'l1' })
    await it.use(it.a, 'course_quiz', quiz('l1'))
    let view = await now(it)
    expect(first(view)).toMatchObject({ quiz: { no: 1 } })
    expect(first(view).check).toBeUndefined()
    expect(view.course.checking).toBeDefined()
    const other = await paused()
    await other.use(other.a, 'course_quiz', { lesson: 'l1', questions: [about(1), about(2)] })
    view = await now(other)
    expect(first(view).quiz!.items.every(({ pause }) => pause === undefined)).toBe(true)
  })

  it('没停下来过就没有可考的；去上别的课，这件事先放下', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', TEACH)
    expect((await it.post('/check', { lessonId: 'l1' })).status).toBe(409)
    const other = await paused()
    await other.post('/check', { lessonId: 'l1' })
    expect((await other.post('/lesson', { lessonId: 'l2' })).view.course.checking).toBeUndefined()
  })
})
