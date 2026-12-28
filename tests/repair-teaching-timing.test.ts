/** U11　01-027、028　从课程工具写入前再查白板。 */
import { describe, expect, it } from 'vitest'

import { tabOf } from '../src/client/course/state.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { COURSE_PREFIX } from '../src/host/course/http.js'
import { lessonKey } from '../src/model/course/types.js'
import type { CourseView } from '../src/model/course/types.js'
import { planned } from './course-flow.js'

const sessionId = lessonKey('a', 'l1')
const written = { type: 'ask', point: 1, question: '一个字节有八个比特，三字节怎么换算？' }
const questions = [1, 2, 3].map(n => ({
  question: n + ' B 等于多少 bit？', options: [n + ' bit', 8 * n + ' bit', 10 * n + ' bit'], answer: 8 * n + ' bit',
  why: '每字节有八个比特，逐个换算得 ' + 8 * n + ' bit。', point: 1,
}))
const choice = { type: 'ask', point: 1, question: questions[0]!.question, options: questions[0]!.options, answer: questions[0]!.answer,
  replies: ['每个字节含八个比特，不能直接用字节数。', '对，每字节有八个比特。', '每个字节是八个比特，要乘八。', '把每个字节都换成八个比特。'] }
const closing = (act: typeof written) => ({ kind: 'lesson', lesson: 'l1', title: '字节换算', covers: [1], last: true, steps: [
  { say: '把一个字节展开。', do: { type: 'write', id: 'n1', text: '一字节有八个比特' } },
  { say: act.question, do: act },
] })

async function setup(act = written) {
  const f = await planned()
  await f.post('/lesson', { lessonId: 'l1' })
  const board = (path: string, body: object) => f.call(API_PREFIX + path, { sessionId, ...body })
  const view = async () => (await f.call(COURSE_PREFIX + '/state?sessionId=a')).body.view as CourseView
  const teach = (part: unknown) => f.use(f.a, 'whiteboard_teach', part)
  const begin = async () => {
    const { part } = await teach(closing(act))
    expect((await board('/cursor', { cursor: { segmentId: part, step: 1 } })).status).toBe(200)
  }
  await begin()
  const hand = async () => expect((await board('/question', { text: '八个比特为什么是一组？' })).status).toBe(200)
  const answer = (more = false) => teach({ kind: 'answer', lesson: 'l1', title: '按组数', steps: [{ say: '把三组八个比特加起来，总共二十四个比特。' }], more })
  const reply = (text: string | null) => board('/reply', { segmentId: 's1', text })
  const quiz = (lesson = 'l1', sent = questions) => f.use(f.a, 'course_quiz', { lesson, questions: sent })
  const request = () => f.post('/quiz', { lessonId: 'l1' })
  return { f, view, hand, answer, reply, quiz, request, begin }
}

describe('T01–03　尚有回应时不把自动小测写进课程', () => {
  it.each(['未答', '自写待讲', '举手', '续答'])('%s，重投和改投别的普通课都不会绕过', async mode => {
    const { quiz, view, reply, hand, answer } = await setup()
    if (mode === '自写待讲') expect((await reply('三加八等于十一')).status).toBe(200)
    if (mode === '举手' || mode === '续答') await hand()
    if (mode === '续答') await answer(true)
    for (const id of ['l1', 'l1', 'l2']) await expect(quiz(id)).rejects.toThrow(/wait|pending|answer/)
    const before = await view()
    expect(before.lessons.every(lesson => !lesson.quiz)).toBe(true)
    expect(tabOf(before.lessons[0]!)).toBe('board')
    if (mode !== '未答') await answer()
    if (mode !== '自写待讲') expect((await reply(null)).status).toBe(200)
    await expect(quiz()).resolves.toMatchObject({ ok: true, questionCount: 3 })
    await expect(quiz()).rejects.toThrow(/already has a quiz/)
    expect((await view()).lessons[0]!.quiz!.no).toBe(1)
  })
  it.each([false, true])('仅剩举手或承诺未完成也必须等（续答 %s）', async more => {
    const { quiz, reply, hand, answer } = await setup()
    await hand()
    await reply(null)
    if (more) await answer(true)
    await expect(quiz()).rejects.toThrow(/wait|pending|answer/)
    await answer()
    await expect(quiz()).resolves.toMatchObject({ ok: true })
  })
  it('末题选择可提前备卷，一次并发提交只存第一份', async () => {
    const { quiz, view } = await setup(choice)
    const results = await Promise.allSettled([quiz(), quiz()])
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1)
    expect((await view()).lessons[0]!.quiz?.items).toHaveLength(3)
  })
  it('跳过末题只触发一次请求，重复操作不加卷', async () => {
    const { f, reply, quiz } = await setup()
    const count = () => f.asked().filter(text => text.includes('小测')).length
    const before = count()
    expect((await reply(null)).status).toBe(200)
    expect((await reply(null)).status).toBe(409)
    expect(count()).toBe(before + 1)
    await expect(quiz()).resolves.toMatchObject({ ok: true })
  })
})

