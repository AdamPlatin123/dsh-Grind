/** 力学、电磁、光学、电路、数电、通信控制和电力补的素材拿课本题对答案：数是课本上的，或者另外算好的，不是从图上抄的。 */
import { expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { AMPS } from '../../src/model/lecture/chalk/kit-amps.js'
import { CHARGE } from '../../src/model/lecture/chalk/kit-charge.js'
import { COMMS, convCode } from '../../src/model/lecture/chalk/kit-comms.js'
import { faultOf, flowOf, GRID } from '../../src/model/lecture/chalk/kit-grid.js'
import { LATCHES, latchTo, toBase } from '../../src/model/lecture/chalk/kit-latches.js'
import { place } from '../../src/model/lecture/chalk/kit-place.js'
import { airy, fresnel, J1, RAYS } from '../../src/model/lecture/chalk/kit-rays.js'
import { materials } from '../../src/model/lecture/chalk/kit-shelf.js'
import { echo, mason, rankOf, STEER } from '../../src/model/lecture/chalk/kit-steer.js'
import { WORKS } from '../../src/model/lecture/chalk/kit-works.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

/** 数：读数该是多少；文字：读数显示的那句话里该有什么。 */
type Case = [string, Record<string, Field>, Record<string, number | string>]

const CASES: readonly Case[] = [
  // 力学
  ['potential-curve', { U: 'x^2', E: 4, from: -3, to: 3, x: 1 }, { K: '3', F: -2, turn: '2' }],
  ['spring-pull', { k: 200, F: 30 }, { E: 2.25 }],
  ['spring-pull', { k: 200, F: 30, how: 'two in a row', k2: 200 }, { K: 100, E: 4.5 }],
  ['spring-pull', { k: 200, F: 30, how: 'two side by side', k2: 100 }, { K: 300, E: 1.5 }],
  ['round-bend', { how: 'cone pendulum', r: 1.2, angle: 37 }, { v: 2.976888, T: 2.532782 }],
  ['round-bend', { how: 'flat road', r: 50, mu: 0.6 }, { v: 17.146428 }],
  ['round-bend', { how: 'banked road', r: 100, angle: 45 }, { v: 31.304952 }],
  ['work-energy', { m: 2, v0: 3, s: 4, forces: ['F 10 0', 'f 4 180'] }, { W: 24, v: 5.744563 }],
  ['work-energy', { m: 1, v0: 0, s: 2, forces: ['F 10 60'] }, { W: 10, v: 4.472136 }],
  ['mass-centre', { masses: ['1 0 0 4 0', '3 4 0 0 0'], t: 1 }, { c: '(3, 0)', u: '(1, 0)' }],
  ['spin-up', { how: 'a hand pulls', M: 4, R: 0.5, F: 20, t: 2 }, { I: 0.5, tau: 10, al: 20, w: 40 }],
  ['spin-up', { how: 'a weight hangs', M: 4, R: 0.5, m: 2, t: 2 }, { tau: 4.9, al: 9.8, w: 19.6 }],
  // 30° 的坡，球滚下来 5/7·g·sin30° = 3.5，环 2.45
  ['inertia-race', { shapes: ['ball', 'hoop'], angle: 30, L: 7 }, { t: 2, a0: 3.5, a1: 2.45 }],
  // 近地轨道到同步轨道，课本上是 3.89 km/s、路上 5.28 小时
  ['orbit-change', { r1: 6678, r2: 42164 }, { dv: 3.8926, half: 5.27502, T1: 1.50861, T2: 23.93434 }],
  // 电磁
  ['equal-lines', { charges: ['1 0 0'], P: '0 1.5' }, { V: '5.99', E: '3.99' }],
  ['even-field', { U: 100, d: 5, q: 2, a: 1, b: 4 }, { E: '2 kV/m', Uab: 60, W: '120 nJ' }],
  ['lc-swing', { L: 10, C: 1, U: 10 }, { T: '628.3', f: '1.592 kHz', I: '100 mA' }],
  ['wave-spectrum', { wave: 5.5e-7 }, { band: '可见光', f: '545.1 THz' }],
  ['wave-spectrum', { f: 1e8 }, { w: '2.998 m' }],
  ['flux-tilt', { B: 0.5, S: 0.04, angle: 60 }, { F: '10 mWb', most: '20 mWb' }],
  ['swirl-field', { R: 10, rate: 2, r: 5 }, { E: '50 mV/m', emf: '15.71 mV' }],
  ['swirl-field', { R: 10, rate: 2, r: 20 }, { E: '50 mV/m' }],
  ['coil-kick', { L: 50, points: ['0 0', '2 3', '5 3', '6 0'] }, { most: '150 V' }],
  ['cyclotron', { B: 1.5, R: 0.5, U: 50 }, { f: '22.87 MHz', E: '26.9', n: '539' }],
  ['battery-inside', { E: 6, r: 1, R: 5 }, { I: 1, U: 5, eta: 83.333333 }],
  ['slow-drift', { I: 1, S: 1 }, { v: '73.43', N: '6.24' }],
  ['hall-bar', { I: 10, B: 0.5, d: 0.5, n: 1e22 }, { U: '6.24' }],
  // 光学和热学；哈勃望远镜那种口径的极限角，刚好分得开时中间的亮度是峰上的 73.5%
  ['round-hole', { D: 2400, wave: 550, gap: 0.05767 }, { least: 0.0576525, dip: 73.5 }],
  ['two-arm', { wave: 500, d: 0.1 }, { N: 400, step: 250 }],
  ['glare-angle', { n1: 1, n2: 1.5 }, { B: 56.3099, s: 14.79, p: 0 }],
  ['glare-angle', { n1: 1, n2: 1.5, angle: 1 }, { s: 4, p: 4 }],
  ['split-ray', { no: 1.658, ne: 1.486, d: 0.01, wave: 589 }, { late: 2.9202, thin: '856' }],
  ['grain-walk', { T: 300, size: 1, t: 60 }, { far: 10.27, D: '0.439' }],
  // 电路和模电
  ['chosen-way', { u: 6, i: -2, how: 'into the + end' }, { P: -12, so: '发出' }],
  ['chosen-way', { u: 6, i: 2, how: 'into the − end' }, { P: -12 }],
  ['mesh-pair', { U1: 10, R1: 2, R3: 2, R2: 1, U2: 3 }, { I1: 3, I2: 1, I3: 2 }],
  ['led-source', { how: 'VCVS', gain: 5, c: 2, RL: 10 }, { give: 10, u2: 10, i2: 1 }],
  ['led-source', { how: 'VCCS', gain: 0.5, c: 2, RL: 10 }, { give: 1, u2: 10, i2: 1 }],
  ['port-pair', { Za: 2, Zb: 3, Zc: 4, I1: 1, I2: 0.5 }, { Z11: 6, Z21: 4, Z22: 7, Z12: 4, U1: 8, U2: 7.5 }],
  // r_be = 200 + 101×26 = 2826 Ω
  ['three-stages', { how: 'common emitter', I: 1, beta: 100, R: 3 }, { A: -106.16, Ri: '2.826 kΩ' }],
  ['three-stages', { how: 'common base', I: 1, beta: 100, R: 3 }, { A: 106.16, Ri: '27.98 Ω' }],
  ['three-stages', { how: 'common collector', I: 1, beta: 100, R: 3 }, { A: 0.99076 }],
  ['stage-chain', { stages: ['100 1 1', '10 10 1'], Rs: 1, RL: 1 }, { A: 227.2727, dB: 47.13 }],
  ['twin-mirror', { V: 12, R: 11.3, beta: 100 }, { I: 1, out: 0.980392, off: 1.96 }],
  ['push-pair', { V: 12, RL: 8, U: 12 }, { Po: 9, eta: 78.54 }],
  ['push-pair', { V: 12, RL: 8, U: 9 }, { Po: 5.0625, Pv: 8.594367, PT: 1.765934 }],
  ['four-feedbacks', { how: 'voltage series', D: 100, Ri: 10, Ro: 1 }, { hold: '电压', Ri: '1 MΩ', Ro: '10 Ω' }],
  ['four-feedbacks', { how: 'current shunt', D: 100, Ri: 10, Ro: 1 }, { hold: '电流', Ri: '100 Ω', Ro: '100 kΩ' }],
  // 方波每半个周期 2 ms，斜着走 2 V/ms × 2 ms = 4 V
  ['rc-reshape', { how: 'integrator', shape: 'square', R: 10, C: 0.1, U: 2, T: 4 }, { RC: 1, peak: 4 }],
  ['active-filter', { how: 'low-pass', R: 10, C: 10, K: 1.586 }, { f0: '1.592 kHz', Q: 0.7072 }],
  ['wien-maker', { R: 10, C: 10, Rf: 21, R1: 10 }, { f0: '1.592 kHz', K: 3.1 }],
  // 数电
  ['cross-latch', { how: 'NOR', S: '010', R: '000' }, { end: 1 }],
  ['cross-latch', { how: 'NOR', S: '01000', R: '00010' }, { end: 0 }],
  ['cross-latch', { how: 'NAND', S: '101', R: '111', start: 0 }, { end: 1 }],
  ['shared-bus', { data: '101', turns: [1, 2, 3] }, { all: '1' }],
  ['dot-arrays', { how: 'PLA', functions: ["F = AB + A'C", "G = AB + BC'"], now: 'A=1 B=1 C=0' }, { rows: 3, dots: 4, out: '1' }],
  ['dot-arrays', { how: 'ROM', functions: ["F = AB + A'C"] }, { rows: 8, dots: 4 }],
  ['bit-cell', { how: 'static', bit: 1 }, { n: 6 }],
  ['bit-cell', { how: 'dynamic', bit: 0 }, { n: 1 }],
  ['divide-down', { n: 45, base: '2' }, { out: '101101' }],
  ['divide-down', { n: 45, base: '16' }, { out: '2D' }],
  ['ttl-inside', { A: 1, B: 1 }, { Y: 0 }],
  ['ttl-inside', { A: 0, B: 1 }, { Y: 1 }],
  ['state-map', { moves: ['S0 S0 0', 'S0 S1 1', 'S1 S1 1', 'S1 S2 0', 'S2 S0 0', 'S2 S1 1'], begin: 'S0', path: '1 0 1' }, { n: 3, end: 'S1' }],
  // 通信；(7, 5) 卷积码是课本上最常见的那个
  // 高斯低通：σ = √ln2 ÷ (2π·0.5)，张开 2(2Φ(0.5/σ) − 1) − 1
  ['eye-pattern', { BT: 0.5 }, { open: 88.16 }],
  ['matched-slide', { A: 2, T: 0.5, N0: 0.1 }, { E: 2, snr: 40, dB: 16.02 }],
  ['many-carriers', { n: 5, gap: 15 }, { Ts: '66.67', B: 90, B0: 150 }],
  ['chip-spread', { data: '10', code: '1110100' }, { G: 7, dB: 8.45, mine: '7' }],
  ['share-channel', { how: 'by frequency', n: 3, B: 12 }, { each: 4, part: 100 }],
  ['share-channel', { how: 'by time', n: 3, B: 12 }, { each: 12, part: 33.33 }],
  ['rolling-code', { data: '1011', taps: ['111', '101'] }, { rate: '1/2', out: '11 10 00 01' }],
  // 控制；K = 20 的那道是课本上做超前校正的例题，原来的裕度约 18°
  ['squeeze-pulse', { A: 2 }, { area: 2 }],
  ['echo-taps', { b: [1], a: '0.7' }, { which: 'IIR', dc: 3.333333, stable: '停得住' }],
  ['echo-taps', { b: [1, 1, 1] }, { which: 'FIR', dc: 3 }],
  ['echo-taps', { b: [1], a: '1.2' }, { stable: '停不住' }],
  ['lead-fix', { K: 20, lag: [2], whole: 1, add: 40 }, { pm0: 17.96, al: 4.599 }],
  ['hold-and-look', { K: 4, tau: 1, T: 0.3 }, { pole: -0.2959, most: 0.5108, goal: 0.8 }],
  ['reach-and-see', { A: ['0 1', '-2 -3'], B: [0, 1], C: [1, 0] }, { ctrl: 2, obs: 2 }],
  ['reach-and-see', { A: ['-1 0', '0 -2'], B: [1, 0], C: [1, 1] }, { ctrl: 1, obs: 2, canC: '不' }],
  ['flow-lines', { arrows: ['R E 1', 'E C 10', 'C E -1'] }, { D: 11, T: 0.909091 }],
  // 电力
  ['start-ways', { Is: 6, Ts: 1.8, load: 0.7 }, { sd: 2, sdt: 0.6, ok: '直接、自耦、串电抗' }],
  ['volt-drop', { U: 10, R: 2, X: 3, P: 2, Q: 1.5 }, { d0: 0.85, e0: 9.15, ok: '不合格' }],
  ['volt-drop', { U: 10, R: 2, X: 3, P: 2, Q: 1.5, Qc: 1 }, { e1: 9.45, ok: '合格' }],
  ['feed-lines', { how: 'ring', n: 4, cut: 2 }, { off: 1, end: 0 }],
  ['feed-lines', { how: 'radial', n: 4, cut: 3 }, { off: 2 }],
  ['fault-current', { how: 'three-phase', X1: 0.2, S: 100, U: 115 }, { I: 5, kA: 2.51 }],
  ['fault-current', { how: 'one phase to ground', X1: 0.2, X2: 0.2, X0: 0.1, S: 100, U: 115 }, { I1: 2, I: 6, kA: 3.012 }],
  ['fault-current', { how: 'two phases', X1: 0.2, X2: 0.2, S: 100, U: 115 }, { I1: 2.5, I: 4.33 }],
  ['relay-steps', { L1: 50, L2: 40, fault: 60 }, { who: 'B', when: 0, next: 0.5 }],
  ['relay-steps', { L1: 50, L2: 40, fault: 45 }, { who: 'A', when: 0.5 }],
  ['leak-guard', { how: 'no earth wire', U: 220 }, { man: '110 mA', diff: '110 mA', trip: '跳' }],
  ['leak-guard', { how: 'with earth wire', U: 220 }, { man: '1.161 mA', safe: '不到' }],
  ['line-pi', { len: 200, r: 0.08, x: 0.4, b: 2.8, U2: 220, P: 150, Q: 50 }, { U1: 249.617, d: 12, loss: 7.877, Qc: 27.1 }],
  // 空载的长线，末端比首端还高
  ['line-pi', { len: 300, r: 0.08, x: 0.4, b: 2.8, U2: 220, P: 0, Q: 0 }, { U1: 208.924, loss: 0.2049 }],
  ['power-routes', { lines: ['1-2 0 0.1'], loads: ['2 0.5 0'] }, { src: 0.5, lost: 0, low: '2 号' }],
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

it('算法拿课本上的数单独对一遍', () => {
  // 贝塞尔函数第一个零点 3.8317；正入射两种偏振都反射 4%
  expect(Math.abs(J1(3.8317))).toBeLessThan(1e-4); expect(airy(0)).toBeCloseTo(1, 6)
  const head = fresnel(1, 1.5, 0); expect(head.s).toBeCloseTo(0.04, 6); expect(head.p).toBeCloseTo(0.04, 6)
  expect(latchTo(true, 1, 0, 0, 1)).toEqual([1, 0]); expect(latchTo(true, 0, 0, 1, 0)).toEqual([1, 0]); expect(latchTo(false, 1, 0, 1, 0)).toEqual([0, 1])
  for (const n of [0, 1, 45, 255, 4096, 65535]) for (const b of [2, 8, 16]) expect(toBase(n, b).text.toLowerCase()).toBe(n.toString(b))
  expect(convCode('1011', ['111', '101']).map(({ out }) => out)).toEqual(['11', '10', '00', '01'])
  expect(echo([1], [1, 1], 8)).toEqual([1, 1, 2, 3, 5, 8, 13, 21]) // 斐波那契数列
  expect(rankOf([[1, 2], [2, 4]])).toBe(1); expect(rankOf([[1, 0, 0], [0, 1, 0], [1, 1, 0]])).toBe(2)
  // 两个互不挨着的圈：Δ = 1 − (L₁ + L₂) + L₁L₂
  expect(mason(4, [{ from: 0, to: 1, g: 2 }, { from: 1, to: 1, g: 0.5 }, { from: 1, to: 2, g: 3 }, { from: 2, to: 2, g: 0.25 }, { from: 2, to: 3, g: 1 }], 3).T).toBeCloseTo(6 / (1 - 0.75 + 0.125), 9)
  // 两相接地：拿对称分量合成出 B 相电流，和那条公式对
  const { I1, I } = faultOf('two phases to ground', 0.2, 0.2, 0.1, 1), I2 = -I1 * 0.1 / 0.3, I0 = -I1 * 0.2 / 0.3; expect(Math.hypot(-0.5 * (I1 + I2) + I0, Math.sqrt(3) / 2 * (I1 - I2))).toBeCloseTo(I, 9)
  // 一条纯电抗的线：V = cos δ，sin 2δ = 2PX
  const two = flowOf(2, [{ a: 0, b: 1, r: 0, x: 0.1 }], [[0, 0], [0.5, 0]])!.V[1]!, d = Math.asin(0.1) / 2; expect(Math.hypot(...two)).toBeCloseTo(Math.cos(d), 8); expect(Math.atan2(two[1], two[0])).toBeCloseTo(-d, 8)
})

it('数填得离谱、线伸到极远的地方，也画得出来，不会卡死', () => {
  const made: Chalk = { type: 'chalk', id: 'k', domain: 'kit', example: true, parts: [{ id: 'box', kind: 'axes', x: [0, 2], y: [0, 4] }, { id: 'l', kind: 'line', x: 0, y: 0, x2: 1, y2: 1 }] }, board = new Kit(made, true, false).board()
  for (const [a, b] of [[{ x: 0, y: 0 }, { x: 1, y: 1e12 }], [{ x: -1e12, y: 2 }, { x: 1e12, y: 2 }], [{ x: 1e12, y: 1e12 }, { x: 2e12, y: 2e12 }]] as const) expect(place({ ...board, marks: board.marks.map((mark) => (mark.k === 'link' ? { ...mark, a, b } : mark)) }, 350).items.length).toBeGreaterThan(0)
})

it('没有数可对的才不在这张表里', () => {
  const have = new Set(CASES.map(([of]) => of))
  expect([WORKS, CHARGE, RAYS, AMPS, LATCHES, COMMS, STEER, GRID].flat().map(({ name }) => name).filter((name) => !have.has(name))).toEqual([])
  expect(new Set(materials().map(({ name }) => name)).size).toBe(materials().length)
})
