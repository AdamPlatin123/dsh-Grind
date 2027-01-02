/** 化学原理第二批：分子极性、弱酸电离、沉淀溶解、密堆积、配合物、锈蚀、氢键、金属键、有效碰撞、胶体、电子转移、质子转移。 */
import { powers } from './kit-charge.js'
import { during, line, neat, num, p, range, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

type Spot = readonly [number, number]
type More = Record<string, string | number | boolean>
const tidy = (v: number, n = 4): number => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-15 ? 0 : t }
const only = (k: number, last: number): Record<string, number> => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) } }
const ball = (id: string, x: number, y: number, r: number, text: string, tone: string, more: More = {}): Part[] => [p('circle', id, { x: neat(x), y: neat(y), r, fill: true, tone, ...more }), ...(text ? [p('text', `${id}t`, { x: neat(x), y: neat(y), text, tone: 'ink', ...more })] : [])]
const tetra: readonly (readonly [number, number, number])[] = [[0, 1, 0], [-0.92, -0.3, 0], [0.15, -0.85, 0], [0.92, -0.22, 0]], flat = (a: number): readonly [number, number, number] => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0]
/** 分子：中间的原子、四周的原子和方向、每根键的电子偏向外面（1）还是里面（-1）、量出来的偶极矩（D）。 */
const MOLECULES: Readonly<Record<string, readonly [string, readonly string[], readonly (readonly [number, number, number])[], readonly number[], number, string, string]>> = {
  'H₂O': ['O', ['H', 'H'], [flat(217.75), flat(322.25)], [-1, -1], 1.85, '折线形', 'bent'], 'CO₂': ['C', ['O', 'O'], [flat(180), flat(0)], [1, 1], 0, '直线形', 'linear'], 'NH₃': ['N', ['H', 'H', 'H'], tetra.slice(1), [-1, -1, -1], 1.47, '三角锥形', 'pyramid'], 'CH₄': ['C', ['H', 'H', 'H', 'H'], tetra, [-1, -1, -1, -1], 0, '正四面体', 'tetrahedron'],
  'CCl₄': ['C', ['Cl', 'Cl', 'Cl', 'Cl'], tetra, [1, 1, 1, 1], 0, '正四面体', 'tetrahedron'], 'CHCl₃': ['C', ['H', 'Cl', 'Cl', 'Cl'], tetra, [-1, 1, 1, 1], 1.04, '四面体', 'tetrahedron'], 'BF₃': ['B', ['F', 'F', 'F'], [flat(90), flat(210), flat(330)], [1, 1, 1], 0, '平面三角形', 'flat triangle'], 'SO₂': ['S', ['O', 'O'], [flat(210.25), flat(329.75)], [1, 1], 1.63, '折线形', 'bent'], 'H₂S': ['S', ['H', 'H'], [flat(224), flat(316)], [-1, -1], 0.97, '折线形', 'bent'], HCl: ['Cl', ['H'], [flat(180)], [-1], 1.08, '直线形', 'linear'],
}
/** 弱酸电离：x² = Ka(c − x)。 */
export const freeH = (Ka: number, c: number): number => (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * c)) / 2
/** 氢化物的沸点，第二到第五周期，℃。 */
const BOIL: Readonly<Record<string, readonly [readonly string[], readonly number[]]>> = { 'group 14': [['CH₄', 'SiH₄', 'GeH₄', 'SnH₄'], [-161.5, -111.9, -88.1, -52]], 'group 15': [['NH₃', 'PH₃', 'AsH₃', 'SbH₃'], [-33.3, -87.7, -62.5, -17]], 'group 16': [['H₂O', 'H₂S', 'H₂Se', 'H₂Te'], [100, -60.3, -41.3, -2.2]], 'group 17': [['HF', 'HCl', 'HBr', 'HI'], [19.5, -85.1, -66.8, -35.4]] }
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** 能量分布：能量至少有 a 倍 RT 的分子占多少。 */
export const above = (a: number): number => { let s = 0; const n = 4000, top = a + 40, h = (top - a) / n; for (let i = 0; i <= n; i += 1) { const e = a + i * h; s += (i % n ? 1 : 0.5) * 2 * Math.sqrt(e / Math.PI) * Math.exp(-e) } return s * h }
const ion = (name: string, n: number): string => `${name}${n === 0 ? '' : `${Math.abs(n) === 1 ? '' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.abs(n)]}${n > 0 ? '⁺' : '⁻'}`}`
const readChange = (text: string): { name: string; a: number; b: number } | undefined => { const m = /^\s*(\S+)\s+([+\-−]?\d)\s+([+\-−]?\d)\s*$/.exec(text); return m ? { name: m[1]!, a: Number(m[2]!.replace('−', '-')), b: Number(m[3]!.replace('−', '-')) } : undefined }
const readPair = (text: string): { a: string; b: string; pk: number } | undefined => { const m = /^\s*(\S+)\s+(\S+)\s+([+\-−]?\d*\.?\d+)\s*$/.exec(text); return m ? { a: m[1]!, b: m[2]!, pk: Number(m[3]!.replace('−', '-')) } : undefined }

