import { describe, expect, it } from 'vitest'

import { resolveEdits } from '../../src/host/lecture/board-references.js'
import { resolveSolidSlice } from '../../src/model/lecture/chalk/solid-said.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { noteElement, type Element } from '../../src/model/lecture/elements.js'
import { section } from '../../src/model/lecture/chalk/solid-section.js'
import { world } from '../../src/model/lecture/chalk/solid-space.js'
import { inspect } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Part, Revise } from '../../src/model/lecture/chalk/types.js'

const turn: Part = { id: 'T', kind: 'revolve', fn: '2*x', axis: 'x', from: 0, to: 1 }
const cut: Part = { id: 'S', kind: 'slice', axis: 'x', pos: 0.75 }
const drawing = (...parts: Part[]): Chalk => ({ type: 'chalk', domain: 'solid', id: 'body', parts })
const scene = drawing(turn, cut)
const focus: Revise = { type: 'revise', target: 'body', focus: ['S'] }
const say = '在 x = 0.5 处切一刀。'
const alignSolidSlice = <T extends Chalk | Revise>(a: T, text: string, old?: Chalk, q?: string) => resolveSolidSlice(a, text, old, q).action
const solidSliceConflict = (...args: Parameters<typeof resolveSolidSlice>) => resolveSolidSlice(...args).conflict

