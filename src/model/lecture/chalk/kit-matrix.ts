/** 线性代数第二批：旋转和反射、LU 分解、行空间和列空间、对角化、分块相乘。 */
import { line, neat, num, p, range, rowOf, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const tidy = (v: number, n = 5): number => { const t = Number(v.toFixed(n)); return t === 0 ? 0 : neat(t) }
/** 是个简单的分数就写成分数。 */
export const ratio = (v: number): string => { for (let d = 1; d <= 60; d += 1) { const n = Math.round(v * d); if (Math.abs(v * d - n) < 1e-9 * d) return said(d === 1 ? String(n) : `${n}/${d}`) } return said(String(Number(v.toPrecision(4)))) }
const SUB = '₀₁₂₃₄'
const two = (rows: readonly string[]): number[][] | undefined => { const g = rows.map(rowOf); return g.length === 2 && g.every((r) => r.length === 2 && r.every(Number.isFinite)) ? g : undefined }
const pair = (text: string): [number, number] | undefined => { const v = rowOf(text); return v.length === 2 && v.every(Number.isFinite) ? [v[0]!, v[1]!] : undefined }
/** 不换行的 LU，主元是 0 就停。 */
export function splitLU(a: readonly (readonly number[])[]): { L: number[][]; U: number[][]; steps: { row: number; from: number; by: number; U: number[][] }[]; zero?: number } {
  const n = a.length, U = a.map((r) => [...r]), L: number[][] = range(n).map((i) => range(n).map((j) => (i === j ? 1 : 0))), steps: { row: number; from: number; by: number; U: number[][] }[] = []
  for (let k = 0; k < n - 1; k += 1) { if (Math.abs(U[k]![k]!) < 1e-12) return { L, U, steps, zero: k + 1 }; for (let i = k + 1; i < n; i += 1) { const by = U[i]![k]! / U[k]![k]!; L[i]![k] = by; U[i] = U[i]!.map((v, j) => (j === k ? 0 : Number((v - by * U[k]![j]!).toFixed(12)) || 0)); steps.push({ row: i, from: k, by, U: U.map((r) => [...r]) }) } }
  return { L, U, steps }
}
/** 2×2 的两个实特征值和方向；没有两个方向就是 undefined。 */
export function eigenPair(a: readonly (readonly number[])[]): { value: number; way: [number, number] }[] | undefined {
  const [[p1, q], [r, s]] = a as [[number, number], [number, number]], t = p1 + s, d = p1 * s - q * r, root = t * t / 4 - d
  if (root < -1e-12) return undefined
  const g = Math.sqrt(Math.max(0, root)), values = [t / 2 + g, t / 2 - g]
  if (g < 1e-9) return Math.abs(q) < 1e-12 && Math.abs(r) < 1e-12 ? [{ value: p1, way: [1, 0] }, { value: p1, way: [0, 1] }] : undefined
  return values.map((value) => { const raw: [number, number] = Math.abs(q) > 1e-12 ? [q, value - p1] : Math.abs(r) > 1e-12 ? [value - s, r] : Math.abs(value - p1) < 1e-9 ? [1, 0] : [0, 1], small = Math.min(...raw.map(Math.abs).filter((v) => v > 1e-9)), sign = raw[0] < -1e-9 || (Math.abs(raw[0]) < 1e-9 && raw[1] < 0) ? -1 : 1; return { value, way: [tidy(sign * raw[0] / small, 8), tidy(sign * raw[1] / small, 8)] as [number, number] } })
}
const arrow = (id: string, a: readonly [number, number], b: readonly [number, number], tone: string, more: Record<string, string | number | boolean> = {}): Part[] => Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-9 ? [] : [p('arrow', id, { x: neat(a[0]), y: neat(a[1]), x2: neat(b[0]), y2: neat(b[1]), tone, thick: true, ...more })]
const wide = (pts: readonly (readonly [number, number])[], pad = 1.18): number => Math.max(1, ...pts.flat().map(Math.abs)) * pad

export const MATRIX: readonly Material[] = [
  material<{ how: string; angle: number }>({
    name: 'turn-or-flip', title: ['旋转矩阵和反射矩阵', 'Rotation and reflection matrices'], course: 'linear algebra',
    cue: /旋转(?:与|和|、)?(?:反射|镜像)?(?:的)?矩阵|(?:反射|镜像|镜面)(?:的)?(?:矩阵|变换)|正交(?:矩阵|变换)|豪斯霍尔|吉文斯|rotation matri|reflection matri|orthogonal matri|householder|givens rotation/i,
    shows: 'a letter F and where the matrix puts it: turned keeps the F readable, flipped over a line makes it a mirror F; the two columns are where the two unit arrows land',
    inputs: { how: { value: 'rotation', pick: ['rotation', 'reflection'] }, angle: num(60, -360, 360, ['角度（转多少，或镜线的方向）', 'angle (turn, or direction of the mirror)'], { step: 5, unit: '°' }) }, end: 1,
    parts: ({ how, angle }, z) => {
      const turn = how === 'rotation', t = (turn ? angle : 2 * angle) * Math.PI / 180, [c, s] = [Math.cos(t), Math.sin(t)], M = turn ? [[c, -s], [s, c]] : [[c, s], [s, -c]], go = ([x, y]: readonly [number, number]): [number, number] => [M[0]![0]! * x + M[0]![1]! * y, M[1]![0]! * x + M[1]![1]! * y]
      const F: (readonly [number, number])[] = [[1.3, 0.5], [1.3, 2.3], [2.5, 2.3], [2.5, 1.95], [1.7, 1.95], [1.7, 1.6], [2.2, 1.6], [2.2, 1.25], [1.7, 1.25], [1.7, 0.5]], m = angle * Math.PI / 180, far = 3.3, cell = (v: number): string => String(tidy(v, 3)).replace('-', '−')
      return [
        p('axes', 'plane', { x: [-far, far], y: [-far, far], equal: true, xLabel: 'x', yLabel: 'y' }), p('poly', 'was', { points: through(F), fill: true }), p('poly', 'now', { points: through(F.map(go)), fill: true, tone: 'hot', show: 1 }), ...(turn ? [] : [p('line', 'mirror', { x: neat(-far * Math.cos(m)), y: neat(-far * Math.sin(m)), x2: neat(far * Math.cos(m)), y2: neat(far * Math.sin(m)), dash: true, tone: 'ink' })]),
        ...arrow('e1', [0, 0], [1, 0], 'green', { hide: 1 }), ...arrow('e2', [0, 0], [0, 1], 'violet', { hide: 1 }), ...arrow('g1', [0, 0], go([1, 0]), 'green', { show: 1 }), ...arrow('g2', [0, 0], go([0, 1]), 'violet', { show: 1 }),
        p('read', 'c1', { is: 0, text: z('绿箭头到，第 1 列', 'green lands at, column 1'), options: [`(${cell(M[0]![0]!)}, ${cell(M[1]![0]!)})`], show: 1 }), p('read', 'c2', { is: 0, text: z('紫箭头到，第 2 列', 'violet lands at, column 2'), options: [`(${cell(M[0]![1]!)}, ${cell(M[1]![1]!)})`], show: 1 }), p('read', 'det', { is: turn ? 1 : -1, text: z('行列式', 'determinant'), show: 1, ask: true }),
      ]
    },
  }),
  material<{ A: string[] }>({
    name: 'lu-steps', title: ['LU 分解：消元时记下乘了几倍', 'LU: keep the multipliers of the elimination'], course: 'linear algebra',
    cue: /LU\s*分解|三角分解|杜利特尔|doolittle|\bLU (?:decomposition|factori[sz]ation)|triangular factori[sz]ation/i,
    shows: 'the matrix being cleared below its diagonal one row at a time, and every multiplier used going straight into its place in L: in the end L times U is A',
    inputs: { A: { value: ['2 1 1', '4 3 3', '8 7 9'], most: 3, is: 'rows, 2 by 2 or 3 by 3' } }, end: ({ A }) => (A.length === 3 ? 3 : 1),
    check: ({ A }) => { const a = A.map(rowOf); if (a.length < 2 || a.some((r) => r.length !== a.length || !r.every(Number.isFinite))) return 'give a 2 by 2 or 3 by 3 matrix, one row of numbers each'; const { zero } = splitLU(a); return zero ? `pivot ${zero} turns out 0: swap rows first, plain LU stops here` : undefined },
    parts: ({ A }, z) => {
      const a = A.map(rowOf), n = a.length, { L, steps } = splitLU(a), w = 1.24, h = 0.95, left = (n * w) / 2 + 0.35, states = [a, ...steps.map((one) => one.U)], end = steps.length
      const grid = (id: string, x0: number, i: number, j: number): { x: number; y: number; w: number; h: number; square: true } => ({ x: neat(x0 + (j - (n - 1) / 2) * w), y: neat(-i * h), w, h, square: true })
      return [
        p('space', 'sheet', { x: [neat(-2 * left - 0.1), neat(2 * left + 0.1)], y: [neat(-n * h - 0.85), 1.35] }), p('text', 'nL', { x: neat(-left), y: 0.95, text: z('L：记下的倍数', 'L: multipliers'), tone: 'green' }), p('text', 'nU', { x: neat(left), y: 0.95, text: z('U：消元剩下的', 'U: what is left'), tone: 'blue' }),
        ...range(n).flatMap((i) => range(n).flatMap((j) => { const at = grid('L', -left, i, j); if (i <= j) return [p('box', `l${i}_${j}`, { ...at, tone: 'muted', text: i === j ? '1' : '0' })]; const when = 1 + steps.findIndex((one) => one.row === i && one.from === j); return [p('box', `l${i}_${j}`, { ...at, tone: 'muted', hide: when }), p('box', `m${i}_${j}`, { ...at, tone: 'green', fill: true, text: ratio(L[i]![j]!), show: when })] })),
        ...range(n).flatMap((i) => range(n).flatMap((j) => states.flatMap((state, k) => { const v = state[i]![j]!; if (k && steps[k - 1]!.row !== i) return []; const next = states.findIndex((_, q) => q > k && steps[q - 1]!.row === i); return [p('box', `u${i}_${j}_${k}`, { ...grid('U', left, i, j), text: ratio(v), tone: k ? (j < i && v === 0 ? 'muted' : 'hot') : 'blue', ...(k ? { show: k } : {}), ...(next > 0 ? { hide: next } : {}) })] }))),
        line(0, 0, neat(-n * h - 0.35), z('从上往下，一行一行把左下角消成 0', 'clear below the diagonal, row by row')), ...steps.map((one, k) => line(k + 1, 0, neat(-n * h - 0.35), z(`第 ${one.row + 1} 行减去 ${ratio(one.by)} 倍的第 ${one.from + 1} 行，${ratio(one.by)} 记进 L`, `row ${one.row + 1} minus ${ratio(one.by)} × row ${one.from + 1}; write ${ratio(one.by)} in L`), k === end - 1)),
        p('read', 'det', { is: tidy(states[end]!.reduce((s, r, i) => s * r[i]!, 1)), text: z('对角线乘起来就是行列式', 'the diagonal multiplies to det A'), show: end, ask: true }),
      ]
    },
  }),
  material<{ A: string[]; x: string }>({
    name: 'four-spaces', title: ['行空间、零空间、列空间', 'Row space, null space and column space'], course: 'linear algebra',
    cue: /(?:列|行|零|核|左零)空间|四个(?:基本)?子空间|解空间|秩.{0,4}零化度|column space|row space|null ?space|kernel of (?:a|the) (?:matrix|map)|four (?:fundamental )?subspaces|rank[- ]nullity/i,
    shows: 'an arrow before the matrix, split into a part along the rows and a part the matrix sends to zero, and after it: every output falls on the column space',
    inputs: { A: { value: ['1 2', '2 4'], most: 2, is: 'rows of a 2 by 2 matrix' }, x: { value: '3 1', is: 'an arrow to send through, as "x y"', opt: true, unsaid: '3 1' } }, end: 1,
    check: ({ A, x }) => (!two(A) ? 'this picture takes a 2 by 2 matrix, one row "a b" each' : two(A)!.flat().every((v) => v === 0) ? 'all zeros: everything goes to zero' : pair(x) ? undefined : 'write x as "3 1"'),
    parts: ({ A, x }, z) => {
      const a = two(A)!, v = pair(x)!, full = Math.abs(a[0]![0]! * a[1]![1]! - a[0]![1]! * a[1]![0]!) > 1e-9, row = (a[0]!.some((n) => n !== 0) ? a[0]! : a[1]!) as [number, number], col = (a[0]![0] !== 0 || a[1]![0] !== 0 ? [a[0]![0]!, a[1]![0]!] : [a[0]![1]!, a[1]![1]!]) as [number, number], out: [number, number] = [a[0]![0]! * v[0] + a[0]![1]! * v[1], a[1]![0]! * v[0] + a[1]![1]! * v[1]], k = (v[0] * row[0] + v[1] * row[1]) / (row[0] ** 2 + row[1] ** 2), r: [number, number] = full ? v : [k * row[0], k * row[1]], S = wide([v, r, [v[0] - r[0], v[1] - r[1]]], 1.35), T = wide([out, [1, 1]], 1.35)
      const through0 = (id: string, [dx, dy]: readonly [number, number], R: number, tone: string, more: Record<string, string | number | boolean>): Part => { const f = R / Math.max(Math.abs(dx), Math.abs(dy)); return p('line', id, { x: neat(-dx * f), y: neat(-dy * f), x2: neat(dx * f), y2: neat(dy * f), tone, thick: true, ...more }) }, tag = (id: string, [dx, dy]: readonly [number, number], R: number, text: string, tone: string, more: Record<string, string | number | boolean>): Part => { const f = -R * 0.72 / Math.max(Math.abs(dx), Math.abs(dy)); return p('text', id, { x: neat(dx * f), y: neat(dy * f), text, tone, side: Math.abs(dy) > Math.abs(dx) ? 'right' : 'above', ...more }) }
      return [
        p('axes', 'before', { x: [neat(-S), neat(S)], y: [neat(-S), neat(S)], equal: true, xLabel: z('进去之前', 'before'), yLabel: '' }), ...(full ? [p('text', 'nrow', { x: neat(-S * 0.55), y: neat(S * 0.8), text: z('行空间是整个平面', 'row space: the whole plane'), tone: 'blue', in: 'before', side: 'right' })] : [through0('row', row, S, 'blue', { in: 'before' }), tag('nrow', row, S, z('行空间', 'row space'), 'blue', { in: 'before' }), through0('nul', [-row[1], row[0]], S, 'hot', { in: 'before' }), tag('nnul', [row[1], -row[0]], S, z('零空间', 'null space'), 'hot', { in: 'before' })]),
        ...(full ? [] : [p('line', 'd1', { x: neat(r[0]), y: neat(r[1]), x2: v[0], y2: v[1], dash: true, tone: 'muted', in: 'before' }), ...arrow('xr', [0, 0], r, 'blue', { in: 'before' }), ...arrow('xn', [0, 0], [v[0] - r[0], v[1] - r[1]], 'hot', { in: 'before' })]), ...arrow('x', [0, 0], v, 'ink', { in: 'before' }), p('text', 'nx', { x: v[0], y: v[1], text: 'x', side: 'right', tone: 'ink', in: 'before' }),
        p('axes', 'after', { x: [neat(-T), neat(T)], y: [neat(-T), neat(T)], equal: true, xLabel: z('出来以后', 'after'), yLabel: '', show: 1 }), ...(full ? [p('text', 'ncol', { x: neat(-T * 0.55), y: neat(T * 0.8), text: z('列空间是整个平面', 'column space: the whole plane'), tone: 'green', in: 'after', side: 'right', show: 1 })] : [through0('col', col, T, 'green', { in: 'after', show: 1 }), tag('ncol', col, T, z('列空间', 'column space'), 'green', { in: 'after', show: 1 })]), ...arrow('Ax', [0, 0], out, 'ink', { in: 'after', show: 1 }), p('text', 'nAx', { x: neat(out[0]), y: neat(out[1]), text: 'Ax', side: 'right', tone: 'ink', in: 'after', show: 1 }),
        p('read', 'rank', { is: full ? 2 : 1, text: z('秩', 'rank'), ask: true }), p('read', 'nul', { is: full ? 0 : 1, text: z('零空间几维', 'null space dimension') }), p('read', 'out', { is: 0, text: 'Ax', options: [`(${ratio(tidy(out[0]))}, ${ratio(tidy(out[1]))})`], show: 1 }),
      ]
    },
  }),
  material<{ A: string[]; x: string; n: number }>({
    name: 'diagonal-steps', title: ['对角化：换到特征方向上，只剩伸缩', 'Diagonalizing: along the eigenvectors it only stretches'], course: 'linear algebra',
    cue: /对角化|相似(?:标准形|对角|矩阵|变换)|P\s*(?:\^\{?-1\}?|⁻¹)\s*A\s*P|矩阵(?:的)?(?:高次)?幂|A\s*\^\{?n\}?|diagonali[sz]|similar matri|powers? of (?:a|the) matrix|eigendecomposition/i,
    shows: 'an arrow taken apart along the two eigenvectors, each part only stretched by its own number, and put together again: that is A, or A many times over',
    inputs: { A: { value: ['2 1', '1 2'], most: 2, is: 'rows of a 2 by 2 matrix' }, x: { value: '3 1', is: 'an arrow, as "x y"', opt: true, unsaid: '3 1' }, n: num(1, 1, 50, ['乘几次 A', 'how many times A'], { step: 1, opt: true, unsaid: 1 }) }, end: 2,
    check: ({ A, x }) => (!two(A) ? 'this picture takes a 2 by 2 matrix, one row "a b" each' : !eigenPair(two(A)!) ? 'this one has no two real eigenvector directions, so it cannot be diagonalized over the reals' : pair(x) && pair(x)!.some((v) => v !== 0) ? undefined : 'write x as "3 1", not zero'),
    parts: ({ A, x, n }, z) => {
      const e = eigenPair(two(A)!)!, v = pair(x)!, [u, w] = [e[0]!.way, e[1]!.way], D = u[0] * w[1] - u[1] * w[0], c1 = (v[0] * w[1] - v[1] * w[0]) / D, c2 = (u[0] * v[1] - u[1] * v[0]) / D, at = (c: number, q: readonly [number, number]): [number, number] => [c * q[0], c * q[1]], a1 = at(c1, u), a2 = at(c2, w), b1 = at(c1 * e[0]!.value ** n, u), b2 = at(c2 * e[1]!.value ** n, w), out: [number, number] = [b1[0] + b2[0], b1[1] + b2[1]], S = wide([v, a1, a2, out, b1, b2], 1.15), name = n === 1 ? 'Ax' : `A${[...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!).join('')}x`
      const ray = (id: string, [dx, dy]: readonly [number, number], tone: string): Part => { const f = S / Math.max(Math.abs(dx), Math.abs(dy)); return p('line', id, { x: neat(-dx * f), y: neat(-dy * f), x2: neat(dx * f), y2: neat(dy * f), tone, dash: true }) }, side = (q: readonly [number, number]): string => (q[0] < 0 ? 'left' : 'right')
      return [
        p('axes', 'plane', { x: [neat(-S), neat(S)], y: [neat(-S), neat(S)], equal: true, xLabel: '', yLabel: '' }), ray('r1', u, 'green'), ray('r2', w, 'violet'), p('line', 's1', { x: neat(a1[0]), y: neat(a1[1]), x2: v[0], y2: v[1], dash: true, tone: 'muted', hide: 2 }), p('line', 's2', { x: neat(a2[0]), y: neat(a2[1]), x2: v[0], y2: v[1], dash: true, tone: 'muted', hide: 2 }),
        ...arrow('a1', [0, 0], a1, 'green', { hide: 1 }), ...arrow('a2', [0, 0], a2, 'violet', { hide: 1 }), ...arrow('b1', [0, 0], b1, 'green', { show: 1 }), ...arrow('b2', [0, 0], b2, 'violet', { show: 1 }), ...arrow('x', [0, 0], v, 'ink'), p('text', 'nx', { x: v[0], y: v[1], text: 'x', side: side(v), tone: 'ink' }), p('line', 't1', { x: neat(b1[0]), y: neat(b1[1]), x2: neat(out[0]), y2: neat(out[1]), dash: true, tone: 'hot', show: 2 }), p('line', 't2', { x: neat(b2[0]), y: neat(b2[1]), x2: neat(out[0]), y2: neat(out[1]), dash: true, tone: 'hot', show: 2 }), ...arrow('out', [0, 0], out, 'hot', { show: 2 }), p('text', 'no', { x: neat(out[0]), y: neat(out[1]), text: name, side: side(out), tone: 'hot', show: 2 }),
        p('read', 'D', { is: 0, text: z('伸缩（D 的对角线）', 'stretches (diagonal of D)'), options: [`${ratio(e[0]!.value)}${z('，', ', ')}${ratio(e[1]!.value)}`] }), p('read', 'P', { is: 0, text: z('方向（P 的两列）', 'directions (columns of P)'), options: [`(${u.map(ratio).join(', ')}) (${w.map(ratio).join(', ')})`] }), p('read', 'out', { is: 0, text: name, options: [`(${ratio(tidy(out[0]))}, ${ratio(tidy(out[1]))})`], show: 2, ask: true }),
      ]
    },
  }),
  material<{ tall: number[]; inner: number[]; wide: number[] }>({
    name: 'block-product', title: ['分块相乘：把一块当成一个数', 'Multiplying in blocks'], course: 'linear algebra',
    cue: /分块(?:矩阵|相乘|乘法)|(?:矩阵|块).{0,4}分块|block matri|partitioned matri|blockwise/i,
    shows: 'two matrices cut into four blocks each; every block of the product is "row of blocks times column of blocks", just as with numbers, as long as the cuts fit',
    inputs: { tall: { value: [2, 1], most: 2, is: 'rows in the upper and lower blocks of A' }, inner: { value: [2, 2], most: 2, is: 'where A is cut across, which B has to be cut down the same way' }, wide: { value: [1, 2], most: 2, is: 'columns in the left and right blocks of B' } }, end: 4,
    check: ({ tall, inner, wide: w }) => ([tall, inner, w].some((one) => one.length !== 2 || one.some((v) => !Number.isInteger(v) || v < 1 || v > 6)) ? 'two whole numbers from 1 to 6 each' : undefined),
    parts: ({ tall, inner, wide: w }, z) => {
      const big = Math.max(tall[0]! + tall[1]!, inner[0]! + inner[1]!, w[0]! + w[1]!), u = Math.min(0.9, 4 / big), gap = 0.4, parts = (s: readonly number[]): { at: number; size: number }[] => { const q = s.map((v) => Math.max(0.95, v * u)); return [{ at: q[0]! / 2, size: q[0]! }, { at: q[0]! + q[1]! / 2, size: q[1]! }] }, [R, K, C] = [parts(tall), parts(inner), parts(w)], [sr, sk, sc] = [R, K, C].map((one) => one[0]!.size + one[1]!.size) as [number, number, number], order = [[0, 0], [0, 1], [1, 0], [1, 1]] as const
      const block = (id: string, x: number, y: number, bw: number, bh: number, text: string, tone: string, more: Record<string, string | number | boolean> = {}): Part => p('box', id, { x: neat(x), y: neat(y), w: neat(bw * 0.97), h: neat(bh * 0.97), square: true, text, tone, ...more })
      const pieces = [...[0, 1].flatMap((i) => [0, 1].map((k) => ({ id: `a${i}${k}`, x: -gap - sk + K[k]!.at, y: -R[i]!.at, w: K[k]!.size, h: R[i]!.size, text: `A${SUB[i + 1]}${SUB[k + 1]}`, tone: 'blue', on: (s: number) => order[s]![0] === i }))), ...[0, 1].flatMap((k) => [0, 1].map((j) => ({ id: `b${k}${j}`, x: C[j]!.at, y: gap + sk - K[k]!.at, w: C[j]!.size, h: K[k]!.size, text: `B${SUB[k + 1]}${SUB[j + 1]}`, tone: 'green', on: (s: number) => order[s]![1] === j })))]
      return [
        p('space', 'sheet', { x: [neat(-gap - sk - 0.25), neat(sc + 0.25)], y: [neat(-sr - 0.9), neat(gap + sk + 0.2)] }), ...pieces.flatMap((one) => [block(one.id, one.x, one.y, one.w, one.h, one.text, one.tone), ...range(4).filter((s) => one.on(s)).map((s) => block(`${one.id}h${s}`, one.x, one.y, one.w, one.h, one.text, 'hot', { fill: true, show: s + 1, ...(s < 3 ? { hide: s + 2 } : {}) }))]),
        ...order.map(([i, j], s) => block(`c${i}${j}`, C[j]!.at, -R[i]!.at, C[j]!.size, R[i]!.size, `C${SUB[i + 1]}${SUB[j + 1]}`, 'hot', { show: s + 1 })), line(0, neat((sc - gap - sk) / 2), neat(-sr - 0.45), z('A 竖着切的地方，B 横着也得切在那儿', 'cut B across where A is cut down')), ...order.map(([i, j], s) => line(s + 1, neat((sc - gap - sk) / 2), neat(-sr - 0.45), [1, 2].map((k) => `A${SUB[i + 1]}${SUB[k]}B${SUB[k]}${SUB[j + 1]}`).join(' + ') + z(`，${tall[i]} 行 ${w[j]} 列`, `, ${tall[i]} by ${w[j]}`), s === 3)),
        p('read', 'size', { is: 0, text: z('大小', 'sizes'), options: [`${tall[0]! + tall[1]!}×${inner[0]! + inner[1]!}${z(' 乘 ', ' times ')}${inner[0]! + inner[1]!}×${w[0]! + w[1]!}${z(' 得 ', ' gives ')}${tall[0]! + tall[1]!}×${w[0]! + w[1]!}`] }),
      ]
    },
  }),
]
