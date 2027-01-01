/** 讲课记录的存储：课多了以后读得快，改过的马上读得到。用真的 JSON 存储。 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import type { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { openLectureStore } from '../../src/host/lecture/store.js'
import type { Step } from '../../src/model/lecture/types.js'

const dirs: string[] = []
const contexts: Context[] = []
afterEach(async () => {
  while (contexts.length) await contexts.pop()!.fiber.dispose()
  while (dirs.length) await rm(dirs.pop()!, { recursive: true, force: true })
})

/** `scans`：到现在为止，把所有课的段从头翻了几遍。 */
async function open(dir?: string) {
  const root = dir ?? await mkdtemp(join(tmpdir(), 'wblecture-store-'))
  if (!dir) dirs.push(root)
  const ctx = new Context()
  contexts.push(ctx)
  await ctx.plugin(Storage)
  await ctx.plugin(storageJson, { root })
  await ctx.plugin(storageDomain, { backend: 'json' })
  let scans = (): number => 0
  const facility = { open: async (spec: never) => {
    const domain = await ctx.storageDomain.open(spec) as unknown as { table(name: string): { entries(): Iterable<unknown> } }
    const entries = vi.spyOn(domain.table('segments'), 'entries')
    scans = () => entries.mock.calls.length
    return domain
  } } as unknown as DomainFacility
  const store = await openLectureStore(facility)
  const stop = async (): Promise<void> => { await store.close(); contexts.splice(contexts.indexOf(ctx), 1); await ctx.fiber.dispose() }
  const teach = (id: string, title: string, steps: Step[] = [{ say: '看这里' }, { say: '就这样' }], last = false) =>
    store.addSegment(id, { kind: 'lesson', title, steps, last, replan: undefined })
  return { root, store, scans: () => scans(), stop, teach }
}

