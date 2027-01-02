/** 第二批素材拿课本题对答案：答案都是另外算好的，不是从图上抄的。 */
import { expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { materials } from '../../src/model/lecture/chalk/kit-shelf.js'
import { COUNT } from '../../src/model/lecture/chalk/kit-count.js'
import { DEEP } from '../../src/model/lecture/chalk/kit-deep.js'
import { AMPS } from '../../src/model/lecture/chalk/kit-amps.js'
import { CHARGE } from '../../src/model/lecture/chalk/kit-charge.js'
import { LATCHES } from '../../src/model/lecture/chalk/kit-latches.js'
import { RAYS } from '../../src/model/lecture/chalk/kit-rays.js'
import { MATRIX } from '../../src/model/lecture/chalk/kit-matrix.js'
import { NETS } from '../../src/model/lecture/chalk/kit-nets.js'
import { SOLID } from '../../src/model/lecture/chalk/kit-solid.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

type Case = [string, Record<string, Field>, Record<string, number>]
const MP6 = ['6', '6', '6', '6+', '7', '9+', '10', '10+', '11+', '13', '16', '17+', '19+', '20+', '22', '23', '25+', '32+', '32+', '34+', '35+']

const CASES: readonly Case[] = [
  // 线性代数、离散数学
  ['combine-vectors', { u: [3, 1], v: [1, 2], a: 2, b: -1 }, { x: 5, y: 0 }],
  ['two-maps', { first: [2, 0, 0, 3], then: [0, -1, 1, 0] }, { det: 6 }],
  ['row-times-column', { A: ['1 0 2', '-1 3 1'], B: ['3 1', '2 1', '1 0'] }, { last: 2 }],
  ['drop-shadow', { u: [2, 0], v: [3, 4] }, { k: 1.5, dot: 0 }],
  ['quadratic-axes', { a: 5, b: 2, c: 2 }, { l1: 6, l2: 1 }],
  ['eigen-arrows', { m: [2, 1, 1, 2], angle: 45 }, { l1: 3, l2: 1, off: 0 }],
  ['eigen-arrows', { m: [4, 1, 2, 3] }, { l1: 5, l2: 2 }],
  ['eigen-arrows', { m: [2, 1, 0, 2] }, { l1: 2 }],
  ['expand-row', { rows: ['1 2 3', '4 5 6', '7 8 10'] }, { det: -3 }],
  ['truth-table', { rule: '(p -> q) <-> (!q -> !p)' }, { count: 4, kind: 0 }],
  ['hasse', { items: ['1', '2', '3', '5', '6', '10', '15', '30'], how: 'divides' }, { top: 1, low: 1, chain: 4 }],
  ['hasse', { items: ['2', '3', '4', '6'], how: 'divides' }, { top: 2, low: 2, chain: 2 }],
  ['same-remainder', { n: 7, from: 0, to: 20 }, { boxes: 7 }],
  ['operation-table', { n: 7, how: 'times', a: 3, b: 5 }, { value: 1, back: 5, order: 6 }],
  ['pigeonholes', { things: 13, boxes: 12 }, { most: 2 }],
  ['pigeonholes', { things: 25, boxes: 12 }, { most: 3 }],
  ['recursion-levels', { a: 8, b: 2, d: 2, n: 64 }, { ratio: 2, sum: 520192 }],
  ['three-sets', { one: [50, 40, 30], two: [20, 15, 10], three: 5 }, { union: 80 }],
  // 电磁学
  ['charges-add', { q: [2, -2], x: [-3, 3], y: [0, 0], px: 0, py: 0 }, { E: 40000, way: 0 }],
  ['charges-add', { q: [4, 4], x: [-3, 3], y: [0, 0], px: 0, py: 3 }, { way: 90 }],
  ['plates-bend', { U1: 2000, U2: 100, L: 4, d: 1, D: 10 }, { y: 0.2, tan: 0.1, Y: 1.2 }],
  ['field-edge-orbit', { r: 4, angle: 90 }, { chord: 8, turned: 180, share: 0.5 }],
  ['rod-on-rails', { B: 1, L: 0.5, v: 4, R: 1.5, r: 0.5 }, { E: 2, I: 1, F: 0.5 }],
  ['turning-coil', { N: 50, B: 0.4, S: 0.05, n: 10, angle: 30 }, { peak: 20 * Math.PI, e: 10 * Math.PI, flux: 0.01 * Math.sqrt(3) }],
  ['transformer-turns', { n1: 1000, n2: 50, U1: 220, R: 22 }, { U2: 11, I2: 0.5, I1: 0.025 }],
  ['source-and-load', { E: 3, r: 0.5, R: 1 }, { I: 2, U: 2, P: 4 }],
  ['field-in-and-out', { body: 'conductor', R: 10, r: 5 }, { E: 0, V: 1 }],
  ['field-in-and-out', { body: 'ball', R: 10, r: 5 }, { E: 0.5, V: 1.375 }],
  ['wire-rings', { I: 5, r: 10 }, { B: 10 }],
  // 光学
  ['lens-image', { f: 10, u: 5 }, { v: -10, m: 2 }],
  ['two-lenses', { f1: 10, f2: 10, u: 15, gap: 45 }, { v1: 30, v2: 30, m: 4 }],
  ['mirror-image', { d: 1, eye: 2, up: 3 }, { apart: 2, angle: 45 }],
  ['prism-colours', { apex: 60, i: 45, nr: Math.SQRT2, nv: 1.5 }, { red: 30 }],
  ['film-two-rays', { d: 100, n: 1.38, below: 1.52, lambda: 552 }, { extra: 0.5 }],
  ['newton-rings', { R: 2, lambda: 500, k: 9 }, { r: 3 }],
  ['eye-and-glasses', { sight: 'long' }, { glass: 1 }],
  ['wavefront-bend', { n1: 1, n2: Math.sqrt(3), i: 60 }, { r: 30, ratio: 1 / Math.sqrt(3) }],
  // 化学
  ['electron-shells', { Z: 20 }, { outer: 2, all: 20 }],
  ['electron-shells', { Z: 17, charge: -1 }, { outer: 8, all: 18 }],
  ['orbital-boxes', { Z: 26 }, { single: 4 }],
  ['orbital-boxes', { Z: 24 }, { single: 6 }],
  ['periodic-trend', { what: 'electronegativity', look: 9 }, { value: 3.98 }],
  ['unit-cell', { cell: 'CsCl' }, { n0: 1, n1: 1 }],
  ['hybrid-mix', { atom: 'C', mix: 'sp2' }, { same: 3, bonds: 4 }],
  ['d-split', { d: 6, field: 'weak', shape: 'octahedral' }, { single: 4, gain: -0.4 }],
  ['d-split', { d: 7, field: 'strong', shape: 'octahedral' }, { single: 1, gain: -1.8 }],
  ['energy-hill', { Ea: 50, dH: 20 }, { up: 50, back: 30 }],
  ['hess-steps', { d1: -393.5, d2: 283 }, { sum: -110.5 }],
  ['limiting-reactant', { names: ['H₂', 'O₂', 'H₂O'], ratio: [2, 1, 2], A: 3, B: 2 }, { who: 0, made: 3 }],
  ['acid-forms', { pK: [4.76], names: ['HAc', 'Ac⁻'], pH: 4.76 }, { share: 0.5 }],
  ['acid-forms', { pK: [4.76], names: ['HAc', 'Ac⁻'], pH: 5.76 }, { who: 1, share: 10 / 11 }],
  ['galvanic-cell', { left: 'Zn', right: 'Ag', c1: 1, c2: 1 }, { E: 1.56 }],
  ['galvanic-cell', { left: 'Zn', right: 'Cu', c1: 1, c2: 0.01 }, { E: 1.0408 }],
  ['electrolysis', { bath: 'CuCl2', I: 5, t: 60 }, { n: 0.18656, got: 5.928 }],
  ['newman-turn', { chain: 'butane', angle: 180 }, { E: 0 }],
  ['chair-flip', { one: 'CH₃', two: 'CH₃', place: 4, side: 'cis' }, { best: 2, gap: 0 }],
  ['chair-flip', { one: 'CH₃', two: 'CH₃', place: 4, side: 'trans' }, { gap: 14.6 }],
  ['mirror-pair', { groups: ['OH', 'CH₃', 'H', 'H'] }, { same: 1 }],
  ['double-bond-sides', { left: ['CH₃', 'CH₃'], right: ['CH₃', 'H'] }, { many: 1 }],
  ['ring-directing', { group: 'NO₂' }, { where: 0, speed: 1 }],
  ['standard-curve', { c: [1, 2, 3], A: [2, 4, 6], sample: 5 }, { k: 2, r: 1, x: 2.5 }],
  ['two-peaks', { t1: 10, t2: 12, w1: 1, w2: 1 }, { Rs: 2, N: 2304 }],
  // 遗传和细胞
  ['cross-grid', { mother: 'AaBb', father: 'aabb' }, { looks: 4 }],
  ['cross-grid', { mother: 'Aa', father: 'Aa', traits: ['显', '隐'] }, { looks: 2 }],
  ['family-tree', { people: ['1 M ill', '2 F ill', '3 F'], couples: ['1+2: 3'] }, { left: 1 }],
  ['copied-strands', { rounds: 5 }, { all: 32, share: 1 / 16 }],
  ['gene-to-protein', { dna: 'ATGTAA' }, { many: 1 }],
  ['crossing-over', { swap: 'no' }, { new: 2 }],
  ['gene-pool-square', { q: 0.01 }, { aa: 0.0001, Aa: 0.0198 }],
  ['lac-switch', { lactose: 'no', glucose: 'yes' }, { level: 0 }],
  ['through-membrane', { way: 'diffusion', what: 'O₂', outside: 9, inside: 3 }, { way: 0, pay: 0, help: 0 }],
  ['through-membrane', { way: 'channel', what: 'Na⁺', outside: 9, inside: 3 }, { way: 0, pay: 0, help: 1 }],
  ['food-pyramid', { names: ['草', '虫', '鸟', '鹰'], energy: 20000, pass: [10] }, { top: 20, share: 0.1 }],
  ['food-web', { links: ['草>羊', '羊>狼'] }, { chains: 1, longest: 3 }],
  ['fatty-acid-rounds', { carbons: 18 }, { turns: 8, atp: 120 }],
  ['peptide-chain', { chain: 'KKE' }, { bonds: 2, charge: 1 }],
  // 生理和医药
  ['action-potential', { stim: 10 }, { fires: 0, need: 15 }],
  ['ecg-beat', { rate: 60 }, { squares: 5 }],
  ['tubule-limit', { gfr: 120, plasma: 400, most: 360 }, { lost: 120, edge: 300 }],
  ['nephron-flow', { filtered: 100, taken: [60, 20, 10, 0] }, { left: 10, back: 90 }],
  ['sarcomere', { length: 2.2 }, { a: 1.6, i: 0.6, h: 0.2 }],
  ['blood-match', { giver: 'O', taker: 'AB' }, { match: 0 }],
  ['repeated-dose', { dose: 100, volume: 20, half: 6, every: 12 }, { roof: 20 / 3, floor: 5 / 3 }],
  ['first-pass', { gut: 50, wall: 100, liver: 50 }, { share: 25 }],
  ['dose-response', { half: 10, slope: 2, dose: 20 }, { now: 80 }],
  ['epidemic', { r0: 4 }, { wall: 75 }],
  ['survival-steps', { group: MP6 }, { m0r: 23 }],
  ['narrowed-artery', { left: 80 }, { flow: 40.96, need: 2.44 }],
  ['trial-counts', { treated: 15, control: 20, total: 100 }, { rr: 0.75, arr: 5, nnt: 20 }],
  // 编程和数据库
  ['loop-trace', { init: ['p=1', 'i=1'], test: 'i<=5', body: ['p=p*i', 'i=i+1'] }, { rounds: 5, f0: 120, f1: 6 }],
  ['if-ladder', { x: 60 }, { out: 2, looked: 3 }],
  ['copy-depth', { how: 'deep', change: 'inner' }, { seen: 0 }],
  ['copy-depth', { how: 'shallow', change: 'outer' }, { seen: 0 }],
  ['copy-depth', { how: 'assign', change: 'outer' }, { seen: 1 }],
  ['join-rows', { how: 'inner' }, { rows: 2 }],
  ['join-rows', { how: 'full' }, { rows: 5 }],
  ['box-model', { width: 200, padding: 20, border: 5, margin: 10, sizing: 'border-box' }, { drawn: 200, room: 220, content: 150 }],
  ['text-bytes', { text: 'héllo' }, { chars: 5, bytes: 6 }],
  ['branch-merge', { ahead: 0, own: 2, how: 'merge' }, { line: 2, all: 4 }],
  ['branch-merge', { ahead: 2, own: 2, how: 'rebase' }, { line: 1, all: 6 }],
  ['er-link', { how: '1:n' }, { tables: 2 }],
  // 人工智能
  ['fit-line', { x: [0, 1, 2, 3], y: [1, 3, 5, 7], k: 2, b: 0 }, { mse: 1, least: 0, slope: 2, cut: 1 }],
  ['fit-degree', { x: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y: [0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100], degree: 2 }, { train: 0, test: 0 }],
  ['score-cut', { yes: [0.9, 0.4], no: [0.6, 0.1], cut: 0.5 }, { tpr: 0.5, fpr: 0.5, auc: 0.75 }],
  ['confusion-grid', { tp: 90, fp: 10, fn: 30, tn: 870 }, { P: 0.9, R: 0.75, F: 0.818, A: 0.96 }],
  ['k-fold', { k: 4, scores: [0.7, 0.8, 0.9, 0.8] }, { share: 75, mean: 0.8 }],
  ['one-neuron', { x: [1, 1], w: [2, 3], b: 0.5, how: 'relu' }, { sum: 5.5, out: 5.5 }],
  ['layer-sizes', { sizes: [784, 128, 10] }, { all: 101770 }],
  ['activation', { how: 'sigmoid', input: 0 }, { f: 0.5, d: 0.25 }],
  ['activation', { how: 'tanh', input: 0 }, { f: 0, d: 1 }],
  ['descent-path', { a: 1, b: 4 }, { limit: 0.25 }],
  ['window-grid', { grid: ['1 3 2 1', '4 6 5 2', '7 8 9 3', '1 2 3 4'], how: 'max', stride: 2 }, { size: 4, last: 9 }],
  ['receptive-field', { kernels: [3, 3], strides: [2, 1] }, { field: 7 }],
  ['split-gain', { parent: [5, 5], children: ['5 0', '0 5'], names: ['是', '否'], how: 'gini' }, { after: 0, gain: 0.5 }],
  ['nearest-vote', { k: 1 }, { a: 1, b: 0, class: 0 }],
  ['penalty-shape', { w1: 1.8, w2: 2.4, size: 1.5, how: 'L2' }, { u: 0.9, v: 1.2 }],
  ['attention-shapes', { tokens: 10, width: 768, heads: 12 }, { each: 64, cells: 1200 }],
  ['softmax-bars', { logits: [1, 2, 3] }, { top: 0.665, loss: 0.4076 }],
  // 电路
  ['three-parameters', { start: 0, final: 12, tau: 1, t: 3 }, { now: 11.40256, done: 95.02 }],
  ['source-swap', { U: 10, R: 5, load: 5 }, { I: 2, u: 5, i: 1 }],
  ['max-power', { U: 20, R: 10, load: 10 }, { P: 10, most: 10, eff: 50 }],
  ['rc-filter', { R: 1591.549431, C: 0.1, f: 1000 }, { fc: 1000, A: -3.0103, keep: 70.7107 }],
  ['rc-filter', { R: 1591.549431, C: 0.1, f: 10000 }, { A: -20.0432 }],
  ['opamp-kinds', { how: 'noninverting', a: 1, r: 10, f: 90 }, { gain: 10, out: 10 }],
  ['opamp-kinds', { how: 'summing', a: 1, b: 2, r: 10, f: 20 }, { out: -6 }],
  ['opamp-kinds', { how: 'difference', a: 1, b: 3, r: 10, f: 20 }, { out: 4 }],
  ['opamp-kinds', { how: 'inverting', a: 2, r: 10, f: 100, rail: 12 }, { out: -12 }],
  ['schmitt', { low: -2, high: 3, A: 5 }, { gap: 5 }],
  ['zener-regulator', { U: 15, R: 300, Uz: 5, load: 500 }, { out: 5, Iz: 23.3333, IL: 10 }],
  ['zener-regulator', { U: 6, R: 300, Uz: 5, load: 500 }, { out: 3.75, Iz: 0 }],
  ['feedback-gain', { A: 10000, F: 0.01 }, { g: 99.0099, deep: 101 }],
  ['supply-chain', { U2: 20, out: 15 }, { peak: 28.28427, mean: 18.00633 }],
  ['crossover', { A: 1.4, dead: 0.7 }, { top: 0.7, off: 33.3 }],
  // 数字电路
  ['karnaugh', { names: 'ABCD', ones: [0, 2, 8, 10, 5, 7, 13, 15] }, { many: 2 }],
  ['karnaugh', { expr: "A'B+AB'+AB" }, { many: 2 }],
  ['decoder-mux', { how: 'mux', address: '11', data: '0001' }, { at: 3, out: 1 }],
  ['flip-wave', { how: 'T', a: '1111' }, { q: 0 }],
  ['flip-wave', { how: 'JK', a: '1101', b: '0111' }, { q: 1 }],
  ['sequence-states', { pattern: '101', stream: '10101', overlap: 'yes' }, { hits: 2, states: 3 }],
  ['sequence-states', { pattern: '101', stream: '10101', overlap: 'no' }, { hits: 1 }],
  ['quantize', { bits: 8, top: 5, v: 3.3 }, { code: 168, step: 0.01953125 }],
  ['weights-add', { code: '10000000', top: 5 }, { out: 2.5, num: 128 }],
  ['timer-555', { R1: 10, R2: 10, C: 1 }, { f: 48.0898, T: 20.7944, duty: 66.6667 }],
  ['carry-chain', { a: '1111', b: '0001' }, { sum: 16, out: 1 }],
  ['gate-circuit', { rules: ['F = AB + AC + BC'] }, { count: 4 }],
  ['gate-circuit', { rules: ['F = AB + C(A + B)'], bits: 'A=0 B=1 C=1' }, { count: 4, o0: 1 }],
  ['gate-circuit', { rules: ['D = A xor B', 'S = D xor C', 'P = AB + CD'], bits: 'A=1 B=0 C=1' }, { count: 5, o0: 0, o1: 1 }],
  ['gate-circuit', { rules: ['F = A xor B'], only: 'nand' }, { count: 4 }],
  // 滴定：醋酸 pKa 4.76、氨水 pKb 4.75、0.1 mol/L 各 20 mL，课本上的数
  ['titration-curve', { flask: 'weak acid', pK: [4.76], c: 0.1, V: 20, ct: 0.1, added: [0, 10, 20, 20.02] }, { r0: 2.882, r1: 4.76, r2: 8.73, r3: 9.7, full: 20 }],
  ['titration-curve', { flask: 'strong acid', c: 0.1, V: 20, ct: 0.1, added: [0, 19.98, 20, 20.02] }, { r0: 1, r1: 4.301, r2: 7, r3: 9.699 }],
  ['titration-curve', { flask: 'weak base', pK: [4.75], c: 0.1, V: 20, ct: 0.1, added: [20], paint: 'methyl red' }, { r0: 5.275, fits: 0 }],
  ['titration-curve', { flask: 'weak acid', pK: [4.76], c: 0.1, V: 20, ct: 0.1, paint: 'methyl orange' }, { fits: 2 }],
]

it.each(CASES)('%s 算得对', (of, fields, want) => {
  const made: Chalk = { type: 'chalk', id: 'k', domain: 'kit', example: true, parts: [{ id: 'm', kind: 'use', of, ...fields }] }
  expect(engine.check(made)).toEqual([])
  const got = Object.fromEntries(new Kit(made, true, false).board().reads.map(({ id, value }) => [id.replace('m/', ''), value]))
  for (const [id, value] of Object.entries(want)) expect(Math.abs((got[id] ?? NaN) - value), `${of} ${id}: ${got[id]}`).toBeLessThanOrEqual(Math.max(1e-6, Math.abs(value) * 6e-4))
})

it('第二批里只有讲过程、没有数可对的才不在这张表里', () => {
  const left = new Set(CASES.map(([of]) => of))
  const second = ['linear algebra', 'discrete math', 'electromagnetism', 'optics and waves', 'circuits', 'digital logic', 'machine learning']
  const own = new Set([DEEP, NETS, SOLID, MATRIX, COUNT, CHARGE, RAYS, AMPS, LATCHES].flat().map(({ name }) => name)) // 后来补的，各有各的答案表
  expect(materials().filter(({ name, course }) => second.includes(course) && !left.has(name) && !own.has(name)).map(({ name }) => name)).toEqual([])
})