describe('讲述和切面常数使用同一坐标', () => {
  it('首步只有新图也核对位置，原题和讲述冲突时只退回那一步', () => {
    const start = [{ say, do: scene }]
    const got = resolveEdits(start, new Map(), new Set(), new Map(), '旋转体的截面')
    expect(got.steps[0]?.do).toMatchObject({ parts: [turn, { ...cut, pos: 0.5 }] })
    expect(got.details).toHaveLength(1)
    expect(() => resolveEdits([{ say: '取这个旋转体。' }, ...start], new Map(), new Set(), new Map(), '求 x=0.75 处的截面'))
      .toThrow(/- step 2: .*0\.75.*0\.5/)
    expect(start[0]?.do).toBe(scene)
  })

  it('同一步先介绍母线与区间，再给唯一截面，不把母线或区间当成另一刀', () => {
    const intro = '把 y = 2x 在 0 到 1 这段曲线下的区域绕 x 轴转一圈。'
    expect(alignSolidSlice(scene, intro + say).parts[1]?.pos).toBe(0.5)
    expect(solidSliceConflict(scene, intro + say, undefined, intro + '求 x=0.75 处的截面积。')).toContain('x = 0.75')
    expect(alignSolidSlice(scene, '先在 x=0.25 切一刀，把 y=2x 绕 x 轴旋转。' + say)).toBe(scene)
    expect(alignSolidSlice(scene, '比较两次，把 y=2x 绕 x 轴旋转。' + say)).toBe(scene)
  })

  it('同轴旋转体，检查动作、所见截面、读数和下一步引用', () => {
    const { steps } = resolveEdits([{ say, do: scene }, { say: '看这个圆盘。', do: focus }], new Map(), new Set())
    expect(checkSteps({ kind: 'answer', steps, onBoard: new Map(), checkTex: () => null })).toEqual([])
    const known = new Map<string, Element>()
    for (const step of steps) noteElement(known, step.do)
    const current = known.get(scene.id)
    if (current?.type !== 'chalk') throw Error('Missing board')
    const result = inspect(current)
    if (!result.ok) throw Error(result.issues.join(', '))
    const w = world(result.resolved)
    expect.soft(w.plane?.pos).toBe(0.5)
    expect.soft(section(w.bodies[0]!, w.plane!)).toMatchObject({ outline: 'disk', radius: 1, area: Math.PI })
    expect.soft(result.study.facts).toContain('S · x = 0.5')
    expect.soft(result.study.prediction?.value).toBeCloseTo(Math.PI, 10)
    expect(scene.parts[1]?.pos).toBe(0.75)
  })

  it.each(['把切面移到 x = 0.5。', '现在我们在 $x=0.5$ 处取截面，半径是 1。',
    '观察 x 等于 0.5 处的截面。', '切面在 \\(x=0.5\\)。', 'Slice at x = 0.5.',
    '切面现在在 x = 0.5。', '沿着 x=0.5 这个平面切开。', '让截面停在 x=0.5 这里。',
    'Take a cross-section at x = .5.', 'At x = 0.5, take a slice.', 'Move the plane to x = +0.5.'])(
    '%s', words => {
      const next = alignSolidSlice(scene, words)
      expect(next).toEqual(drawing(turn, { ...cut, pos: 0.5 }))
      expect(next.parts[0]).toBe(turn)
      expect(alignSolidSlice(next, words)).toBe(next)
    })
  it('支持原坐标轴和单位，保留符号、精确小数与讲述之外的字段', () => {
    const solid = { ...drawing({ id: 'B', kind: 'sphere', r: 4, unit: 'cm' },
      { id: 'S', kind: 'slice', pos: 0.75, normal: [0, 1, 0] }), focus: ['S'] }
    const words = '把切面移到 y＝−0.8999860123 厘米。'
    const next = alignSolidSlice(solid, words, undefined, '手写：y = -0.8999860123 cm')
    expect(next.focus).toBe(solid.focus)
    expect(world(next).plane?.pos).toBe(-0.8999860123)
    expect(inspect(next, false)).toMatchObject({ ok: true, study: { facts: expect.arrayContaining(['S · y = −0.8999860123cm']) } })
    expect(alignSolidSlice(solid, 'Move the plane to y = -0.5 mm.')).toBe(solid)
    expect(alignSolidSlice(solid, words, undefined, 'y = -0.8999860123 m')).toBe(solid)
  })
  it('只更正本步明确提交的 pos，后续仅聚焦不换数', () => {
    const base = drawing(turn)
    const first: Revise = { type: 'revise', target: base.id, add: [cut], focus: ['S'] }
    const added = alignSolidSlice(first, say, base)
    expect(added.add?.[0]?.pos).toBe(0.5)
    const change: Revise = { type: 'revise', target: scene.id, set: [{ id: 'S', pos: 0.65 }, { id: 'T', to: 2 }] }
    const next = alignSolidSlice(change, say, scene)
    expect(next.set).toEqual([{ id: 'S', pos: 0.5 }, { id: 'T', to: 2 }])
    expect(next.set?.[1]).toBe(change.set?.[1])
    expect(change.set?.[0]?.pos).toBe(0.65)
    expect(alignSolidSlice(focus, say, scene)).toBe(focus)
    expect(alignSolidSlice(change, say)).toBe(change)
    expect(alignSolidSlice(change, say, { ...scene, id: 'elsewhere' })).toBe(change)
    const compare = { ...change, compare: true }
    expect(alignSolidSlice(compare, say, scene)).toBe(compare)
  })
  it.each(['手写：x = 0.75', '请在 x=0.75 处切一刀。', '求 x=0.75 处的截面积。', 'Slice at x = 0.75.', 'x=0.75 处的截面积是多少？', 'What is the cross-sectional area at x = 0.75?',
    '把 y = 2*x 绕 x 轴旋转，在 x = 0.75 处切一刀。'])('尊重学生原数，明确冲突要可退回 · %s', learner => {
    expect(alignSolidSlice(scene, say, undefined, learner)).toBe(scene)
    const error = solidSliceConflict(scene, say, undefined, learner)
    expect(error).toContain('x = 0.75')
    expect(error).toContain('x = 0.5')
    const change: Revise = { type: 'revise', target: scene.id, set: [{ id: 'S', pos: 0.5 }] }
    expect(solidSliceConflict(change, say, scene, learner)).toBe(error)
    expect(alignSolidSlice(change, say, scene, learner)).toBe(change)
  })
  it('老师和学生坐标一致时才修参数，接近但不同的小数仍是冲突', () => {
    expect(alignSolidSlice(scene, say, undefined, 'x = 0.500').parts[1]?.pos).toBe(0.5)
    expect(solidSliceConflict(scene, say, undefined, 'x = 0.500')).toBeUndefined()
    expect(solidSliceConflict(scene, say, undefined, 'x = 0.5000000001')).toContain('0.5000000001')
    expect(alignSolidSlice(scene, say, undefined, 'x = 0.5000000001')).toBe(scene)
    expect(alignSolidSlice(scene, say, undefined, '请讲一下圆盘法。').parts[1]?.pos).toBe(0.5)
    expect(alignSolidSlice(scene, say, undefined, '请用切面解释圆盘法。').parts[1]?.pos).toBe(0.5)
  })
  it('有歧义、非切面、异轴、坐标系不同不换数', () => {
    for (const words of [
      'x=0.5', '取 x=0.5 代入，看看这个圆盘。', '球心在 x=0.5，观察切面。', '在 y=0.5 处切一刀。',
      '切面不是在 x=0.5 吗？', '假设切面在 x=0.5。', '切面在 x=0.5 左右。', '在局部坐标里，切面在 x=0.5。',
      '把切面从 x=0.5 移到 0.8。', '取 x=0.5 和 x=0.75 处的截面。', '切面在 x=0.5，再切一刀。',
      '在 x=0.5 处切开，接着把切面移到 0.75。', '在 x=.5 处切一刀，再往前走 0.25。', '切面在 x=0.5，下一刀在 0.75。',
      '比较一下，切面在 x=0.5。', '切面在 x=0.5，还是 0.75？', '切面在 x=0.5 或 0.75。',
      '切面在 x=1/2。', '切面在 x=0.5π。', '切面在 x=2+0.5。', '在 x=0.5 cm 处切开。', '切面在 2x=0.5。',
      '切面在 x=0.50000000000000001。', '切面在 x=0.5e-2。', '切面在 x=1,000。', '切面在 x=0.5%。',
      'Cut at x=0.5?', 'Suppose we cut at x=0.5.', 'Compare the slice at x=0.5 with the other one.',
      'Cut at x=0.5, then at 0.75.', 'Slice at x=0.5. Slide the plane to 0.75.',
      'Move the slice from x=0.5 to 0.7.', 'Cut at x=0.5 or 0.6.', 'Cut at x = -1 in local coordinates.',
    ]) expect(alignSolidSlice(scene, words), words).toBe(scene)
  })
  it('无法唯一认出学生指定的切面时，既不套用讲述，也不伪造冲突', () => {
    for (const learner of ['在 x=1/4 处切一刀。', '比较 x=0.25 和 x=0.75 的截面积。', 'x=0.75 还是 0.5？',
      '切面从 x=0.25 到 0.75', '球心 x=0.75', '0.75 处', 'Cut at x=0.25, then at 0.75.', '手写提示，横坐标是 0.75', '切面过中心', 'x 轴上 0.75 那个点', '平面过底面中心', 'x=0.75 cm', '把切面移到离底面 0.75 的位置。']) {
      for (let n = 0; n < 2; n++) {
        expect(alignSolidSlice(scene, say, undefined, learner), learner).toBe(scene)
        expect(solidSliceConflict(scene, say, undefined, learner), learner).toBeUndefined()
      }
    }
  })
  it('只写一次轴名、实际指向两刀时，不能拿第一刀替换最后的切面', () => {
    for (const words of ['在 x=0.5 处切一刀，另一刀移到 0.75。', 'Cut at x=0.5, then at 0.75.', '在 x=0.5 处切开，接着把切面移到 0.75。']) {
      expect(alignSolidSlice(scene, words), words).toBe(scene)
      expect(solidSliceConflict(scene, say, undefined, words), words).toBeUndefined()
    }
  })
  it('同单位的明确原数和讲述冲突能定位，混合单位不自行换算', () => {
    const cm = drawing({ ...turn, unit: 'cm' }, cut)
    const words = '在 x = 0.5 cm 处切一刀。'
    expect(solidSliceConflict(cm, words, undefined, 'x=0.75 厘米')).toContain('x = 0.75cm')
    expect(solidSliceConflict(scene, words, undefined, 'x=0.75 厘米')).toContain('x = 0.75cm')
    expect(alignSolidSlice(cm, words, undefined, 'x=5 mm')).toBe(cm)
    expect(solidSliceConflict(cm, words, undefined, 'x=5 mm')).toBeUndefined()
  })
  it('斜切、动画、平移后的旋转体、变量、多个切面或无效动作交回原路径', () => {
    const bound: Chalk = { ...drawing(turn, { ...cut, pos: '$a' }), vars: [{ name: 'a', value: 0.75, min: 0, max: 1, step: 0.05 }] }
    for (const original of [bound, drawing({ ...turn, x: 1 }, cut),
      drawing(turn, { kind: 'slice', id: 'S', pos: 0.75, normal: [2, 0, 0] }),
      drawing(turn, { kind: 'slice', id: 'S', pos: 0.75, normal: [1, 0, 1] }),
      drawing(turn, { ...cut, from: 0.1 }), drawing(turn, cut, { ...cut, id: 'S2' }),
      drawing(turn, { ...cut, pos: NaN }), drawing(turn)]) expect(alignSolidSlice(original, say)).toBe(original)
    const change: Revise = { type: 'revise', target: scene.id, set: [{ id: 'S', pos: 0.75 }] }
    expect(alignSolidSlice(change, say, bound)).toBe(change)
  })
})
