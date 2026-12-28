import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import * as domain from '@deepseek-ai/dsh-storage-domain'
import * as json from '@deepseek-ai/dsh-storage-json'
import { expect, it, onTestFinished } from 'vitest'

import { pointTries } from '../../src/model/course/slips.js'
import { orderBeats } from '../../src/client/lecture/order.js'
import { restPhaseOf } from '../../src/client/lecture/playing.js'
import { openLectureStore } from '../../src/host/lecture/store.js'
import { nextHint, progressOf, promised } from '../../src/model/lecture/guide.js'
import { LectureSchema, SegmentSchema, TeachArgsSchema } from '../../src/model/lecture/schema.js'
import type { LectureView, Segment } from '../../src/model/lecture/types.js'

async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'grind-hands-'))
  const ctx = new Context()
  onTestFinished(async () => { await ctx.fiber.dispose(); await rm(root, { recursive: true, force: true }) })
  await ctx.plugin(Storage)
  await ctx.plugin(json, { root })
  await ctx.plugin(domain, { backend: 'json' })
  const store = await openLectureStore(ctx.storageDomain)
  ctx.effect(() => () => store.close())
  await store.start({ sessionId: 'a', topic: '进制', locale: 'zh' })
  const ask = async (option = false, last = false) => (await store.addSegment('a', {
    kind: 'lesson', title: '换算', last, replan: undefined, steps: [{ say: '轮到你。', do: option
      ? { type: 'ask', question: '2 B 是几 bit？', options: ['8', '16'], answer: '16', replies: ['要乘 2。', '8 × 2 = 16。', '看 2 个字节。'] }
      : { type: 'ask', question: '3 + 8 怎么算？' } }],
  })).segment.id
  const respond = (args: Partial<Segment> = {}) => store.addSegment('a', { kind: 'answer', title: '理由', replan: undefined, ...args, last: false, steps: [{ say: '拆开看。' }] })
  const view = () => store.need('a')
  return { ask, respond, store, view }
}
const phase = ({ segments }: LectureView) => {
  const beats = orderBeats(segments, new Map(), new Set())
  return restPhaseOf(beats, beats.length - 1, beats.length, segments)
}

it.each([true, false])('另一道题的即时反馈不顶替未回的文字答案，提前备好 %s', async ready => {
  const { ask, respond, store, view } = await setup()
  const id = await ask()
  const prepared = ready && await ask(true, true)
  await store.setReply('a', id, '3 + 8 = 11')
  const later = prepared || await ask(true, true)
  await store.setReply('a', later, '16')
  expect(view().segments.at(-1)?.instant).toBe(true)
  expect(progressOf(view()).owed?.id).toBe(id)
  await respond()
  expect(progressOf(view()).owed).toBeUndefined()
})
it('有两个自答时分开或明确合并，不能把错因错记给别人', async () => {
  const { ask, respond, store, view } = await setup()
  for (let n = 0; n < 4; n++) await store.setReply('a', await ask(), '11')
  await respond({ replyTo: ['s2'], missed: [1] })
  expect(progressOf(view()).owed?.id).toBe('s1')
  expect(view().segments[0]?.missed).toBeUndefined()
  expect(view().segments[1]?.missed).toEqual([1])
  await respond({ replyTo: ['s1', 's3'] })
  expect(progressOf(view()).owed?.id).toBe('s4')
  await expect(respond({ replyTo: ['s3'] })).rejects.toThrow(/replyTo/)
  await respond()
  expect(progressOf(view()).owed).toBeUndefined()
})
it.each([1, 2])('先答第 %i 问，原话、知识点、圈、剩余提问不串，存盘后仍能答', async n => {
  const { ask, respond, store, view } = await setup()
  await ask()
  const texts = ['8 从哪来？', '二进制怎么读？']
  for (const [i, q] of texts.entries()) await store.setAsked('a', { at: 's1:0', words: q, spots: ['u1-2'] }, q, i + 1)
  expect(nextHint(view())).toContain('q1')
  const replyTo = ['q' + n]
  expect(TeachArgsSchema.parse({ kind: 'answer', title: '答', steps: [{ say: '先看这里' }], replyTo })).toMatchObject({ replyTo })
  await expect(respond()).rejects.toThrow(/replyTo/)
  const { segment } = await respond({ replyTo })
  expect(SegmentSchema.parse(segment)).toMatchObject({ replyTo, question: texts[n - 1], covers: [n], circled: { words: texts[n - 1] } })
  expect(LectureSchema.parse(view().lecture)).toMatchObject({ raised: true, point: 3 - n, question: texts[2 - n] })
  expect((await respond()).segment.question).toBe(texts[2 - n])
  expect(view().lecture.raised).toBeUndefined()
})
it('专项补讲与再次举手各归原题，后续承诺不能被插话清掉', async () => {
  const { ask, respond, store, view } = await setup()
  await store.setReply('a', await ask(true), '8', 'l1:2')
  await store.setAsked('a', undefined, '先问另一个', 1)
  expect((await respond({ replyTo: ['q1'], more: true })).segment.mends).toBeUndefined()
  expect((await respond({ replyTo: ['s1'] })).segment.mends).toBe('l1:2')
  expect(promised(view())?.id).toBe('s2')
  await respond({ replyTo: ['s2'] })
  expect(promised(view())).toBeUndefined()
})
it('末题尚欠讲解时不结课。答完或跳过可以结课', async () => {
  const { ask, respond, store, view } = await setup()
  await store.setReply('a', await ask(false, true), '我拆成 3 + 7 + 1')
  expect(phase(view())).toBe('part-end')
  await respond({ more: true })
  expect(phase(view())).toBe('part-end')
  await respond()
  expect(phase(view())).toBe('done')
  const other = await setup()
  await other.store.setReply('a', await other.ask(false, true), null)
  expect(phase(other.view())).toBe('done')
})

