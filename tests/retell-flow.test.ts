/** 换你来讲，走真的接口和工具：学习者讲的话原样留着，导师听完才标，没讲清的进「停下来的地方」和小抄。 */
import { describe, expect, it } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { sharedOf } from '../src/host/lecture/share.js'
import { TELL_LENGTH, TELL_LINES } from '../src/model/lecture/retell.js'
import { lessonKey } from '../src/model/course/types.js'
import type { CourseView } from '../src/model/course/types.js'
import type { LectureView, Retell, ToldLine } from '../src/model/lecture/types.js'
import { planned, quiz } from './course-flow.js'
import type { Started } from './course-flow.js'

const PLOT = { type: 'plot', id: 'tea', fn: '20 + 70 * e^(-0.09 * x)', xMin: 0, xMax: 40, label: '茶的温度' }
const TEACH = { kind: 'lesson', title: '热茶', covers: [1], last: true, steps: [{ say: '桌上有一杯茶。', do: { type: 'write', id: 'cup', text: '茶 90 度，屋里 20 度' } }, { say: '一开始掉得最猛。', do: PLOT }, { say: '讲完了。' }] }
const END = { at: 's1:1', spots: ['x0:37.000:40.000'], words: '曲线上，横轴从 37 到 40 的一段' }
const LINES: ToldLine[] = [{ text: '一开始凉得快，后来慢，最后变成 0 度。', circled: END }, { text: '这叫指数衰减' }]
const HEARD = {
  marks: [
    { line: 1, quote: '一开始凉得快，后来慢', heard: 'right' },
    { line: 1, quote: '最后变成 0 度', heard: 'wrong', note: '停在 20 度，不是 0，因为屋里就是 20 度。', show: { target: 'tea', x: 38 } },
    { line: 2, heard: 'right' },
  ],
  missed: [{ what: '一开始是几度', note: '刚倒出来是 90 度。', show: { target: 'cup', snippet: '90 度' } }],
  hard: ['指数衰减'], why: '为什么会停下来？', say: '前面听懂了，最后那里我糊涂了。',
}

const board = async (it: Started, path: string, body: Record<string, unknown>) => {
  const { status, body: reply } = await it.call(`${LECTURE_PREFIX}${path}`, { sessionId: lessonKey('a', 'l1'), ...body })
  return { status, view: reply.view as unknown as LectureView }
}
const course = async (it: Started): Promise<CourseView> => (await it.post('/nudge')).view
const offered = async (it: Started): Promise<boolean> => (await it.sees(it.a)).names.includes('whiteboard_listen')
const last = (view: LectureView): Retell => view.lecture.retells!.at(-1)!

async function finished(): Promise<Started> {
  const it = await planned()
  await it.post('/lesson', { lessonId: 'l1' })
  await it.use(it.a, 'whiteboard_teach', TEACH)
  await board(it, '/cursor', { cursor: { segmentId: 's1', step: 2 } })
  return it
}

