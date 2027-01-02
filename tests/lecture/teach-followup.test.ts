import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import * as domain from '@deepseek-ai/dsh-storage-domain'
import * as json from '@deepseek-ai/dsh-storage-json'
import { beforeAll, expect, it } from 'vitest'

import { foldBoard } from '../../src/client/lecture/fold.js'
import { boardHint, liveFacts } from '../../src/host/lecture/live-board.js'
import { resolveEdits } from '../../src/host/lecture/board-references.js'
import { openLectureStore, type LectureStore } from '../../src/host/lecture/store.js'
import { createTeachTool } from '../../src/host/lecture/tools.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { trialBase, trialEdit } from '../../src/model/lecture/chalk/trial.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import { playedParts, progressOf, stateSummary } from '../../src/model/lecture/guide.js'
import { handFrame } from '../../src/model/lecture/hand-frame.js'
import { orderBeats } from '../../src/model/lecture/order.js'
import { pending } from '../../src/model/lecture/pending.js'
import { stepKey, type Action, type LectureView, type Step } from '../../src/model/lecture/types.js'

const loop = (r: number): Chalk => ({ type: 'chalk', id: 'loop', domain: 'circuit', parts: [
  { kind: 'source', id: 'E', a: 'a', b: '0', value: 8.375 },
  { kind: 'resistor', id: 'R', a: 'a', b: '0', value: r },
] })
const edit = trialEdit(loop(16), loop(32))!
const title = '同一回路'
const line = (action: Action): Step => ({ say: '请看电阻两端。', do: action })
const board = (view: LectureView) => elementsOf(playedParts(view, progressOf(view).current), true).get('loop')
const hint = (view: LectureView) => boardHint(handFrame(view), { title })
const source = (view: LectureView) => trialBase(view.segments, view.lecture.cursor!, 'loop')

function checkCopy(view: LectureView, r: number) {
  const beats = orderBeats(view.segments, new Map(), new Set())
  const groups = foldBoard(beats, view.segments)
  const group = groups.find(g => g.segmentId === view.lecture.cursor?.segmentId)
  const item = group?.items.find(i => i.kind === 'chalk' && i.action.id === 'loop')
  if (item?.kind !== 'chalk') throw Error('回答没有接上原图')
  const drawn = item.moves.reduce((current, move) => {
    const next = revise(current, move.action)
    if (!next.ok) throw Error(next.issues.join())
    return next.scene
  }, item.action)
  expect(drawn.parts).toEqual(loop(r).parts)
  expect(board(view)).toEqual(drawn)
  expect(source(view)).toEqual(drawn)
}

let store: LectureStore
let session = 0
beforeAll(async () => {
  const root = await mkdtemp(join(tmpdir(), 'grind-followup-'))
  const ctx = new Context()
  await ctx.plugin(Storage)
  await ctx.plugin(json, { root })
  await ctx.plugin(domain, { backend: 'json' })
  store = await openLectureStore(ctx.storageDomain)
  ctx.effect(() => () => store.close())
  return async () => { await ctx.fiber.dispose(); await rm(root, { recursive: true, force: true }) }
})

async function setup(steps: Step[] = [line(loop(16))]) {
  const key = 'lesson-' + ++session
  await store.start({ sessionId: key, topic: title, locale: 'zh' })
  await store.addSegment(key, { kind: 'lesson', title, steps, last: false, replan: undefined })
  const play = (segmentId: string, step = 0) => store.setCursor(key, { segmentId, step })
  await play('s1', steps.length - 1)
  const question = '换了电阻以后呢？'
  const ask = () => store.setAsked(key, undefined, question, undefined, undefined, edit)
  const tool = createTeachTool(store, () => true)
  const answer = async (id: string, action: Action, more = false) => {
    await tool.execute({ kind: 'answer', title, steps: [line(action)], replyTo: [id], more } as never, { agent: { id: key } } as never)
    const segment = store.need(key).segments.at(-1)!
    if (segment.frame) await store.setAnchor(key, segment.id, stepKey(segment.frame.segmentId, segment.frame.step))
    return segment
  }
  return { store, key, play, ask, answer, view: () => store.need(key) }
}