it('跨课补讲没有本节 covers，听到末步后跳回主课仍记得是哪一课的补讲', async () => {
  const { ask, store, view } = await setup()
  const segmentId = await ask()
  await store.setCursor('a', { segmentId, step: 0 })
  await store.setAsked('a', undefined, '上一课的单位呢？', undefined, 'older')
  const { segment } = await store.addSegment('a', {
    kind: 'answer', last: false, replan: undefined, title: '字节',
    steps: [{ say: '每个字节有 8 位。' }, { say: '所以 2 个字节有 16 位。' }],
  })
  const back = () => store.setCursor('a', { segmentId, step: 0 })
  const heard = () => view().segments.find(s => s.id === segment.id)
  expect(heard()?.mends).toBe('older')
  expect(heard()?.covers).toBeUndefined()
  await store.setCursor('a', { segmentId: segment.id, step: 0 })
  await back()
  expect(heard()?.heard).toBeFalsy()
  await store.setCursor('a', { segmentId: segment.id, step: 1 })
  await back()
  expect(heard()).toMatchObject({ heard: true, mends: 'older' })
})

it('补讲的下半段不重复点号，听完跳回后续听状态仍然保留', async () => {
  const { store, respond, view } = await setup()
  const { segment: first } = await store.addSegment('a', {
    kind: 'lesson', title: '字节', covers: [1], replan: undefined, last: false,
    steps: [{ say: '先换算。', do: { type: 'ask', question: '2 B 是多少位？', options: ['8', '16'], answer: '16' } }],
  })
  const play = (s: Segment) => store.setCursor('a', { segmentId: s.id, step: 0 })
  const mark = () => pointTries([{ id: 'l1', kind: 'lesson', title: '字节', points: ['字节'], minutes: 5, day: 1, goal: '能换算' }], [], new Map([['l1', [view()]]])).get('l1:1')
  await play(first)
  await store.setReply('a', first.id, '8', 'l1:1')
  const front = await respond({ more: true })
  expect(front.segment.mends).toBe('l1:1')
  await play(front.segment)
  const tail = await respond({ replyTo: [front.segment.id] })
  expect(tail.segment.mends).toBeUndefined()
  expect(mark()?.mended).toBe(false)
  await play(tail.segment)
  expect(mark()?.mended).toBe(true)
  await play(first)
  expect(mark()).toMatchObject({ mended: true, since: 0 })
})
