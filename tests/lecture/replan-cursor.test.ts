import { expect, it, vi } from 'vitest'

import { API_PREFIX } from '../../src/host/lecture/http.js'
import { Pictures } from '../../src/host/lecture/pictures.js'
import { lessonKey } from '../../src/model/course/types.js'
import type { LectureView } from '../../src/model/lecture/types.js'
import { planned, TEACH } from '../course-flow.js'

const sessionId = lessonKey('a', 'l1')
const open = async () => {
  const host = await planned()
  await host.post('/lesson', { lessonId: 'l1' })
  return {
    teach: (id: string, last: boolean, replan = false, ask = false) => host.use(host.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', last, replan, steps: [{ say: '第一个数。', do: { type: 'write', id, text: '1' } }, ask ? { say: '你来算下一个。', do: { type: 'ask', question: '下一个数是几？' } } : { say: '继续。' }] }),
    cursor: (segmentId: string, step = 1) => host.call(`${API_PREFIX}/cursor`, { sessionId, cursor: { segmentId, step } }),
    board: async () => (await host.call(`${API_PREFIX}/state?sessionId=${sessionId}`)).body.view as LectureView,
  }
}

it('重排等图片时学生已经开始听，不能再复用那段的板书编号', async () => {
  const { teach, cursor, board } = await open()
  await teach('n', true)
  // 真实的 /cursor 写入夹在工具读白板和写回之间，不靠定时器碰运气。
  const wait = vi.spyOn(Pictures.prototype, 'keep').mockImplementationOnce(async () => {
    const result = await cursor('s1', 0)
    expect(result.status).toBe(200)
    return new Map()
  })
  try {
    await expect(teach('n', true, true)).rejects.toThrow(/changed/)
    const { segments, lecture } = await board()
    expect(lecture.cursor?.segmentId).toBe('s1')
    expect(segments).toHaveLength(1)
    expect(segments[0]!.dropped).not.toBe(true)
  } finally { wait.mockRestore() }
})

it('重排先完成，晚到的旧段光标不能把作废段写回进度', async () => {
  const { teach, cursor, board } = await open()
  await teach('n', true)
  expect(await teach('n', true, true)).toMatchObject({ discarded: ['s1'] })
  const before = await board()
  expect((await cursor('s1')).status).toBe(409)
  expect(await board()).toEqual(before)
  expect((await cursor('s2')).status).toBe(200)
  expect((await board()).lecture.finishedAt).toBeDefined()
})

it.each([false, true])('退回第一段重听，已讲的第二段不能被替换（已经结课 %s）', async (finished) => {
  const { teach, cursor, board } = await open()
  await teach('a', false)
  await teach('b', finished)
  // 三段的课，收尾前得让学生自己动过手
  if (!finished) await teach('c', true, false, true)
  await cursor('s2')
  await cursor('s1', 0)
  const before = await board()
  expect(before.lecture.heardTo).toBe(2)
  expect(Boolean(before.lecture.finishedAt)).toBe(finished)
  await expect(teach('b', true, true)).rejects.toThrow(/already used/)
  expect(await board()).toEqual(before)
  if (!finished) expect(await teach('c', true, true, true)).toMatchObject({ discarded: ['s3'] })
})