it('答疑第一步聚焦同一电阻也保留学生改过的阻值，讲完回到原课', async () => {
  const { ask, answer, play } = await setup()
  expect(stateSummary(handFrame(await ask()))).toContain('Changed copy of #loop')
  const own = await answer('q1', { type: 'revise', target: 'loop', focus: ['R'] })
  const shown = await play(own.id)
  checkCopy(shown, 32)
  expect(board(shown)).toMatchObject({ focus: ['R'] })
  expect(board(await play('s1'))).toEqual(loop(16))
})

it('同一步中接着改条件只回报最终读数，后面再动仍然逐步回报', () => {
  const next = trialEdit(loop(32), loop(48))!
  const steps = [{ ...line(next), beside: edit }]
  const actual = liveFacts(steps, new Map([['loop', loop(16)]]))
  expect(actual).toHaveLength(1)
  expect(actual).toEqual(liveFacts([line(loop(48))], new Map()))
  expect(liveFacts([...steps, line(edit)], new Map([['loop', loop(16)]]))).toHaveLength(2)
})

it('接着学生的副本增删边，重复同一改动只做一次，矛盾和原本的重复不抹掉', () => {
  const edge = { kind: 'edge', id: 'ab', from: 'A', to: 'B' }
  const graph: Chalk = { type: 'chalk', domain: 'graph', id: 'g', parts: [
    { kind: 'vertex', id: 'A' }, { kind: 'vertex', id: 'B' }, { ...edge, id: 'ba', from: 'B', to: 'A' },
  ] }
  const beside = { type: 'revise' as const, target: 'g', drop: ['ba'], add: [edge] }
  const apply = (a: Action) => resolveEdits([{ ...line(a), beside }], new Map([['g', graph]]), new Set()).steps[0]!.do
  expect(apply({ ...beside, focus: ['ab'] })).toEqual({ type: 'revise', target: 'g', focus: ['ab'] })
  expect(apply({ type: 'revise', target: 'ab', focus: ['ab'] })).toMatchObject({ target: 'g', focus: ['ab'] })
  const conflict = { ...edge, from: 'B', to: 'A' }
  expect(apply({ ...beside, add: [conflict] })).toMatchObject({ add: [conflict] })
  expect(apply({ ...beside, add: [edge, edge] })).toMatchObject({ add: [edge, edge] })
  expect(graph.parts.at(-1)?.id).toBe('ba')
})

it('只接上前一次答疑，不把新举手改的电阻装到前一张图上', async () => {
  const { store, key, answer, ask, play, view } = await setup()
  await store.setAsked(key, undefined, '两端电压呢？')
  const first = await answer('q1', { type: 'show', target: 'loop' }, true)
  await ask()
  expect(pending(view()).ids).toEqual(['q2', first.id])
  const second = await answer(first.id, { type: 'show', target: 'loop' })
  expect(second.steps[0]?.beside).toBeUndefined()
  checkCopy(await play(second.id), 16)
  expect(pending(view()).hands[0]?.edit).toEqual(edit)
  expect(stateSummary(handFrame(view()))).toContain('Changed copy of #loop')
  const own = await answer('q2', { type: 'show', target: 'loop' })
  checkCopy(await play(own.id), 32)
  expect(board(await play('s1'))).toEqual(loop(16))
})

it('单独点评自写作答，不能拿同一时刻其他举手的改图、圈和补讲目标', async () => {
  const { store, key, view, answer } = await setup([line(loop(16)), line({ type: 'ask', question: '电流怎么求？' })])
  expect((await store.setReply(key, 's1', '按电压和电阻计算。')).owed).toBe(true)
  const spot = { at: 's1:0', words: '电阻', spots: ['ck1'] }
  await store.setAsked(key, spot, '改成这样以后呢？', 2, 'l3:2', edit)
  const original = view()
  const projected = handFrame(original, ['s1'])
  expect(pending(projected).ids).toEqual(['s1'])
  expect(projected.lecture.cursor).toEqual(original.lecture.cursor)
  expect(projected.lecture).toMatchObject({ raised: undefined, asked: undefined, question: undefined, point: undefined, mends: undefined })
  expect(stateSummary(projected)).not.toContain('Changed copy')
  const reply = await answer('s1', { type: 'show', target: 'loop' })
  expect(reply.steps[0]?.beside).toBeUndefined()
  expect(pending(view()).hands).toEqual([{ id: 'q1', cursor: original.lecture.cursor, asked: spot,
    question: '改成这样以后呢？', point: 2, mends: 'l3:2', edit }])
})

