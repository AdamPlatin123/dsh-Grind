/** 学习者正等着的先做：举手能打断提前备课，但不打断正在回答别的、不碰课外的聊天，也不丢已经排着的话。 */
import { describe, expect, it } from 'vitest'

import { API_PREFIX as LECTURE } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import type { LectureView } from '../src/model/lecture/types.js'
import { heard, planned, quiz, TEACH, type Started } from './course-flow.js'

const KEY = lessonKey('a', 'l1')
const PART = { kind: 'lesson', title: '极限', steps: [{ say: '看这里', do: { type: 'write', id: 'n', text: '越来越近' } }, { say: '就这样' }], covers: [1] }
const REPLY = { kind: 'answer', title: '为什么', steps: [{ say: '因为差得越来越少。' }] }

/** 第一节讲到一半，导师在提前备下一段。 */
async function preparing(): Promise<Started & { ask: (text: string) => Promise<LectureView>; board: () => Promise<LectureView>; turn: (kind?: string) => void; does: (name: string, id: string, isError?: boolean) => void }> {
  const it = await planned()
  await it.post('/lesson', { lessonId: 'l1' })
  await it.use(it.a, 'whiteboard_teach', PART)
  const board = async () => (await it.call(`${LECTURE}/state?sessionId=${KEY}`)).body.view as unknown as LectureView
  await it.call(`${LECTURE}/cursor`, { sessionId: KEY, cursor: { segmentId: (await board()).segments[0]!.id, step: 0 } })
  it.event('a', 'turn/end', { reason: { kind: 'completed' } })
  for (const one of [it.a.steer, it.a.cancel, it.a.followup]) one.mockClear()
  it.a.status = 'running'
  return {
    ...it, board,
    ask: async (text) => (await it.call(`${LECTURE}/question`, { sessionId: KEY, text })).body.view as unknown as LectureView,
    turn: (kind = 'whiteboard-lecture') => { it.event('a', 'user/message', { source: { kind } }) },
    does: (name, id, isError = false) => { it.event('a', 'tool/call', { callId: id, name }); it.event('a', 'tool/result', { message: { toolCallId: id, isError } }) },
  }
}

