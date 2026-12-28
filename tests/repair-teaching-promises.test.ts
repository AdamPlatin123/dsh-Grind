/** U19　收尾只退一次。验证实际出板和给导师的提示，不生成任何示范动作。 */
import { describe, expect, it } from 'vitest'
import { createTeachTool } from '../src/host/lecture/tools.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import { listeningMs } from '../src/model/lecture/guide.js'
import { CALM_MS } from '../src/model/lecture/seen.js'
import type { LectureView } from '../src/model/lecture/types.js'
import { planned, TEACH } from './course-flow.js'
import { PREPARED, prepared } from './lecture/lesson.js'

const sessionId = lessonKey('a', 'l1')
const promises = [{ what: '请求发完', with: 'roundtrip' }, { what: '两种时间的读数', with: 'table' }]
const table = { type: 'table', id: 't', rows: [['状态', '时间'], ['发完', '1.2 ms'], ['收齐', '11.2 ms']] }

async function opened(length: number) {
  const f = await planned()
  await f.post('/lesson', { lessonId: 'l1' })
  const send = (arg: unknown) => f.use(f.a, 'whiteboard_teach', arg)
  const board = async () => (await f.call(API_PREFIX + '/state?sessionId=' + sessionId)).body.view as unknown as LectureView
  // 无标点的 432 个汉字恰为 90 秒，保留真实语速估算，分三步以免超过单步上限。
  const say = '每个比特都得先送上线路才能向接收端传播'.repeat(10).slice(0, length)
  await send({ kind: 'lesson', lesson: 'l1', title: '在路上', covers: [1], card: { ...PREPARED.card, see: promises },
    steps: [{ say, do: { type: 'write', id: 'net', text: '先发送' } }, { say }, { say }] })
  const end = () => send({ ...TEACH, lesson: 'l1', title: '收尾', card: undefined, wonder: undefined })
  return { f, send, board, end }
}

it.each(['answer', 'lesson'] as const)('U09　路由先拿到课号与段落类型 %s', async kind => {
  const calls: unknown[][] = []
  const route = {
    has: () => true, hint: () => '',
    keyOf: (...args: unknown[]): string => { calls.push(args); throw new Error('route checked') },
  }
  const tool = createTeachTool({} as never, () => true, route)
  const args = prepared({ kind, lesson: 'l1', title: '两种时间的读数', steps: [{ say: '看表上发完和收齐的时刻。', do: table }] })
  await expect(tool.execute(args as never, { agent: { id: 'a' } } as never)).rejects.toThrow('route checked')
  expect(calls).toEqual([['a', 'l1', kind]])
})

describe('U19　01-032、034　讲课工具以实际余量决定提示方式', () => {
  it('刚够九十秒时一次说清所有缺项，原样重交可通过', async () => {
    const { board, end } = await opened(144)
    expect(listeningMs(await board())).toBe(CALM_MS)
    await expect(end()).rejects.toThrow(/请求发完.*roundtrip.*两种时间的读数.*table/s)
    expect((await board()).segments).toHaveLength(1)
    await expect(end()).resolves.toMatchObject({ part: 's2' })
  })
  it('差一点到九十秒时不退回，在 look 给全提示，无额外步骤', async () => {
    const { board, end } = await opened(143)
    expect(listeningMs(await board())).toBeLessThan(CALM_MS)
    const result = await end()
    expect(result.look).toMatch(/请求发完.*两种时间的读数/s)
    expect(result.look).not.toMatch(/next part/i)
    expect((await board()).segments.at(-1)!.steps).toEqual(TEACH.steps)
  })
  it('表格只出现在答疑里，答完收尾时只剩发完的演示', async () => {
    const { f, board, send, end } = await opened(143)
    const cursor = async (segmentId: string) => expect((await f.call(API_PREFIX + '/cursor', { sessionId, cursor: { segmentId, step: 0 } })).status).toBe(200)
    await cursor('s1')
    expect((await f.call(API_PREFIX + '/question', { sessionId, text: '两种时间的读数分别是多少？' })).status).toBe(200)
    await send({ kind: 'answer', lesson: 'l1', title: '两种时间的读数', steps: [{ say: '看表上发完和收齐的时刻。', do: table }] })
    await cursor('s2')
    await cursor('s1')
    expect(listeningMs(await board())).toBeLessThan(CALM_MS)
    const result = await end()
    expect(result.look).toMatch(/请求发完/)
    expect(result.look).not.toContain('两种时间的读数')
  })
})