describe('讲给导师听', () => {
  it('讲的话原样进对话、编上号；导师这时才有听讲的工具，听完就收走', async () => {
    const it = await finished()
    expect(await offered(it)).toBe(false)
    await expect(it.use(it.a, 'whiteboard_listen', HEARD)).rejects.toThrow('not offered')

    const { view } = await board(it, '/retell', { lines: LINES })
    expect(last(view)).toMatchObject({ no: 1, lines: LINES })
    expect(it.asked().at(-1)).toContain('换我来讲一遍。你就当没学过，听听哪里不对：\\n1. （指着曲线上，横轴从 37 到 40 的一段）一开始凉得快，后来慢，最后变成 0 度。\\n2. 这叫指数衰减')
    const { text } = await it.sees(it.a)
    expect(text).toContain('Call whiteboard_listen now, exactly once')
    expect(text).toContain('1) "一开始凉得快，后来慢，最后变成 0 度。", pointing at')
    expect(await offered(it)).toBe(true)

    expect(await it.use(it.a, 'whiteboard_listen', HEARD)).toMatchObject({ ok: true, round: 1, right: 2, left: 2 })
    expect(await offered(it)).toBe(false)
    expect(last((await board(it, '/cursor', { cursor: { segmentId: 's1', step: 2 } })).view).back).toEqual({
      marks: [
        { line: 1, quote: '一开始凉得快，后来慢', heard: 'right' },
        { line: 1, quote: '最后变成 0 度', heard: 'wrong', note: '停在 20 度，不是 0，因为屋里就是 20 度。', shown: { at: 's1:1', spots: ['x0:36.200:39.800'], words: '曲线上，横轴 38 附近' } },
        { line: 2, heard: 'right' },
      ],
      missed: [{ what: '一开始是几度', note: '刚倒出来是 90 度。', shown: { at: 's1:0', spots: ['u2-5'], words: '「90 度」' } }],
      hard: ['指数衰减'], why: '为什么会停下来？', say: '前面听懂了，最后那里我糊涂了。',
    })
  })

  it('还没开讲不能讲；空话、太长的、太多句的不收；指着板上没有的东西，只丢掉指的那一处', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    expect((await board(it, '/retell', { lines: LINES })).status).not.toBe(200)
    await it.use(it.a, 'whiteboard_teach', TEACH)
    await board(it, '/cursor', { cursor: { segmentId: 's1', step: 2 } })
    for (const lines of [[], [{ text: '  ' }], [{ text: '长'.repeat(TELL_LENGTH + 1) }], Array.from({ length: TELL_LINES + 1 }, () => ({ text: '好' }))]) expect((await board(it, '/retell', { lines })).status).toBe(400)
    const { view } = await board(it, '/retell', { lines: [{ text: '看这里', circled: { ...END, at: 's9:0' } }] })
    expect(last(view).lines).toEqual([{ text: '看这里' }])
  })

  it('开口说的：导师知道字是自动转的，听错的字不算讲错；打字的不提', async () => {
    const it = await finished()
    const { view } = await board(it, '/retell', { lines: [{ ...LINES[0], spoken: true }, LINES[1]] })
    expect(last(view).lines).toEqual([{ ...LINES[0], spoken: true }, LINES[1]])
    expect(it.asked().at(-1)).toContain('（我是开口说的，字是自动转出来的，有的字可能听错了。）\\n1. （指着')
    expect((await it.sees(it.a)).text).toContain('misheard, not wrong: judge what they meant')
    await it.use(it.a, 'whiteboard_listen', HEARD)
    await board(it, '/retell', { lines: LINES })
    expect(it.asked().at(-1)).not.toContain('我是开口说的')
    expect((await it.sees(it.a)).text).not.toContain('misheard, not wrong')
  })

  it('导师漏标、抄错字、指错地方，都说清楚哪里不对；第三次收下对得上的', async () => {
    const it = await finished()
    await board(it, '/retell', { lines: LINES })
    const bad = { ...HEARD, marks: [{ line: 1, quote: '最后变成零度', heard: 'wrong', note: '停在 20 度。', show: { target: 'tea', x: 90 } }, { line: 2, heard: 'right' }], missed: undefined, hard: ['热力学'] }
    const tell = it.use(it.a, 'whiteboard_listen', bad).then(() => '', String)
    for (const problem of ['"最后变成零度" is not in line 1', 'line 1 has no mark', '"热力学" in "hard" is not in the learner\'s own lines']) expect(await tell).toContain(problem)
    await expect(it.use(it.a, 'whiteboard_listen', bad)).rejects.toThrow('nothing was shown')
    expect(await it.use(it.a, 'whiteboard_listen', bad)).toMatchObject({ ok: true, right: 1, left: 1, unreviewed: [1] })
    const { view } = await board(it, '/cursor', { cursor: { segmentId: 's1', step: 2 } })
    expect(last(view).back).toMatchObject({ marks: [{ line: 2, heard: 'right' }], missed: [], hard: [] })
  })

  it('没听完又交一次，换成新的这份；听完再讲，算下一遍，导师看得到上一遍差在哪', async () => {
    const it = await finished()
    await board(it, '/retell', { lines: [{ text: '先随便说说' }] })
    expect((await board(it, '/retell', { lines: LINES })).view.lecture.retells).toHaveLength(1)
    await it.use(it.a, 'whiteboard_listen', HEARD)
    const { view } = await board(it, '/retell', { lines: [{ text: '最后和屋里一样热' }] })
    expect(view.lecture.retells!.map(({ no, back }) => [no, back !== undefined])).toEqual([[1, true], [2, false]])
    expect(it.asked().at(-1)).toContain('我换更简单的话再讲一遍')
    const { text } = await it.sees(it.a)
    for (const line of ['round 2', '"最后变成 0 度" (停在 20 度，不是 0，因为屋里就是 20 度。)', 'Words they were asked to do without: "指数衰减"']) expect(text).toContain(line)
  })
})

describe('没讲清的地方留着', () => {
  it('进「停下来的地方」，能考；这一遍讲清了，就从清单上去掉', async () => {
    const it = await finished()
    await board(it, '/retell', { lines: LINES })
    await it.use(it.a, 'whiteboard_listen', HEARD)
    expect((await course(it)).lessons[0]!.pauses).toMatchObject([
      { kind: 'left', at: 's1:0', what: '一开始是几度', said: '刚倒出来是 90 度。' },
      { kind: 'told', at: 's1:1', what: '最后变成 0 度', said: '停在 20 度，不是 0，因为屋里就是 20 度。' },
    ])
    await it.use(it.a, 'course_quiz', quiz('l1'))
    await it.post('/check', { lessonId: 'l1' })
    for (const line of ['请只围着它们出题考我', '最后变成 0 度', '一开始是几度']) expect(it.asked().at(-1)).toContain(line)

    await board(it, '/retell', { lines: [{ text: '从 90 度凉下来，最后停在 20 度' }] })
    await it.use(it.a, 'whiteboard_listen', { marks: [{ line: 1, heard: 'right' }], say: '听懂了！' })
    expect((await course(it)).lessons[0]!.pauses).toEqual([])
  })

  it('小抄里有自己最近讲的那一遍，讲错的字划掉；导师没听完的不收；怎么讲都不算上完、不算分', async () => {
    const it = await finished()
    const before = (await course(it)).lessons[0]!
    await board(it, '/retell', { lines: LINES })
    const notes = async () => (await it.call(`${COURSE_PREFIX}/notes?sessionId=a`)).body as unknown as { notes: { own?: unknown }[]; markdown: string }
    expect((await notes()).notes[0]!.own).toBeUndefined()
    await it.use(it.a, 'whiteboard_listen', HEARD)
    expect((await notes()).markdown).toContain('**我自己是这么讲的**\n\n- 一开始凉得快，后来慢，~~最后变成 0 度~~。\n- 这叫指数衰减')
    // 存成文件发给别人的那一份，不带学习者自己讲的话
    const { view } = await board(it, '/cursor', { cursor: { segmentId: 's1', step: 2 } })
    const file = JSON.stringify(await sharedOf(view, { read: async () => undefined }))
    expect(file).toContain('屋里 20 度')
    for (const own of ['最后变成 0 度', '指数衰减', '我糊涂了']) expect(file).not.toContain(own)
    const { done, quiz: small } = (await course(it)).lessons[0]!
    expect([done, small]).toEqual([before.done, before.quiz])
  })
})