describe('学生主动请求的三种路径', () => {
  it('主动求卷可先做，错键退回不消耗请求，完成后不能静默再添卷', async () => {
    const { f, request, quiz, view } = await setup()
    expect((await request()).status).toBe(200)
    await expect(quiz('l1', questions.map(q => ({ ...q, answer: '999 bit' })))).rejects.toThrow(/answer/)
    await expect(quiz()).resolves.toMatchObject({ ok: true })
    for (const index of [0, 1, 2]) expect((await f.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: 0 })).status).toBe(200)
    await expect(quiz()).rejects.toThrow(/wait|pending|answer/)
    expect((await view()).lessons[0]!.quiz?.no).toBe(1)
    await request()
    await expect(quiz()).resolves.toMatchObject({ ok: true })
    expect((await view()).lessons[0]!.quiz?.no).toBe(2)
  })
  it.each(['换课', '重讲'])('主动请求不会被%s后的新讲稿沿用', async mode => {
    const { f, quiz, request, begin } = await setup()
    await request()
    if (mode === '换课') {
      await f.post('/lesson', { lessonId: 'l2' })
      await f.post('/lesson', { lessonId: 'l1' })
    } else {
      expect((await f.post('/lesson/again', { lessonId: 'l1' })).status).toBe(200)
      await begin()
    }
    await expect(quiz()).rejects.toThrow(/wait|pending|answer/)
  })
  it('提前备好的末题同样保护，打开前不记作学习者已开始', async () => {
    const f = await planned()
    const start = await f.post('/lesson', { lessonId: 'l1' })
    expect(start.status).toBe(200)
    await f.use(f.a, 'whiteboard_teach', closing(choice))
    await f.use(f.a, 'course_quiz', { lesson: 'l1', questions })
    await f.call(API_PREFIX + '/cursor', { sessionId, cursor: { segmentId: 's1', step: 1 } })
    for (const index of [0, 1, 2]) await f.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: null })
    await f.use(f.a, 'whiteboard_teach', { ...closing(written), lesson: 'l2' })
    const view = (await f.call(COURSE_PREFIX + '/state?sessionId=a')).body.view as CourseView
    expect(view.lessons[1]?.started).toBe(false)
    await expect(f.use(f.a, 'course_quiz', { lesson: 'l2', questions })).rejects.toThrow(/wait|pending/)
  })
  it('纯测试可以从目录直接出题', async () => {
    const { f, quiz } = await setup()
    expect((await f.post('/lesson', { lessonId: 'l3' })).status).toBe(200)
    await expect(quiz('l3')).resolves.toMatchObject({ ok: true })
  })
  it('考暂停处的专项仅放行带原 place 的题', async () => {
    const { f, hand, answer, quiz, view } = await setup()
    await hand()
    await answer()
    expect((await f.post('/check', { lessonId: 'l1' })).status).toBe(200)
    await expect(quiz()).rejects.toThrow(/wait|pending|answer|place/)
    await expect(quiz('l1', questions.map(q => ({ ...q, place: 1 })))).resolves.toMatchObject({ ok: true })
    const [lesson] = (await view()).lessons
    expect(lesson?.check?.items).toHaveLength(3)
    expect(lesson?.quiz).toBeUndefined()
  })
})