describe('举手先回答', () => {
  it('导师正提前备课：先放下手头的，排着的别的话都留着；状态里写明先回答哪一句，答完才说接着备课', async () => {
    const it = await preparing()
    it.turn()
    const view = await it.ask('为什么会越来越近？')
    expect(it.a.cancel).toHaveBeenCalledExactlyOnceWith({ kind: 'user' }, { keepInbox: true })
    expect(it.a.steer).toHaveBeenCalledOnce()
    expect(it.a.cancel.mock.invocationCallOrder[0]!).toBeLessThan(it.a.steer.mock.invocationCallOrder[0]!)
    expect(view.lecture).toMatchObject({ raised: true, question: '为什么会越来越近？' })
    // 停下的那一轮收了尾，新的一轮开始，导师看到的下一步是先回答
    it.event('a', 'turn/end', { reason: { kind: 'aborted' } })
    expect((await it.sees(it.a)).text).toMatch(/Next: The learner raised a hand and asked "为什么会越来越近？"/)
    await it.use(it.a, 'whiteboard_teach', REPLY)
    expect((await it.board()).lecture.raised).toBeUndefined()
    expect((await it.sees(it.a)).text).not.toContain('raised a hand')
  })

  it('手上正在回答他的，不打断：两件都做完', async () => {
    const it = await preparing()
    it.turn()
    await it.ask('第一个问题')
    it.event('a', 'turn/end', { reason: { kind: 'aborted' } })
    it.turn()
    await it.ask('第二个问题')
    expect(it.a.cancel).toHaveBeenCalledOnce()
    expect(it.a.steer).toHaveBeenCalledTimes(2)
    // 退回重写的不算做完
    it.does('whiteboard_teach', 'c1', true)
    await it.ask('第三个问题')
    expect(it.a.cancel).toHaveBeenCalledOnce()
    for (const id of ['c2', 'c3', 'c4']) it.does('whiteboard_teach', id)
    // 都答完了，接着提前备课，这时再举手又能马上停下来
    await it.ask('第四个问题')
    expect(it.a.cancel).toHaveBeenCalledTimes(2)
  })

  it('出卷、交另一节课的板书、另一会话同编号的成功，均不能解除对这次答疑的保护', async () => {
    const it = await preparing()
    it.turn()
    await it.ask('八从哪里来？')
    it.event('a', 'turn/end', { reason: { kind: 'aborted' } })
    it.turn()
    it.does('course_quiz', 'q1')
    it.event('a', 'tool/call', { name: 'whiteboard_teach', callId: 'c1', arguments: JSON.stringify({ kind: 'answer', lesson: 'l2' }) })
    it.event('a', 'tool/result', { message: { toolCallId: 'c1' } })
    it.event('a', 'tool/call', { name: 'whiteboard_teach', callId: 'c2', arguments: JSON.stringify({ kind: 'answer' }) })
    it.event('b', 'tool/result', { message: { toolCallId: 'c2' } })
    await it.ask('换成二进制呢？')
    expect(it.a.cancel).toHaveBeenCalledOnce()
  })

  it('真实工具给 q2 回答，q1 的原话留下；最后明确合答 q1 与 q3', async () => {
    const it = await preparing()
    await it.ask('八从哪里来？')
    await it.ask('怎么换成二进制？')
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, replyTo: ['q2'] })
    expect((await it.board()).segments.at(-1)).toMatchObject({ replyTo: ['q2'], question: '怎么换成二进制？' })
    expect((await it.board()).lecture.question).toBe('八从哪里来？')
    await it.ask('1 B 是几个 bit？')
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, replyTo: ['q1', 'q3'] })
    expect((await it.board()).segments.at(-1)?.answeredHands?.map(h => h.question)).toEqual(['八从哪里来？', '1 B 是几个 bit？'])
    expect((await it.board()).lecture.raised).toBeUndefined()
  })

  it('翻书、找图只是路上的一步，不算做完', async () => {
    const it = await preparing()
    it.turn()
    await it.ask('第一个问题')
    it.event('a', 'turn/end', { reason: { kind: 'aborted' } })
    it.turn()
    it.does('whiteboard_look', 'c1')
    await it.ask('第二个问题')
    expect(it.a.cancel).toHaveBeenCalledOnce()
  })

  it('他在同一个对话里聊别的，不去停它；导师闲着就直接开始', async () => {
    const it = await preparing()
    it.turn('user')
    await it.ask('为什么？')
    expect([it.a.cancel.mock.calls.length, it.a.steer.mock.calls.length]).toEqual([0, 1])
    const idle = await preparing()
    idle.a.status = 'idle'
    await idle.ask('为什么？')
    expect([idle.a.cancel.mock.calls.length, idle.a.steer.mock.calls.length]).toEqual([0, 1])
  })

  it('导师正提前备这一节，他就点开了：不打断，也不重叫，等着的就是这一段', async () => {
    const it = await planned()
    it.a.status = 'running'
    it.event('a', 'user/message', { source: { kind: 'whiteboard-lecture' } })
    for (const one of [it.a.steer, it.a.cancel, it.a.followup]) one.mockClear()
    await it.post('/lesson', { lessonId: 'l1' })
    expect([it.a.cancel.mock.calls.length, it.a.steer.mock.calls.length, it.a.followup.mock.calls.length]).toEqual([0, 0, 0])
  })

  it('请导师提前备下一段不是急事，不打断任何东西', async () => {
    const it = await preparing()
    it.turn()
    await it.call(`${LECTURE}/continue`, { sessionId: KEY })
    expect(it.a.cancel).not.toHaveBeenCalled()
  })

  it.each([false, true])('切到第二节后，迟到的答疑不会落在新课（已播 %s）', async (played) => {
    const it = await preparing()
    await it.ask('每个字节为什么要乘 8？')
    it.a.status = 'idle'
    await it.post('/lesson', { lessonId: 'l2' })
    if (played) await heard(it, 'l2')
    const next = async () => (await it.call(`${LECTURE}/state?sessionId=${lessonKey('a', 'l2')}`)).body.view
    const before = await next()
    await expect(it.use(it.a, 'whiteboard_teach', REPLY)).rejects.toThrow(/lesson.*l1/)
    expect(await next()).toEqual(before)
    expect((await it.board()).lecture.raised).toBe(true)
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, lesson: 'l1' })
    expect((await it.board()).segments.at(-1)?.question).toBe('每个字节为什么要乘 8？')
  })

  it('导师正提前备下一节，他在这一节举手：没写是哪一节的回答，落在正开着的这一节', async () => {
    const it = await planned()
    await heard(it, 'l1')
    const test = quiz('l1')
    test.questions.push({ question: '3 + 3 = ?', options: ['6', '8'], answer: '6', why: '每组有 3 个，共两组' })
    await it.use(it.a, 'course_quiz', test)
    for (const index of [0, 1, 2]) expect((await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: 0 })).status).toBe(200)
    expect((await it.sees(it.a)).text).toContain('Lesson to prepare ahead: l2')
    const next = async () => (await it.call(`${LECTURE}/state?sessionId=${lessonKey('a', 'l2')}`)).body.view
    expect(await next()).toMatchObject({ lecture: { early: true }, segments: [] })
    await it.call(`${LECTURE}/question`, { sessionId: KEY, text: '为什么会越来越近？' })
    await it.use(it.a, 'whiteboard_teach', REPLY)
    const { segments } = (await it.call(`${LECTURE}/state?sessionId=${KEY}`)).body.view as unknown as LectureView
    expect(segments.at(-1)).toMatchObject({ kind: 'answer', title: '为什么' })
    expect(await next()).toMatchObject({ lecture: { early: true }, segments: [] })
  })
})

