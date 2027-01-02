/** 有机结构和谱图：红外、核磁、质谱、构造异构、费歇尔投影、糖成环、共振、诱导效应、芳香性、聚合、逆合成、氧化还原。 */
import { mol, only, push, span, type Atoms } from './kit-electrons.js'
import { line, neat, num, p, range, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

type Spot = readonly [number, number]
type More = Record<string, string | number | boolean>
const tidy = (v: number, n = 4): number => neat(Number(v.toPrecision(n)))
const nums = (text: string): number[] => text.trim().split(/[\s,，]+/).map((v) => Number(v.replace('−', '-')))
/** 红外：哪一段是什么键，照课本的范围。 */
const IR: readonly (readonly [number, number, string, string])[] = [[3200, 3700, 'O–H 或 N–H', 'O–H or N–H'], [3000, 3200, '=C–H', '=C–H'], [2800, 3000, '饱和 C–H', 'C–H'], [2500, 2800, '羧酸 O–H', 'acid O–H'], [2100, 2300, '三键', 'triple bond'], [1650, 1850, 'C=O', 'C=O'], [1450, 1650, 'C=C 或苯环', 'C=C or benzene'], [1000, 1300, 'C–O', 'C–O']]
export const bondAt = (v: number): readonly [string, string] => { const one = IR.find(([a, b]) => v >= a && v <= b); return one ? [one[2], one[3]] : v < 1500 ? ['指纹区', 'fingerprint'] : ['少见', 'unusual'] }
/** 烷烃的碳架：主链几个碳，支链在几号、几个碳。 */
type Frame = readonly [number, readonly (readonly [number, number])[], string, string]
const FRAMES: Readonly<Record<number, readonly Frame[]>> = {
  4: [[4, [], '丁烷', 'butane'], [3, [[2, 1]], '2-甲基丙烷', '2-methylpropane']], 5: [[5, [], '戊烷', 'pentane'], [4, [[2, 1]], '2-甲基丁烷', '2-methylbutane'], [3, [[2, 1], [2, 1]], '2,2-二甲基丙烷', 'dimethylpropane']],
  6: [[6, [], '己烷', 'hexane'], [5, [[2, 1]], '2-甲基戊烷', '2-methyl'], [5, [[3, 1]], '3-甲基戊烷', '3-methyl'], [4, [[2, 1], [2, 1]], '2,2-二甲基丁烷', '2,2-dimethyl'], [4, [[2, 1], [3, 1]], '2,3-二甲基丁烷', '2,3-dimethyl']],
  7: [[7, [], '庚烷', 'heptane'], [6, [[2, 1]], '2-甲基', '2-methyl'], [6, [[3, 1]], '3-甲基', '3-methyl'], [5, [[2, 1], [2, 1]], '2,2-二甲基', '2,2-dimethyl'], [5, [[2, 1], [3, 1]], '2,3-二甲基', '2,3-dimethyl'], [5, [[2, 1], [4, 1]], '2,4-二甲基', '2,4-dimethyl'], [5, [[3, 1], [3, 1]], '3,3-二甲基', '3,3-dimethyl'], [5, [[3, 2]], '3-乙基', '3-ethyl'], [4, [[2, 1], [2, 1], [3, 1]], '2,2,3-三甲基', '2,2,3-trimethyl']],
}
/** 糖：从上到下几个手性碳，OH 在右（1）还是左（0）。 */
const SUGARS: Readonly<Record<string, readonly [readonly number[], string]>> = { glucose: [[1, 0, 1, 1], '葡萄糖'], galactose: [[1, 0, 0, 1], '半乳糖'], mannose: [[0, 0, 1, 1], '甘露糖'] }
/** 休克尔：n 个碳的环，能量 α + 2β·cos(2πk/n)，从低到高。 */
export const levels = (n: number): number[] => range(n).map((k) => 2 * Math.cos(2 * Math.PI * k / n)).sort((a, b) => b - a)
/** 诱导效应的 pKa，都是 25 ℃ 的表值。 */
const PULL: Readonly<Record<string, readonly (readonly [string, number])[]>> = { 'how many': [['CH₃COOH', 4.76], ['ClCH₂COOH', 2.86], ['Cl₂CHCOOH', 1.29], ['Cl₃CCOOH', 0.65]], 'how far': [['CH₃CH₂CH₂COOH', 4.82], ['ClCH₂CH₂CH₂COOH', 4.52], ['CH₃CHClCH₂COOH', 4.05], ['CH₃CH₂CHClCOOH', 2.86]], 'which one': [['CH₃COOH', 4.76], ['ICH₂COOH', 3.18], ['ClCH₂COOH', 2.86], ['FCH₂COOH', 2.59]] }
const LOSS: Readonly<Record<number, string>> = { 1: 'H', 15: 'CH₃', 17: 'OH', 18: 'H₂O', 28: 'CO / C₂H₄', 29: 'CHO / C₂H₅', 31: 'OCH₃', 35: 'Cl', 43: 'C₃H₇ / CH₃CO', 45: 'OC₂H₅ / COOH', 57: 'C₄H₉', 77: 'C₆H₅', 79: 'Br' }
const binom = (n: number, k: number): number => (k ? binom(n, k - 1) * (n - k + 1) / k : 1)
const MANY: readonly (readonly [string, string])[] = [['单峰', 'singlet'], ['双重峰', 'doublet'], ['三重峰', 'triplet'], ['四重峰', 'quartet'], ['五重峰', 'quintet'], ['六重峰', 'sextet'], ['七重峰', 'septet']]
const readSet = (text: string): { name: string; at: number; h: number; n: number } | undefined => { const m = /^\s*(\S+)\s+(\d*\.?\d+)\s+(\d+)\s+(\d+)\s*$/.exec(text); return m && Number(m[3]) > 0 && Number(m[4]) < 7 && Number(m[2]) <= 13 ? { name: m[1]!, at: Number(m[2]), h: Number(m[3]), n: Number(m[4]) } : undefined }
const RUNGS: readonly (readonly [string, string, string, number])[] = [['R–CH₃', '烷', 'alkane', -3], ['R–CH₂OH', '醇', 'alcohol', -1], ['R–CHO', '醛', 'aldehyde', 1], ['R–COOH', '羧酸', 'acid', 3], ['CO₂', '二氧化碳', 'dioxide', 4]]
/** 试剂把哪一级带到哪一级（按上面的格数）；没写的就是不反应。 */
const TAKES: Readonly<Record<string, Readonly<Record<string, number>>>> = { PCC: { alcohol: 2 }, 'KMnO₄': { alcohol: 3, aldehyde: 3 }, 'Ag(NH₃)₂⁺': { aldehyde: 3 }, 'NaBH₄': { aldehyde: 1 }, 'LiAlH₄': { aldehyde: 1, acid: 1 } }
/** 一条“目标 <= 甲 + 乙 : 怎么接”。 */
const readCut = (text: string): { whole: string; bits: string[]; how: string } | undefined => { const m = /^(.+?)\s*(?:<=|⇒|=>)\s*(.+?)(?:\s*[:：]\s*(.+))?$/.exec(text.trim()); return m ? { whole: m[1]!.trim(), bits: m[2]!.split(/\s+\+\s+/).map((one) => one.trim()), how: m[3]?.trim() ?? '' } : undefined }
const FORMS: Readonly<Record<string, readonly [readonly (readonly [Atoms, string])[], readonly (readonly [Spot, Spot, number])[], string, string, string, string]>> = (() => {
  const tri = (a: string, b: string, c: string, mid: string): Atoms => ({ C: [0, 0, mid], a: [0, 1.25, a, 'green'], b: [-1.2, -0.75, b, 'green'], c: [1.2, -0.75, c, 'green'] }), hex = range(6).map((i): Spot => [neat(1.3 * Math.cos((90 - 60 * i) * Math.PI / 180)), neat(1.3 * Math.sin((90 - 60 * i) * Math.PI / 180))]), ring = Object.fromEntries(hex.map(([x, y], i) => [`c${i}`, [x, y, '']])) as unknown as Atoms, mids = (i: number): Spot => { const [a, b] = [hex[i % 6]!, hex[(i + 1) % 6]!]; return [(a[0] + b[0]) / 2 * 0.86, (a[1] + b[1]) / 2 * 0.86] }
  const three = (mid: string, a: string, n: string): readonly [readonly (readonly [Atoms, string])[], readonly (readonly [Spot, Spot, number])[]] => [[[tri(a, n, n, mid), 'C=a C-b C-c'], [tri(n, a, n, mid), 'C-a C=b C-c'], [tri(n, n, a, mid), 'C-a C-b C=c']], [[[-1.5, -0.45], [-0.55, -0.2], 0.5], [[0.14, 0.65], [0.5, 1.3], -0.6]]]
  return {
    benzene: [[[ring, 'c0=c1 c1-c2 c2=c3 c3-c4 c4=c5 c5-c0'], [ring, 'c0-c1 c1=c2 c2-c3 c3=c4 c4-c5 c5=c0']], [[mids(0), mids(1), -0.35], [mids(2), mids(3), -0.35], [mids(4), mids(5), -0.35]], '1.5', '0', '六根键一样长', 'six bonds all alike'],
    carboxylate: [[[{ R: [-1.5, 0, 'R'], C: [0, 0, 'C'], a: [1, 0.95, 'O', 'green'], b: [1, -0.95, 'O⁻', 'green'] }, 'R-C C=a C-b'], [{ R: [-1.5, 0, 'R'], C: [0, 0, 'C'], a: [1, 0.95, 'O⁻', 'green'], b: [1, -0.95, 'O', 'green'] }, 'R-C C-a C=b']], [[[0.72, -1.15], [0.3, -0.5], 0.6], [[0.4, 0.55], [0.8, 1.15], 0.7]], '1.5', '−1/2', '两根 C–O 一样长', 'both C–O bonds alike'],
    nitrate: [...three('N', 'O', 'O⁻'), '1.33', '−2/3', '三根 N–O 一样长', 'three N–O bonds alike'], carbonate: [...three('C', 'O', 'O⁻'), '1.33', '−2/3', '三根 C–O 一样长', 'three C–O bonds alike'],
    'allyl cation': [[[{ a: [-1.3, -0.4, 'CH₂'], b: [0, 0.4, 'CH'], c: [1.3, -0.4, 'CH₂'], q: [1.45, 0.1, '+', 'hot'] }, 'a=b b-c'], [{ a: [-1.3, -0.4, 'CH₂'], b: [0, 0.4, 'CH'], c: [1.3, -0.4, 'CH₂'], q: [-1.45, 0.1, '+', 'hot'] }, 'a-b b=c']], [[[-0.5, -0.25], [0.5, -0.25], -0.45]], '1.5', '+1/2', '两头的碳一样带正电', 'both end carbons share the plus'],
    enolate: [[[{ a: [-1.3, -0.4, 'CH₂'], b: [0, 0.3, 'C'], r: [0, 1.4, 'H'], c: [1.3, -0.4, 'O⁻', 'green'] }, 'a=b b-r b-c'], [{ a: [-1.3, -0.4, '⁻CH₂'], b: [0, 0.3, 'C'], r: [0, 1.4, 'H'], c: [1.3, -0.4, 'O', 'green'] }, 'a-b b-r b=c']], [[[1.3, -0.75], [0.6, -0.15], 0.6], [[-0.65, 0.1], [-1.35, -0.05], -0.6]], '1.5', '', 'C 和 O 分着负电', 'C and O share the minus'],
  }
})()

export const SPECTRA: readonly Material[] = [
  material<{ peaks: string[] }>({
    name: 'ir-bands', title: ['红外谱图：哪个凹下去的是什么键', 'Reading an infrared spectrum'], course: 'organic chemistry',
    cue: /红外(?:光)?(?:谱|吸收)?|特征(?:吸收)?(?:峰|频率)|指纹区|官能团区|波数|infrared|\b(?:FT-?)?IR (?:spectr|band|peak|absorption)|\bIR\s*(?:光谱|谱|吸收)|wavenumber|fingerprint region|stretching (?:band|frequency)/i,
    shows: 'the light that gets through against wavenumber, dips where a bond soaks it up, and the name of the bond that belongs to each dip',
    inputs: { peaks: { value: ['3350 75 180', '2950 60 50', '1050 70 40'], most: 8, is: 'one dip each: "cm⁻¹ depth% width"; the width may be left out' } }, end: 1,
    check: ({ peaks }) => (!peaks.length || peaks.some((one) => { const v = nums(one); return v.length < 2 || v.length > 3 || !v.every(Number.isFinite) || v[0]! < 500 || v[0]! > 4000 || v[1]! <= 0 || v[1]! > 100 }) ? 'write each dip as "3350 75 180": 500 to 4000 cm⁻¹, depth %, width' : undefined),
    parts: ({ peaks }, z) => {
      const list = peaks.map(nums).map(([v, d, w]) => ({ v: v!, d: d!, w: w ?? 40 })).sort((a, b) => b.v - a.v), X = (v: number): number => neat((4000 - v) / 400), T = (v: number): number => 96 * list.reduce((t, q) => t * (1 - q.d / 100 * 0.98 / (1 + ((v - q.v) / (q.w / 2)) ** 2)), 1), vs = [...new Set([...range(141).map((i) => 4000 - 25 * i), ...list.flatMap((q) => range(17, -8).map((i) => q.v + i * q.w / 5))])].filter((v) => v <= 4000 && v >= 500).sort((a, b) => b - a), main = [...list].sort((a, b) => b.d - a.d).slice(0, 4).sort((a, b) => b.v - a.v)
      return [
        p('axes', 'plane', { x: [0, 9], y: [-22, 112], xLabel: 'cm⁻¹', yLabel: z('透过的光 / %', 'light through / %'), bare: true }), p('line', 'floor', { x: 0, y: 0, x2: 8.75, y2: 0, tone: 'muted' }), ...[4000, 3000, 2000, 1000].map((v) => p('text', `t${v}`, { x: Math.max(0.3, X(v)), y: -10, text: String(v), tone: 'muted' })), p('poly', 'curve', { points: through(vs.map((v) => [X(v), T(v)] as const)), open: true, thick: true, tone: 'blue' }), ...main.flatMap((q, i) => [p('dot', `d${i}`, { x: X(q.v), y: neat(T(q.v)), tone: 'hot', show: 1 }), p('text', `n${i}`, { x: neat(Math.min(7.6, X(q.v) + 0.1)), y: neat(Math.max(8, T(q.v) - 9)), side: 'right', text: z(...bondAt(q.v)), tone: 'hot', show: 1 })]),
        ...main.slice(0, 3).map((q, i) => p('read', `p${i}`, { is: 0, text: `${said(q.v)} cm⁻¹`, options: [z(...bondAt(q.v))], show: 1, ...(i === 0 ? { ask: true } : {}) })), p('read', 'CO', { is: list.some((q) => q.v >= 1650 && q.v <= 1850) ? 0 : 1, text: z('有没有 C=O', 'is there a C=O'), options: z('有|没有', 'yes|no').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ sets: string[] }>({
    name: 'nmr-split', title: ['核磁氢谱：几组峰、多高、裂成几条', 'Reading a proton NMR spectrum'], course: 'organic chemistry',
    cue: /核磁(?:共振)?(?:氢谱|谱|图)?|氢谱|化学位移|(?:峰|自旋)(?:的)?(?:裂分|分裂|偶合|耦合)|n\s*\+\s*1\s*规(?:则|律)|积分(?:面积|曲线).{0,6}(?:氢|峰)|\bNMR\b|chemical shift|spin[–-]spin|multiplicity|\bn\s*\+\s*1 rule/i,
    shows: 'one group of lines for each kind of H: where it stands tells its surroundings, its area how many H, and the number of lines how many H sit next door, plus one',
    inputs: { sets: { value: ['CH₃ 1.2 3 2', 'CH₂ 3.7 2 3', 'OH 2.6 1 0'], most: 6, is: 'one kind of H each: "name ppm how-many H-next-door"' } }, end: 1,
    check: ({ sets }) => (!sets.length || sets.some((one) => !readSet(one)) ? 'write each as "CH₃ 1.2 3 2": name, ppm up to 13, number of H, H next door (0 to 6)' : undefined),
    parts: ({ sets }, z) => {
      const list = sets.map((one) => readSet(one)!).sort((a, b) => b.at - a.at), top = Math.max(5, Math.ceil(Math.max(...list.map((q) => q.at)) + 0.6)), X = (d: number): number => neat(9 * (1 - d / top)), J = 0.17, tall = (q: { h: number; n: number }, k: number): number => q.h * binom(q.n, k) / 2 ** q.n, peak = Math.max(...list.flatMap((q) => range(q.n + 1).map((k) => tall(q, k)))), least = Math.min(...list.map((q) => q.h))
      return [
        p('axes', 'plane', { x: [-0.5, 9.3], y: [-0.28, 1.45], xLabel: 'ppm', bare: true }), p('line', 'base', { x: 0, y: 0, x2: 9, y2: 0, tone: 'blue', thick: true }), ...range(top + 1).filter((d) => top < 8 || d % 2 === 0).map((d) => p('text', `t${d}`, { x: X(d), y: -0.12, text: String(d), tone: 'muted' })), ...list.flatMap((q, i) => [...range(q.n + 1).map((k) => p('line', `l${i}_${k}`, { x: neat(X(q.at) + (k - q.n / 2) * J), y: 0, x2: neat(X(q.at) + (k - q.n / 2) * J), y2: neat(tall(q, k) / peak), tone: 'blue', thick: true })), p('text', `n${i}`, { x: X(q.at), y: neat(Math.max(...range(q.n + 1).map((k) => tall(q, k))) / peak + 0.14), text: q.name, tone: 'hot', show: 1 }), p('text', `h${i}`, { x: X(q.at), y: neat(Math.max(...range(q.n + 1).map((k) => tall(q, k))) / peak + 0.29), text: `${q.h}H`, tone: 'green', show: 1 })]),
        p('read', 'n', { is: list.length, text: z('几种氢', 'kinds of H') }), p('read', 'area', { is: 0, text: z('面积比', 'areas'), options: [list.map((q) => said(Number((q.h / least).toFixed(2)))).join(' : ')] }), ...list.slice(0, 3).map((q, i) => p('read', `m${i}`, { is: 0, text: q.name, options: [z(...MANY[q.n]!)], show: 1, ...(i === 0 ? { ask: true } : {}) })),
      ]
    },
  }),
  material<{ M: number; peaks: string[] }>({
    name: 'mass-pieces', title: ['质谱：分子碎成了哪几块', 'Reading a mass spectrum'], course: 'organic chemistry',
    cue: /质谱|分子离子(?:峰)?|碎片(?:离子|峰)|基峰|质荷比|m\s*\/\s*z|mass spectr(?:um|ometry|a)|molecular ion|fragment(?:ation)? (?:ion|peak|pattern)|base peak/i,
    shows: 'sticks at the mass of each piece: the heaviest is the whole molecule, and the gap down to each of the others tells which group broke off',
    inputs: { M: num(46, 2, 2000, ['分子离子 m/z', 'molecular ion m/z'], { step: 1 }), peaks: { value: ['46 20', '45 50', '31 100', '29 30', '27 25'], most: 12, is: 'one stick each: "m/z height"' } }, end: 1,
    check: ({ M, peaks }) => (!peaks.length || peaks.some((one) => { const v = nums(one); return v.length !== 2 || !v.every((q) => Number.isFinite(q) && q > 0) }) ? 'write each stick as "31 100": m/z and height' : peaks.some((one) => nums(one)[0]! > M + 3) ? 'no piece can be heavier than the molecule' : undefined),
    parts: ({ M, peaks }, z) => {
      const list = peaks.map(nums).map(([m, h]) => ({ m: m!, h: h! })).sort((a, b) => a.m - b.m), top = Math.max(...list.map((q) => q.h)), lo = Math.max(0, Math.min(...list.map((q) => q.m)) - M * 0.12), hi = M * 1.25, base = list.find((q) => q.h === top)!, main = list.filter((q) => q.m < M - 0.5).sort((a, b) => b.h - a.h).slice(0, 3).sort((a, b) => b.m - a.m), off = (q: { m: number }): string => { const d = Math.round(M - q.m); return `M − ${d}${LOSS[d] ? `（${LOSS[d]}）` : ''}` }
      return [
        p('axes', 'plane', { x: [neat(lo), neat(hi)], y: [0, 130], xLabel: 'm/z', yLabel: z('多少 / %', 'share / %') }), ...list.flatMap((q, i) => [p('line', `s${i}`, { x: q.m, y: 0, x2: q.m, y2: neat(100 * q.h / top), thick: true, tone: Math.abs(q.m - M) < 0.5 ? 'hot' : 'blue' }), ...(q.h / top > 0.15 && Math.abs(q.m - M) >= 0.5 ? [p('text', `n${i}`, { x: q.m, y: neat(100 * q.h / top + 7), text: said(q.m), tone: 'blue' })] : [])]), p('text', 'nM', { x: neat(M + (hi - lo) * 0.015), y: neat(Math.max(6, 100 * (list.find((q) => Math.abs(q.m - M) < 0.5)?.h ?? 0) / top)), side: 'right', text: `M⁺ ${said(M)}`, tone: 'hot' }),
        ...(base.m < M - 0.5 ? [p('arrow', 'gap', { x: M, y: 116, x2: base.m, y2: 116, tone: 'green', show: 1 }), p('text', 'off', { x: neat((M + base.m) / 2), y: 124, text: `−${said(Math.round(M - base.m))}`, tone: 'green', show: 1 })] : []), p('read', 'base', { is: base.m, text: z('最高的峰（基峰）', 'the base peak') }), ...main.map((q, i) => p('read', `p${i}`, { is: 0, text: said(q.m), options: [off(q).replace('（', z('（', ' (')).replace('）', z('）', ')'))], show: 1, ...(i === 0 ? { ask: true } : {}) })),
      ]
    },
  }),
  material<{ n: number }>({
    name: 'carbon-skeletons', title: ['同分异构：同样几个碳能搭出几种架子', 'How many carbon skeletons'], course: 'organic chemistry',
    cue: /(?:构造|碳链|碳架|同分)异构|异构体(?:数|有几种|的书写)?|(?:structural|constitutional|chain) isomer|carbon skeleton|isomers? of (?:but|pent|hex|hept)ane/i,
    shows: 'every way the carbons of an alkane can be joined: the longest chain first, then one carbon shorter with a branch, and so on, each drawn once',
    inputs: { n: num(5, 4, 7, ['几个碳', 'carbons'], { step: 1 }) }, end: ({ n }) => Math.round(n) - (Math.round(n) < 6 ? 3 : Math.round(n) === 6 ? 3 : 4) + 0,
    parts: ({ n: many }, z) => {
      const n = Math.round(many), all = FRAMES[n]!, col = n > 6 ? 3 : 2, W = 9 / col, rows = Math.ceil(all.length / col), H = 2.15, sizes = [...new Set(all.map(([m]) => m))], k = n > 6 ? 0.43 : 0.62
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [neat(-rows * H - 0.15), 0.25] }), ...all.flatMap(([m, side, cn, en], i): Part[] => {
          const cx = -4.5 + W * (i % col + 0.5), cy = -H * Math.floor(i / col) - 0.95, step = sizes.indexOf(m), at = (j: number): Spot => [neat(cx + (j - (m - 1) / 2) * k), neat(cy + (j % 2 ? 0.17 : -0.17))], more: More = step ? { show: step } : {}, used = new Map<number, number>()
          return [p('poly', `m${i}`, { points: through(range(m).map(at)), open: true, tone: 'ink', thick: true, ...more }), ...side.flatMap(([pos, len], q): Part[] => { const t = used.get(pos) ?? 0; used.set(pos, t + 1); const [x, y] = at(pos - 1), up = ((pos - 1) % 2 ? 1 : -1) * (t ? -1 : 1), tip: Spot = [x, neat(y + up * (len > 1 ? 0.33 : 0.5))]; return [p('line', `b${i}_${q}`, { x, y, x2: tip[0], y2: tip[1], tone: 'hot', thick: true, ...more }), ...(len > 1 ? [p('line', `e${i}_${q}`, { x: tip[0], y: tip[1], x2: neat(x + k), y2: neat(tip[1] + up * 0.12), tone: 'hot', thick: true, ...more })] : [])] }), p('text', `n${i}`, { x: neat(cx), y: neat(cy - 0.95), text: z(cn, en), tone: 'ink', ...more })]
        }), p('read', 'count', { is: all.length, text: `C${[...String(n)].map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]).join('')}H${[...String(2 * n + 2)].map((d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]).join('')}${z(' 一共几种', ', how many')}`, show: sizes.length - 1, ask: true }),
      ]
    },
  }),
  material<{ chain: string[] }>({
    name: 'fischer-read', title: ['费歇尔投影：竖的朝里，横的朝外', 'Reading a Fischer projection'], course: 'organic chemistry',
    cue: /费(?:歇|舍)尔|投影式|D\s*[-/、]\s*L\s*(?:构型|型|糖)|(?<![A-Za-z])[DL]\s*[-–]?\s*(?:型糖|构型|甘油醛)|fischer(?: projection)?|D[- ]?(?:and|\/)[- ]?L (?:sugar|form)/i,
    shows: 'a chain standing upright with its groups left and right: every crossing is a carbon, bars to the sides come towards you; the lowest one with four different groups says D or L',
    inputs: { chain: { value: ['CHO', 'H OH', 'HO H', 'H OH', 'H OH', 'CH₂OH'], most: 8, is: 'from top to bottom: the top group, then "left right" for each carbon, then the bottom group' } }, end: 1,
    check: ({ chain }) => (chain.length < 3 || chain.slice(1, -1).some((one) => one.trim().split(/\s+/).length !== 2) ? 'give the top group, then "left right" for each carbon, then the bottom group' : undefined),
    parts: ({ chain }, z) => {
      const mid = chain.slice(1, -1).map((one) => one.trim().split(/\s+/) as [string, string]), n = mid.length, g = Math.min(1, 5 / (n + 1)), Y = (i: number): number => neat((n + 1) / 2 * g - i * g), chiral = mid.map(([a, b]) => a !== b), last = chiral.lastIndexOf(true), low = mid[last], right = low ? /^(?:OH|NH₂|NH2|Cl|Br|F|I)$/.test(low[1]) : false
      const draw = (id: string, cx: number, flip: boolean, more: More): Part[] => [p('line', `${id}v`, { x: cx, y: neat(Y(0) - 0.28), x2: cx, y2: neat(Y(n + 1) + 0.28), tone: 'ink', ...more }), p('text', `${id}t`, { x: cx, y: Y(0), text: chain[0]!, tone: 'ink', ...more }), p('text', `${id}e`, { x: cx, y: Y(n + 1), text: chain.at(-1)!, tone: 'ink', ...more }), ...mid.flatMap(([l, r], i) => { const [a, b] = flip ? [r, l] : [l, r], tone = i === last ? 'hot' : 'ink'; return [p('line', `${id}h${i}`, { x: cx - 0.75, y: Y(i + 1), x2: cx + 0.75, y2: Y(i + 1), tone, ...(i === last ? { thick: true } : {}), ...more }), p('text', `${id}l${i}`, { x: cx - 0.85, y: Y(i + 1), side: 'left', text: a, tone, ...more }), p('text', `${id}r${i}`, { x: cx + 0.85, y: Y(i + 1), side: 'right', text: b, tone, ...more })] })], H = (n + 1) / 2 * g
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [neat(-H - 1.1), neat(H + 0.4)] }), ...draw('a', -2.1, false, {}), p('line', 'mirror', { x: 0, y: neat(-H), x2: 0, y2: neat(H), dash: true, tone: 'muted', show: 1 }), ...draw('b', 2.1, true, { show: 1 }), line(0, 0, neat(-H - 0.75), z('横着的朝你伸出来，竖着的往里去', 'side bars come towards you')), line(1, 0, neat(-H - 0.75), z('左右全换，就是它的镜像', 'swap all sides: its mirror image'), true),
        p('read', 'n', { is: chiral.filter(Boolean).length, text: z('手性碳', 'chiral carbons') }), p('read', 'all', { is: 2 ** chiral.filter(Boolean).length, text: z('最多几种立体异构', 'stereoisomers, at most') }), ...(low ? [p('read', 'D', { is: right ? 0 : 1, text: z('最下面那个（橙）的 OH 在', 'the lowest one (orange): OH on the'), options: z('右：D 型|左：L 型', 'right: D|left: L').split('|'), ask: true })] : []),
      ]
    },
  }),
  material<{ sugar: string; form: string }>({
    name: 'sugar-ring', title: ['糖成环：链上的 OH 回头咬住 C=O', 'A sugar closes into a ring'], course: 'organic chemistry',
    cue: /糖(?:的)?(?:环状|成环|环化)|(?:吡喃|呋喃)(?:糖|型)|哈沃斯|(?:α|β)[-–]?(?:D[-–]?)?(?:葡萄糖|糖)|异头(?:碳|物)|变旋|haworth|pyranose|furanose|anomer|mutarotation|cyclic (?:form|structure) of (?:glucose|sugar)/i,
    shows: 'the open chain of a sugar beside its six-ring: what stood on the right points down, what stood on the left points up, and the first carbon gets a new OH that can point either way',
    inputs: { sugar: { value: 'glucose', pick: Object.keys(SUGARS) }, form: { value: 'β', pick: ['α', 'β'] } }, end: 2,
    parts: ({ sugar, form }, z) => {
      const [right, cn] = SUGARS[sugar]!, Y = (i: number): number => neat(2.1 - i * 0.84), ring: readonly Spot[] = [[1.75, 0], [0.95, -0.75], [-0.95, -0.75], [-1.75, 0], [-0.8, 0.7], [0.8, 0.7]], cx = 1.9, at = (i: number): Spot => [neat(ring[i]![0] * 1.05 + cx), neat(ring[i]![1] * 1.05 + 0.1)], stick = (id: string, i: number, up: boolean, text: string, tone: string, more: More): Part[] => { const [x, y] = at(i), t = neat(y + (up ? 0.75 : -0.75)); return [p('line', `${id}l`, { x, y, x2: x, y2: t, tone, ...more }), p('text', `${id}t`, { x, y: neat(t + (up ? 0.25 : -0.25)), text, tone, ...more })] }, more = { show: 1 }
      return [
        p('space', 'sheet', { x: [-4.6, 4.7], y: [-3.4, 2.7] }), p('line', 'v', { x: -3.1, y: neat(Y(0) - 0.25), x2: -3.1, y2: neat(Y(5) + 0.25), tone: 'ink' }), p('text', 'c1', { x: -3.1, y: Y(0), text: 'CHO', tone: 'hot' }), p('text', 'c6', { x: -3.1, y: Y(5), text: 'CH₂OH', tone: 'ink' }), ...right.flatMap((r, i) => [p('line', `h${i}`, { x: -3.6, y: Y(i + 1), x2: -2.6, y2: Y(i + 1), tone: 'ink' }), p('text', `o${i}`, { x: r ? -2.5 : -3.7, y: Y(i + 1), side: r ? 'right' : 'left', text: r ? 'OH' : 'HO', tone: i === 3 ? 'green' : 'blue' }), p('text', `n${i}`, { x: r ? -3.7 : -2.5, y: Y(i + 1), side: r ? 'left' : 'right', text: 'H', tone: 'muted' })]),
        p('poly', 'ring', { points: through(ring.map((_, i) => at(i))), tone: 'ink', ...more }), p('line', 'front', { x: at(1)[0], y: at(1)[1], x2: at(2)[0], y2: at(2)[1], tone: 'ink', thick: true, ...more }), p('circle', 'Oc', { x: at(5)[0], y: at(5)[1], r: 0.24, fill: true, tone: 'green', ...more }), p('text', 'O', { x: at(5)[0], y: at(5)[1], text: 'O', tone: 'ink', ...more }), ...right.slice(0, 3).flatMap((r, i) => stick(`s${i}`, i + 1, !r, 'OH', 'blue', more)), ...stick('s6', 4, true, 'CH₂OH', 'ink', more), ...stick('s1', 0, form === 'β', 'OH', 'hot', { show: 2 }),
        line(0, 0, -3, z(`${cn}的直链，绿的 OH 会去接 CHO`, `${sugar}: the green OH will join CHO`)), line(1, 0, -3, z('右边的朝下，左边的朝上', 'right goes down, left goes up')), line(2, 0, -3, z('C1 多出一个 OH（橙），可上可下', 'C1 has a new OH (orange): up or down'), true), p('read', 'form', { is: form === 'α' ? 0 : 1, text: z('C1 的 OH', 'the OH on C1'), options: z('朝下：α|朝上：β', 'down: α|up: β').split('|'), show: 2, ask: true }), ...(sugar === 'glucose' ? [p('read', 'share', { is: form === 'α' ? 36 : 64, text: z(`水里 ${form} 型占`, `${form} in water`), unit: '%', show: 2 })] : []),
      ]
    },
  }),
  material<{ what: string }>({
    name: 'resonance-forms', title: ['共振式：一种结构画不完，几种合起来才是它', 'Resonance forms'], course: 'organic chemistry',
    cue: /共振(?:式|杂化体|结构|论)|离域(?:π|电子|键)?|p[-–]?π\s*共轭|共轭(?:效应|体系)|resonance (?:form|structure|hybrid)|delocali[sz]|conjugat(?:ed|ion) (?:system|effect)?/i,
    shows: 'the forms one after another, with the arrows that lead from the first to the next: only electrons move, never atoms, and the real thing is between them',
    inputs: { what: { value: 'carboxylate', pick: Object.keys(FORMS) } }, end: ({ what }) => FORMS[what]![0].length,
    parts: ({ what }, z) => {
      const [forms, moves, order, charge, cn, en] = FORMS[what]!, last = forms.length, atoms = forms[0]![0], gone = (text: string): string => text.replace(/[⁻⁺]/g, ''), soft: Atoms = Object.fromEntries(Object.entries(atoms).filter(([k]) => k !== 'q').map(([k, [x, y, t, tone]]) => [k, [x, y, gone(t), ...(tone ? [tone] : [])]])) as unknown as Atoms, pairs = forms[0]![1].split(' ').map((one) => one.replace(/=/, '-')), loose = pairs.filter((one) => forms.some(([, b]) => b.split(' ').includes(one.replace('-', '='))))
      return [
        p('space', 'sheet', { x: [-3.4, 3.4], y: [-2.5, 1.9] }), ...forms.flatMap(([a, b], i) => mol(`f${i}`, a, b, only(i, last))), ...moves.map(([a, b, bend], i) => push(`m${i}`, a, b, bend, { hide: 1 })), ...mol('h', soft, pairs.join(' '), { show: last }), ...loose.flatMap((one, i) => { const [a, b] = one.split('-').map((k) => atoms[k]!), [dx, dy] = [b![0] - a![0], b![1] - a![1]], L = Math.hypot(dx, dy), [s, e] = [a![2] ? 0.3 : 0.12, b![2] ? 0.3 : 0.12], side = what === 'benzene' ? (a![0] * -dy + a![1] * dx > 0 ? -0.17 : 0.17) : 0.17; return [p('line', `d${i}`, { x: neat(a![0] + dx / L * s - dy / L * side), y: neat(a![1] + dy / L * s + dx / L * side), x2: neat(b![0] - dx / L * e - dy / L * side), y2: neat(b![1] - dy / L * e + dx / L * side), tone: 'hot', dash: true, thick: true, show: last })] }),
        ...forms.map((_, i) => line(i, 0, -2.1, i === 0 ? z('第 1 种，箭头走到下一种', 'form 1, the arrows lead to the next') : z(`第 ${i + 1} 种，原子都没动`, `form ${i + 1}: no atom has moved`))), line(last, 0, -2.1, z(cn, en), true), p('read', 'order', { is: 0, text: z('每根键相当于', 'each bond counts as'), options: [z(`${order} 键`, `${order} bonds`)], show: last, ask: true }), ...(charge && charge !== '0' ? [p('read', 'q', { is: 0, text: what === 'allyl cation' ? z('两头的碳各带', 'charge on each end') : z('每个 O 带', 'charge on each O'), options: [charge], show: last })] : []),
      ]
    },
  }),
  material<{ look: string }>({
    name: 'pull-along', title: ['诱导效应：拉电子的基团让酸更强', 'The inductive effect'], course: 'organic chemistry',
    cue: /诱导效应|(?:吸|拉|给|推|供)电子(?:基|基团|效应)?|(?:氯|卤)代(?:乙|丁)?酸.{0,8}(?:酸性|强)|取代基.{0,8}酸性|inductive effect|electron[- ](?:withdraw|donat)ing|chloroacetic|acid strength.{0,16}substitu/i,
    shows: 'the pKa of an acid as chlorine is added: each Cl pulls electrons along the chain and the H⁺ goes more easily, much less so when it sits further away',
    inputs: { look: { value: 'how many', pick: Object.keys(PULL) } }, end: 1,
    parts: ({ look }, z) => {
      const list = PULL[look]!, n = list.length, k = 3.6 / 5, Y = (i: number): number => neat(-i * 1.3), far = look === 'how far'
      return [
        p('space', 'sheet', { x: [-4.9, 4.6], y: [neat(Y(n - 1) - 1.6), 0.9] }), ...list.flatMap(([name, v], i) => [p('text', `n${i}`, { x: 0, y: Y(i), side: 'left', text: name, tone: 'ink' }), p('box', `b${i}`, { x: neat(0.25 + v * k / 2), y: Y(i), w: neat(Math.max(0.05, v * k)), h: 0.55, square: true, fill: true, tone: i ? 'hot' : 'blue', ...(i ? { show: 1 } : {}) }), p('text', `v${i}`, { x: neat(0.4 + v * k), y: Y(i), side: 'right', text: String(v), tone: i ? 'hot' : 'blue', ...(i ? { show: 1 } : {}) })]),
        p('text', 'say', { x: 0, y: neat(Y(n - 1) - 1.15), text: far ? z('Cl 离 COOH 越近，pKa 越小', 'the nearer the Cl, the lower the pKa') : look === 'how many' ? z('Cl 越多，pKa 越小', 'the more Cl, the lower the pKa') : z('越会拉电子，pKa 越小', 'the harder it pulls, the lower the pKa'), tone: 'ink', show: 1 }), p('read', 'best', { is: n - 1, text: z('最强的酸', 'the strongest acid'), options: list.map(([name]) => name), show: 1, ask: true }), p('read', 'times', { is: Math.round(10 ** (list[0]![1] - list.at(-1)![1])), text: z('Ka 大到', 'Ka is larger'), unit: z('倍', '×'), show: 1 }),
      ]
    },
  }),
  material<{ n: number; filled: number }>({
    name: 'ring-levels', title: ['芳香性：4n+2 个电子正好填满', 'Hückel’s rule'], course: 'organic chemistry',
    cue: /芳香(?:性|环|烃.{0,6}稳定)|休克尔|4\s*n\s*\+\s*2|苯(?:环)?(?:的)?(?:结构|稳定|大\s*π)|大\s*π\s*键|反芳香|aromaticity|(?:anti)?aromatic (?:ring|compound|stab)|h(?:ü|ue?)ckel|frost circle/i,
    shows: 'the energy levels of a ring of p orbitals, found by standing the polygon on one corner; fill in the electrons and see whether every low pair is full or two are left single',
    inputs: { n: num(6, 3, 9, ['环上几个碳', 'atoms in the ring'], { step: 1 }), filled: num(6, 0, 18, ['几个 π 电子', 'π electrons'], { step: 1 }) }, end: 1,
    check: ({ n, filled }) => (Math.round(filled) > 2 * Math.round(n) ? 'a ring of n atoms holds at most 2n electrons' : undefined),
    parts: ({ n: many, filled: put }, z) => {
      const n = Math.round(many), e = Math.round(put), E = levels(n), k = 1.05, rows = E.reduce<{ v: number; c: number }[]>((all, v) => { const old = all.find((q) => Math.abs(q.v - v) < 1e-6); if (old) old.c += 1; else all.push({ v, c: 1 }); return all }, []), slots = rows.flatMap((q) => range(q.c).map((i) => ({ y: neat(-q.v * k), x: neat(2.3 + (i - (q.c - 1) / 2) * 1.4), row: q }))), fill = new Array<number>(n).fill(0); let left = e
      for (const q of rows) { const ids = slots.flatMap((s, i) => (s.row === q ? [i] : [])); for (let pass = 0; pass < 2; pass += 1) for (const i of ids) if (left > 0) { fill[i]! += 1; left -= 1 } }
      const single = fill.filter((v) => v === 1).length, good = e % 4 === 2, sum = fill.reduce((s, v, i) => s + v * E[i]!, 0), pairs = Math.min(e, 2 * Math.floor(n / 2)) - Math.max(0, e - n - (n % 2)), gain = Math.abs(sum - pairs) < 1e-9 ? 0 : sum - pairs
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.3, 2.7] }), p('circle', 'c', { x: -2.1, y: 0, r: neat(2 * k), tone: 'muted', dash: true }), p('poly', 'ring', { points: through(range(n).map((i): Spot => { const a = (-90 + 360 * i / n) * Math.PI / 180; return [-2.1 + 2 * k * Math.cos(a), 2 * k * Math.sin(a)] })), tone: 'ink', thick: true }), ...rows.map((q, i) => p('line', `g${i}`, { x: -2.1, y: neat(-q.v * k), x2: 3.9, y2: neat(-q.v * k), tone: 'muted', dash: true, thin: true })), ...slots.map((s, i) => p('line', `s${i}`, { x: neat(s.x - 0.5), y: s.y, x2: neat(s.x + 0.5), y2: s.y, tone: E[i]! > 0.01 ? 'blue' : E[i]! < -0.01 ? 'violet' : 'ink', thick: true })),
        ...slots.flatMap((s, i) => range(fill[i]!).map((j) => p('arrow', `e${i}_${j}`, { x: neat(s.x + (j ? 0.14 : -0.14)), y: neat(s.y + (j ? 0.32 : -0.32)), x2: neat(s.x + (j ? 0.14 : -0.14)), y2: neat(s.y + (j ? -0.32 : 0.32)), tone: 'hot', show: 1 }))), line(0, 0, -2.9, z('尖朝下站着，每个角就是一个能级', 'on its corner: each corner is a level')), line(1, 0, -2.9, single ? z('有落单的电子，不稳', 'single electrons are left: not stable') : z('从下往上，成对填满', 'filled from below, all in pairs'), true),
        p('read', 'rule', { is: good ? 0 : 1, text: z('合 4n+2 吗', 'does 4n+2 fit'), options: z('合：有芳香性|不合', 'yes: aromatic|no').split('|'), show: 1, ask: true }), p('read', 'single', { is: single, text: z('落单的电子', 'single electrons'), show: 1 }), p('read', 'gain', { is: tidy(gain, 3), text: z('比单独的双键多稳', 'steadier than lone C=C by'), unit: '|β|', show: 1 }),
      ]
    },
  }),
  material<{ how: string; X: string; n: number; m0: number }>({
    name: 'grow-chain', title: ['聚合：小分子一个个接成长链', 'Growing a polymer'], course: 'organic chemistry',
    cue: /聚合(?:反应|物|度)?|(?:加|缩)聚|单体|链节|高分子(?:化合物)?|(?:聚乙烯|聚丙烯|聚酯|尼龙|PVC)|polymeri[sz]ation|(?:addition|condensation) polymer|monomer|repeat(?:ing)? unit|degree of polymeri[sz]ation/i,
    shows: 'small molecules opening their double bonds and joining hands, or joining with the loss of water each time; then the piece that repeats, and the weight of the whole chain',
    inputs: { how: { value: 'addition', pick: ['addition', 'condensation'] }, X: { value: 'Cl', is: 'the side group of CH₂=CHX', opt: true, unsaid: 'H' }, n: num(1000, 2, 1e6, ['接了多少节', 'repeating units'], { step: 100 }), m0: num(62.5, 1, 1e4, ['一节的摩尔质量', 'molar mass of one unit'], { step: 1, unit: 'g/mol' }) }, end: 2,
    parts: ({ how, X, n, m0 }, z) => {
      const add = how === 'addition', x = X === 'H' ? 'H' : X, chain = (id: string, links: string, more: More): Part[] => range(3).flatMap((i) => { const cx = -3 + i * 3, A: Atoms = { a: [cx - 0.6, 0, 'CH₂'], b: [cx + 0.6, 0, 'CH'], x: [cx + 0.6, -1, x, 'hot'] }; return mol(`${id}${i}`, A, `a${links}b b-x`, more) }), beads = (id: string, more: More, close: boolean): Part[] => range(4).flatMap((i) => { const cx = neat(-3.3 + i * 2.2), blue = i % 2 === 0; return [p('box', `${id}b${i}`, { x: cx, y: 0, w: 1.1, h: 0.7, fill: true, tone: blue ? 'blue' : 'green', text: blue ? z('二酸', 'diacid') : z('二醇', 'diol'), ...more }), ...(i < 3 ? (close ? [p('line', `${id}l${i}`, { x: cx + 0.55, y: 0, x2: neat(cx + 1.65), y2: 0, tone: 'hot', thick: true, ...more }), p('text', `${id}w${i}`, { x: neat(cx + 1.1), y: 1, text: 'H₂O', tone: 'violet', ...more })] : []) : [])] })
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-2.6, 1.5] }), ...(add ? [...chain('a', '=', only(0, 2)), ...chain('b', '-', { show: 1 }), ...range(2).map((i) => p('line', `j${i}`, { x: neat(-3 + i * 3 + 1), y: 0, x2: neat(i * 3 - 1), y2: 0, tone: 'hot', thick: true, show: 1 }))] : [p('box', 'unit', { x: -2.2, y: 0, w: 3.7, h: 1.2, square: true, tone: 'violet', dash: true, show: 2 }), ...beads('a', only(0, 2), false), ...beads('b', { show: 1 }, true)]), ...(add ? [p('line', 'k1', { x: -4.5, y: 0, x2: -4.05, y2: 0, tone: 'hot', show: 1 }), p('line', 'k2', { x: 4.05, y: 0, x2: 4.5, y2: 0, tone: 'hot', show: 1 }), p('box', 'unit', { x: 0, y: -0.45, w: 2.5, h: 1.9, square: true, tone: 'violet', dash: true, show: 2 })] : []),
        line(0, 0, -2.15, add ? z('每个单体有一根双键', 'each monomer has one double bond') : z('每个单体两头都能接', 'each monomer can join at both ends')), line(1, 0, -2.15, add ? z('双键打开，手拉手接起来', 'the double bonds open and join hands') : z('每接一处，掉一分子水', 'each join drops one water')), line(2, 0, -2.15, z(`框里的一节重复 ${said(n)} 次`, `the boxed piece repeats ${said(n)} times`), true), p('read', 'M', { is: tidy(n * m0), text: z('整条链大约', 'the whole chain, about'), unit: 'g/mol', show: 2, ask: true }), p('read', 'lost', { is: add ? 0 : 2 * Math.round(n) - 1, text: z('掉了几分子水', 'waters lost'), show: 1 }),
      ]
    },
  }),
  material<{ cuts: string[] }>({
    name: 'back-to-pieces', title: ['逆合成：从要的东西往回拆', 'Working backwards from the target'], course: 'organic chemistry',
    cue: /逆合成|切断(?:法)?|合成子|(?:目标分子|产物).{0,6}(?:倒推|逆推|往回)|retrosynth(?:esis|etic)|disconnection|synthon|work(?:ing)? backwards? from the (?:target|product)/i,
    shows: 'the target at the top and, step by step, what it can be cut into, until every piece is something you can buy; read upwards it is the synthesis',
    inputs: { cuts: { value: ['CH₃COOC₂H₅ <= CH₃COOH + C₂H₅OH : esterify', 'CH₃COOH <= CH₃CHO : oxidise', 'C₂H₅OH <= CH₂=CH₂ + H₂O : add water'], most: 6, is: 'one cut each, the target first: "whole <= piece + piece : how it is joined"' } }, end: ({ cuts }) => cuts.length,
    check: ({ cuts }) => { const all = cuts.map(readCut); if (!all.length || all.some((c) => !c || c.bits.length > 3 || c.bits.some((b) => !b))) return 'write each cut as "ester <= acid + alcohol : how": one to three pieces'; const seen = new Set([all[0]!.whole]); for (const c of all) { if (!seen.has(c!.whole)) return `${c!.whole} is cut before it appears`; c!.bits.forEach((b) => seen.add(b)) } return new Set(all.map((c) => c!.whole)).size < all.length ? 'each thing can be cut only once' : undefined },
    parts: ({ cuts }, z) => {
      const all = cuts.map((one) => readCut(one)!), make = new Map(all.map((c, i) => [c.whole, { ...c, k: i + 1 }])), spots: { name: string; x: number; d: number; from?: number; k: number; how: string; leaves?: number }[] = []; let next = 0
      const lay = (name: string, d: number, from: number | undefined, k: number, how: string, path: readonly string[]): number => { const cut = path.includes(name) ? undefined : make.get(name), id = spots.length; spots.push({ name, x: 0, d, k, how, ...(from === undefined ? {} : { from }) }); const before = next, xs = cut ? cut.bits.map((b) => lay(b, d + 1, id, cut.k, cut.how, [...path, name])) : [next++]; spots[id]!.x = xs.reduce((s, v) => s + v, 0) / xs.length; spots[id]!.leaves = Math.max(1, next - before); return spots[id]!.x }
      lay(all[0]!.whole, 0, undefined, 0, '', []); const wide = Math.max(1, next), g = 9 / wide, deep = Math.max(...spots.map((s) => s.d)), X = (v: number): number => neat((v - (wide - 1) / 2) * g), Y = (d: number): number => neat(-d * 1.75)
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [neat(Y(deep) - 1.3), 0.8] }), ...spots.flatMap((s, i) => [...(s.from === undefined ? [] : [p('arrow', `a${i}`, { from: `b${s.from}`, to: `b${i}`, tone: 'hot', show: s.k })]), p('box', `b${i}`, { x: X(s.x), y: Y(s.d), w: neat(Math.min(g * 0.94 * (s.leaves ?? 1), 3.6)), h: 0.75, fill: true, tone: i === 0 ? 'hot' : make.has(s.name) ? 'blue' : 'green', text: s.name, ...(s.k ? { show: s.k } : {}) })]), ...all.map((c, i) => { const own = spots.find((s) => s.name === c.whole && spots.some((q) => q.from !== undefined && spots[q.from] === s))!; return p('text', `h${i}`, { x: neat(X(own.x) + (c.bits.length === 1 ? 0.12 : 0)), y: neat(Y(own.d) - 0.85), ...(c.bits.length === 1 ? { side: 'right' } : {}), text: c.how, tone: 'violet', show: i + 1 }) }).filter((one) => one.text !== ''), p('text', 'say', { x: 0, y: neat(Y(deep) - 0.95), text: z('绿：不用再拆；往上读就是合成', 'green: no more cuts; read upwards to make it'), tone: 'ink', show: all.length }),
        p('read', 'n', { is: all.length, text: z('正着做要几步', 'steps to make it'), show: all.length, ask: true }), p('read', 'start', { is: 0, text: z('原料', 'starting materials'), options: [[...new Set(spots.filter((s, i) => !spots.some((q) => q.from === i)).map((s) => s.name))].join(z('、', ', '))], show: all.length }),
      ]
    },
  }),
  material<{ start: string; with: string }>({
    name: 'oxidise-ladder', title: ['氧化还原的梯子：试剂带你上到哪一级', 'The ladder of oxidation'], course: 'organic chemistry',
    cue: /(?:有机|醇|醛|羧酸|酮).{0,8}(?:的)?(?:氧化|还原)|氧化还原(?:路线|级别|阶梯)|(?<![A-Za-z])(?:PCC|LiAlH|NaBH|KMnO)|银镜|oxidation (?:of|level of) (?:an? )?(?:alcohol|aldehyde|carbon)|reduction of (?:an? )?(?:acid|aldehyde|ester|ketone)|tollens/i,
    shows: 'five rungs from alkane to carbon dioxide with the oxidation number of the carbon, and how far up or down one reagent takes you before it stops',
    inputs: { start: { value: 'alcohol', pick: ['alkane', 'alcohol', 'aldehyde', 'acid'] }, with: { value: 'PCC', pick: Object.keys(TAKES) } }, end: 1,
    parts: ({ start, with: agent }, z) => {
      const a = RUNGS.findIndex(([, , en]) => en === start), b = TAKES[agent]![start] ?? a, Y = (i: number): number => neat(-2.4 + i * 1.15), moved = b !== a, name = (i: number): string => z(RUNGS[i]![1], RUNGS[i]![2])
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.9, 2.8] }), p('line', 'r1', { x: -1.2, y: -2.75, x2: -1.2, y2: 2.55, tone: 'muted' }), p('line', 'r2', { x: 1.2, y: -2.75, x2: 1.2, y2: 2.55, tone: 'muted' }), ...RUNGS.flatMap(([f, , , ox], i) => [p('box', `b${i}`, { x: 0, y: Y(i), w: 2.4, h: 0.72, fill: true, tone: i === a ? 'blue' : 'muted', text: f }), ...(i === b && moved ? [p('box', 'end', { x: 0, y: Y(i), w: 2.4, h: 0.72, fill: true, tone: 'hot', text: f, show: 1 })] : []), p('text', `o${i}`, { x: -1.5, y: Y(i), side: 'left', text: `${ox > 0 ? '+' : ''}${said(ox)}`, tone: 'violet' }), p('text', `n${i}`, { x: -2.3, y: Y(i), side: 'left', text: name(i), tone: 'ink' })]),
        ...(moved ? [p('arrow', 'go', { x: 1.35, y: Y(a), x2: 1.35, y2: Y(b), bend: b > a ? -0.4 : 0.4, tone: 'hot', thick: true, show: 1 }), p('text', 'nr', { x: 2.05, y: neat((Y(a) + Y(b)) / 2), side: 'right', text: agent, tone: 'hot', show: 1 })] : [p('text', 'nr', { x: 1.5, y: Y(a), side: 'right', text: z(`${agent} 不动它`, `${agent}: nothing`), tone: 'hot', show: 1 })]), p('text', 'say', { x: 0, y: -3.4, text: z('紫：碳的氧化数，越往上越高', 'violet: oxidation number of C'), tone: 'ink' }),
        p('read', 'to', { is: 0, text: z('停在', 'it stops at'), options: [name(b)], show: 1, ask: true }), p('read', 'e', { is: Math.abs(RUNGS[b]![3] - RUNGS[a]![3]), text: b < a ? z('得到几个电子', 'electrons gained') : z('失去几个电子', 'electrons lost'), show: 1 }),
      ]
    },
  }),
]
