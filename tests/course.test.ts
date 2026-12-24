/** 一门课从头走到尾：摸底、排课、改路线、一节节上、小测、回看。走真的接口和真的工具，导师的话由测试来说。 */
import { describe, expect, it, vi } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { dayDate, lessonKey, localDay, splitKey } from '../src/model/course/types.js'
import type { CourseView } from '../src/model/course/types.js'
import { boot } from './boot.js'

const BASICS = [{ question: '什么时候考？', answer: '明天' }, { question: '现在是什么感觉？', answer: null }]
const QUESTIONS = { questions: [{ question: '下面哪一步你能自己做完？', options: ['求极限', '求导'], multi: true }, { question: '最怕哪种题？', options: ['计算', '证明'] }] }
const lesson = (title: string, day = 1, kind: 'lesson' | 'test' = 'lesson') => ({ kind, title, goal: `会做${title}`, points: ['要点'], minutes: 20, day })
const PLAN = { note: '先补极限', lessons: [lesson('极限'), lesson('导数', 2), lesson('模拟考', 3, 'test')] }
const quiz = (id: string) => ({ lesson: id, questions: [
  { question: '1 + 1 = ?', options: ['1', '2'], answer: '2', why: '数一数' }, { question: '2 + 2 = ?', options: ['4', '5'], answer: '4', why: '再数一数' },
] })
const TEACH = { kind: 'lesson', title: '极限', steps: [{ say: '看这里', do: { type: 'write', id: 'n', text: '越来越近' } }, { say: '就这样' }], last: true }

