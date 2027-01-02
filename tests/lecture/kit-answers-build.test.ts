/** 工程制图、力学、机械、流体传热材料、地学，还有计算机里面那几样，拿课本题对答案：数是另外按公式算好的，不是从图上抄的。 */
import { expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { DRIVES } from '../../src/model/lecture/chalk/kit-drives.js'
import { FLOWS } from '../../src/model/lecture/chalk/kit-flows.js'
import { GROUND } from '../../src/model/lecture/chalk/kit-ground.js'
import { INSIDE, pathsFrom, roomRun } from '../../src/model/lecture/chalk/kit-inside.js'
import { LOADS } from '../../src/model/lecture/chalk/kit-loads.js'
import { SHEET } from '../../src/model/lecture/chalk/kit-sheet.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

/** 数：读数该是多少；文字：读数显示的那句话里该有什么。 */
type Case = [string, Record<string, Field>, Record<string, number | string>]
/** 指着图认位置的，没有答案可对 */
const LOOKS = ['part-drawing', 'size-marks', 'volcano-parts', 'glacier-work', 'coast-shapes', 'soil-layers', 'ore-places']

const CASES: readonly Case[] = [
  // 工程制图：键和滚动轴承代号查的是国标那张表
  ['projection-kinds', { how: 'from a point', s: 20, u: 100, v: 200 }, { im: 40, k: '变大小' }],
  ['projection-kinds', { how: 'straight on', s: 20 }, { im: 20, k: '不变' }],
  ['line-views', { A: [50, 10, 10], B: [10, 40, 35] }, { L: 55.9, kind: '一般位置' }],
  ['line-views', { A: [50, 20, 10], B: [10, 20, 40] }, { L: 50, kind: '正平线' }],
  ['line-views', { A: [30, 20, 10], B: [30, 20, 40] }, { L: 30, kind: '铅垂线' }],
  ['section-ways', { how: 'stepped' }, { n: 2, bend: '不画' }],
  ['drawing-rules', { rule: 'enlarged' }, { real: '真实' }],
  ['take-apart', { part: 'bolt' }, { h: '不打' }],
  ['house-views', { wide: 6, deep: 4.5, high: 3 }, { A: 27, who: '剖面图' }],
  ['key-slot', { d: 40, T: 200, l: 50 }, { F: 10, crush: 50, shear: 16.66667 }],
  ['gear-sheet', { m: 3, z: 20, B: 25 }, { d: 60, da: 66, df: 52.5 }],
  ['bearing-code', { code: '6206' }, { kind: '深沟球', d: 30 }],
  ['bearing-code', { code: '30208' }, { kind: '圆锥滚子', d: 40 }],
  ['bearing-code', { code: '51203' }, { kind: '推力球', d: 17 }],
  ['bearing-code', { code: '7201' }, { kind: '角接触', d: 12 }],
  ['spring-sheet', { d: 5, D: 40, t: 11, n: 7 }, { H: 87, Do: 45, L: 1198.37 }],
  ['size-limits', { D: 50, up: 0.025, low: 0, got: 50.018 }, { max: '50.025', T: 0.025, ok: '合格' }],
  ['size-limits', { D: 30, up: -0.02, low: -0.041, got: 29.985 }, { min: '29.959', T: 0.021, ok: '大了' }],
  ['rough-profile', {}, { Ra: 3, Rz: 10 }],
  ['weld-marks', { weld: 'fillet', K: 6 }, { a: 4.2 }],
  // 工程力学
  ['shear-stress', { shape: 'rectangle', V: 60, h: 200, b: 120 }, { max: 3.75, mean: 2.5, k: 1.5 }],
  ['shear-stress', { shape: 'circle', V: 60, h: 200 }, { max: 2.546479 }],
  ['shear-stress', { shape: 'I-beam', V: 60, h: 200, b: 120, t: 8, f: 12 }, { max: 42.84544 }],
  ['strength-limits', { x: 80, y: 0, t: 40, most: 160, mu: 0.3 }, { s1: 96.56854, s3: -16.56854, r2: 101.5391, r3: 113.1371, r4: 105.8301 }],
  ['fatigue-life', { quick: 540, lasting: 270, load: 250 }, { N: '不断', n: 1.08 }],
  ['influence-line', { what: 'moment at C', L: 10, c: 4, P: 50, x: 6 }, { now: 80, most: 120, best: 4 }],
  ['influence-line', { what: 'left support', L: 10, c: 4, P: 50, x: 6 }, { now: 20, most: 50 }],
  ['frame-forces', { L: 6, h: 4, q: 10, F: 15 }, { B: 40, Ay: 20, H: 15, Mc: 60, Mm: 80 }],
  ['beam-sag', { how: 'simple, middle load', F: 20, L: 4, E: 200, I: 2000 }, { w: 6.666667, rel: 600, grow: 8 }],
  ['ground-settle', { high: [1, 1, 1.5, 2], E: [5, 4, 6, 8], push: [140, 95, 55, 30] }, { s: 73, w: 1 }],
  ['force-sum', { F: [40, 30, 50], way: [0, 70, 150] }, { X: 6.959334, Y: 53.19078, R: 53.64412, a: 82.54592 }],
  ['rivet-joint', { F: 30, d: 16, t: 10, n: 1 }, { tau: 149.2078, bs: 187.5, m: 1 }],
  ['rivet-joint', { F: 30, d: 16, t: 10, n: 1, cuts: 'double' }, { tau: 74.60388, m: 2 }],
  ['off-centre-push', { F: 120, h: 300, b: 200, off: 80 }, { lo: -5.2, hi: 1.2, core: 50, say: '被拉' }],
  ['off-centre-push', { F: 120, h: 300, b: 200, off: 40 }, { hi: -0.4, say: '都受压' }],
  ['falling-load', { still: 2, h: 48, P: 1 }, { K: 8, d: 16, F: 8 }],
  ['falling-load', { still: 2, h: 0, P: 1 }, { K: 2 }],
  ['propped-beam', { q: 10, L: 4 }, { B: 15, MA: 20, Mm: 11.25 }],
  ['concrete-beam', { b: 250, deep: 460, As: 1256, fc: 14.3, fy: 360 }, { x: 126.4783, M: 179.3994, how: '有预兆' }],
  ['bridge-kinds', { how: 'arch' }, { key: '受拉' }],
  ['slope-safety', { tilt: 25, c: 8, phi: 28, w: 18, deep: 4 }, { d: 27.5776, h: 39.44548, K: 1.43, ok: '稳' }],
  // 机械
  ['quick-return', { r: 50, l: 150, off: 40 }, { th: 12.04122, K: 1.143383, S: 104.3077 }],
  ['geneva-wheel', { n: 4 }, { step: 90, k: 0.25, on: 90 }],
  ['geneva-wheel', { n: 6 }, { step: 60, k: 0.333, on: 120 }],
  ['flywheel-swing', { work: 800, n: 300, d: 0.05 }, { J: 16.21139, hi: 307.5, lo: 292.5 }],
  ['rotor-balance', { m: [2, 3, 2.5], r: [120, 90, 100], way: [20, 130, 250], add: 120 }, { mr: 63.55845, mass: 0.5296537, a: 301.8413 }],
  ['belt-drive', { how: 'belt', d1: 125, d2: 315, gap: 500, n1: 1440 }, { a: 158.0944, L: 1709.2, n2: 571.4286, slip: '会' }],
  ['bearing-life', { balls: 'balls', C: 25.5, P: 5, n: 960 }, { h: '2300', rev: 132.651, two: 8 }],
  ['screw-forces', { lead: 6, d: 33, f: 0.1, F: 20 }, { a: 3.312271, q: 5.710593, lock: '自锁', T: 52.40187, e: 36.4 }],
  ['linkage-freedom', { how: 'slider-crank' }, { n: 3, l: 4, h: 0, F: 1 }],
  // 流体、传热、材料：平板正中那一点拿级数加了 12 项算的
  ['heat-soak', { half: 50, h: 500, k: 45, a: 12, t: 180, T0: 25, Tf: 800 }, { mid: 242.4257, face: 367.4606, Bi: 0.556, Fo: 0.864, say: '不能' }],
  ['cooling-curves', { how: 'water' }, { how: '淬火' }],
  ['pipe-loss', { v: 2, d: 100, L: 50, ks: 0.2, nu: 1, zeta: 2 }, { Re: '2×10⁵', f: 0.0243, hf: 2.48, hj: 0.408 }],
  ['pipe-loss', { v: 0.01, d: 100, L: 50, ks: 0.2, nu: 1 }, { f: 0.064 }],
  ['crystal-cells', { cell: 'fcc', r: 0.125 }, { n: 4, cn: 12, full: 0.74, a: 0.3535534 }],
  ['crystal-cells', { cell: 'bcc', r: 0.125 }, { n: 2, cn: 8, full: 0.68, a: 0.2886751 }],
  ['crystal-cells', { cell: 'hcp', r: 0.125 }, { n: 6, cn: 12, a: 0.25 }],
  ['stream-past', { U: 5, rho: 1000, where: 90 }, { v: 10, cp: -3, dp: -37.5 }],
  ['stream-past', { U: 5, rho: 1000, where: 0 }, { v: 0, cp: 1, dp: 12.5 }],
  ['bend-force', { Q: 60, d: 200, pr: 150, turn: 60 }, { Fx: 2.41349, Fy: 4.180288, F: 4.826981 }],
  ['open-channel', { b: 3, deep: 1.5, m: 1.5, n: 0.025, S: 0.4 }, { R: 0.937, v: 0.766, Q: 6.03, Fr: 0.239, say: '缓流' }],
  ['plate-heat', { fluid: 'air', u: 5, L: 0.5, dT: 40 }, { Nu: 234, h: 12.3 }],
  ['freezing-grains', { n: 9 }, { n: 9, how: '细' }],
  ['fracture-faces', { how: 'fatigue' }, { w: '看不出' }],
  ['sinter-steps', { pores: 5, full: 400 }, { den: 95, s: 312 }],
  ['fibre-mix', { Ef: 230, Em: 3.5, V: 0.6 }, { E1: 139.4, E2: 8.554729, k: 16.3 }],
  ['rust-kinds', { how: 'even' }, { see: '看得出' }],
  ['stop-the-slip', { how: 'grains', d: 20, s0: 70, ky: 23 }, { s: 232.6346, q: 395.2691 }],
  // 地学：转一圈的年数是日地距离倍数的 1.5 次方
  ['solar-system', { planet: 'Mars' }, { au: 1.524, T: 1.88, kind: '岩石' }],
  ['solar-system', { planet: 'Jupiter' }, { T: 11.9, kind: '气态' }],
  ['solar-system', { planet: 'Neptune' }, { T: 165, kind: '冰' }],
  ['karst-cave', {}, { eq: 'Ca(HCO₃)₂' }],
  ['wind-shapes', { form: 'dune' }, { k: '堆积' }],
  ['wind-shapes', { form: 'mushroom' }, { k: '侵蚀' }],
  ['river-valley', { where: 'upper' }, { k: '往下切' }],
  ['river-valley', { where: 'lower' }, { k: '堆' }],
  ['monsoon-map', { season: 'summer' }, { from: '海上' }],
  ['monsoon-map', { season: 'winter' }, { from: '陆地' }],
  ['ocean-currents', { look: 'Kuroshio' }, { w: '暖流', do: '更湿' }],
  ['ocean-currents', { look: 'Peru' }, { w: '寒流', do: '更干' }],
  ['el-nino', { state: 'el nino' }, { fish: '少' }],
  ['el-nino', { state: 'normal' }, { fish: '多' }],
  ['mountain-belts', { foot: 20, low: 500, top: 5500 }, { T: -10, n: 6 }],
  ['quake-belts', { belt: 'pacific' }, { share: 80, why: '板块' }],
  // 计算机里面
  ['monitor-room', { events: ['get C1', 'put P1', 'put P2', 'put P3', 'put P4', 'get C2'], size: 2 }, { n: 2, w: 0 }],
  ['monitor-room', { events: ['put P1', 'put P2', 'get C1', 'get C2', 'get C3'], size: 1 }, { n: 0, w: 1 }],
  ['spool-queue', { jobs: ['A 3', 'B 1', 'C 2'] }, { pages: 6, wait: '不用' }],
  ['boot-steps', {}, { why: '小的' }],
  ['driver-layers', {}, { new: '驱动' }],
  ['link-state', { links: ['A-B 2', 'A-C 5', 'B-C 1', 'B-D 4', 'C-D 2', 'D-E 3'], from: 'A' }, { far: 8 }],
  ['bus-turns', { wide: 32, f: 100, per: 1 }, { B: 400 }],
  ['bus-turns', { wide: 64, f: 1600, per: 2 }, { B: 25600 }],
  ['alu-unit', { a: 100, b: 50, op: 'add', bits: 8 }, { u: 150, s: -106, say: '有符号的不对' }],
  ['alu-unit', { a: 200, b: 100, op: 'add', bits: 8 }, { u: 44, s: 44, say: '无符号的不对' }],
  ['alu-unit', { a: 20, b: 50, op: 'sub', bits: 8 }, { u: 226, s: -30, say: '无符号的不对' }],
  ['alu-unit', { a: -128, b: 1, op: 'sub', bits: 8 }, { s: 127, say: '有符号的不对' }],
  ['alu-unit', { a: -128, b: -128, op: 'add', bits: 8 }, { u: 0, s: 0, say: '怎么看都不对' }],
  ['alu-unit', { a: 12, b: 10, op: 'and', bits: 4 }, { u: 8 }],
  ['alu-unit', { a: 12, b: 10, op: 'xor', bits: 4 }, { u: 6 }],
  ['multi-cycle', { ins: 'lw', ns: 2 }, { n: 5, t: 10 }],
  ['multi-cycle', { ins: 'beq', ns: 2 }, { n: 3, t: 6, one: 10 }],
  ['micro-program', { ins: 'ADD' }, { n: 6 }],
]

it.each(CASES)('%s 算得对', (of, fields, want) => {
  const made: Chalk = { type: 'chalk', id: 'k', domain: 'kit', example: true, parts: [{ id: 'm', kind: 'use', of, ...fields }] }
  expect(engine.check(made)).toEqual([])
  const got = new Map(new Kit(made, true, false).board().reads.map((read) => [read.id.replace('m/', ''), read]))
  for (const [id, value] of Object.entries(want)) {
    const read = got.get(id)
    if (typeof value === 'string') expect(read?.options?.[read.value] ?? '', `${of} ${id}`).toContain(value)
    else expect(Math.abs((read?.value ?? NaN) - value), `${of} ${id}: ${read?.value}`).toBeLessThanOrEqual(Math.max(1e-6, Math.abs(value) * 6e-4))
  }
})

it('管程和最短路单独走一遍', () => {
  // 货架空着时来拿的人先睡下，别人放了才被叫醒
  expect(roomRun(['get C1', 'put P1'], 1)).toMatchObject([{ full: 0 }, { eat: ['C1'], did: 4 }, { eat: [], full: 0, woke: 'C1' }])
  expect(roomRun(['get C1', 'get C1'], 1)).toContain('asleep')
  const links = [['A', 'B', 2], ['A', 'C', 5], ['B', 'C', 1], ['B', 'D', 4], ['C', 'D', 2], ['D', 'E', 3]].map(([a, b, w]) => ({ a: String(a), b: String(b), w: Number(w), oneWay: false }))
  expect(Object.fromEntries(pathsFrom('A', ['A', 'B', 'C', 'D', 'E'], links))).toEqual({ B: { far: 2, from: 'A', hop: 'B' }, C: { far: 3, from: 'B', hop: 'B' }, D: { far: 5, from: 'C', hop: 'B' }, E: { far: 8, from: 'D', hop: 'B' } })
})

it('没有答案可对的只有指着图认位置的那几样', () => {
  const have = new Set([...CASES.map(([of]) => of), ...LOOKS])
  expect([SHEET, LOADS, DRIVES, FLOWS, GROUND, INSIDE].flat().map(({ name }) => name).filter((name) => !have.has(name))).toEqual([])
})
