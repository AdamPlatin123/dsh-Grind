/** U18、01-033　核对导师实际收到的课程提示，尤其是全课完成后重讲。 */
import { describe, expect, it } from 'vitest'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import { BASICS, lesson, QUESTIONS, quiz, start, TEACH } from './course-flow.js'
import { PREPARED } from './lecture/lesson.js'

const net = { ...lesson('网络时延'), en: 'Network delay', points: ['传播时延'], goal: '分清最后一比特到达时刻' }
const card = { ...PREPARED.card, see: [{ what: '发送完', with: 'roundtrip' }, { what: '整包抵达', with: 'roundtrip' }] }
const part = { ...TEACH, lesson: 'l1', title: net.title, card, steps: [
  { say: '把一个字节展开。', do: { type: 'write', id: 'n1', text: '一字节有八个比特' } },
  { say: '三字节就是三组八个比特。' },
] }
const demo = /\nroundtrip \(/
async function open(count: 1 | 2, test = false) {
  const f = await start('review', undefined, '计算机网络')
  await f.use(f.a, 'course_ask', QUESTIONS)
  const { view } = await f.post('/basics', { answers: BASICS })
  await f.post('/answers', { roundId: view.asking!.id, answers: ['求导', null] })
  const lessons = test ? [{ ...net, kind: 'test' }] : [net, { ...lesson('变换', 2), en: 'Elimination', points: ['高斯消元'] }].slice(0, count)
  await f.use(f.a, 'course_plan', { note: '分清时刻。', lessons })
  await f.post('/plan/confirm', { rev: 1, today: '2026-12-24' })
  await f.post('/lesson', { lessonId: 'l1' })
  const text = async () => (await f.sees(f.a)).text
  const board = (path: string, body: object) => f.call(API_PREFIX + path, { sessionId: lessonKey('a', 'l1'), ...body })
  const teach = (args: unknown) => f.use(f.a, 'whiteboard_teach', args)
  const listen = async (segmentId: unknown) => expect((await board('/cursor', { cursor: { segmentId, step: 1 } })).status).toBe(200)
  return { ...f, text, board, teach, listen }
}

describe('E03、E04　网络时延与传播时延', () => {
  it.each([1, 2] as const)('%i 节课程重讲时按本节提供参数，旧卷和进度保留', async count => {
    const f = await open(count)
    expect(await f.text()).toMatch(demo)
    await f.listen((await f.teach(part)).part)
    await f.use(f.a, 'course_quiz', quiz('l1'))
    for (const index of [0, 1]) await f.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: null })
    expect(await f.text()).not.toMatch(demo)
    const { status, view } = await f.post('/lesson/again', { lessonId: 'l1', want: '分清最后一比特到达时刻。' })
    expect(status).toBe(200)
    expect(view.phase).toBe(count === 1 ? 'finished' : 'learning')
    expect(view.lessons[0]).toMatchObject({ done: true, again: { over: false }, quiz: { no: 1, done: true } })
    expect(await f.text()).toContain('first lesson part')
    expect(await f.text()).toMatch(demo)
    await f.teach({ ...part, last: false })
    expect(await f.text()).toMatch(demo)
    const end = await f.teach({ ...TEACH, lesson: 'l1', title: '收尾', card: undefined, wonder: undefined })
    await f.listen(end.part)
    const done = (await f.post('/nudge')).view
    expect(done.lessons[0]).toMatchObject({ done: true, again: { over: true }, quiz: { no: 1, done: true } })
    if (count === 1) expect(await f.text()).not.toMatch(demo)
  })
  it('普通课有，暂停处专项、其他会话和非活跃课程不带本课实验', async () => {
    const f = await open(1)
    await f.listen((await f.teach({ ...part, last: false })).part)
    expect(await f.text()).toMatch(demo)
    expect((await f.sees(await f.agent('other'))).text).not.toMatch(demo)
    await f.board('/question', { text: '整包何时抵达？' })
    await f.teach({ kind: 'answer', lesson: 'l1', title: '答整包抵达时刻', steps: [{ say: '从最后一比特发出后再算传播时间。' }] })
    expect((await f.post('/check', { lessonId: 'l1' })).status).toBe(200)
    expect(await f.text()).not.toMatch(demo)
    await f.call(STUDY_PREFIX + '/arrange', { sessionId: 'a', away: true })
    expect((await f.sees(f.a)).names).not.toContain('course_quiz')
    expect(await f.text()).not.toMatch(demo)
  })
  it('独立白板的实验参数仍从自身课题取得', async () => {
    const f = await open(1)
    const b = await f.agent('b')
    const { status } = await f.call(API_PREFIX + '/start', { sessionId: 'b', topic: '网络时延', locale: 'zh' })
    expect(status).toBe(200)
    expect((await f.sees(b)).text).toMatch(demo)
  })
  it('同名纯测试不带实验提示', async () => {
    const f = await open(1, true)
    expect(await f.text()).not.toMatch(demo)
  })
})
