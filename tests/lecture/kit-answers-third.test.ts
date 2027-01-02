/** 第三批素材拿课本题对答案：数是另外算好的，文字是课本上的说法，都不是从图上抄的。 */
import { expect, it } from 'vitest'

import { AMPS } from '../../src/model/lecture/chalk/kit-amps.js'
import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { CHARGE } from '../../src/model/lecture/chalk/kit-charge.js'
import { COMMS } from '../../src/model/lecture/chalk/kit-comms.js'
import { DRIVES } from '../../src/model/lecture/chalk/kit-drives.js'
import { FLOWS } from '../../src/model/lecture/chalk/kit-flows.js'
import { GRID } from '../../src/model/lecture/chalk/kit-grid.js'
import { GROUND } from '../../src/model/lecture/chalk/kit-ground.js'
import { LATCHES } from '../../src/model/lecture/chalk/kit-latches.js'
import { LOADS } from '../../src/model/lecture/chalk/kit-loads.js'
import { RAYS } from '../../src/model/lecture/chalk/kit-rays.js'
import { SHEET } from '../../src/model/lecture/chalk/kit-sheet.js'
import { materials } from '../../src/model/lecture/chalk/kit-shelf.js'
import { STEER } from '../../src/model/lecture/chalk/kit-steer.js'
import { WORKS } from '../../src/model/lecture/chalk/kit-works.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

/** 数：读数该是多少；文字：读数显示的那句话里该有什么。 */
type Case = [string, Record<string, Field>, Record<string, number | string>]

