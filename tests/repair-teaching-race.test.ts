/** U09　图片和书页查完时，原来那次举手可能已经有了答复。 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import { afterEach, describe, expect, it } from 'vitest'
import { openLectureStore } from '../src/host/lecture/store.js'
import type { Pictures } from '../src/host/lecture/pictures.js'
import { createTeachTool } from '../src/host/lecture/tools.js'
import type { TeachRoute } from '../src/host/lecture/tools.js'

const cleanup: (() => Promise<void>)[] = []
afterEach(async () => { while (cleanup.length) await cleanup.pop()!() })

async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'grind-teaching-'))
  const ctx = new Context()
  cleanup.push(async () => { await ctx.fiber.dispose(); await rm(root, { recursive: true, force: true }) })
  await ctx.plugin(Storage)
  await ctx.plugin(storageJson, { root })
  await ctx.plugin(storageDomain, { backend: 'json' })
  const store = await openLectureStore(ctx.storageDomain)
  ctx.effect(() => () => store.close())
  const key = 'a'
  await store.start({ sessionId: key, topic: '传输', locale: 'zh' })
  const part = (kind: 'lesson' | 'answer', title: string) => ({ kind, title, steps: [{ say: title }], last: false, replan: undefined })
  await store.addSegment(key, part('lesson', '先分清发完和收到。'))
  await store.setCursor(key, { segmentId: 's1', step: 0 })
  const hand = async (text: string) => store.setAsked(key, undefined, text)
  const old = '什么时候发完？'
  const fresh = '什么时候收到？'
  const wait = async (where: string, change: () => Promise<unknown>) => {
    const route: TeachRoute = {
      has: () => true, keyOf: () => key, hint: () => '',
      pages: async () => { if (where === 'pages') await change(); return undefined },
      named: async (_, steps) => { if (where === 'named') await change(); return [...steps] },
    }
    const pictures = { keep: async () => { if (where === 'pictures') await change(); return new Map() } } as unknown as Pictures
    const tool = createTeachTool(store, () => true, route, pictures)
    return tool.execute({ kind: 'answer', title: '发送时延', steps: [{ say: '最后一比特送入线路时发完。' }] } as never, { agent: { id: key } } as never)
  }
  const answered = () => store.addSegment(key, part('answer', '第一问已经答过。'))
  return { store, hand, old, fresh, wait, answered, view: () => store.need(key) }
}

describe('01-023、024　异步等待不换答疑对象', () => {
  it.each(['pictures', 'pages', 'named'])('%s 等待期间第一问已答，只剩新问题', async where => {
    const { hand, wait, old, fresh, answered, view } = await setup()
    await hand(old)
    await expect(wait(where, async () => { await answered(); await hand(fresh) })).rejects.toThrow(/pending|replyTo/)
    expect(view().segments).toHaveLength(2)
    expect(view().lecture).toMatchObject({ raised: true, question: fresh })
  })
  it('新到的举手不能被先前无对象的解释清掉', async () => {
    const { wait, hand, fresh, view } = await setup()
    await expect(wait('pages', () => hand(fresh))).rejects.toThrow(/pending|replyTo/)
    expect(view().lecture).toMatchObject({ raised: true, question: fresh })
  })
  it('同一个问题，查书页时调整语速仍可接收', async () => {
    const { store, wait, hand, old, view } = await setup()
    await hand(old)
    await expect(wait('pages', () => store.setCursor('a', { segmentId: 's1', step: 0 }, 1.2))).resolves.toMatchObject({ ok: true })
    expect(view().segments.at(-1)?.question).toBe(old)
    expect(view().lecture.raised).toBeFalsy()
  })
})

it('准备完成到入队的间隙，旧回答不能被换绑给刚到的另一问', async () => {
  const { store, hand, old, fresh, answered, wait, view } = await setup()
  await hand(old)
  const add = store.addSegment.bind(store)
  store.addSegment = async (...args) => {
    store.addSegment = add
    await answered()
    await hand(fresh)
    return add(...args)
  }
  await expect(wait('none', hand.bind(null, fresh))).rejects.toThrow(/pending|replyTo/)
  expect(view().lecture.question).toBe(fresh)
  expect(view().segments).toHaveLength(2)
})