it('整张划掉的图不能带着新条件举手，退回未划掉时仍可提问', async () => {
  const { ask, play, view } = await setup([line(loop(16)), line({ type: 'cross', target: 'loop' })])
  expect(hint(view())).not.toContain('"loop"')
  expect(source(view())).toBeUndefined()
  await expect(ask()).rejects.toThrow(/no longer matches/)
  expect(pending(view()).ids).toEqual([])
  await play('s1')
  expect(hint(await ask())).toContain('"loop"')
})

it.each([{ guess: [0.25] }, { guess: null }])('聚焦不能绕过预测，提交或跳过后可照原图举手，保留选择 $guess', async ({ guess }) => {
  const { store, key, ask, play, view, answer } = await setup([
    line({ ...loop(16), guess: '电流是多少？' }), line({ type: 'revise', target: 'loop', focus: ['R'] }),
  ])
  expect(hint(view())).not.toContain('"loop"')
  expect(source(view())).toBeUndefined()
  await expect(ask()).rejects.toThrow(/no longer matches/)
  await play('s1')
  expect(hint(view())).not.toContain('"loop"')
  expect(source(view())).toBeUndefined()
  await expect(ask()).rejects.toThrow(/no longer matches/)
  await store.setGuess(key, 's1', 'loop', guess)
  expect(hint(view())).toMatch(/"loop".*revise/)
  expect(source(view())).toMatchObject({ parts: loop(16).parts })
  await play('s1', 1)
  expect(hint(await ask())).toContain('changed a copy of board "loop"')
  const reply = await answer('q1', { type: 'show', target: 'loop' })
  checkCopy(await play(reply.id), 32)
  expect(view().segments[0]?.guesses).toEqual({ loop: guess })
})

it('圈问可找到同拍配图，跨图圈选时不把未圈的第三张当原图', async () => {
  const { store, key } = await setup([
    { ...line({ type: 'write', id: 'note', text: '两端电压' }), beside: loop(16) },
    line({ ...loop(17), id: 'other' }), line({ ...loop(18), id: 'third' }),
  ])
  const spot = { at: 's1:0:v', words: '电阻', spots: ['ck1'] }
  expect(hint(await store.setAsked(key, spot, '这里呢？'))).toMatch(/circled board "loop".*revise/)
  const asked = await store.setAsked(key, { ...spot, more: [{ at: 's1:1', spots: ['ck1'] }] }, '两者差多少？')
  expect(hint(asked)).not.toMatch(/board "(?:loop|other|third)"/)
})

it('从上一段 8.375 V 的旧卡改电阻，不能带入后文的 24 V 与新增支路', async () => {
  const { key, play, view, answer } = await setup()
  const { segment } = await store.addSegment(key, { kind: 'lesson', title, last: false, replan: undefined, steps: [
    line({ type: 'revise', target: 'loop', at: 0, set: [{ id: 'E', value: 24 }],
      add: [{ id: 'later', kind: 'resistor', value: 48, a: 'a', b: '0' }] }),
  ] })
  await play(segment.id)
  const active = source(view())
  if (!active) throw Error('缺少当前回路')
  expect(active).toEqual(board(view()))
  expect(trialBase(view().segments, { segmentId: 'missing', step: 0 }, 'loop')).toBeUndefined()
  expect(trialBase(view().segments, { segmentId: 's1', step: 0 }, 'loop')).toEqual(loop(16))
  expect(active.parts.map(p => p.value)).toEqual([24, 16, 48])
  expect(trialEdit(loop(16), loop(16), active)).toBeUndefined()
  expect(trialEdit(loop(16), loop(32), { ...active, id: 'unrelated' })).toBeUndefined()
  const changed = trialEdit(loop(16), loop(32), active)
  expect(changed).toBeDefined()
  await store.setAsked(key, undefined, '原来这张，我改了电阻。', undefined, undefined, changed)
  const reply = await answer('q1', { type: 'show', target: 'loop' })
  checkCopy(await play(reply.id), 32)
  expect(board(await play(segment.id))).toEqual(active)
  expect(board(await play('s1'))).toEqual(loop(16))
})