const CASES: readonly Case[] = [
  // 热学
  ['phase-map', { matter: 'water', T: 25, P: 101 }, { state: '液态' }],
  ['phase-map', { matter: 'carbon dioxide', T: 25, P: 101 }, { state: '气态' }],
  ['heating-curve', { m: 0.5, from: 20, to: 80 }, { all: 126 }],
  // 0 ℃ 的冰先要化开；0 ℃ 的水不用
  ['heating-curve', { m: 0.06, from: 0, to: 1 }, { all: 20.292 }],
  ['heating-curve', { m: 0.06, from: 0, to: 1, zero: 'water' }, { all: 0.252 }],
  ['mix-heat', { cold: 'ice', m1: 200, T1: 30, m2: 40, T2: 0 }, { T: 11.746, Q: 15.333, left: 0 }],
  ['mix-heat', { cold: 'ice', m1: 100, T1: 20, m2: 80, T2: -10 }, { T: 0, Q: 8.4, left: 59.88 }],
  ['mix-heat', { cold: 'liquid', m1: 100, T1: 100, c1: 0.46, m2: 200, T2: 20 }, { T: 24.153 }],
  ['gas-process', { how: 'isothermal', p1: 200, V1: 2, V2: 4 }, { W: 277.3, U: 0, Q: 277.3 }],
  ['gas-process', { how: 'adiabatic', p1: 200, V1: 2, V2: 4, gamma: 1.4 }, { W: 242.1, U: -242.1, Q: 0 }],
  ['gas-process', { how: 'isobaric', p1: 200, V1: 2, V2: 4, gamma: 1.4 }, { W: 400, U: 1000, Q: 1400 }],
  ['real-gas', { Tr: 0.9 }, { p: 0.647, state: '会液化' }],
  ['real-gas', { Tr: 1.2 }, { state: '不会液化' }],
  ['four-strokes', { ratio: 10, gamma: 1.4 }, { eff: 60.2, turns: 2 }],
  ['heat-machine', { how: 'engine', Qc: 300, W: 100, hot: 600, cold: 300 }, { Qh: 400, eff: 25, best: 50 }],
  ['heat-machine', { how: 'heat pump', Qc: 300, W: 100, hot: 300, cold: 260 }, { eff: 4, best: 7.5 }],
  ['free-expansion', { V1: 1, V2: 5, n: 2 }, { S: 26.76 }],
  ['rod-grows', { L: 10, alpha: 12, dT: 50 }, { grow: 6, part: 600 }],
  ['heat-capacity-steps', { gas: 'He', T: 300 }, { free: 3, C: 12.4717 }],
  // 近代物理
  ['level-jump', { from: 4, to: 2 }, { E: 2.55, wave: 486, see: '看得见' }],
  ['level-jump', { from: 2, to: 1 }, { E: 10.2, see: '紫外' }],
  ['bohr-orbits', { n: 2 }, { r: 0.2117, E: -3.401, waves: 2 }],
  ['photoelectric', { f: 10, W: 4 }, { E: 0.135668, f0: 9.672 }],
  ['electron-fringes', { U: 100, d: 500, L: 1 }, { wave: 122.6, gap: 0.2453 }],
  ['compton', { wave: 71, angle: 180 }, { more: 4.853, next: 75.85, kick: 1.117 }],
  ['xray-spectrum', { U: 50, Z: 29 }, { least: 24.8, ka: 155, lines: '打得出来' }],
  ['xray-spectrum', { U: 5, Z: 29 }, { lines: '打不出来' }],
  ['half-life', { half: 5, t: 15, start: 80 }, { left: 10, share: 12.5, halves: 3 }],
  ['chain-reaction', { k: 2, rounds: 5 }, { many: 32, state: '越来越猛' }],
  ['chain-reaction', { k: 1, rounds: 5 }, { many: 1, state: '稳稳' }],
  ['mass-defect', { before: ['²H', '²H'], m1: [2.014102, 2.014102], after: ['³He', 'n'], m2: [3.016029, 1.008665] }, { lost: 0.00351, E: 3.27 }],
  // 信号、自动控制
  ['shift-and-scale', { shape: 'ramp', a: 2, b: 2 }, { from: 1, to: 2 }],
  ['shift-and-scale', { shape: 'ramp', a: 0.5, b: -1 }, { from: -2, to: 2 }],
  ['convolution-sum', { x: [1, 2, 3], h: [1, 1] }, { n: 4, top: 5 }],
  ['spectrum-moves', { fm: 3, fc: 30 }, { band: 6, low: 27, high: 33 }],
  ['sinc-rebuild', {}, { zero: 0, limit: 0.5 }],
  ['pole-place', { sigma: -2, omega: 3 }, { tau: 0.5, state: '会消失' }],
  ['pole-place', { sigma: 0, omega: 3 }, { state: '一直荡' }],
  ['z-region', { poles: [0.5, 0.8], side: 'right' }, { from: 0.8, good: '在收敛域里，稳定' }],
  ['z-region', { poles: [0.5, 2], side: 'right' }, { good: '不在收敛域里' }],
  ['am-and-fm', { how: 'AM', depth: 1 }, { share: 33.3 }],
  ['keying', { how: 'PSK', bits: '11110000' }, { flips: 1 }],
  ['line-code', { bits: '1100' }, { nrz: 1, manchester: 6, ami: 2 }],
  ['butterfly', { n: '4' }, { fast: 4, slow: 16 }],
  ['second-order-step', { zeta: 0.5, wn: 5 }, { over: 16.3, tp: 0.726 }],
  ['steady-gap', { type: 0, input: 'step', K: 4 }, { gap: 0.2, state: '差一截' }],
  ['steady-gap', { type: 1, input: 'step', K: 2 }, { gap: 0, state: '完全跟上' }],
  ['steady-gap', { type: 2, input: 'parabola', K: 5 }, { gap: 0.2 }],
  ['root-locus', { poles: [0, -2, -4], K: 50 }, { limit: 48, state: '不稳定' }],
  ['bode-lines', { K: 2, whole: 1, lag: [1, 10] }, { wc: 1.244, pm: 31.71, gm: 14.81 }],
  ['nyquist-loop', { K: 12, T: [1, 2, 3] }, { limit: 10, state: '不稳定' }],
  ['routh-table', { coef: [1, 2, 3, 4, 5] }, { flips: 2, state: '不稳定' }],
  ['routh-table', { coef: [1, 6, 11, 6] }, { flips: 0, state: '稳定' }],
  ['block-reduce', { how: 'positive feedback', g: 10, h: 0.05 }, { value: 20 }],
  // 电机、电力
  ['power-triangle', { P: 20, pf: 0.5, goal: 0.9, U: 220, f: 50 }, { S1: 40, I: 181.8, I2: 101, C: 1641 }],
  ['star-delta', { how: 'delta', U: 380, Z: 22, pf: 0.8 }, { Up: 380, Ip: 17.27, Il: 29.92, P: 15.75 }],
  ['torque-speed', { pairs: 3, f: 50, top: 100, sm: 0.1, u: 1, load: 50 }, { start: 19.8, n: 973, go: '起不来' }],
  ['dc-motor-lines', { U: 220, R: 0.5, ke: 0.14, I: 40, how: 'half voltage' }, { n: 643, n0: 786, E: 90 }],
  ['chopper', { how: 'boost', U: 24, D: 0.6 }, { out: 60, ratio: 2.5 }],
  ['late-firing', { U: 220, alpha: 60, load: 'large coil' }, { mean: 99, most: 198.1 }],
  ['sine-pulses', { U: 310, m: 1, ratio: 15 }, { peak: 310, rms: 219.2 }],
  ['solar-peak', { Isc: 8, Voc: 37, V: 37 }, { P: 0 }],
  ['magnetic-circuit', { N: 200, I: 1, l: 50, gap: 2, mu: 2000, A: 10 }, { F: 200, B: 0.1117, share: 88.9 }],
  ['phase-sequences', { size: [90, 0, 0], angle: [0, 0, 0] }, { plus: 30, minus: 30, zero: 30 }],
  ['phase-sequences', { size: [100, 100, 100], angle: [0, -120, 120] }, { plus: 100, minus: 0, zero: 0 }],
  ['send-far', { P: 100, U1: 250, up: 10, R: 8 }, { I: 40, loss: 12800, share: 12.8 }],
  // 工程制图
  ['blocks-and-views', { stack: ['3'] }, { all: 3, area: 14 }],
  ['blocks-and-views', { stack: ['221', '100'] }, { all: 6, area: 24 }],
  ['point-projections', { x: 10, y: 20, z: 30 }, { front: 20, ground: 30, side: 10 }],
  ['stepped-shaft', { d: [20, 40], l: [30, 60] }, { L: 90, D: 40 }],
  ['thread-lines', { how: 'external', d: 10, pitch: 1.5 }, { major: 10, minor: 8.376 }],
  ['tolerance-fit', { D: 50, hole: [0, 39], shaft: [-50, -25] }, { kind: '间隙', most: 89, least: 25 }],
  ['tolerance-fit', { D: 50, hole: [0, 25], shaft: [2, 18] }, { kind: '过渡' }],
  ['tolerance-fit', { D: 30, hole: [0, 21], shaft: [22, 35] }, { kind: '过盈' }],
  ['size-chain', { size: [50, -10, -38], up: [0.05, 0, 0], low: [-0.05, -0.02, -0.03] }, { gap: 2, tol: 0.15 }],
  ['gear-circles', { m: 3, z1: 20, z2: 60 }, { a: 120, tip: 66, i: 3 }],
  ['cut-cylinder', { D: 40, angle: 45 }, { long: 56.57, short: 40 }],
  ['pipes-meet', { up: 30, across: 44 }, { dip: 5.907, bend: '横着' }],
  ['pipes-meet', { up: 40, across: 40 }, { bend: '两条直线' }],
  ['shape-tolerance', { how: 'straightness', t: 0.05, f: 0.08 }, { ok: '不合格' }],
  // 工程力学
  ['beam-forces', { L: 4, support: 'simple', a: 0, b: 4, P: [0], spots: [2], q: 10, from: 0, to: 4 }, { A: 20, B: 20, M: 20, x: 2 }],
  ['beam-forces', { L: 6, support: 'simple', a: 0, b: 6, P: [12], spots: [2], q: 0 }, { A: 8, B: 4, M: 16, x: 2 }],
  ['bending-stress', { M: 1, h: 50, b: 50, shape: 'circle' }, { I: 306800, W: 12270, s: 81.49 }],
  ['stress-circle', { sx: 100, sy: 0, txy: 0 }, { s1: 100, s2: 0, tmax: 50 }],
  ['stress-circle', { sx: 0, sy: 0, txy: 40 }, { s1: 40, s2: -40, tmax: 40 }],
  ['truss-forces', { nodes: ['A 0 0', 'B 4 0', 'C 2 2'], bars: ['AB', 'BC', 'AC'], pin: 'A', roller: 'B', loads: ['C 0 -10'] }, { RA: 5, RB: 5, top: -7.071 }],
  ['truss-forces', { nodes: ['A 0 0', 'B 4 0', 'C 2 2'], bars: ['AB', 'BC', 'AC'], pin: 'A', roller: 'B', loads: ['C 6 0'] }, { RA: -3, RX: -6, RB: 3 }],
  ['friction-cone', { mu: 0.5, angle: 15, F: 50 }, { phi: 26.6, need: 12.94, most: 24.15, state: '自锁' }],
  ['friction-cone', { mu: 0.2, angle: 30, F: 50 }, { state: '会滑' }],
  ['joined-section', { pieces: ['0 0 20 80', '-30 80 80 20'] }, { y: 65, x: 40, A: 3200, Ix: 290.7 }],
  ['stepped-bar', { l: [1, 1.5, 1], area: [800, 500, 300], F: [-60, 20, 30], E: 200 }, { grow: 1.188, worst: 100 }],
  ['cam-profile', { h: 20, base: 40, rise: 120, law: 'cosine', now: 30 }, { s: 2.929, jolt: '柔性' }],
  ['cam-profile', { h: 20, base: 40, rise: 120, law: 'uniform', now: 30 }, { s: 5, r: 45, jolt: '刚性' }],
  ['gear-train', { stages: ['20 40'], n: 1440 }, { ratio: 2, out: 720, way: '相反' }],
  ['earth-pressure', { H: 5, gamma: 18, phi: 30, c: 0 }, { Ka: 0.3333, E: 75, y: 1.667 }],
  ['twisted-shaft', { T: 1.5, D: 90, d: 85, L: 1, G: 80 }, { most: 51.27, angle: 0.816 }],
  // 流体、传热、材料
  ['narrow-pipe', { D1: 100, D2: 50, Q: 8 }, { v1: 1.019, v2: 4.074, dp: 7.781 }],
  ['tank-jet', { H: 2, h: 1 }, { v: 4.427, reach: 2, best: 1 }],
  ['pump-point', { H0: 30, Qr: 50, Hr: 22, lift: 8, loss: 8, speed: 1 }, { Q: 58.63, H: 19, P: 3.032 }],
  ['head-lines', { H: 10, l: [20], d: [100], rough: 0.02 }, { Q: 46.89, v: 5.97, loss: 8.182 }],
  ['pipe-speeds', { D: 20, v: 1, nu: 1 }, { Re: 20000, f: 0.0266, state: '湍流' }],
  ['boundary-layer', { U: 10, nu: 15, L: 1.5, x: 0.5 }, { thick: 4.33, kind: '层流' }],
  ['gate-force', { top: 1, L: 3, angle: 90, width: 2 }, { F: 147, s: 1.8, gap: 0.3 }],
  ['layered-wall', { thick: [240, 50, 15], k: [0.8, 0.04, 0.7], hot: 20, cold: -10 }, { q: 19.09, U: 0.6364, T1: 14.27 }],
  ['heat-exchanger', { how: 'parallel', Th1: 90, Th2: 50, Tc1: 20, Tc2: 40 }, { mean: 30.83, left: 70, right: 10 }],
  ['cooling-fin', { k: 200, h: 25, t: 1, L: 40, root: 80, air: 25 }, { tip: 70.58, eff: 88.5, q: 97.35 }],
  ['cooling-down', { start: 90, air: 20, t1: 10, T1: 60, t: 20 }, { T: 42.86, half: 12.39, rate: 1.28 }],
  ['eutectic-diagram', { c: 40, T: 220 }, { ca: 13.6, cb: 46, share: 18.5 }],
  ['iron-carbon', { c: 1.2, T: 800 }, { pearl: 92.7, kind: '过共析' }],
  ['iron-carbon', { c: 0.77, T: 800 }, { pearl: 100, kind: '共析钢' }],
  ['crystal-plane', { h: 1, k: 1, l: 0, a: 0.2866 }, { d: 0.2027 }],
  ['edge-dislocation', {}, { b: 1 }],
  ['tensile-test', { yield_: 235, top: 400, stretch: 25, safe: 1.6 }, { use: 146.9, ratio: 0.588, kind: '塑性' }],
  // 天文、地学
  ['noon-sun', { lat: 40, sun: -23.4 }, { H: 26.6, shade: 2, way: '正南' }],
  ['noon-sun', { lat: -34, sun: 23.4 }, { H: 32.6, way: '正北' }],
  ['day-and-night', { lat: 40, sun: 23.4 }, { long: 14.8, rise: '4:35', set: '19:25' }],
  ['day-and-night', { lat: 52, sun: 0 }, { long: 12, rise: '6:00' }],
  ['day-and-night', { lat: 70, sun: 23.4 }, { long: 24, polar: '极昼' }],
  ['day-and-night', { lat: -70, sun: 23.4 }, { long: 0, polar: '极夜' }],
  ['moon-phase', { day: 15 }, { lit: 99.3, name: '满月', high: '23:30' }],
  ['moon-phase', { day: 1 }, { lit: 0, name: '新月', high: '12:00' }],
  ['eclipse', { how: 'solar', off: 0, moon: 'near' }, { state: '日全食', when: '初一' }],
  ['eclipse', { how: 'solar', off: 0, moon: 'far' }, { state: '日环食' }],
  ['eclipse', { how: 'lunar', off: 0 }, { state: '月全食', when: '十五' }],
  ['eclipse', { how: 'lunar', off: 0.6 }, { state: '月偏食' }],
  ['eclipse', { how: 'lunar', off: 2.5 }, { state: '没有月食' }],
  ['eclipse', { how: 'solar', off: 2.5 }, { state: '没有日食' }],
  ['spring-tide', { angle: 180 }, { kind: '大潮', size: 100 }],
  ['spring-tide', { angle: 90 }, { kind: '小潮', size: 37 }],
  ['transfer-orbit', { r1: 6700, r2: 42164 }, { v1: 7.713, d1: 2.42, va: 1.61, d2: 1.465, T: 5.279, v2: 3.075 }],
  ['transfer-orbit', { r1: 1.496e8, r2: 2.279e8, body: 'Sun' }, { v1: 29.78, d1: 2.943, T: 258.8 }],
  ['star-chart', { T: 3500, L: 100000 }, { R: 860, kind: '超巨星', color: '红' }],
  ['star-chart', { T: 25000, L: 0.056 }, { R: 0.0126, kind: '白矮星', color: '蓝白' }],
  ['time-zones', { from: 120, time: 20, to: -75 }, { there: '7:00', day: '同一天', diff: 13 }],
  ['time-zones', { from: 120, time: 8, to: -75 }, { there: '19:00', day: '早一天' }],
  ['time-zones', { from: -120, time: 22, to: 150 }, { there: '16:00', day: '晚一天', diff: 18 }],
  ['plate-edge', { how: 'land meets land' }, { kind: '消亡', like: '喜马拉雅' }],
  ['plate-edge', { how: 'pull apart' }, { kind: '生长', like: '东非' }],
  ['folds-and-faults', { how: 'syncline' }, { mid: '新岩层', use: '地下水' }],
  ['folds-and-faults', { how: 'reverse fault' }, { kind: '往上推' }],
  ['rock-record', { events: ['layer 砂岩', 'tilt 20', 'layer 页岩', 'fault 0.8'] }, { order: '沉积砂岩 → 挤压倾斜 → 沉积页岩 → 断开错动' }],
  ['air-layers', { h: 0 }, { T: 15, name: '对流层' }],
  ['air-layers', { h: 30 }, { T: -46.5, name: '平流层', why: '臭氧' }],
  ['air-heating', { how: 'cloudy night' }, { so: '不太冷', direct: '地面辐射' }],
  ['wind-belts', { lat: 15 }, { at: '东北信风', wet: '干燥' }],
  ['wind-belts', { lat: 35, season: 'July' }, { at: '副热带高' }],
  ['wind-belts', { lat: 35, season: 'January' }, { at: '西风' }],
  ['air-loop', { how: 'sea by night' }, { wind: '陆风', line: '陆地' }],
  ['weather-front', { how: 'warm' }, { rain: '锋前', after: '变暖' }],
  ['weather-front', { how: 'cold' }, { rain: '锋后', after: '变冷' }],
  ['spinning-air', { how: 'cyclone', half: 'north' }, { turn: '逆时针往里', sky: '阴雨' }],
  ['spinning-air', { how: 'anticyclone', half: 'north' }, { turn: '顺时针往外', sky: '晴' }],
  ['spinning-air', { how: 'cyclone', half: 'south' }, { turn: '顺时针往里' }],
  ['river-bend', { how: 'bend' }, { dig: '外侧' }],
  ['river-bend', { how: 'straight, south' }, { dig: '左岸' }],
  ['contour-map', { hills: ['5 3.5 300 1'], step: 50, from: '2 3.5', to: '8 3.5' }, { top: 300, see: '看不见', gap: 0 }],
  ['rock-cycle', { focus: 'igneous' }, { made: '岩浆冷', like: '玄武岩' }],
  ['water-cycle', { seaUp: 434, seaDown: 398, landDown: 107, landUp: 71 }, { over: 36, back: 36, same: '相等' }],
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

it('第三批里只有讲样子、没有数可对的才不在这张表里', () => {
  const own = new Set([WORKS, CHARGE, RAYS, AMPS, LATCHES, COMMS, STEER, GRID, SHEET, LOADS, DRIVES, FLOWS, GROUND].flat().map(({ name }) => name)) // 后来补的，在 kit-answers-physics 和 kit-answers-build 那两张表里
  const left = new Set(CASES.map(([of]) => of)), look = ['three-rays']
  const third = ['thermal physics', 'modern physics', 'signals and control', 'electric power', 'engineering drawing', 'engineering mechanics', 'fluids, heat and materials', 'earth and sky']
  expect(materials().filter(({ name, course }) => third.includes(course) && !own.has(name) && !left.has(name) && !look.includes(name)).map(({ name }) => name)).toEqual([])
})