describe('讲课记录的存储', () => {
  it('一次看很多节课，所有的段只翻一遍，不是每节课都翻一遍', async () => {
    const { store, scans, teach } = await open()
    const ids = Array.from({ length: 12 }, (_, i) => `a--l${i + 1}`)
    for (const sessionId of ids) { await store.start({ sessionId, topic: sessionId, locale: 'zh' }); await teach(sessionId, '一'); await teach(sessionId, '二') }
    const before = scans()
    expect(ids.map((id) => store.view(id)!.segments.map(({ title }) => title))).toEqual(ids.map(() => ['一', '二']))
    expect(scans() - before).toBeLessThanOrEqual(1)
  })

  it('最后一问他用自己的话答了，导师在回答里收尾：这节课算讲完，课后笔记留得下', async () => {
    const { store, teach } = await open()
    const open_: Step = { say: '你来说', do: { type: 'ask', question: '为什么？' } }
    const sheet = { words: [], learned: ['合力为零'] } as never
    const answer = (id: string, more = false) => store.addSegment(id, { kind: 'answer', title: '你说得对', steps: [{ say: '对。' }], last: true, more, sheet, replan: undefined })
    const ended = (id: string) => store.view(id)!.segments.filter(({ last }) => last).map(({ id: one, kind, sheet: kept }) => [one, kind, kept !== undefined])
    for (const id of ['a--l1', 'b--l1', 'c--l1']) { await store.start({ sessionId: id, topic: '力', locale: 'zh' }); await teach(id, '问', [open_]) }
    await store.setReply('a--l1', 's1', '因为匀速')
    await answer('a--l1')
    expect(ended('a--l1')).toEqual([['s1', 'lesson', true]])
    // 后面还备着一段没讲，或者这份回答还没写完：都不算讲完
    await teach('b--l1', '后面还有')
    await store.setReply('b--l1', 's1', '因为匀速')
    await answer('b--l1')
    await store.setReply('c--l1', 's1', '因为匀速')
    await answer('c--l1', true)
    expect([ended('b--l1'), ended('c--l1')]).toEqual([[], []])
  })

  it('加一段、答一题、听完、换对话、删掉：每改一次马上读得到，和重启以后从文件里读出来的一样', async () => {
    const first = await open()
    const { store, teach } = first
    const ask: Step = { say: '你来猜', do: { type: 'ask', question: '哪个大？', options: ['甲', '乙'], replies: ['对，是甲。', '不对，是甲。'] } }
    for (const sessionId of ['a--l1', 'b--l1']) await store.start({ sessionId, topic: '极限', locale: 'zh' })
    expect(store.view('a--l1')!.segments).toEqual([])
    await teach('a--l1', '先猜', [ask])
    expect(store.view('a--l1')!.segments.map(({ id }) => id)).toEqual(['s1'])
    expect((await store.setReply('a--l1', 's1', '甲')).view.segments.map(({ id, reply }) => [id, reply])).toEqual([['s1', '甲'], ['s2', undefined]])
    await store.addSegment('a--l1', { kind: 'answer', title: '补一句', steps: [{ say: '再说一遍' }], last: false, replan: undefined })
    expect((await store.setCursor('a--l1', { segmentId: 's3', step: 0 })).segments.at(-1)).toMatchObject({ id: 's3', heard: true })
    await store.carry('a', 'c')
    expect(store.view('c--l1')!.segments).toHaveLength(3)
    await store.erase('a')
    expect(store.view('a--l1')).toBeUndefined()
    const now = ['b--l1', 'c--l1'].map((id) => store.view(id))
    await first.stop()
    const again = await open(first.root)
    expect(JSON.parse(JSON.stringify(now))).toEqual(['b--l1', 'c--l1'].map((id) => again.store.view(id)))
  })

  it('追问的打开和作答落在原题上，重开存储仍在；写坏答案不改变状态', async () => {
    const first = await open()
    const { store } = first
    const ask = {
      type: 'ask' as const, question: '绿色叶状体长出的孢蒴是哪一代？', options: ['配子体', '孢子体'], answer: '孢子体',
      replies: ['配子体才是叶状体。', '对，是孢子体。', '是孢子体。'],
      fixes: [{ for: '配子体', say: '能独立生活的是配子体，长出孢蒴的是孢子体。', follow: { question: '能独立光合的是哪代？', options: ['孢子体', '配子体'], answer: '配子体', replies: ['反了。', '对，是配子体。', '是配子体。'] } }],
    }
    await store.start({ sessionId: 'x--l1', topic: '生物', locale: 'zh' })
    await store.addSegment('x--l1', { kind: 'lesson', title: '世代', steps: [{ say: '选一选。', do: ask }], last: false, replan: undefined })
    const replied = await store.setReply('x--l1', 's1', '配子体')
    expect(replied.owed).toBe(false)
    expect(replied.view.segments.find(({ id }) => id === 's2')!.steps[0]!.say).toContain('能独立生活的是配子体')
    expect(replied.view.segments.find(({ id }) => id === 's2')!.steps[0]!.say).not.toContain('配子体才是叶状体')
    const opened = await store.setFollowup('x--l1', 's1', { act: 'open' })
    expect(opened.segments.find(({ id }) => id === 's1')!.followup).toMatchObject({ for: '配子体' })
    await expect(store.setFollowup('x--l1', 's1', { act: 'answer', reply: '不存在' })).rejects.toThrow()
    expect(store.view('x--l1')!.segments.find(({ id }) => id === 's1')!.followup?.repliedAt).toBeUndefined()
    const answered = await store.setFollowup('x--l1', 's1', { act: 'answer', reply: '配子体' })
    expect(answered.segments.find(({ id }) => id === 's1')!.followup).toMatchObject({ for: '配子体', reply: '配子体' })
    expect((await store.setFollowup('x--l1', 's1', { act: 'answer', reply: '配子体' })).segments.find(({ id }) => id === 's1')!.followup?.reply).toBe('配子体')
    const saved = JSON.parse(JSON.stringify(store.view('x--l1')))
    await first.stop()
    const again = await open(first.root)
    expect(JSON.parse(JSON.stringify(again.store.view('x--l1')))).toEqual(saved)
  })
})