describe('先给准话，剩下的随后送到', () => {
  it('说好还有下半截：排在备课前面，催的是接着讲，不是从头再答；送到就不催了', async () => {
    const it = await preparing()
    await it.ask('为什么会越来越近？')
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, more: true })
    const { segments } = await it.board()
    expect(segments.at(-1)).toMatchObject({ kind: 'answer', more: true })
    expect((await it.sees(it.a)).text).toMatch(/Next: You said more was coming after/)
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, title: '举个例子' })
    expect((await it.sees(it.a)).text).not.toContain('You said more was coming')
  })
  it.each(['prep', 'promise', 'already'])('只接回这次举手打断的备课或尚未兑现的续答 %s', async mode => {
    const it = await preparing()
    it.turn()
    await it.ask('为什么？')
    it.event('a', 'turn/end', { reason: { kind: 'aborted' } })
    it.turn()
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, more: mode !== 'prep' })
    if (mode === 'already') {
      await it.use(it.a, 'whiteboard_teach', REPLY)
      await it.use(it.a, 'whiteboard_teach', { ...TEACH, title: '接着算', steps: [{ say: '试一试。', do: { type: 'write', id: 'n2', text: '这段已经有了' } }, { say: '到这里。' }] })
    }
    it.a.status = 'idle'
    it.a.steer.mockClear()
    it.event('a', 'turn/end', { reason: { kind: 'completed' } })
    await it.board()
    if (mode === 'already') expect(it.a.steer).not.toHaveBeenCalled()
    else {
      expect(it.a.steer).toHaveBeenCalledOnce()
      expect(JSON.stringify(it.a.steer.mock.calls[0])).toContain(mode === 'prep' ? '下一段' : '接着说')
      it.event('a', 'turn/end', { reason: { kind: 'completed' } })
      await it.board()
      expect(it.a.steer).toHaveBeenCalledOnce()
    }
  })

  it('下半截还没来他又举了手：先答新问的', async () => {
    const it = await preparing()
    await it.ask('为什么会越来越近？')
    await it.use(it.a, 'whiteboard_teach', { ...REPLY, more: true })
    await it.ask('那会到 0 吗？')
    expect((await it.sees(it.a)).text).toMatch(/Next: The learner raised a hand and asked "那会到 0 吗？"/)
  })
})

describe('小测等他把最后那道题写完', () => {
  const END = { ...TEACH, steps: [{ say: '看这里', do: { type: 'write', id: 'n', text: '越来越近' } }, { say: '换你讲。', do: { type: 'ask', question: '用自己的话说说极限是什么？' } }] }
  async function atTheEnd() {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', END)
    const segmentId = ((await it.call(`${LECTURE}/state?sessionId=${KEY}`)).body.view as unknown as LectureView).segments[0]!.id
    await it.call(`${LECTURE}/cursor`, { sessionId: KEY, cursor: { segmentId, step: 1 } })
    return { ...it, reply: (text: string | null) => it.call(`${LECTURE}/reply`, { sessionId: KEY, segmentId, text }), next: async () => /Next: .*/.exec((await it.sees(it.a)).text.slice(-6000))?.[0] ?? '' }
  }
  it('还没写就不出题；写了，先回应再出题', async () => {
    const it = await atTheEnd()
    expect((await it.sees(it.a)).text).toContain('make the quiz after that')
    await it.reply('越来越靠近一个数')
    expect((await it.sees(it.a)).text).not.toContain('make the quiz after that')
    await it.use(it.a, 'whiteboard_teach', REPLY)
    expect((await it.sees(it.a)).text).toContain('course_quiz')
  })
  it.each(['idle', 'lag', 'submitted', 'switch'])('忙时跳过末题，轮末校验并只补一次小测 %s', async mode => {
    const it = await atTheEnd()
    it.a.status = 'running'
    it.a.steer.mockClear()
    it.event('a', 'user/message', { source: { kind: 'whiteboard-lecture' } })
    await it.reply(null)
    const requests = () => it.a.steer.mock.calls.filter(one => JSON.stringify(one).includes('小测'))
    expect(requests()).toHaveLength(0)
    if (mode === 'submitted') await it.use(it.a, 'course_quiz', quiz('l1'))
    if (mode === 'switch') await it.post('/lesson', { lessonId: 'l2' })
    if (mode !== 'lag') it.a.status = 'idle'
    it.event('a', 'turn/end', { reason: { kind: 'completed' } })
    const wanted = mode === 'submitted' || mode === 'switch' ? 0 : 1
    if (mode === 'idle') expect(requests()).toHaveLength(1)
    it.a.status = 'idle'
    await it.call(`${LECTURE}/state?sessionId=${KEY}`)
    it.event('a', 'turn/end', { reason: { kind: 'completed' } })
    await it.call(`${LECTURE}/state?sessionId=${KEY}`)
    expect(requests()).toHaveLength(wanted)
  })

  it('跳过了没有回应可等：直接请导师出题，只叫一次', async () => {
    const it = await atTheEnd()
    it.a.steer.mockClear()
    await it.reply(null)
    expect(it.a.steer.mock.calls.map((one) => JSON.stringify(one)).filter((one) => one.includes('小测'))).toHaveLength(1)
  })
})