async function start(kind = 'review', dir?: string) {
  const it = await boot(dir === undefined ? {} : { dir })
  const a = await it.agent('a')
  const post = async (path: string, body: Record<string, unknown> = {}) => {
    const { status, body: reply } = await it.call(`${COURSE_PREFIX}${path}`, { sessionId: 'a', ...body })
    return { status, view: reply.view as CourseView, reply }
  }
  const asked = (): string[] => [...a.followup.mock.calls, ...a.steer.mock.calls].map((message) => JSON.stringify(message))
  if (dir === undefined) await post('/start', { kind, topic: '极限和导数', locale: 'zh' })
  return { ...it, a, post, asked }
}
type Started = Awaited<ReturnType<typeof start>>
/** 走到排好课、点了头。 */
async function planned(): Promise<Started> {
  const it = await start()
  await it.use(it.a, 'course_ask', QUESTIONS)
  const { view } = await it.post('/basics', { answers: BASICS })
  await it.post('/answers', { roundId: view.asking!.id, answers: ['求导', null] })
  await it.use(it.a, 'course_plan', PLAN)
  await it.post('/plan/confirm', { rev: 1, today: '2026-12-24' })
  return it
}
async function heard({ call, use, a, post }: Started, id: string): Promise<void> {
  await post('/lesson', { lessonId: id })
  const board = async () => ((await call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', id)}`)).body.view as { segments: { id: string }[] }).segments
  if ((await board()).length === 0) await use(a, 'whiteboard_teach', TEACH)
  const [segment] = await board()
  expect((await call(`${LECTURE_PREFIX}/cursor`, { sessionId: lessonKey('a', id), cursor: { segmentId: segment!.id, step: 1 } })).status).toBe(200)
}

describe('摸底和排课', () => {
  it('普通对话没有课程的规则；课程里只有课程和白板的工具', async () => {
    const it = await start()
    expect((await it.sees(await it.agent('plain'))).names).toEqual([])
    const seen = await it.sees(it.a)
    expect(seen.names.sort()).toEqual(['course_ask', 'course_plan', 'course_quiz', 'whiteboard_teach'])
    expect(seen.text).toContain('[Course State]')
    expect(seen.text).toContain('Call course_ask now')
    expect(it.asked()[0]).toContain('我想学「极限和导数」')
  })

  it('标准题和导师的题都答完，才轮到排课；答案原样交给导师', async () => {
    const it = await start()
    await expect(it.use(it.a, 'course_plan', PLAN)).rejects.toThrow()
    await it.use(it.a, 'course_ask', QUESTIONS)
    const first = await it.post('/basics', { answers: BASICS })
    expect(first.view.phase).toBe('asking')
    expect(it.asked()).toHaveLength(1)
    const second = await it.post('/answers', { roundId: first.view.asking!.id, answers: ['求导', null] })
    expect(second.view.phase).toBe('planning')
    expect(it.asked().at(-1)).toContain('请按我的回答排课')
    const { text } = await it.sees(it.a)
    expect(text).toContain('- 什么时候考？ → 明天')
    expect(text).toContain('- 最怕哪种题？ → (left it to you)')
  })

  it('导师排的只是草稿，只有学习者能点头；点头之前开不了课', async () => {
    const it = await start()
    await it.use(it.a, 'course_ask', QUESTIONS)
    const { view } = await it.post('/basics', { answers: BASICS })
    await it.post('/answers', { roundId: view.asking!.id, answers: ['求导', '计算'] })
    expect(await it.use(it.a, 'course_plan', PLAN)).toMatchObject({ ok: true, rev: 1, lessonCount: 3 })
    expect((await it.post('/lesson', { lessonId: 'l1' })).status).toBe(409)
    expect((await it.sees(it.a)).names.some((name) => /confirm/.test(name))).toBe(false)
    expect((await it.post('/plan/confirm', { rev: 9, today: '2026-12-24' })).status).toBe(409)
    const done = await it.post('/plan/confirm', { rev: 1, today: '2026-12-24' })
    expect(done.view).toMatchObject({ phase: 'learning', next: 'l1', course: { startOn: '2026-12-24' } })
  })

  it('学习者自己改：换顺序、改名、加一节、删一节；上过的删不掉', async () => {
    const it = await planned()
    await heard(it, 'l1')
    const [first, second, exam] = PLAN.lessons
    const edited = await it.post('/plan/edit', { rev: 1, lessons: [{ id: 'l1', ...first }, { kind: 'lesson', title: '练十道', goal: '', points: [], minutes: 15, day: 2 }, { id: 'l3', ...exam, title: '最后一考' }] })
    expect(edited.view.lessons.map(({ id, title }) => [id, title])).toEqual([['l1', '极限'], ['l4', '练十道'], ['l3', '最后一考']])
    expect(edited.view.course.plan).toMatchObject({ rev: 2, by: 'learner' })
    expect((await it.post('/plan/edit', { rev: 2, lessons: [{ id: 'l2', ...second }] })).status).toBeGreaterThanOrEqual(400)
    // 导师改路线时照着这份改，学习者自己写的都得看得见
    const { text } = await it.sees(it.a)
    expect(text).toContain('"最后一考", day 3 (2026-12-26), 20 min, not started; goal: "会做模拟考"; points: "要点"')
    expect(text).toContain('"练十道", day 2 (2026-12-25), 15 min, not started')
    expect(text).toMatch(/l1 "极限"[^\n]*taught, quiz not taken$/m)
    // 别处已经改过，旧的一份交上来不算
    expect((await it.post('/plan/edit', { rev: 1, lessons: [{ id: 'l1', ...first }] })).status).toBe(409)
  })

  it('参数不对时说清楚哪里不对，什么都不存', async () => {
    const it = await start()
    await expect(it.use(it.a, 'course_ask', { questions: [{ question: '选哪个？', options: ['同一个', '同一个'] }] })).rejects.toThrow(/question 1.*must all be different/)
    expect((await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body.view).toMatchObject({ course: { rounds: [] } })
    // 有的模型把数组写成一段文字
    await expect(it.use(it.a, 'course_ask', { questions: JSON.stringify(QUESTIONS.questions) })).resolves.toMatchObject({ ok: true, questionCount: 2 })
  })
})

describe('一节节上课', () => {
  it('讲课写进这一节自己的白板；讲完、测完才算上完', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    expect(it.asked().at(-1)).toContain('开始上第 1 节「极限」')
    expect(String((await it.use(it.a, 'whiteboard_teach', TEACH)).next)).toContain('call course_quiz now for lesson l1')
    const mid = (await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body.view as CourseView
    expect(mid.lessons[0]).toMatchObject({ started: true, taught: false, done: false })
    expect(((await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}`)).body.view as { segments: unknown[] }).segments).toHaveLength(1)

    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    const before = ((await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body.view as CourseView).lessons[0]!
    expect(before).toMatchObject({ taught: true, done: false, quiz: { answered: 0, done: false } })
    // 没答的题，答案不会先送到界面上
    expect(before.quiz!.items.every((item) => item.right === undefined && item.why === undefined)).toBe(true)

    // 选项存的时候洗过牌，正确答案不会总在同一个位置
    const two = before.quiz!.items[0]!.options.indexOf('2')
    const right = await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: two })
    expect(right.view.lessons[0]!.quiz!.items[0]).toMatchObject({ chosen: two, right: two, why: '数一数' })
    expect((await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: 0 })).status).toBe(409)
    const end = await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 1, choice: null })
    expect(end.view).toMatchObject({ next: 'l2', lessons: [{ done: true, quiz: { correct: 1, done: true } }, { done: false }, { done: false }] })
    expect((await it.sees(it.a)).text).toContain('quiz: 1 of 2 answered correctly, missed "2 + 2 = ?" (chose "not sure")')
  })

  it('回看不再叫导师，也不会退回没上完；再测一次是新的一份', async () => {
    const it = await planned()
    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    for (const index of [0, 1]) await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: 0 })
    const calls = it.asked().length
    await it.post('/lesson', { lessonId: 'l1' })
    expect(it.asked()).toHaveLength(calls)
    await it.post('/quiz', { lessonId: 'l1' })
    expect(it.asked().at(-1)).toContain('再出一份新的小测')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    const { view } = await it.post('/lesson', { lessonId: 'l1' })
    expect(view.lessons[0]).toMatchObject({ done: true, quiz: { no: 2, answered: 0 } })
  })

  it('没开过的课，导师写不进去；测试不用白板', async () => {
    const it = await planned()
    await expect(it.use(it.a, 'whiteboard_teach', TEACH)).rejects.toThrow(/no lesson is open/)
    await it.post('/lesson', { lessonId: 'l3' })
    expect(it.asked().at(-1)).toContain('我来做第 3 节「模拟考」，请出题')
    await expect(it.use(it.a, 'whiteboard_teach', TEACH)).rejects.toThrow(/rejected/)
    await it.use(it.a, 'course_quiz', quiz('l3'))
    await it.post('/quiz/answer', { lessonId: 'l3', no: 1, index: 0, choice: 1 })
    expect((await it.post('/quiz/answer', { lessonId: 'l3', no: 1, index: 1, choice: 0 })).view.lessons[2]).toMatchObject({ done: true, taught: false })
  })

  it('重启以后都还在，主页上算一个主题，不会把每一节拆开列', async () => {
    const it = await planned()
    await heard(it, 'l1')
    await it.stop()
    const again = await start('review', it.root)
    const { topics } = (await again.call(`${STUDY_PREFIX}/topics`)).body
    expect(topics).toHaveLength(1)
    expect(topics[0]).toMatchObject({ sessionId: 'a', title: '极限和导数', mode: 'course', course: { phase: 'learning', done: 0, total: 3, next: { no: 1, title: '极限', started: true } } })
  })
})

describe('每天学了多少', () => {
  it('只记真做过的：听了几步、答了几题，和第一次来的时间', async () => {
    const it = await planned()
    const empty = (await it.call(`${STUDY_PREFIX}/activity`)).body
    expect(empty.days).toEqual([])
    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: 0 })
    await vi.waitFor(async () => {
      const { days, firstAt } = (await it.call(`${STUDY_PREFIX}/activity`)).body
      expect(days).toEqual([{ date: localDay(), steps: 1, answers: 1 }])
      expect(localDay(new Date(String(firstAt)))).toBe(localDay())
    })
  })
})

describe('日期和编号', () => {
  it('第几天落在哪一天，跨月跨年都对', () => {
    expect([dayDate('2026-12-24', 1), dayDate('2026-12-24', 3), dayDate('2026-12-24', 9), dayDate('2028-02-28', 2)]).toEqual(['2026-12-24', '2026-12-26', '2027-01-01', '2028-02-29'])
  })
  it('一节课的编号拆得回来', () => {
    expect([splitKey(lessonKey('a--b', 'l12')), splitKey('plain')]).toEqual([{ sessionId: 'a--b', lessonId: 'l12' }, { sessionId: 'plain', lessonId: undefined }])
  })
})
