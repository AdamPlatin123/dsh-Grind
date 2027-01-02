/** 数学五科补的素材拿课本题对答案：数是课本和统计表上的，或者另外算好的，不是从图上抄的。 */
import { expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { coinRows, COUNT, eulerWalk, hamiltonWalk } from '../../src/model/lecture/chalk/kit-count.js'
import { INTEGRALS, solve } from '../../src/model/lecture/chalk/kit-integrals.js'
import { LIMITS } from '../../src/model/lecture/chalk/kit-limits.js'
import { linksOf } from '../../src/model/lecture/chalk/kit-links.js'
import { eigenPair, MATRIX, splitLU } from '../../src/model/lecture/chalk/kit-matrix.js'
import { below, cutAt, ODDS } from '../../src/model/lecture/chalk/kit-odds.js'
import { SCHOOL } from '../../src/model/lecture/chalk/kit-school.js'
import { SHAPES } from '../../src/model/lecture/chalk/kit-shapes.js'
import { SOLID } from '../../src/model/lecture/chalk/kit-solid.js'
import { SURFACE } from '../../src/model/lecture/chalk/kit-surface.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

/** 数：读数该是多少；文字：读数显示的那句话里该有什么。 */
type Case = [string, Record<string, Field>, Record<string, number | string>]
const PI = Math.PI

const CASES: readonly Case[] = [
  // 中学数学
  ['power-curves', { powers: ['1/2', '2', '-1'], x: 2.25 }, { v0: 1.5, v1: 5.0625, v2: 0.444444 }],
  ['odd-even', { f: 'x^3-2x', a: 1 }, { type: '奇' }],
  ['odd-even', { f: 'x^2+cos(x)', a: 1 }, { type: '偶' }],
  ['repeat-shift', { f: 'sin(2x)', T: 'pi' }, { least: 3.14159, times: 2 }],
  ['repeat-shift', { f: 'sin(2x)', T: '2pi' }, { least: 3.14159 }],
  ['unit-circle', { angle: 150 }, { sin: 0.5, cos: -0.866025, tan: -0.57735 }],
  ['slope-angle', { x1: 0, y1: 1, x2: 2, y2: 3 }, { k: 1, angle: 45, b: 1 }],
  ['slope-angle', { x1: 0, y1: 0, x2: -1, y2: 1.7320508 }, { angle: 120 }],
  // 半径 3 和 4、圆心距 5：公共弦 4.8
  ['two-circles', { r1: 3, r2: 4, d: 5 }, { how: '相交', lines: 2, chord: 4.8 }],
  ['two-circles', { r1: 3, r2: 2, d: 1 }, { how: '内切', lines: 1 }],
  ['ellipse-string', { a: 5, b: 3, t: 0 }, { sum: 10, c: 4, ecc: 0.8, p1: 9, p2: 1 }],
  ['hyperbola', { a: 3, b: 4 }, { less: 6, c: 5, ecc: 1.666667, k: 1.333333 }],
  // 阿波罗尼斯圆：两点相距 6，距离比 2，半径 4
  ['moving-point', { how: 'distances in a ratio', d: 6, k: 2 }, { path: '圆', r: 4 }],
  ['moving-point', { how: 'same distance from a point and a line', d: 2 }, { path: '抛物线' }],
  ['param-curve', { xt: '3cos(t)', yt: '2sin(t)', from: 0, to: '2pi', t: 'pi/2' }, { x: 0, y: 2 }],
  ['piecewise', { pieces: ['-x on [-3,0)', 'x^2 on [0,2)', '3 on [2,4]'], x: 2 }, { y: 3, gaps: 1 }],
  ['move-shape', { points: ['1 2', '3 2', '1 4'], how: 'rotate', angle: 90 }, { p0: '−2, 1' }],
  ['move-shape', { points: ['1 2', '3 2', '1 4'], how: 'reflect', axis: 'y = x' }, { p0: '2, 1' }],
  // 7、8、60°：第三边 7²…；三边 7 8 5
  ['solve-triangle', { b: 5, c: 8, A: 60 }, { R: 8.082904, S: 17.320508 }],
  ['solve-triangle', { a: 7, b: 8, c: 5 }, { S: 17.320508 }],
  ['same-triangles', { how: 'SSA' }, { ok: '不能' }],
  ['same-triangles', { how: 'AAS' }, { ok: '能判定' }],
  ['pascal', { n: 6, k: 2 }, { c: 15, all: 64 }],
  ['choice-tree', { items: ['A', 'B', 'C', 'D', 'E'], take: 2, order: 'order counts' }, { ways: 20 }],
  ['choice-tree', { items: ['A', 'B', 'C', 'D', 'E'], take: 2, order: 'order does not count' }, { ways: 10 }],
  // 立体几何：正方体里 A₁B 和 AC 成 60°；面 A₁BD 和底面 54.74°；体对角线和底面 35.26°
  ['box-angle', { a: 1, b: 1, c: 1, first: 'A1B', second: 'AC' }, { angle: 60, cos: 0.5 }],
  ['box-angle', { a: 1, b: 1, c: 1, first: 'A1BD', second: 'ABCD' }, { angle: 54.735610 }],
  ['box-angle', { a: 1, b: 1, c: 1, first: 'AC1', second: 'ABCD' }, { angle: 35.264390 }],
  ['space-point', { x: 3, y: 4, z: 12 }, { far: 13, floor: 5 }],
  ['ball-and-box', { how: 'around a box', a: 3, b: 4, c: 5 }, { long: 7.0710678, S: 157.0796 }],
  ['ball-and-box', { how: 'around a regular tetrahedron', a: 1 }, { R: 0.6123724 }],
  ['cross-product', { a: '1 2 3', b: '4 5 6' }, { cross: '−3, 6, −3', area: 7.348469 }],
  ['cross-product', { a: '1 0 0', b: '0 1 0', c: '1 1 5' }, { V: 5 }],
  ['plane-line', { plane: '1 2 2 -6', P: '3 2 4' }, { far: 3 }],
  ['three-planes', { rows: ['1 1 1 3', '1 -1 0 0', '0 1 -1 0'] }, { so: '1, 1, 1' }],
  // 曲面和场
  ['quadric', { how: 'paraboloid' }, { name: '抛物面' }],
  ['surface-touch', { f: 'x^2+y^2', x0: 1, y0: 2, dx: 0.1, dy: 0.1 }, { fx: 2, fy: 4, dz: 0.6, real: 0.62 }],
  ['polar-3d', { how: 'spherical', r: 2, theta: 90, phi: 90 }, { xyz: '0, 2, 0' }],
  ['spin-solid', { f: 'sqrt(x)', from: 0, to: 4, about: 'x axis' }, { V: 8 * PI }],
  ['spin-solid', { f: 'x^2', from: 0, to: 2, about: 'y axis' }, { V: 8 * PI }],
  ['flux-faces', { P: 'x', Q: 'y', R: 'z', a: 1, b: 2, c: 3 }, { all: 18, div: 18 }],
  ['small-loops', { P: '-y', Q: 'x', a: 3, b: 2 }, { round: 12, area: 12 }],
  // 极限和导数
  ['zero-between', { f: 'x^3-x-1', a: 1, b: 2 }, { r4: '(1.313, 1.375)' }],
  ['squeeze', { low: '-x^2', mid: 'x^2*cos(1/x)', high: 'x^2', a: 0 }, { L: 0 }],
  ['ratio-near', { f: 'sin(x)', g: 'x', a: 0 }, { so: '等价' }],
  ['local-line', { f: 'sqrt(x)', x0: 4, dx: 0.1 }, { dy: 0.025, guess: 2.025 }],
  ['linked-rates', { L: 5, x: 3, vx: 1 }, { vy: -0.75 }],
  ['implicit-slope', { F: 'x^3+y^3-6x*y', x0: 3, y0: 3 }, { k: -1 }],
  ['implicit-slope', { F: 'x^2+y^2-25', x0: 3, y0: 4 }, { k: -0.75 }],
  ['asymptotes', { f: '(x^2+1)/x', k: 1, b: 0, walls: [0] }, { v0: '0', line: 'y = x', gap: '0.01' }],
  ['curvature-circle', { f: 'x^2', x0: 0 }, { K: 2, R: 0.5 }],
  ['curvature-circle', { f: 'x^2/2', x0: 1 }, { R: 2.8284271 }],
  // 积分、级数、方程
  ['change-variable', { f: 'cos(u)', u: 'x^2', a: 0, b: 1 }, { I: 0.841471, lim: 'u: 0 → 1' }],
  ['change-variable', { f: 'u^3', u: 'sin(x)', a: 0, b: 'pi/2' }, { I: 0.25 }],
  ['change-variable', { f: 'u^2', u: '1-x', a: 0, b: 1 }, { I: -1 / 3 }],
  ['parts-area', { u: 'x', v: 'e^x', a: 0, b: 1 }, { big: 2.718282, vdu: 1.718282, udv: 1 }],
  // ∫₁^e ln x dx = 1：v = x、u = ln x
  ['parts-area', { u: 'ln(x)', v: 'x', a: 1, b: Math.E }, { udv: 1, vdu: 1.718282 }],
  ['tail-area', { p: 2, to: 10 }, { now: 0.9, far: 0.999, so: '收敛到 1' }],
  ['tail-area', { p: 1, to: 10 }, { now: 2.302585, so: '发散' }],
  ['tail-area', { p: 1.5, to: 4 }, { now: 1, so: '收敛到 2' }],
  ['polar-area', { r: '1+cos(t)', from: 0, to: '2pi' }, { area: 1.5 * PI, r: 2 }],
  ['polar-area', { r: '2cos(2t)', from: 0, to: '2pi' }, { area: 2 * PI }],
  // y = x²/2 从 0 到 1；y = (2/3) x^1.5 从 0 到 3：14/3
  ['arc-length', { f: 'x^2/2', a: 0, b: 1 }, { len: 1.147794 }],
  ['arc-length', { f: '2/3*x^1.5', a: 0, b: 3, n: 1 }, { len: 4.666667, guess: 4.582576 }],
  ['series-interval', { term: 'x^n/n', R: 1, x: 0.5 }, { s0: '0.625', s3: '0.6931', so: '收敛' }],
  ['series-interval', { term: 'x^n/n', R: 1, x: 1 }, { so: '端点' }],
  ['series-interval', { term: 'x^n', R: 1, x: 1.2 }, { so: '发散' }],
  // y′ = x − y、y(0) = 1：y = x − 1 + 2e^(−x)，x 取 2 时 1.27067
  ['solution-family', { f: 'x-y', starts: ['0 1'], size: 4 }, { k: -1, far: '1.271' }],
  ['solution-family', { f: 'x*y', starts: ['0 1'], size: 2 }, { k: 0, far: '1.649' }],
  ['field-along', { P: '-y', Q: 'x', xt: 'cos(t)', yt: 'sin(t)', from: 0, to: '2pi' }, { W: 2 * PI }],
  ['field-along', { P: '2x*y', Q: 'x^2', xt: 't', yt: 't^2', from: 0, to: 1 }, { W: 1, minus: 0 }],
  // 概率统计；临界值是统计表上的
  ['meet-square', { T: 60, a: 15, b: 15 }, { P: 0.4375 }],
  ['meet-square', { T: 60, a: 20 }, { P: 5 / 9 }],
  ['meet-square', { T: 24, a: 1, b: 2 }, { P: 0.120660 }],
  ['discrete-bars', { how: 'poisson', rate: 3, k: 2 }, { at: 0.22404, upto: 0.42319, mean: 3, var: 3 }],
  ['discrete-bars', { how: 'geometric', p: 0.2, k: 3 }, { at: 0.128, upto: 0.488, mean: 5, var: 20 }],
  ['discrete-bars', { how: 'hypergeometric', N: 52, good: 13, n: 5, k: 2 }, { at: 0.27428, mean: 1.25 }],
  ['discrete-bars', { how: 'list', values: [0, 1, 2, 3], chances: [0.1, 0.3, 0.4, 0.2] }, { mean: 1.7, var: 0.81 }],
  ['z-score', { mean: 100, sd: 15, x: 130 }, { z: 2, P: 0.97725, up: 0.02275 }],
  ['z-score', { mean: 50, sd: 10, x: 40.2 }, { z: -0.98, P: 0.16354 }],
  ['through-curve', { g: 'x^2', how: 'uniform', a: 0, b: 1 }, { E: 1 / 3, gE: 0.25 }],
  ['through-curve', { g: 'x^2', how: 'normal', a: 0, b: 1 }, { E: 1, gE: 0 }],
  ['through-curve', { g: 'e^x', how: 'normal', a: 0, b: 1 }, { E: 1.6487, gE: 1 }],
  ['test-curves', { how: 't', m: 9, stat: 2.6 }, { cut: 2.262, cut2: -2.262, pv: 0.02874, so: '拒绝原假设' }],
  ['test-curves', { how: 't', m: 20, tail: 'right tail' }, { cut: 1.725 }],
  ['test-curves', { how: 'chi-square', m: 1, stat: 3.5 }, { cut: 3.8415, pv: 0.06137, so: '不能拒绝' }],
  ['test-curves', { how: 'chi-square', m: 10, tail: 'both tails' }, { cut: 20.483, cut2: 3.247 }],
  ['test-curves', { how: 'F', m: 3, n: 16 }, { cut: 3.2389 }],
  ['test-curves', { how: 'F', m: 5, n: 10, alpha: 1 }, { cut: 5.6363 }],
  ['likelihood', { how: 'waiting time', data: [1, 2, 3] }, { best: 0.5 }],
  ['likelihood', { how: 'yes or no', data: [1, 0, 1, 1], guess: 0.5 }, { best: 0.75, rel: 0.0625 / (0.75 ** 3 * 0.25) }],
  ['likelihood', { how: 'count', data: [2, 3, 1, 2] }, { best: 2 }],
  ['likelihood', { how: 'normal mean', data: [4, 6, 8], sd: 2 }, { best: 6 }],
  // 提高 3、标准差 10、36 个：z = 1.8，功效 P(Z > 1.645 − 1.8)
  ['power-overlap', { mean0: 50, mean1: 53, sd: 10, n: 36 }, { power: 56.16, b: 43.84, need: 69 }],
  ['power-overlap', { mean0: 50, mean1: 45, sd: 10, n: 16 }, { power: 63.88 }],
  ['two-dice', { how: 'sum is', k: 7 }, { P: 1 / 6, frac: '6/36 = 1/6' }],
  ['two-dice', { how: 'sum at least', k: 10 }, { P: 1 / 6 }],
  ['two-dice', { how: 'at least one is', k: 6 }, { P: 11 / 36, frac: '11/36' }],
  ['count-table', { rows: ['60 40', '30 70'] }, { chi: 18.1818, df: 1 }],
  ['count-table', { rows: ['20 30 50', '30 30 40'] }, { chi: 3.1111, df: 2, p: 0.21107 }],
  // 线性代数
  ['turn-or-flip', { how: 'rotation', angle: 90 }, { c1: '(0, 1)', c2: '(−1, 0)', det: 1 }],
  ['turn-or-flip', { how: 'reflection', angle: 45 }, { c1: '(0, 1)', c2: '(1, 0)', det: -1 }],
  ['lu-steps', { A: ['2 1 1', '4 3 3', '8 7 9'] }, { det: 4 }],
  ['four-spaces', { A: ['1 2', '2 4'], x: '2 -1' }, { rank: 1, nul: 1, out: '(0, 0)' }],
  ['four-spaces', { A: ['1 1', '0 2'], x: '3 1' }, { rank: 2, nul: 0, out: '(4, 2)' }],
  ['diagonal-steps', { A: ['2 1', '1 2'], x: '3 1', n: 3 }, { D: '3，1', out: '(55, 53)' }],
  ['diagonal-steps', { A: ['1 1', '1 0'], x: '1 0', n: 10 }, { out: '(89, 55)' }],
  ['block-product', { tall: [2, 1], inner: [2, 2], wide: [1, 2] }, { size: '3×4 乘 4×3 得 3×3' }],
  // 离散数学；柯尼斯堡七桥的四块陆地度都是单数
  ['graph-walks', { links: ['A-B', 'A-B', 'A-C', 'A-C', 'A-D', 'B-D', 'C-D'], how: 'every line once' }, { sum: 14, odd: 4, so: '走不通' }],
  ['graph-walks', { links: ['A-B', 'B-C', 'C-A'], how: 'every line once' }, { odd: 0, so: '还能回到起点' }],
  ['graph-walks', { links: ['A-B', 'A-C', 'A-D'], how: 'every point once' }, { so: '走不通' }],
  ['euler-faces', { shape: 'cube' }, { V: 8, E: 12, F: 6 }],
  ['euler-faces', { shape: 'octahedron' }, { V: 6, E: 12, F: 8 }],
  ['euler-faces', { shape: 'tetrahedron' }, { V: 4, E: 6, F: 4 }],
  ['euler-faces', { shape: 'triangular prism' }, { V: 6, E: 9, F: 5 }],
  ['coin-product', { coins: [1, 2, 5], n: 10 }, { ways: 10 }],
  ['coin-product', { coins: [1, 2, 3, 4], n: 6, how: 'once each' }, { ways: 2 }],
  ['call-tree', { n: 5 }, { calls: 15, kinds: 6, f: 5 }],
  ['call-tree', { n: 4, back: [1, 2], start: [1, 1] }, { calls: 9, f: 5 }],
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

it('分布函数和临界值对得上统计表', () => {
  expect(below('t', 1, 1, 1)).toBeCloseTo(0.75, 9) // 柯西分布
  expect(below('chi-square', 2, 2, 1)).toBeCloseTo(1 - Math.exp(-1), 9)
  expect(below('F', 1, 7, 7)).toBeCloseTo(0.5, 9)
  for (const [m, want] of [[1, 12.706], [5, 2.571], [30, 2.042], [120, 1.98]] as const) expect(cutAt((x) => below('t', x, m, 1), 0.975, 0, 4)).toBeCloseTo(want, 2)
  for (const [m, want] of [[2, 5.991], [5, 11.07], [20, 31.41], [100, 124.342]] as const) expect(cutAt((x) => below('chi-square', x, m, 1), 0.95, 0, 4)).toBeCloseTo(want, 2)
})

it('矩阵拆开再乘回去，还是原来那个', () => {
  const times = (a: number[][], b: number[][]): number[][] => a.map((r) => b[0]!.map((_, j) => r.reduce((s, v, k) => s + v * b[k]![j]!, 0)))
  for (let seed = 1; seed < 40; seed += 1) {
    const a = [0, 1, 2].map((i) => [0, 1, 2].map((j) => ((seed * 31 + i * 17 + j * 7 + i * j * seed) % 11) - 4)), { L, U, zero } = splitLU(a); if (zero) continue
    times(L, U).forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(a[i]![j]!, 7)))
  }
  for (const a of [[[2, 1], [1, 2]], [[4, 0], [3, 1]], [[1, 2], [0, 3]], [[0, 1], [6, -1]], [[5, 0], [0, 5]]]) for (const { value, way: [x, y] } of eigenPair(a)!) { expect(a[0]![0]! * x + a[0]![1]! * y).toBeCloseTo(value * x, 6); expect(a[1]![0]! * x + a[1]![1]! * y).toBeCloseTo(value * y, 6) }
  expect(eigenPair([[0, -1], [1, 0]])).toBeUndefined(); expect(eigenPair([[1, 1], [0, 1]])).toBeUndefined()
})

it('走法真的每条线、每个点只走一次', () => {
  const { names, links } = linksOf(['A-B', 'A-C', 'B-C', 'B-D', 'C-D', 'B-E', 'C-E', 'D-E']), walk = eulerWalk(names, links)!, key = (a: string, b: string): string => [a, b].sort().join('')
  expect(walk.slice(1).map((to, i) => key(walk[i]!, to)).sort()).toEqual(links.map(({ a, b }) => key(a, b)).sort())
  expect(new Set(hamiltonWalk(names, links)!).size).toBe(names.length)
  expect(coinRows([1, 2, 3, 4, 5, 6, 7], 7, false).at(-1)!.at(-1)).toBe(15) // 7 的拆分数
  expect(solve((_, y) => y, 0, 1, [0, 1], [-10, 10]).at(-1)![1]).toBeCloseTo(Math.E, 6)
})

it('没有数可对的才不在这张表里', () => {
  const have = new Set(CASES.map(([of]) => of)), look = ['quad-family']
  expect([SCHOOL, SHAPES, SOLID, SURFACE, LIMITS, INTEGRALS, ODDS, MATRIX, COUNT].flat().map(({ name }) => name).filter((name) => !have.has(name) && !look.includes(name))).toEqual([])
})