export const BONDS: readonly Material[] = [
  material<{ molecule: string }>({
    name: 'polar-sum', title: ['分子极性：几根键的偏向能不能抵消', 'Is the molecule polar'], course: 'chemistry',
    cue: /(?:分子|键)(?:的)?极性|(?:非)?极性(?:分子|键|共价键)|偶极(?:矩)?|polar(?:ity)? (?:of )?(?:molecule|bond)|(?:non)?polar molecule|dipole moment/i,
    shows: 'a molecule in its real shape with an arrow on each bond towards the atom that pulls harder, then the arrows added up: some cancel, some leave a polar molecule',
    inputs: { molecule: { value: 'H₂O', pick: Object.keys(MOLECULES) } }, end: 2,
    parts: ({ molecule }, z) => {
      const [mid, tips, ways, pulls, D, cn, en] = MOLECULES[molecule]!, r = 2.1, at = ([x, y, d]: readonly [number, number, number]): Spot => [neat(r * (x + d * 0.3)), neat(r * (y - d * 0.3))], spots = ways.map(at), lift = ways.length === 2 && ways[0]![1] < -0.1 ? 0.7 : ways.length === 3 && molecule === 'NH₃' ? 0.6 : ways.length === 4 ? 0.4 : 0
      const sum = pulls.reduce<[number, number]>((s, way, i) => [s[0] + way * spots[i]![0], s[1] + way * spots[i]![1]], [0, 0]), len = Math.hypot(...sum), u: Spot = ways.length > 2 ? [0, molecule === 'NH₃' ? 1 : -1] : [sum[0] / (len || 1), sum[1] / (len || 1)], base: Spot = [3.6, 0]
      return [
        p('space', 'sheet', { x: [-3.4, 4.8], y: [-2.7, 2.9] }), ...spots.map(([x, y], i) => p('line', `b${i}`, { x: 0, y: lift, x2: x, y2: neat(y + lift), tone: 'muted', thick: true })), ...ball('c', 0, lift, 0.45, mid, 'blue'), ...spots.flatMap(([x, y], i) => ball(`a${i}`, x, y + lift, 0.38, tips[i]!, tips[i] === 'H' ? 'muted' : 'green')),
        ...spots.map(([x, y], i) => { const L = Math.hypot(x, y), [ux, uy] = [x / L, y / L], [nx, ny] = [-uy * 0.34, ux * 0.34], [s, e] = pulls[i]! > 0 ? [0.5, L - 0.45] : [L - 0.45, 0.5]; return p('arrow', `d${i}`, { x: neat(ux * s + nx), y: neat(uy * s + ny + lift), x2: neat(ux * e + nx), y2: neat(uy * e + ny + lift), tone: 'hot', show: 1 }) }),
        ...(D > 0 ? [p('arrow', 'net', { x: neat(base[0] - u[0] * 0.9), y: neat(base[1] - u[1] * 0.9), x2: neat(base[0] + u[0] * 0.9), y2: neat(base[1] + u[1] * 0.9), tone: 'hot', thick: true, show: 2 }), p('text', 'nn', { x: base[0], y: neat(Math.abs(u[1]) * 0.9 + 0.4), text: z('合起来', 'together'), tone: 'hot', show: 2 })] : [p('text', 'nn', { x: base[0], y: 0, text: z('抵消了', 'cancel'), tone: 'hot', show: 2 })]),
        line(0, 0.5, -2.35, z(`${molecule}：${cn}`, `${molecule}: ${en}`)), line(1, 0.5, -2.35, z('箭头指向更会拉电子的那个', 'arrows point to the stronger puller')), line(2, 0.5, -2.35, D > 0 ? z('抵消不掉，分子有极性', 'they do not cancel: polar') : z('形状对称，正好抵消', 'symmetric, so they cancel'), true),
        p('read', 'D', { is: D, text: z('偶极矩', 'dipole moment'), unit: 'D', show: 2 }), p('read', 'so', { is: D > 0 ? 0 : 1, text: z('这个分子', 'the molecule is'), options: z('有极性|没有极性', 'polar|not polar').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ Ka: number; c: number }>({
    name: 'weak-acid', title: ['弱酸电离：越稀，电离得越多', 'How much of a weak acid ionises'], course: 'chemistry',
    cue: /(?:弱(?:酸|碱|电解质)|醋酸|乙酸).{0,8}(?:电离|解离|稀释|平衡)|电离(?:度|平衡|常数)|稀释(?:定律|弱酸)|解离(?:度|常数)|\bK\s*a\b|weak (?:acid|base|electrolyte)|(?:degree|percent) (?:of )?(?:ioni[sz]ation|dissociation)|acid dissociation|ostwald dilution/i,
    shows: 'the share of a weak acid that has let go of its H⁺ at each concentration: diluting ten times raises the share, yet there is less H⁺ in each litre',
    inputs: { Ka: num(1.8e-5, 1e-14, 1, ['电离常数', 'acid constant'], { is: 'acetic acid by default' }), c: num(0.1, 1e-4, 10, ['浓度', 'concentration'], { step: 0.05, unit: 'mol/L' }) }, end: 1,
    check: ({ Ka, c }) => (freeH(Ka, c / 10) < 3e-7 ? 'so little H⁺ that the water itself matters: take a stronger acid or a higher concentration' : undefined),
    parts: ({ Ka, c }, z) => {
      const part = (v: number): number => 100 * freeH(Ka, v) / v, a = part(c), b = part(c / 10), g = Math.log10(c), lo = Math.floor(g - 1.3), hi = Math.ceil(g + 0.3) || -0.02, top = Math.min(105, part(10 ** lo) * 1.1), pH = (v: number): number => -Math.log10(freeH(Ka, v))
      return [
        p('axes', 'plane', { x: [lo, hi], y: [0, neat(top)], xLabel: 'lg c', yLabel: z('电离了 / %', 'ionised / %') }), p('poly', 'curve', { points: through(range(61).map((i) => { const x = lo + (hi - lo) * i / 60; return [x, part(10 ** x)] as const })), open: true, thick: true, tone: 'blue' }), p('dot', 'A', { x: neat(g), y: neat(a), tone: 'hot', text: z('现在', 'now') }), p('dot', 'B', { x: neat(g - 1), y: neat(b), tone: 'green', text: z('稀释 10 倍', '10× diluted'), show: 1 }), p('arrow', 'go', { x: neat(g - 0.08), y: neat(a + (b - a) * 0.08), x2: neat(g - 0.92), y2: neat(a + (b - a) * 0.92), tone: 'muted', show: 1, bend: 0.15 }),
        p('read', 'a', { is: tidy(a), text: z('电离度', 'ionised'), unit: '%' }), p('read', 'pH', { is: tidy(pH(c)), text: 'pH' }), p('read', 'a2', { is: tidy(b), text: z('稀释后', 'diluted'), unit: '%', show: 1, ask: true }), p('read', 'pH2', { is: tidy(pH(c / 10)), text: 'pH', show: 1 }),
      ]
    },
  }),
  material<{ salt: string; Ksp: number; M: number; X: number; m: number; n: number }>({
    name: 'drop-or-dissolve', title: ['沉淀还是溶解：拿离子积和 Ksp 比', 'Precipitate or not'], course: 'chemistry',
    cue: /沉淀.{0,4}溶解(?:的)?平衡|溶度积|离子积|K\s*_?\s*sp|(?:会不会|能否|是否).{0,4}沉淀|分步沉淀|沉淀(?:的)?(?:生成|转化)|solubility product|ion product|(?:will|does) .{0,20}precipitat|selective precipitation/i,
    shows: 'every pair of ion concentrations that can just stay dissolved forms a curve: a mixture above it drops solid until it lands on the curve, one below it can still take more',
    inputs: { salt: { value: 'AgCl', is: 'name of the solid', opt: true, unsaid: '' }, Ksp: num(1.8e-10, 1e-60, 10, ['溶度积', 'solubility product']), M: num(2e-5, 1e-30, 20, ['金属离子浓度', 'metal ion'], { unit: 'mol/L' }), X: num(2e-5, 1e-30, 20, ['阴离子浓度', 'anion'], { unit: 'mol/L' }), m: num(1, 1, 3, ['式子里金属离子几个', 'metal ions in the formula'], { step: 1, opt: true, unsaid: 1 }), n: num(1, 1, 3, ['式子里阴离子几个', 'anions in the formula'], { step: 1, opt: true, unsaid: 1 }) },
    parts: ({ salt, Ksp, M, X, m: a, n: b }, z) => {
      const m = Math.round(a), n = Math.round(b), Q = M ** m * X ** n, rim = (x: number): number => (Ksp / x ** m) ** (1 / n), s = (Ksp / (m ** m * n ** n)) ** (1 / (m + n)), W = Math.max(M * 1.7, 2.6 * m * s), H = Math.max(X * 1.7, 2.6 * n * s), e = Math.floor(Math.log10(Math.max(W, H))), k = 10 ** -e, so = Math.abs(Math.log10(Q / Ksp)) < 0.005 ? 2 : Q > Ksp ? 0 : 1, sup = powers(10 ** e).replace(/^1×/, ''), xs = range(81).map((i) => W * (0.004 + 0.996 * (i / 80) ** 2)).filter((x) => rim(x) <= H)
      // 溶解的话，两种离子按 m : n 变到线上
      let [lo, hi] = [0, Math.min(M / m, X / n)]; for (let i = 0; i < 80; i += 1) { const t = (lo + hi) / 2; if ((M - m * t) ** m * (X - n * t) ** n > Ksp) lo = t; else hi = t }
      return [
        p('axes', 'plane', { x: [0, neat(W * k)], y: [0, neat(H * k)], xLabel: z('金属离子', 'metal ion'), yLabel: z(`阴离子 / ${sup} mol/L`, `anion / ${sup} mol/L`) }), ...(xs.length > 1 ? [p('poly', 'rim', { points: through(xs.map((x) => [x * k, rim(x) * k] as const)), open: true, thick: true, tone: 'blue' })] : []), p('dot', 'now', { x: neat(M * k), y: neat(X * k), tone: 'hot', text: z('混合时', 'mixed') }),
        ...(so === 0 ? [p('arrow', 'fall', { x: neat(M * k), y: neat(X * k), x2: neat((M - m * hi) * k), y2: neat((X - n * hi) * k), tone: 'green', thick: true }), p('dot', 'end', { x: neat((M - m * hi) * k), y: neat((X - n * hi) * k), tone: 'green' })] : []),
        p('read', 'Q', { is: 0, text: z('离子积 Q', 'ion product Q'), options: [powers(tidy(Q, 3))] }), p('read', 'K', { is: 0, text: salt ? `K(${salt})` : 'Ksp', options: [powers(tidy(Ksp, 3))] }), p('read', 'so', { is: so, text: z('所以', 'so'), options: z('要沉淀|不沉淀，还能溶|刚好饱和', 'solid drops|no solid, more can dissolve|just saturated').split('|'), ask: true }),
      ]
    },
  }),
  material<{ how: string }>({
    name: 'packed-balls', title: ['金属怎么堆得最密：第三层放哪儿', 'Packing metal atoms as closely as possible'], course: 'chemistry',
    cue: /密堆积|最密堆|(?:六方|立方)(?:最)?(?:密)?堆|ABAB|ABCABC|(?:空间|堆积)(?:利用率|方式)|close[- ]pack|\b(?:hcp|ccp)\b|packing (?:efficiency|fraction)/i,
    shows: 'layers of equal balls seen from above: the second layer sits in the hollows of the first, and the third either stands over the first again or over the hollows left empty',
    inputs: { how: { value: 'ABAB', pick: ['ABAB', 'ABCABC'] } }, end: 2,
    parts: ({ how }, z) => {
      const hex = how === 'ABAB', h = Math.sqrt(3) / 2, spots = (dx: number, dy: number, rows: readonly (readonly [number, number, number])[]): Spot[] => rows.flatMap(([row, from, count]) => range(count).map((i): Spot => [from + i + dx, row * h + dy])), A = spots(0, 0, [[-1, -1.5, 4], [0, -2, 5], [1, -1.5, 4], [2, -1, 3], [-2, -1, 3]]), B = spots(0.5, h / 3, [[-1, -1.5, 3], [0, -1, 2], [0, -2, 1], [0, 1, 1], [1, -1.5, 3]]), C = hex ? A.filter(([x, y]) => Math.hypot(x, y) < 1.1) : spots(0, 2 * h / 3, [[-1, -0.5, 2], [0, -1, 1], [0, 0, 1], [0, 1, 1]]), k = 1.5
      const lay = (id: string, list: readonly Spot[], tone: string, show: number): Part[] => list.flatMap(([x, y], i) => [p('circle', `${id}${i}`, { x: neat(x * k), y: neat(y * k), r: neat(k / 2), fill: show !== 1, tone, ...(show ? { show } : {}) })])
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-4.4, 3.5] }), ...lay('a', A, 'muted', 0), ...lay('b', B, 'blue', 1), ...lay('c', C, 'hot', 2), line(0, 0, -4, z('第一层 A：每个球挨着六个', 'layer A: each touches six')), line(1, 0, -4, z('第二层 B（蓝）：坐进一半的凹坑', 'layer B (blue) sits in half the hollows')), line(2, 0, -4, hex ? z('第三层（橙）又正对着第一层', 'the third (orange) is over the first') : z('第三层（橙）坐进另一半凹坑', 'the third (orange) takes the other hollows'), true),
        p('read', 'n', { is: 12, text: z('每个球挨着几个', 'neighbours of each'), show: 2, ask: true }), p('read', 'full', { is: tidy(100 * Math.PI / (3 * Math.SQRT2)), text: z('占满空间的', 'space filled'), unit: '%', show: 2 }), p('read', 'like', { is: 0, text: z('比如', 'such as'), options: [hex ? 'Mg、Zn、Ti' : 'Cu、Ag、Au、Al'], show: 2 }),
      ]
    },
  }),
  material<{ metal: string; charge: number; ligands: string[]; shape: string }>({
    name: 'complex-shape', title: ['配合物：中间一个，周围几个，怎么站', 'The shape of a complex'], course: 'chemistry',
    cue: /配(?:位)?(?:合物|离子|位数|位体|体(?!.{0,2}门控))|络(?:合物|离子)|中心离子|(?:八面体|平面正方形).{0,8}(?:配|构型|场)?|内界|外界|coordination (?:compound|number|complex|sphere)|ligands?\b|complex ion|octahedral|square planar/i,
    shows: 'a metal ion with its ligands standing around it in a six-cornered, four-cornered or straight shape, the charge added up, and whether two like ones are side by side or opposite',
    inputs: { metal: { value: 'Co', is: 'symbol of the metal' }, charge: num(3, 0, 8, ['金属的电荷', 'charge of the metal'], { step: 1 }), ligands: { value: ['Cl -1', 'NH₃ 0', 'Cl -1', 'NH₃ 0', 'NH₃ 0', 'NH₃ 0'], most: 6, is: '2, 4 or 6, each "name charge"; 1st and 2nd stand opposite each other, so do 3rd and 4th, 5th and 6th' }, shape: { value: 'tetrahedral', pick: ['tetrahedral', 'square planar'], opt: true } }, end: 1,
    check: ({ ligands }) => (![2, 4, 6].includes(ligands.length) ? 'give 2, 4 or 6 ligands' : ligands.some((one) => !/^\S+(?:\s+[+\-−]?\d)?$/.test(one.trim())) ? 'write each ligand as "NH₃ 0" or "Cl -1"' : undefined),
    parts: ({ metal, charge, ligands, shape }, z) => {
      const list = ligands.map((one) => { const [name, q = '0'] = one.trim().split(/\s+/); return { name: name!, q: Number(q.replace('−', '-')) } }), n = list.length, flat4 = n === 4 && shape === 'square planar', spots: readonly Spot[] = n === 6 ? [[0, 2.2], [0, -2.2], [-2.1, -0.75], [2.1, 0.75], [1.5, -0.95], [-1.5, 0.95]] : n === 2 ? [[-2.3, 0], [2.3, 0]] : flat4 ? [[-2, -0.95], [2, 0.95], [1.6, -0.95], [-1.6, 0.95]] : [[0, 2.2], [-2, -0.7], [0.75, -1.75], [2.05, -0.35]], ring = n === 6 ? [2, 4, 3, 5] : flat4 ? [0, 2, 1, 3] : [], total = Math.round(charge) + list.reduce((s, l) => s + l.q, 0), tones = ['green', 'hot', 'violet', 'muted'], kinds = [...new Set(list.map((l) => l.name))]
      const pair = kinds.find((k) => list.filter((l) => l.name === k).length === 2), at = list.flatMap((l, i) => (l.name === pair ? [i] : [])), iso = pair && kinds.length === 2 && (n === 6 || flat4) ? (Math.floor(at[0]! / 2) === Math.floor(at[1]! / 2) ? 1 : 0) : -1, formulaText = `[${metal}${kinds.map((k) => { const c = list.filter((l) => l.name === k).length, s = c > 1 ? '₀₁₂₃₄₅₆'[c] : ''; return /[A-Z].*[A-Z₀-₉]/.test(k) && c > 1 ? `(${k})${s}` : `${k}${s}` }).join('')}]${ion('', total)}`
      return [
        p('space', 'sheet', { x: [-3.7, 3.7], y: [-3.5, 2.9] }), ...(ring.length ? [p('poly', 'plane', { points: through(ring.map((i) => spots[i]!)), fill: true, tone: 'blue' })] : []), ...spots.map(([x, y], i) => p('line', `b${i}`, { x: 0, y: 0, x2: neat(x), y2: neat(y), tone: 'ink', thick: true })), ...ball('M', 0, 0, 0.5, metal, 'blue'), ...spots.flatMap(([x, y], i) => ball(`l${i}`, x, y, 0.46, list[i]!.name, tones[kinds.indexOf(list[i]!.name) % 4]!)), p('text', 'f', { x: 0, y: -3.1, text: formulaText, big: true, tone: 'hot', show: 1 }),
        p('read', 'n', { is: n, text: z('配位数', 'coordination number') }), p('read', 'form', { is: 0, text: z('形状', 'shape'), options: [n === 6 ? z('正八面体', 'octahedral') : n === 2 ? z('直线形', 'linear') : flat4 ? z('平面正方形', 'square planar') : z('正四面体', 'tetrahedral')] }), p('read', 'q', { is: total, text: z('总电荷', 'overall charge'), show: 1, ask: true }), ...(iso >= 0 ? [p('read', 'iso', { is: iso, text: z(`两个 ${pair}`, `the two ${pair}`), options: z('挨着：顺式|正对着：反式', 'side by side: cis|opposite: trans').split('|'), show: 1 })] : []),
      ]
    },
  }),
  material<{ how: string }>({
    name: 'rust-cell', title: ['铁怎么锈的：水滴下面藏着一个电池', 'Rusting is a small battery'], course: 'chemistry',
    cue: /(?:金属|钢铁|电化学|吸氧|析氢)(?:的)?(?:腐蚀|生锈|锈蚀|防护|防腐)|铁(?:为什么)?(?:会)?生锈|牺牲阳极|阴极保护|镀(?:锌|锡)|(?:metal |galvanic |electrochemical )?corrosion|rusting|sacrificial anode|cathodic protection|galvani[sz]/i,
    shows: 'iron under a drop of water: metal dissolves at one place, its electrons run through the iron to another place where oxygen takes them. A scratched coat of zinc or tin decides which metal goes',
    inputs: { how: { value: 'bare iron', pick: ['bare iron', 'scratched zinc coat', 'scratched tin coat'] } }, end: 3,
    parts: ({ how }, z) => {
      const bare = how === 'bare iron', zinc = how.includes('zinc'), name = zinc ? 'Zn' : 'Sn', loses = zinc ? -2.55 : 0, takes = bare ? 1.9 : zinc ? 0 : 2.55, goes = zinc ? 'Zn' : 'Fe'
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-3.5, 2.9] }), p('box', 'iron', { x: 0, y: -1.55, w: 8.4, h: 1.7, square: true, fill: true, tone: 'muted' }), p('text', 'nFe', { x: -3.6, y: -2.05, text: bare ? z('铁', 'iron') : 'Fe', tone: 'ink' }), ...(bare ? [] : [p('box', 'cl', { x: -2.75, y: -0.45, w: 2.9, h: 0.5, square: true, fill: true, tone: 'violet' }), p('box', 'cr', { x: 2.75, y: -0.45, w: 2.9, h: 0.5, square: true, fill: true, tone: 'violet' }), p('text', 'nc', { x: -3.7, y: -0.45, text: name, tone: 'ink' })]),
        p('poly', 'drop', { points: through([[-3.3, bare ? -0.7 : -0.2], ...range(21).map((i): Spot => { const a = Math.PI * (1 - i / 20); return [3.3 * Math.cos(a), (bare ? -0.7 : -0.2) + 2 * Math.sin(a) ** 0.8] }), [3.3, bare ? -0.7 : -0.2], ...(bare ? [] : [[1.3, -0.2], [1.3, -0.7], [-1.3, -0.7], [-1.3, -0.2]] as Spot[])]), tone: 'blue', fill: true }), p('text', 'nw', { x: zinc ? 1.7 : -1.6, y: bare ? 0.2 : 0.75, text: z('水', 'water'), tone: 'blue' }),
        p('arrow', 'out', { x: loses, y: bare || !zinc ? -0.75 : -0.25, x2: loses, y2: 0.35, tone: 'hot', thick: true, show: 1 }), p('text', 'no', { x: loses, y: 0.62, text: `${goes}²⁺`, tone: 'hot', show: 1 }), p('arrow', 'e', { x: neat(loses + Math.sign(takes - loses) * 0.35), y: -1.35, x2: neat(takes - Math.sign(takes - loses) * 0.2), y2: -1.35, tone: 'green', thick: true, show: 2 }), p('text', 'ne', { x: neat((loses + takes) / 2), y: -1.75, text: z('2e⁻ 从金属里走', '2e⁻ through the metal'), tone: 'green', show: 2 }), p('arrow', 'O', { x: neat(takes + 0.2), y: 2.5, x2: takes, y2: bare ? -0.55 : zinc ? -0.55 : -0.1, tone: 'violet', show: 3 }), p('text', 'nO', { x: neat(takes + 0.35), y: 2.45, side: 'right', text: 'O₂', tone: 'violet', show: 3 }),
        line(0, 0, -3.1, bare ? z('一滴水落在铁上', 'a drop of water on iron') : z(`铁外面镀着 ${name}，划破了一道`, `iron coated with ${name}, scratched`)), line(1, 0, -3.1, z(`${goes} 失去电子，化进水里（负极）`, `${goes} loses electrons and dissolves`)), line(2, 0, -3.1, z('电子走到另一处', 'the electrons move elsewhere')), line(3, 0, -3.1, z('O₂ 和水在那儿接走电子，成 OH⁻', 'there O₂ and water take them: OH⁻'), true),
        p('read', 'who', { is: zinc ? 1 : 0, text: z('被吃掉的是', 'the one eaten away'), options: ['Fe', 'Zn'], show: 1, ask: true }), p('read', 'eq', { is: 0, text: z('接电子的地方', 'where they are taken'), options: ['O₂ + 2H₂O + 4e⁻ = 4OH⁻'], show: 3 }),
      ]
    },
  }),
  material<{ group: string }>({
    name: 'boil-jump', title: ['氢键：为什么水的沸点高得出奇', 'Hydrogen bonds and boiling points'], course: 'chemistry',
    cue: /氢键|(?:水|氢化物).{0,8}沸点|分子间(?:作用)?力|范德华力|hydrogen bond|boiling points? of (?:the )?hydrides|intermolecular force|van der waals force/i,
    shows: 'an H caught between two strongly pulling atoms, and below it the boiling points down a group: they fall towards the lighter ones, except that N, O and F jump up',
    inputs: { group: { value: 'group 16', pick: Object.keys(BOIL) } }, end: 1,
    parts: ({ group }, z) => {
      const [names, at] = BOIL[group]!, [plain, low] = BOIL['group 14']!, jump = group !== 'group 14', guess = at[1]! - (at[2]! - at[1]!) * 0.9, X = jump ? ['N', 'O', 'F'][Number(group.slice(-2)) - 15]! : 'C', t = { in: 'top' }
      return [
        p('space', 'top', { x: [-4.4, 4.4], y: [-0.95, 0.8] }), p('line', 'b1', { x: -3, y: 0, x2: -1, y2: 0, tone: 'ink', thick: true, ...t }), p('line', 'b2', { x: 2, y: 0, x2: 3.4, y2: 0, tone: 'ink', thick: true, ...t }), ...ball('X1', -3, 0, 0.45, X, 'blue', t), ...ball('H1', -1.2, 0, 0.32, 'H', 'muted', t), ...ball('X2', 1.8, 0, 0.45, X, 'blue', t), ...ball('H2', 3.5, 0, 0.32, 'H', 'muted', t), ...(jump ? [p('line', 'hb', { x: -0.85, y: 0, x2: 1.3, y2: 0, tone: 'hot', dash: true, thick: true, ...t }), p('text', 'nh', { x: 0.25, y: 0.4, text: z('氢键', 'H-bond'), tone: 'hot', ...t }), p('text', 'm', { x: -3, y: -0.7, text: 'δ−', tone: 'blue', ...t }), p('text', 'q', { x: -1.2, y: -0.6, text: 'δ+', tone: 'hot', ...t })] : [p('text', 'nh', { x: 0.25, y: 0.4, text: z('拉得不够狠，没有', 'too weak a pull'), tone: 'muted', ...t })]),
        p('axes', 'low', { x: [1.6, 5.5], y: [-180, 130], xLabel: z('周期', 'period'), yLabel: z('沸点 / ℃', 'boils at / °C') }), ...(jump ? [p('poly', 'c', { points: through(low.map((v, i) => [i + 2, v] as const)), open: true, tone: 'muted', in: 'low' }), p('text', 'nc', { x: 2.1, y: -168, side: 'right', text: plain[0]!, tone: 'muted', in: 'low' })] : []), p('poly', 'g', { points: through(at.map((v, i) => [i + 2, v] as const)), open: true, thick: true, tone: 'blue', in: 'low' }), ...at.flatMap((v, i) => [p('dot', `d${i}`, { x: i + 2, y: v, tone: i || !jump ? 'blue' : 'hot', in: 'low' }), p('text', `n${i}`, { x: i + 2, y: neat(v + (i === 1 && jump ? -18 : 18)), text: names[i]!, tone: i || !jump ? 'blue' : 'hot', in: 'low' })]), ...(jump ? [p('line', 'would', { x: 3, y: at[1]!, x2: 2, y2: neat(guess), dash: true, tone: 'hot', in: 'low', show: 1 }), p('dot', 'w', { x: 2, y: neat(guess), tone: 'hot', hollow: true, in: 'low', show: 1 })] : []),
        p('read', 'real', { is: at[0]!, text: names[0]!, unit: '℃' }), ...(jump ? [p('read', 'guess', { is: Math.round(guess), text: z('没有氢键的话大约', 'without H-bonds, about'), unit: '℃', show: 1, ask: true })] : [p('read', 'why', { is: 0, text: z('越往下', 'further down'), options: z('分子越重，越难沸腾', 'heavier, boils higher').split('|') })]),
      ]
    },
  }),
  material<{ how: string }>({
    name: 'slip-layer', title: ['金属能砸扁，盐一砸就碎', 'Why metals bend and salts crack'], course: 'chemistry',
    cue: /金属键|电子(?:海|气)(?:模型|理论)?|自由电子.{0,8}(?:导电|延展|金属)|延展性|(?:离子晶体|食盐).{0,8}(?:脆|碎|裂)|metallic bond|electron sea|sea of electrons|malleab|ductil|ionic crystal.{0,16}(?:brittle|crack)/i,
    shows: 'the top rows of a crystal pushed along by one place: in a metal the loose electrons still hold it together, in a salt like charges come face to face and it splits',
    inputs: { how: { value: 'metal', pick: ['metal', 'salt'] } }, end: 2,
    parts: ({ how }, z) => {
      const metal = how === 'metal', g = 1.35, rows = [1.5, 0.5, -0.5, -1.5], shift = (r: number, k: number): number => (r < 2 && k > 0 ? g : 0), up = (r: number, k: number): number => (!metal && r < 2 && k === 2 ? 0.75 : 0)
      const pts = range(4).flatMap((r) => range(5).map((c) => ({ r, c, plus: metal || (r + c) % 2 === 0 }))), loose = range(26).map((i): Spot => [neat(-3.1 + ((i * 2.37 + 0.4) % 6.4)), neat(-2 + ((i * 1.31 + 0.2) % 4.1))])
      return [
        p('space', 'sheet', { x: [-4.2, 4.9], y: [-3.4, 3.2] }), ...range(3).flatMap((k) => pts.flatMap(({ r, c, plus }) => { const x = (c - 2) * g - 0.3 + shift(r, k), y = rows[r]! * g + up(r, k), low = r >= 2; if (low && k) return []; return ball(`a${k}_${r}${c}`, x, y, metal ? 0.42 : plus ? 0.38 : 0.55, plus ? '+' : '−', plus ? 'hot' : 'blue', low ? {} : only(k, 2)) })), ...(metal ? loose.map(([x, y], i) => p('dot', `e${i}`, { x, y, tone: 'blue' })) : []), p('arrow', 'push', { x: -4, y: 1.35, x2: -3.5, y2: 1.35, tone: 'green', thick: true, show: 1 }),
        line(0, 0.3, -2.95, metal ? z('正离子泡在自由电子里（蓝点）', 'ions in a sea of electrons (blue dots)') : z('正负离子一个隔一个', 'plus and minus take turns')), line(1, 0.3, -2.95, z('上面两排被推过去一格', 'the top rows are pushed along by one')), line(2, 0.3, -2.95, metal ? z('电子还在中间拉着，只是变了形', 'the electrons still hold it: it only bends') : z('同号的碰到一起，互相推开', 'like faces like: they push apart'), true),
        p('read', 'so', { is: metal ? 0 : 1, text: z('砸一下', 'when struck'), options: z('变形|碎开', 'it bends|it splits').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ Ea: number; T1: number; T2: number }>({
    name: 'enough-energy', title: ['有效碰撞：能量够的分子有多少', 'How many molecules have enough energy'], course: 'chemistry',
    cue: /有效碰撞|碰撞理论|活化分子|(?:分子)?能量分布|(?:温度|升温).{0,10}(?:反应速率|反应(?:变)?快)|阿(?:伦|累)尼(?:乌斯|斯)|effective collision|collision theory|(?:activated|energetic) molecules|arrhenius|(?:energy|boltzmann) distribution/i,
    shows: 'how the energies of the molecules are spread at two temperatures, with the energy a collision needs marked: warming shifts the spread a little, but the part beyond the mark grows a lot',
    inputs: { Ea: num(15, 1, 500, ['活化能', 'activation energy'], { step: 5, unit: 'kJ/mol' }), T1: num(300, 50, 3000, ['原来的温度', 'first temperature'], { step: 10, unit: 'K' }), T2: num(400, 50, 3000, ['升到', 'second temperature'], { step: 10, unit: 'K' }) }, end: 1,
    check: ({ T1, T2 }) => (T1 === T2 ? 'give two different temperatures' : undefined),
    parts: ({ Ea, T1, T2 }, z) => {
      const R = 8.314e-3, hot = Math.max(T1, T2), W = Math.max(6.5 * R * hot, Ea * 1.25), f = (e: number, T: number): number => 2 * Math.sqrt(e / Math.PI) * (R * T) ** -1.5 * Math.exp(-e / (R * T)), xs = range(121).map((i) => W * i / 120), top = f(R * Math.min(T1, T2) / 2, Math.min(T1, T2)) * 1.2, [a, b] = [above(Ea / (R * T1)), above(Ea / (R * T2))], tail = (T: number): (readonly [number, number])[] => [[Ea, 0], ...range(41).map((i) => { const e = Ea + (W - Ea) * i / 40; return [e, f(e, T)] as const }), [W, 0]], lg = -Ea / R * (1 / T2 - 1 / T1) / Math.LN10, gain = 10 ** lg, times = lg > 300 || lg < -300 ? powers(1).replace('1×10⁰', `10${[...String(Math.round(lg))].map((d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)).join('')}`) : powers(gain), pct = (v: number): string => (v >= 1e-4 ? `${said(String(Number((100 * v).toPrecision(3))))}%` : powers(Number(v.toPrecision(3))))
      return [
        p('axes', 'plane', { x: [0, neat(W)], y: [0, neat(top)], xLabel: z('能量 / (kJ/mol)', 'energy / (kJ/mol)'), yLabel: z('分子的份额', 'share of molecules'), bare: false }), p('poly', 't1', { points: through(tail(T1)), fill: true, tone: 'blue' }), p('poly', 't2', { points: through(tail(T2)), fill: true, tone: 'hot', show: 1 }), p('poly', 'c1', { points: through(xs.map((e) => [e, f(e, T1)] as const)), open: true, thick: true, tone: 'blue' }), p('poly', 'c2', { points: through(xs.map((e) => [e, f(e, T2)] as const)), open: true, thick: true, tone: 'hot', show: 1 }), p('line', 'Ea', { x: Ea, y: 0, x2: Ea, y2: neat(top * 0.8), dash: true, tone: 'green' }), p('text', 'nE', { x: Ea, y: neat(top * 0.87), text: z('活化能', 'needed'), tone: 'green' }), p('text', 'n1', { x: neat(W * 0.97), y: neat(top * 0.62), side: 'left', text: `${said(T1)} K`, tone: 'blue' }), p('text', 'n2', { x: neat(W * 0.97), y: neat(top * 0.5), side: 'left', text: `${said(T2)} K`, tone: 'hot', show: 1 }),
        p('read', 'a', { is: 0, text: z(`${said(T1)} K 时够的`, `enough at ${said(T1)} K`), options: [pct(a)] }), p('read', 'b', { is: 0, text: z(`${said(T2)} K 时`, `at ${said(T2)} K`), options: [pct(b)], show: 1 }), p('read', 'k', { ...(gain < 1e5 && gain > 1e-3 ? { is: tidy(gain, 4) } : { is: 0, options: [times] }), text: z('反应快到原来的', 'the rate becomes'), unit: z('倍', '×'), show: 1, ask: true }),
      ]
    },
  }),
  material<{ d: number }>({
    name: 'light-path', title: ['胶体：一束光照进去看不看得见', 'The Tyndall effect'], course: 'chemistry',
    cue: /胶体|丁达尔|丁铎尔|(?:溶液|悬浊液|乳浊液).{0,10}(?:区别|区分|胶体)|分散(?:系|质|剂)|colloid|tyndall|suspension|dispersed (?:phase|system)/i,
    shows: 'a beam of light going into a glass: particles too small leave it unseen, those of a colloid light up the path, big ones make it cloudy and settle',
    inputs: { d: num(20, 0.05, 1e5, ['颗粒有多大', 'size of the particles'], { step: 10, unit: 'nm' }) },
    parts: ({ d }, z) => {
      const kind = d < 1 ? 0 : d <= 100 ? 1 : 2, r = [0, 0.05, 0.12][kind]!, grains = range(kind === 2 ? 30 : 60).map((i): Spot => [neat(-1.7 + ((i * 1.47 + 0.2) % 3.4)), neat(kind === 2 && i % 2 ? -1.5 + ((i * 0.17) % 0.35) : -1.5 + ((i * 0.83 + 0.1) % 2.7))])
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-2.9, 2.2] }), p('poly', 'glass', { points: through([[-2, 1.9], [-2, -1.75], [2, -1.75], [2, 1.9]]), open: true, thick: true, tone: 'ink' }), p('poly', 'wet', { points: through([[-2, 1.4], [-2, -1.75], [2, -1.75], [2, 1.4]]), fill: true, tone: 'blue' }), p('box', 'lamp', { x: -3.9, y: 0, w: 1.1, h: 0.6, fill: true, tone: 'ink', text: z('灯', 'lamp') }), p('line', 'in', { x: -3.3, y: 0, x2: -2, y2: 0, tone: 'hot', thick: true }), ...(kind === 1 ? [p('poly', 'beam', { points: through([[-2, 0.12], [2, 0.4], [2, -0.4], [-2, -0.12]]), fill: true, tone: 'hot' })] : []), ...(kind === 2 ? [] : [p('arrow', 'out', { x: 2, y: 0, x2: 3.6, y2: 0, tone: 'hot', thick: kind === 0 })]), ...grains.filter(() => kind > 0).map(([x, y], i) => p('circle', `g${i}`, { x, y, r, fill: true, tone: kind === 1 && Math.abs(y) < 0.3 ? 'hot' : 'muted' })),
        p('text', 'say', { x: 0, y: -2.4, text: [z('光直接穿过去，看不见路', 'the light goes through unseen'), z('颗粒把光散开，光路亮起来', 'the particles scatter it: the path shows'), z('浑的，放久了会沉下去', 'cloudy, and it settles')][kind]!, tone: 'ink' }), p('read', 'kind', { is: kind, text: z('这是', 'this is'), options: z('溶液|胶体|浊液', 'a solution|a colloid|a suspension').split('|'), ask: true }), p('read', 'paper', { is: kind === 2 ? 1 : 0, text: z('滤纸', 'filter paper'), options: z('过得去|过不去', 'lets it through|holds it back').split('|') }), p('read', 'skin', { is: kind ? 1 : 0, text: z('半透膜', 'membrane'), options: z('过得去|过不去', 'lets it through|holds it back').split('|') }),
      ]
    },
  }),
  material<{ loses: string; gains: string }>({
    name: 'electron-count', title: ['氧化还原：失去的电子等于得到的', 'Electrons lost equal electrons gained'], course: 'chemistry',
    cue: /氧化还原|(?:得失|转移)电子|电子(?:的)?(?:转移|得失|守恒)|化合价.{0,6}(?:升|降|变化)|氧化剂|还原剂|redox|oxidation (?:state|number)|electrons? (?:lost|gained|transfer)|oxidi[sz]ing agent|reducing agent/i,
    shows: 'one element going up and the other down in oxidation number, the electrons moving across, and how many atoms of each it takes for the numbers to match',
    inputs: { loses: { value: 'Fe 0 3', is: 'the one that loses electrons: "symbol before after"' }, gains: { value: 'Cl 0 -1', is: 'the one that gains: "symbol before after"' } }, end: 2,
    check: ({ loses, gains }) => { const [a, b] = [readChange(loses), readChange(gains)]; return !a || !b ? 'write each as "Fe 0 3": symbol, number before, number after' : a.b <= a.a ? 'the one that loses electrons has to go up' : b.b >= b.a ? 'the one that gains electrons has to go down' : undefined },
    parts: ({ loses, gains }, z) => {
      const [a, b] = [readChange(loses)!, readChange(gains)!], up = a.b - a.a, dn = b.a - b.b, L = up * dn / gcd(up, dn), [na, nb] = [L / up, L / dn], sign = (v: number): string => (v > 0 ? `+${v}` : said(v)), row = (id: string, y: number, c: typeof a, n: number, tone: string, what: string): Part[] => [...ball(`${id}0`, -2.9, y, 0.62, c.name, tone), p('text', `${id}v0`, { x: -2.9, y: y + 0.95, text: sign(c.a), tone }), ...ball(`${id}1`, 2.9, y, 0.62, c.name, tone), p('text', `${id}v1`, { x: 2.9, y: y + 0.95, text: sign(c.b), tone }), p('arrow', `${id}g`, { x: -2.1, y, x2: 2.1, y2: y, tone: 'ink' }), p('text', `${id}w`, { x: 0, y: y + 0.35, text: what, tone: 'ink' }), p('text', `${id}n`, { x: -4, y, text: `${n}×`, big: true, tone: 'hot', show: 2 })]
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-3.4, 3.4] }), ...row('a', 1.6, a, na, 'blue', z(`每个失 ${up} 个电子`, `each loses ${up}`)), ...row('b', -1.5, b, nb, 'green', z(`每个得 ${dn} 个电子`, `each gains ${dn}`)), p('arrow', 'e', { x: 1, y: 1.3, x2: 1, y2: -0.75, tone: 'hot', thick: true, show: 1, bend: -0.15 }), p('text', 'ne', { x: 1.55, y: 0.35, side: 'right', text: 'e⁻', big: true, tone: 'hot', show: 1 }),
        line(0, 0, -2.95, z('价升高的失电子，价降低的得电子', 'up means losing, down means gaining')), line(1, 0, -2.95, z(`电子从 ${a.name} 到 ${b.name}`, `electrons go from ${a.name} to ${b.name}`)), line(2, 0, -2.95, z(`凑成一样多：都是 ${L} 个`, `made equal: ${L} on both sides`), true), p('read', 'ratio', { is: 0, text: `${a.name} : ${b.name}`, options: [`${na} : ${nb}`], show: 2, ask: true }), p('read', 'who', { is: 0, text: z('还原剂', 'reducing agent'), options: [a.name], show: 1 }), p('read', 'all', { is: L, text: z('一共转移', 'moved in all'), unit: 'e⁻', show: 2 }),
      ]
    },
  }),
  material<{ acid: string; base: string }>({
    name: 'proton-pass', title: ['质子转移：酸给一个 H⁺，碱接住', 'An acid hands a proton to a base'], course: 'chemistry',
    cue: /质子(?:的)?(?:转移|理论|传递)|共轭(?:酸|碱|酸碱对)|酸碱质子|布朗斯特|水解.{0,6}(?:盐|离子)|盐类(?:的)?水解|proton transfer|conjugate (?:acid|base)|br[oø]nsted|acid[–-]base pair/i,
    shows: 'an acid and a base, the H⁺ moving across, and what each has turned into; then which side the balance leans to, from the two pKa values',
    inputs: { acid: { value: 'CH₃COOH CH₃COO⁻ 4.76', is: '"acid, what is left of it, pKa"' }, base: { value: 'NH₃ NH₄⁺ 9.25', is: '"base, what it becomes, pKa of that"' } }, end: 2,
    check: ({ acid, base }) => (readPair(acid) && readPair(base) ? undefined : 'write each as "NH₃ NH₄⁺ 9.25": before, after, pKa'),
    parts: ({ acid, base }, z) => {
      const [a, b] = [readPair(acid)!, readPair(base)!], lg = b.pk - a.pk, right = Math.abs(lg) < 0.05 ? 2 : lg > 0 ? 0 : 1, box = (id: string, x: number, y: number, text: string, tone: string, more: More = {}): Part => p('box', id, { x, y, w: 2.7, h: 0.95, fill: true, tone, text, ...more })
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-3.3, 2.6] }), box('a', -2.6, 1.3, a.a, 'hot'), box('b', 2.6, 1.3, b.a, 'blue'), p('text', 'na', { x: -2.6, y: 2.15, text: z('酸', 'acid'), tone: 'hot' }), p('text', 'nb', { x: 2.6, y: 2.15, text: z('碱', 'base'), tone: 'blue' }), p('arrow', 'H', { x: -1.15, y: 1.5, x2: 1.15, y2: 1.5, tone: 'hot', thick: true, bend: 0.25, show: 1 }), p('text', 'nH', { x: 0, y: 1.1, text: 'H⁺', big: true, tone: 'hot', show: 1 }), p('arrow', 'd1', { x: -2.6, y: 0.7, x2: -2.6, y2: -0.5, tone: 'muted', show: 1 }), p('arrow', 'd2', { x: 2.6, y: 0.7, x2: 2.6, y2: -0.5, tone: 'muted', show: 1 }), box('a2', -2.6, -1.1, a.b, 'blue', { show: 1 }), box('b2', 2.6, -1.1, b.b, 'hot', { show: 1 }), p('text', 'na2', { x: -2.6, y: -1.9, text: z('成了共轭碱', 'conjugate base'), tone: 'blue', show: 1 }), p('text', 'nb2', { x: 2.6, y: -1.9, text: z('成了共轭酸', 'conjugate acid'), tone: 'hot', show: 1 }),
        line(0, 0, -2.85, z('酸手里有个肯放手的 H⁺', 'the acid holds an H⁺ it can let go')), line(1, 0, -2.85, z('H⁺ 过去以后，两边都换了身份', 'after the H⁺ moves, both change roles')), line(2, 0, -2.85, [z('偏向生成物：那边的酸更弱', 'leans to the products: a weaker acid'), z('偏向反应物：大多没给出去', 'leans back: most of it stays'), z('两边差不多', 'about even')][right]!, true), p('read', 'K', { is: tidy(lg), text: z('lg K = 两个 pKa 之差', 'lg K, the pKa difference'), show: 2 }), p('read', 'so', { is: right, text: z('平衡偏向', 'it leans'), options: z('右边|左边|不偏', 'right|left|neither way').split('|'), show: 2, ask: true }),
      ]
    },
  }),
]
