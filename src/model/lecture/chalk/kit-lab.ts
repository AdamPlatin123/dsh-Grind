/** 分析化学和实验第二批：络合滴定、沉淀滴定、原子吸收、几套玻璃装置、重结晶、减压蒸馏、配溶液、差减称量、离子电极、电泳、离心。 */
import { during, line, neat, num, p, range, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

type Spot = readonly [number, number]
type More = Record<string, string | number | boolean>
const tidy = (v: number, n = 4): number => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-15 ? 0 : neat(t) }
const only = (k: number, last: number): Record<string, number> => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) } }
/** 络合滴定：加了 V 毫升以后溶液里还剩多少金属离子。 */
export function metalLeft(K: number, c: number, V0: number, cY: number, V: number): number { const M = c * V0 / (V0 + V), Y = cY * V / (V0 + V), b = 1 + K * (Y - M), D = Math.sqrt(b * b + 4 * K * M); return b > 0 ? 2 * M / (b + D) : (D - b) / (2 * K) }
/** 沉淀滴定：加了 V 毫升银离子以后，溶液里的银离子。 */
export function silverLeft(Ksp: number, c: number, V0: number, cAg: number, V: number): number { const d = (cAg * V - c * V0) / (V0 + V), D = Math.sqrt(d * d + 4 * Ksp); return d > 0 ? (d + D) / 2 : 2 * Ksp / (D - d) }
/** 减压后的沸点，克劳修斯–克拉佩龙，℃。 */
export const boilsAt = (Tb: number, dH: number, P: number): number => 1 / (1 / (Tb + 273.15) - 8.314e-3 * Math.log(P / 101.325) / dH) - 273.15
/** 离心力是重力的几倍。 */
export const pullOf = (r: number, rpm: number): number => r / 100 * (rpm * 2 * Math.PI / 60) ** 2 / 9.80665
const readRows = (list: readonly string[], n: number): number[][] | undefined => { const all = list.map((one) => one.trim().split(/[\s,，]+/).map((v) => Number(v.replace('−', '-')))); return all.some((r) => r.length !== n || !r.every(Number.isFinite)) ? undefined : all }
const readNamed = (text: string): { name: string; v: number } | undefined => { const m = /^\s*(\S+)\s+([+\-−]?\d*\.?\d+(?:e[+-]?\d+)?)\s*$/i.exec(text); return m ? { name: m[1]!, v: Number(m[2]!.replace('−', '-')) } : undefined }
/** 折线上 x 处的值，两头照最边上那段延长。 */
export const along = (pts: readonly (readonly number[])[], x: number): number => { let i = 1; while (i < pts.length - 1 && x > pts[i]![0]!) i += 1; const [a, b] = [pts[i - 1]!, pts[i]!]; return a[1]! + (b[1]! - a[1]!) * (x - a[0]!) / (b[0]! - a[0]!) }
const pen = (id: string, pts: readonly Spot[], more: More = {}): Part => p('poly', id, { points: through(pts), open: true, tone: 'ink', ...more })
const bulb = (x: number, y: number, r: number, neck: number, h: number): Spot[] => { const a = Math.asin(neck / r); return [[x - neck, y + h], ...range(25).map((i): Spot => { const t = Math.PI / 2 + a + (2 * Math.PI - 2 * a) * i / 24; return [x + r * Math.cos(t), y + r * Math.sin(t)] }), [x + neck, y + h]] }
const wetBulb = (x: number, y: number, r: number): Spot[] => range(17).map((i): Spot => { const t = Math.PI + Math.PI * i / 16; return [x + r * 0.94 * Math.cos(t), y - 0.08 + r * 0.9 * Math.sin(t)] })
/** 四套装置：画、标的字、那句为什么。 */
type Rig = { draw: (z: (cn: string, en: string) => string) => Part[]; tags: readonly (readonly [number, number, string, string, ('left' | 'right')?])[]; why: readonly [string, string]; ask: readonly [string, string, string, string] }
const RIGS: Readonly<Record<string, Rig>> = {
  filtering: {
    draw: () => [pen('f1', [[-1.3, 1.6], [-0.15, 0.1], [-0.15, -1.5]]), pen('f2', [[1.3, 1.6], [0.15, 0.1], [0.15, -1.3], [-0.15, -1.5]]), p('poly', 'paper', { points: through([[-1, 1.5], [0, 0.18], [1, 1.5]]), fill: true, tone: 'muted' }), p('poly', 'mix', { points: through([[-0.77, 1.2], [0, 0.18], [0.77, 1.2]]), fill: true, tone: 'blue' }), pen('rod', [[1.7, 2.9], [0.45, 0.85]], { thick: true }), pen('pour', [[0.9, 2.6], [1.35, 2.45], [1.4, 2.4]], { tone: 'blue' }), pen('b1', [[-0.2, -0.9], [-0.2, -2.3], [1.7, -2.3], [1.7, -0.9]], { thick: true }), p('box', 'got', { x: 0.75, y: -2, w: 1.84, h: 0.55, square: true, fill: true, tone: 'blue' })],
    tags: [[2, 2.7, '玻璃棒引流', 'glass rod', 'right'], [-1.5, 1.35, '滤纸低于漏斗边', 'paper under rim', 'left'], [-1.15, 0.6, '液面低于滤纸边', 'liquid under paper', 'left'], [1.95, -2, '滤液', 'filtrate', 'right'], [-0.45, -1.3, '下口贴着杯壁', 'stem on the wall', 'left']],
    why: ['一贴二低三靠，滤液才清、才不溅', 'touch the walls, stay below the rims'], ask: ['留在滤纸上的是', 'left on the paper', '不溶的固体|溶解了的盐', 'solid that does not dissolve|dissolved salt'],
  },
  reflux: {
    draw: () => [pen('fl', bulb(0, -0.9, 1, 0.28, 1.5)), p('poly', 'wet', { points: through(wetBulb(0, -0.9, 1)), fill: true, tone: 'blue' }), pen('in1', [[-0.28, 0.6], [-0.28, 3]]), pen('in2', [[0.28, 0.6], [0.28, 3]]), p('box', 'jk', { x: 0, y: 1.75, w: 1.25, h: 1.9, tone: 'blue' }), p('arrow', 'win', { x: 1.6, y: 1, x2: 0.7, y2: 1, tone: 'blue' }), p('arrow', 'wout', { x: -0.7, y: 2.5, x2: -1.6, y2: 2.5, tone: 'blue' }), p('arrow', 'up', { x: 0.1, y: 0, x2: 0.1, y2: 1.5, tone: 'hot' }), p('arrow', 'down', { x: -0.14, y: 1.6, x2: -0.14, y2: 0.1, tone: 'blue' }), p('box', 'heat', { x: 0, y: -2.2, w: 2, h: 0.35, fill: true, tone: 'hot' })],
    tags: [[1.75, 1, '冷水从下面进', 'water in', 'right'], [-1.75, 2.5, '从上面出', 'water out', 'left'], [0.55, 0.3, '蒸气上去（橙）', 'vapour up', 'right'], [-0.55, 0.3, '冷了流回来（蓝）', 'runs back', 'left'], [1.2, -2.2, '加热', 'heat', 'right']],
    why: ['一直开着锅煮，东西却不会少', 'boils for hours, loses nothing'], ask: ['上口要', 'the top has to be', '敞开，不能塞死|塞紧', 'open, never stoppered|stoppered tight'],
  },
  sublimation: {
    draw: () => [pen('b', [[-1.6, 0.6], [-1.6, -1.6], [1.6, -1.6], [1.6, 0.6]], { thick: true }), p('box', 's', { x: 0, y: -1.45, w: 2.2, h: 0.28, fill: true, tone: 'violet' }), pen('dish', [...range(17).map((i): Spot => { const t = Math.PI + Math.PI * i / 16; return [1.85 * Math.cos(t), 0.95 + 0.85 * Math.sin(t)] })], { thick: true }), p('poly', 'ice', { points: through(range(17).map((i): Spot => { const t = Math.PI + Math.PI * i / 16; return [1.7 * Math.cos(t), 0.85 + 0.7 * Math.sin(t)] })), fill: true, tone: 'blue' }), ...[-0.7, 0, 0.7].map((x, i) => p('arrow', `v${i}`, { x, y: -1.2, x2: x, y2: -0.25, tone: 'violet' })), ...range(7).map((i) => { const t = Math.PI * (1.28 + 0.44 * i / 6); return p('dot', `c${i}`, { x: neat(1.9 * Math.cos(t)), y: neat(0.95 + 0.97 * Math.sin(t)), tone: 'violet' }) }), p('box', 'heat', { x: 0, y: -2.05, w: 2.4, h: 0.35, fill: true, tone: 'hot' })],
    tags: [[2.1, 0.8, '冷水', 'cold water', 'right'], [1.85, 0, '又变回晶体', 'crystals', 'right'], [-1.85, -0.7, '直接变成蒸气', 'to vapour', 'left'], [-1.85, -1.45, '粗品', 'crude', 'left'], [1.4, -2.05, '慢慢加热', 'heat', 'right']],
    why: ['跳过液体：固体 → 气 → 固体', 'no liquid: solid → vapour → solid'], ask: ['杂质', 'the impurities', '留在下面|也到了上面', 'stay below|go up too'],
  },
  'vacuum distillation': {
    draw: () => [pen('fl', bulb(-2.6, -0.9, 0.8, 0.22, 1.7)), p('poly', 'wet', { points: through(wetBulb(-2.6, -0.9, 0.8)), fill: true, tone: 'blue' }), pen('t', [[-2.6, 1.7], [-2.6, 0.9]], { tone: 'hot', thick: true }), pen('c1', [[-2.38, 0.8], [0.9, -0.55]]), pen('c2', [[-2.38, 0.45], [0.75, -0.85]]), p('poly', 'jk', { points: through([[-1.75, 0.95], [0.25, 0.13], [0, -0.95], [-2, -0.1]]), tone: 'blue' }), pen('rc', bulb(1.05, -1.9, 0.6, 0.18, 1.2)), p('poly', 'wet2', { points: through(wetBulb(1.05, -1.9, 0.6)), fill: true, tone: 'blue' }), pen('tube', [[1.25, -0.8], [2.4, -0.8]], { thick: true }), p('box', 'pump', { x: 3.1, y: -0.8, w: 1.3, h: 0.8, fill: true, tone: 'muted' }), p('box', 'heat', { x: -2.6, y: -2, w: 1.7, h: 0.35, fill: true, tone: 'hot' })],
    tags: [[-2.3, 1.55, '温度计', 'thermometer', 'right'], [0.3, 0.6, '冷凝管', 'condenser', 'right'], [3.1, 0, '抽气', 'pump', 'right'], [1.8, -2, '馏出物', 'distillate', 'right'], [-1.6, -2, '加热', 'heat', 'right']],
    why: ['压强低，沸点就低，不会烧坏', 'less pressure, a lower boiling point'], ask: ['适合', 'made for', '一热就分解的东西|沸点很低的东西', 'things that break down when hot|things that boil very low'],
  },
}

export const LABS: readonly Material[] = [
  material<{ lgK: number; c: number; V0: number; cY: number }>({
    name: 'metal-titration', title: ['络合滴定：pM 在终点跳一下', 'Titrating a metal with EDTA'], course: 'chemical analysis',
    cue: /(?:络合|配位)滴定|EDTA|(?:水的)?(?:总)?硬度(?:的)?测定|条件稳定常数|\bpM\b|complexometric|water hardness|conditional (?:stability|formation) constant/i,
    shows: 'pM against the volume of EDTA: flat at first, then a jump where the metal runs out. The stronger the complex and the more metal, the taller the jump',
    inputs: { lgK: num(10.24, 1, 40, ['条件稳定常数的 lg K′', 'lg K′'], { step: 0.5 }), c: num(0.02, 1e-5, 10, ['金属离子浓度', 'metal ion'], { step: 0.01, unit: 'mol/L' }), V0: num(20, 0.1, 1000, ['取了多少', 'sample'], { step: 5, unit: 'mL' }), cY: num(0.02, 1e-5, 10, ['EDTA 浓度', 'EDTA'], { step: 0.01, unit: 'mol/L' }) }, end: 1,
    parts: ({ lgK, c, V0, cY }, z) => {
      const K = 10 ** lgK, Ve = c * V0 / cY, W = Ve * 1.7, pM = (V: number): number => -Math.log10(metalLeft(K, c, V0, cY, V)), [a, b] = [pM(Ve * 0.999), pM(Ve * 1.001)], top = pM(W) * 1.12, xs = [...range(70).map((i) => Ve * 0.999 * i / 69), ...range(9, 1).map((i) => Ve * (0.999 + 0.002 * i / 9)), ...range(40, 1).map((i) => Ve * 1.001 + (W - Ve * 1.001) * i / 40)], ok = lgK + Math.log10(c * V0 / (V0 + Ve)) >= 6 - Math.log10(2) - 1e-9
      return [
        p('axes', 'plane', { x: [0, neat(W)], y: [0, neat(top)], xLabel: z('加了 / mL', 'added / mL'), yLabel: 'pM' }), p('poly', 'curve', { points: through(xs.map((V) => [V, pM(V)] as const)), open: true, thick: true, tone: 'blue' }), p('line', 'eq', { x: neat(Ve), y: 0, x2: neat(Ve), y2: neat(top), dash: true, tone: 'muted' }), p('line', 'jump', { x: neat(Ve), y: neat(a), x2: neat(Ve), y2: neat(b), thick: true, tone: 'hot', show: 1 }), p('text', 'nj', { x: neat(Ve * 0.95), y: neat((a + b) / 2), side: 'left', text: z('突跃', 'the jump'), tone: 'hot', show: 1 }),
        p('read', 'V', { is: tidy(Ve), text: z('正好用完时', 'used up at'), unit: 'mL' }), p('read', 'jump', { is: 0, text: z('突跃', 'the jump'), options: [`${said(a.toFixed(2))} → ${said(b.toFixed(2))}`], show: 1 }), p('read', 'ok', { is: ok ? 0 : 1, text: z('lg(cK′) ≥ 6，能滴吗', 'lg(cK′) ≥ 6, will it work'), options: z('能|不能', 'yes|no').split('|'), show: 1, ask: true }),
      ]
    },
  }),
  material<{ salts: string[]; c: number; V0: number; cAg: number }>({
    name: 'silver-titration', title: ['沉淀滴定：越难溶，突跃越大', 'Titrating halides with silver'], course: 'chemical analysis',
    cue: /沉淀滴定|银量法|莫尔法|佛尔哈德|法扬司|(?:硝酸银|AgNO).{0,8}滴定|\bp(?:Ag|Cl)\b|argentometr|precipitation titration|\b(?:mohr|volhard|fajans)\b/i,
    shows: 'pAg against the volume of silver nitrate for one or several halides: the harder the silver salt is to dissolve, the taller the jump at the end',
    inputs: { salts: { value: ['Cl⁻ 1.8e-10', 'Br⁻ 5.0e-13', 'I⁻ 8.3e-17'], most: 3, is: 'each "ion Ksp of its silver salt"' }, c: num(0.1, 1e-5, 10, ['卤离子浓度', 'halide'], { step: 0.05, unit: 'mol/L' }), V0: num(20, 0.1, 1000, ['取了多少', 'sample'], { step: 5, unit: 'mL' }), cAg: num(0.1, 1e-5, 10, ['硝酸银浓度', 'silver nitrate'], { step: 0.05, unit: 'mol/L' }) }, end: 1,
    check: ({ salts }) => (!salts.length || salts.some((one) => { const r = readNamed(one); return !r || r.v <= 0 || r.v > 1e-2 }) ? 'write each salt as "Cl⁻ 1.8e-10"' : undefined),
    parts: ({ salts, c, V0, cAg }, z) => {
      const list = salts.map((one) => readNamed(one)!), Ve = c * V0 / cAg, W = Ve * 1.6, pAg = (K: number, V: number): number => -Math.log10(silverLeft(K, c, V0, cAg, V)), xs = [...range(70).map((i) => Ve * 0.999 * i / 69), ...range(9, 1).map((i) => Ve * (0.999 + 0.002 * i / 9)), ...range(40, 1).map((i) => Ve * 1.001 + (W - Ve * 1.001) * i / 40)], top = Math.max(...list.map(({ v }) => pAg(v, 0))) * 1.12, tones = ['blue', 'green', 'violet'], jump = list.map(({ v }) => pAg(v, Ve * 0.999) - pAg(v, Ve * 1.001)), best = jump.indexOf(Math.max(...jump))
      return [
        p('axes', 'plane', { x: [0, neat(W)], y: [0, neat(top)], xLabel: z('加了 / mL', 'added / mL'), yLabel: 'pAg' }), ...list.flatMap(({ name, v }, i) => [p('poly', `c${i}`, { points: through(xs.map((V) => [V, pAg(v, V)] as const)), open: true, thick: true, tone: tones[i]! }), p('text', `n${i}`, { x: neat(W * 0.05), y: neat(pAg(v, W * 0.05) + top * 0.05), side: 'right', text: name, tone: tones[i]! })]), p('line', 'eq', { x: neat(Ve), y: 0, x2: neat(Ve), y2: neat(top), dash: true, tone: 'muted' }), p('dot', 'mid', { x: neat(Ve), y: neat(pAg(list[best]!.v, Ve)), tone: 'hot', show: 1 }),
        p('read', 'V', { is: tidy(Ve), text: z('正好沉完时', 'all down at'), unit: 'mL' }), ...list.map(({ name }, i) => p('read', `j${i}`, { is: Number(jump[i]!.toFixed(2)), text: z(`${name} 跳`, `${name} jumps`), show: 1 })), ...(list.length > 1 ? [p('read', 'best', { is: best, text: z('突跃最大的是', 'the tallest jump'), options: list.map(({ name }) => name), show: 1, ask: true })] : []),
      ]
    },
  }),
  material<{ metal: string; c: number; k: number }>({
    name: 'flame-light', title: ['原子吸收：火焰里的原子吃掉多少光', 'Atomic absorption'], course: 'chemical analysis',
    cue: /原子吸收|空心阴极灯|(?:火焰|石墨炉)(?:法|原子化)|原子化器|atomic absorption|hollow[- ]cathode|flame (?:atomi|photomet)|graphite furnace/i,
    shows: 'light of exactly one element’s colour going through a flame with its atoms: the more atoms, the thinner the beam that comes out, and the reading is worked out from that',
    inputs: { metal: { value: 'Cu', is: 'symbol of the element' }, c: num(4, 0, 1e4, ['样品浓度', 'concentration'], { step: 1, unit: 'mg/L' }), k: num(0.1, 1e-5, 100, ['每 1 mg/L 的吸光度', 'absorbance per mg/L'], { step: 0.01 }) }, end: 2,
    check: ({ c, k }) => (c * k > 3 ? 'almost no light would get through: dilute the sample' : undefined),
    parts: ({ metal, c, k }, z) => {
      const A = c * k, T = 10 ** -A, h = 0.5, x = [-3.9, -0.9, 1.5, 3.7], dots = Math.min(40, Math.round(c * k * 45)), flame: Spot[] = [[-1.7, -1.2], [-1.5, 0.3], [-1.2, 0.9], [-0.9, 1.5], [-0.6, 0.9], [-0.3, 0.3], [-0.1, -1.2]]
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [-3.1, 2.4] }), p('poly', 'l1', { points: through([[-3.2, h], [-1.5, h], [-1.5, -h], [-3.2, -h]]), fill: true, tone: 'hot' }), p('poly', 'l2', { points: through([[-0.3, h * T], [1, h * T], [1, -h * T], [-0.3, -h * T]].map(([a, b]): Spot => [a!, b!])), fill: true, tone: 'hot', show: 1 }), p('poly', 'flame', { points: through(flame), fill: true, tone: 'blue' }), p('box', 'burner', { x: -0.9, y: -1.45, w: 1.9, h: 0.45, square: true, fill: true, tone: 'muted' }), ...range(dots).map((i) => p('dot', `a${i}`, { x: neat(-1.35 + ((i * 0.37 + 0.05) % 0.9)), y: neat(-0.95 + ((i * 0.61 + 0.1) % 1.6)), tone: 'green' })),
        p('box', 'lamp', { x: x[0]!, y: 0, w: 1.3, h: 1.3, fill: true, tone: 'ink', text: z(`${metal} 灯`, `${metal} lamp`) }), p('box', 'mono', { x: x[2]!, y: 0, w: 1.2, h: 1.3, fill: true, tone: 'ink', text: z('分光', 'prism') }), p('line', 'on', { x: 2, y: 0, x2: 3, y2: 0, tone: 'hot', show: 1 }), p('box', 'eye', { x: x[3]!, y: 0, w: 1.3, h: 1.3, fill: true, tone: 'ink', text: z('检测', 'meter') }), p('text', 'nf', { x: -0.9, y: 1.95, text: z('火焰', 'flame'), tone: 'blue' }),
        line(0, 0, -2.55, z(`灯只发 ${metal} 自己的那种光`, `the lamp gives only ${metal}’s own light`)), line(1, 0, -2.55, z(`火焰里的 ${metal} 原子（绿点）吃掉一部分`, `${metal} atoms (green) take some of it`)), line(2, 0, -2.55, z('少了多少光，就知道有多少原子', 'the missing light tells how many'), true), p('read', 'T', { is: tidy(100 * T), text: z('剩下的光', 'light left'), unit: '%', show: 1 }), p('read', 'A', { is: tidy(A), text: z('吸光度 A = −lg T', 'A = −lg T'), show: 2 }), p('read', 'c', { is: tidy(A / k), text: 'c = A/k', unit: 'mg/L', show: 2, ask: true }),
      ]
    },
  }),
  material<{ setup: string }>({
    name: 'glass-setup', title: ['实验装置：过滤、回流、升华、减压蒸馏', 'Laboratory set-ups'], course: 'chemical analysis',
    cue: /过滤|回流(?:装置|冷凝|加热)?|升华|减压(?:蒸馏|装置)|(?:实验|蒸馏|玻璃)(?:仪器)?装置|(?:球形|直形)?冷凝管|\bfilter(?:ing|ation)\b|under reflux|reflux(?:ing)? (?:setup|condenser)|sublim|vacuum distillation|(?:lab|glassware) set-?up/i,
    shows: 'the glassware of one operation drawn side on, with what goes in, what comes out and where the water runs; then the parts named',
    inputs: { setup: { value: 'reflux', pick: Object.keys(RIGS) } }, end: 1,
    parts: ({ setup }, z) => { const r = RIGS[setup]!; return [p('space', 'sheet', { x: [-4.6, 4.6], y: [-3.5, 3.2] }), ...r.draw(z), ...r.tags.map(([x, y, cn, en, side], i) => p('text', `t${i}`, { x, y, text: z(cn, en), tone: 'green', show: 1, ...(side ? { side } : {}) })), p('text', 'why', { x: 0, y: -3.05, text: z(...r.why), tone: 'ink' }), p('read', 'ask', { is: 0, text: z(r.ask[0], r.ask[1]), options: z(r.ask[2], r.ask[3]).split('|'), show: 1, ask: true })] },
  }),
  material<{ solid: string; points: string[]; dirt: string[]; m: number; md: number; water: number; hot: number; cold: number }>({
    name: 'cool-out', title: ['重结晶：热的时候全溶，冷了只出一种', 'Recrystallisation'], course: 'chemical analysis',
    cue: /重结晶|(?:降温|冷却|热饱和溶液).{0,4}结晶|溶解度(?:曲线)?|(?:析出|结晶)(?:多少|量|率)|recrystalli[sz]|solubility curve|cool(?:ing)? .{0,16}crystal/i,
    shows: 'how much of the solid water can hold at each temperature: cooling a hot solution drops what no longer fits, while a small amount of impurity still fits and stays behind',
    inputs: { solid: { value: 'KNO₃', is: 'the solid wanted' }, points: { value: ['0 13', '20 32', '40 64', '60 110', '80 169'], most: 8, is: 'its solubility, "°C grams per 100 g water", from cold to hot' }, dirt: { value: ['0 35.7', '20 36', '40 36.6', '60 37.3', '80 38.4'], most: 8, is: 'solubility of the impurity, same way' }, m: num(100, 0.001, 1e6, ['粗品里的它', 'wanted solid'], { step: 10, unit: 'g' }), md: num(10, 0, 1e6, ['杂质', 'impurity'], { step: 1, unit: 'g' }), water: num(80, 0.001, 1e6, ['水', 'water'], { step: 10, unit: 'g' }), hot: num(70, -20, 200, ['热到', 'heated to'], { step: 5, unit: '℃' }), cold: num(20, -20, 200, ['冷到', 'cooled to'], { step: 5, unit: '℃' }) }, end: 1,
    check: ({ points, dirt, hot, cold, m, water }) => { const [a, b] = [readRows(points, 2), readRows(dirt, 2)]; if (!a || !b || a.length < 2 || b.length < 2 || [a, b].some((r) => r.some((q, i) => i > 0 && q[0]! <= r[i - 1]![0]!))) return 'write the points as "20 32", at least two, from cold to hot'; if (hot <= cold) return 'hot has to be above cold'; if (cold < a[0]![0]! - 1e-9 || hot > a.at(-1)![0]! + 1e-9) return 'keep hot and cold inside the points given'; return m / water * 100 > along(a, hot) * 1.0001 ? `it does not all dissolve at ${hot} °C: take more water` : undefined },
    parts: ({ solid, points, dirt, m, md, water, hot, cold }, z) => {
      const [a, b] = [readRows(points, 2)!, readRows(dirt, 2)!], [S, D] = [along(a, cold) * water / 100, along(b, cold) * water / 100], out = Math.max(0, m - S), bad = Math.max(0, md - D), had = m / water * 100, lo = a[0]![0]!, hi = a.at(-1)![0]!, top = Math.max(...a.map((q) => q[1]!), had) * 1.12, left = Math.min(had, along(a, cold)), of = (r: readonly (readonly number[])[]): string[] => through(r.filter((q) => q[0]! >= lo && q[0]! <= hi).map((q) => [q[0]!, q[1]!] as const))
      return [
        p('axes', 'plane', { x: [lo, hi], y: [0, neat(top)], xLabel: '℃', yLabel: z('每 100 g 水 / g', 'g per 100 g water') }), p('poly', 'a', { points: of(a), open: true, thick: true, tone: 'blue' }), p('poly', 'b', { points: of(b), open: true, tone: 'muted' }), p('dot', 'h', { x: hot, y: neat(had), tone: 'hot', text: z('热溶液', 'hot') }), p('arrow', 'c', { x: hot, y: neat(had), x2: cold, y2: neat(had), tone: 'hot', show: 1 }), ...(out > 0 ? [p('arrow', 'd', { x: cold, y: neat(had), x2: cold, y2: neat(left), tone: 'green', thick: true, show: 1 }), p('text', 'nd', { x: neat(cold + (hi - lo) * 0.03), y: neat(had * 0.62 + left * 0.38), side: 'right', text: z('掉出来', 'drops out'), tone: 'green', show: 1 })] : []),
        p('read', 'had', { is: tidy(had), text: z(`热的时候 ${solid}`, `${solid} when hot`), unit: z('g/100 g 水', 'g/100 g') }), p('read', 'out', { is: tidy(out), text: z('析出', 'comes out'), unit: 'g', show: 1, ask: true }), p('read', 'bad', { is: tidy(bad), text: z('杂质', 'impurity'), unit: 'g', show: 1 }), p('read', 'rate', { is: tidy(100 * out / m), text: z('收回', 'recovered'), unit: '%', show: 1 }),
      ]
    },
  }),
  material<{ Tb: number; dH: number; P: number }>({
    name: 'low-boil', title: ['压强低了，沸点降到多少', 'Boiling at a lower pressure'], course: 'chemical analysis',
    cue: /减压.{0,8}沸点|沸点.{0,8}(?:压强|压力|气压|高原)|(?:压强|气压).{0,8}沸点|克劳修斯[-–·]?克拉(?:佩|贝)龙|饱和蒸(?:气|汽)压|clausius[-–]clapeyron|vapou?r pressure|boil(?:s|ing)? .{0,20}(?:pressure|altitude|vacuum)/i,
    shows: 'boiling point against pressure for one liquid: each time the pressure is cut, it boils cooler, which spares things that fall apart when hot',
    inputs: { Tb: num(100, -250, 1000, ['常压下的沸点', 'normal boiling point'], { step: 5, unit: '℃' }), dH: num(40.7, 1, 300, ['汽化热', 'heat of vaporisation'], { step: 1, unit: 'kJ/mol', opt: true, unsaid: (v) => tidy(0.088 * ((v.Tb as number) + 273.15), 3) }), P: num(10, 0.01, 1000, ['抽到', 'pressure'], { step: 1, unit: 'kPa' }) },
    parts: ({ Tb, dH, P }, z) => {
      const T = boilsAt(Tb, dH, P), W = Math.max(110, P * 1.15), xs = range(91).map((i) => W * (0.002 + 0.998 * (i / 90) ** 2)), ys = xs.map((x) => boilsAt(Tb, dH, x)), lo = Math.min(T, ...ys.slice(4)), hi = Math.max(...ys), pad = (hi - lo) * 0.1
      return [
        p('axes', 'plane', { x: [0, neat(W)], y: [neat(lo - pad), neat(hi + pad)], xLabel: 'kPa', yLabel: z('沸点 / ℃', 'boils at / °C') }), p('poly', 'curve', { points: through(xs.map((x, i) => [x, ys[i]!] as const).filter(([, y]) => y >= lo - pad)), open: true, thick: true, tone: 'blue' }), p('dot', 'n', { x: 101.325, y: Tb, tone: 'muted', text: z('常压', 'normal') }), p('dot', 'now', { x: P, y: neat(T), tone: 'hot' }), p('line', 'd', { x: P, y: neat(T), x2: P, y2: neat(lo - pad), dash: true, tone: 'hot' }),
        p('read', 'T', { is: tidy(T), text: z(`${said(P)} kPa 下沸点`, `boils at, ${said(P)} kPa`), unit: '℃', ask: true }), p('read', 'd', { is: tidy(Math.abs(Tb - T)), text: T <= Tb ? z('低了', 'lower by') : z('高了', 'higher by'), unit: '℃' }),
      ]
    },
  }),
  material<{ how: string; c: number; V: number; M: number; c1: number }>({
    name: 'make-solution', title: ['配溶液：称多少，加到哪条线', 'Making up a solution'], course: 'chemical analysis',
    cue: /(?:配制|配).{0,10}溶液|容量瓶|定容|稀释.{0,8}(?:浓|溶液|计算)|物质的量浓度|volumetric flask|(?:make|making|prepar\w+) .{0,16}solution|dilut(?:e|ion) .{0,12}(?:stock|calc)|molarity/i,
    shows: 'the amount to weigh or to draw off, going into a flask with one line on its neck, then water up to that line: the line fixes the volume of the whole solution',
    inputs: { how: { value: 'from a solid', pick: ['from a solid', 'by diluting'] }, c: num(0.1, 1e-9, 20, ['要的浓度', 'wanted concentration'], { step: 0.05, unit: 'mol/L' }), V: num(250, 0.1, 1e5, ['要多少', 'volume'], { step: 50, unit: 'mL' }), M: num(58.44, 1, 1e5, ['摩尔质量', 'molar mass'], { step: 1, unit: 'g/mol', opt: true, unsaid: 58.44, need: ({ how }) => how === 'from a solid' }), c1: num(12, 1e-9, 30, ['浓溶液浓度', 'stock concentration'], { step: 1, unit: 'mol/L', opt: true, unsaid: 12, need: ({ how }) => how === 'by diluting' }) }, end: 2,
    check: ({ how, c, c1 }) => (how === 'by diluting' && c1 <= c ? 'the stock has to be stronger than what you want' : undefined),
    parts: ({ how, c, V, M, c1 }, z) => {
      const solid = how === 'from a solid', m = c * V / 1000 * M, V1 = c * V / c1, r = 1.35, cx = 1.3, cy = -1, neck = 0.2, fill = (to: number): Spot[] => range(25).map((i): Spot => { const t = Math.PI - Math.asin(to) + (Math.PI + 2 * Math.asin(to)) * i / 24; return [cx + r * 0.96 * Math.cos(t), cy + r * 0.96 * Math.sin(t)] }), amount = solid ? `${said(tidy(m))} g` : `${said(tidy(V1))} mL`
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-3.4, 2.7] }), p('poly', 'w1', { points: through(fill(-0.35)), fill: true, tone: 'blue', show: 1, hide: 2 }), p('poly', 'w2', { points: through([...range(33).map((i): Spot => { const a = Math.asin(neck / r), t = Math.PI / 2 + a + (2 * Math.PI - 2 * a) * i / 32; return [cx + r * 0.96 * Math.cos(t), cy + r * 0.96 * Math.sin(t)] }), [cx + neck, 1.3], [cx - neck, 1.3]]), fill: true, tone: 'blue', show: 2 }), pen('flask', bulb(cx, cy, r, neck, 3.3), { thick: true }), p('line', 'mark', { x: cx - 0.45, y: 1.3, x2: cx + 0.45, y2: 1.3, tone: 'hot', thick: true }), p('text', 'nm', { x: cx + 0.6, y: 1.3, side: 'right', text: z('刻度线', 'the line'), tone: 'hot' }), p('text', 'nV', { x: cx, y: cy, text: `${said(V)} mL`, tone: 'ink' }),
        ...(solid ? [p('box', 'pan', { x: -3, y: -1.2, w: 2, h: 0.3, square: true, fill: true, tone: 'muted' }), p('poly', 'pile', { points: through([[-3.7, -1.05], [-3, -0.35], [-2.3, -1.05]]), fill: true, tone: 'violet' })] : [pen('pip', [[-3.1, 1.6], [-3.1, 0.6], [-3.35, 0.3], [-3.35, -0.5], [-3.05, -1.5], [-2.95, -1.5], [-2.65, -0.5], [-2.65, 0.3], [-2.9, 0.6], [-2.9, 1.6]]), p('poly', 'pw', { points: through([[-3.33, 0.25], [-3.33, -0.5], [-3.04, -1.45], [-2.96, -1.45], [-2.67, -0.5], [-2.67, 0.25]]), fill: true, tone: 'violet' })]), p('text', 'na', { x: -3, y: -2, text: amount, big: true, tone: 'violet' }), p('arrow', 'go', { x: -2.7, y: solid ? -0.3 : 1.9, x2: 1.1, y2: 2.45, tone: 'violet', bend: solid ? -0.25 : -0.12, show: 1 }),
        line(0, 0, -2.95, solid ? z('先称出来', 'weigh it out first') : z('先量出浓的', 'draw off the strong one first')), line(1, 0, -2.95, solid ? z('在烧杯里化开，连洗液一起转进去', 'dissolve it, pour it in with the rinsings') : z('转进容量瓶，加一部分水摇匀', 'into the flask with some water, swirl')), line(2, 0, -2.95, z('加水到凹面最低处贴着线', 'water until the dip of the surface meets it'), true), solid ? p('read', 'm', { is: tidy(m), text: 'm = cVM', unit: 'g', ask: true }) : p('read', 'V1', { is: tidy(V1), text: z('V₁ = cV/c₁', 'V₁ = cV/c₁'), unit: 'mL', ask: true }), p('read', 'n', { is: tidy(c * V), text: z('里面一共', 'holds in all'), unit: 'mmol' }),
      ]
    },
  }),
  material<{ weights: string[] }>({
    name: 'weigh-twice', title: ['差减称量：两次一减，就是倒出去的', 'Weighing by difference'], course: 'chemical analysis',
    cue: /(?:差减|减量|递减)(?:称量)?法|(?:分析天平|称量瓶|称量)(?:的)?(?:使用|操作|方法|步骤)?|称量误差|weigh(?:ing)? by difference|analytical balance|weighing (?:bottle|error)/i,
    shows: 'the same bottle weighed before and after each pouring: each drop between two readings is one portion, and the weight of the bottle never matters',
    inputs: { weights: { value: ['20.4312', '20.1187', '19.8043', '19.4921'], most: 5, is: 'readings of the bottle in grams, one after another' } }, end: ({ weights }) => Math.max(1, weights.length - 1),
    check: ({ weights }) => { const v = weights.map(Number); return v.length < 2 || !v.every((x) => Number.isFinite(x) && x > 0) ? 'give at least two readings in grams' : v.some((x, i) => i > 0 && x >= v[i - 1]!) ? 'each reading has to be smaller than the one before' : undefined },
    parts: ({ weights }, z) => {
      const v = weights.map(Number), n = v.length, lo = v.at(-1)!, hi = v[0]!, H = (x: number): number => 0.7 + 3.1 * (x - lo) / (hi - lo), gap = 8 / n, X = (i: number): number => neat(-4 + gap * (i + 0.5)), last = Math.max(1, n - 1), w = neat(Math.min(1.1, gap * 0.6)), digits = Math.max(...weights.map((s) => (s.split('.')[1] ?? '').length)), off = v.slice(1).map((x, i) => Number((v[i]! - x).toFixed(digits)))
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-1.9, 5] }), p('line', 'base', { x: -4.3, y: 0, x2: 4.3, y2: 0, tone: 'ink', thick: true }), ...v.flatMap((x, i) => [p('box', `b${i}`, { x: X(i), y: neat(H(x) / 2), w, h: neat(H(x)), square: true, fill: true, tone: 'blue', ...(i ? { show: i } : {}) }), p('text', `n${i}`, { x: X(i), y: -0.4, text: weights[i]!, tone: 'blue', ...(i ? { show: i } : {}) })]), ...off.flatMap((d, i) => [p('line', `h${i}`, { x: X(i), y: neat(H(v[i]!)), x2: X(i + 1), y2: neat(H(v[i]!)), tone: 'muted', dash: true, show: i + 1 }), p('arrow', `d${i}`, { x: X(i + 1), y: neat(H(v[i]!)), x2: X(i + 1), y2: neat(H(v[i + 1]!)), tone: 'hot', thick: true, show: i + 1 }), p('text', `m${i}`, { x: X(i + 1), y: neat(H(v[i]!) + 0.35), text: d.toFixed(digits), tone: 'hot', show: i + 1 })]),
        p('text', 'say', { x: 0, y: -1.3, text: z('蓝：瓶子的读数（克）；橙：倒出去的', 'blue: readings (g); orange: poured out'), tone: 'ink' }), ...off.slice(0, 3).map((d, i) => p('read', `p${i}`, { is: d, text: z(`第 ${i + 1} 份`, `portion ${i + 1}`), unit: 'g', show: i + 1, ...(i === 0 ? { ask: true } : {}) })), p('read', 'err', { is: tidy(100 * 0.0002 / off.at(-1)!, 2), text: z('读两次带来的误差', 'error from two readings'), unit: '%', show: last }),
      ]
    },
  }),
  material<{ charge: number; E0: number; lo: number; hi: number; x: number; T: number }>({
    name: 'ion-electrode', title: ['电位分析：浓度差十倍，电位差一截', 'Ion-selective electrodes'], course: 'chemical analysis',
    cue: /电位(?:分析|滴定|法)|(?:离子选择|玻璃|参比|指示|甘汞|pH)\s*电极|pH\s*计|能斯特(?:响应|斜率)|(?:ion[- ]selective|glass|reference|pH) electrode|potentiomet|pH meter|nernst(?:ian)? (?:slope|response)/i,
    shows: 'the voltage of an electrode against the logarithm of the concentration: a straight line whose step per ten times depends only on the charge and the temperature',
    inputs: { charge: num(1, -3, 3, ['离子的电荷', 'charge of the ion'], { step: 1 }), E0: num(400, -3000, 3000, ['1 mol/L 时的电位', 'voltage at 1 mol/L'], { step: 10, unit: 'mV' }), lo: num(-7, -14, 1, ['lg c 从', 'lg c from'], { step: 1, opt: true, unsaid: -7 }), hi: num(0, -13, 2, ['到', 'to'], { step: 1, opt: true, unsaid: 0 }), x: num(-4, -14, 2, ['样品的 lg c', 'lg c of the sample'], { step: 0.5 }), T: num(25, 0, 100, ['温度', 'temperature'], { step: 5, unit: '℃', opt: true, unsaid: 25 }) },
    check: ({ charge, lo, hi, x }) => (Math.round(charge) === 0 ? 'the ion needs a charge' : hi <= lo ? 'hi has to be above lo' : x < lo || x > hi ? 'x has to lie between lo and hi' : undefined),
    parts: ({ charge, E0, lo, hi, x, T }, z) => {
      const S = 1000 * Math.LN10 * 8.314462 * (T + 273.15) / 96485.33 / Math.round(charge), E = (v: number): number => E0 + S * v, a = Math.min(E(lo), E(hi)), b = Math.max(E(lo), E(hi)), pad = (b - a) * 0.12, back = Math.max(lo, x - 1)
      return [
        p('axes', 'plane', { x: [lo, hi === 0 ? -0.001 : hi], y: [neat(a - pad), neat(b + pad)], xLabel: 'lg c', yLabel: 'mV' }), p('line', 'l', { x: lo, y: neat(E(lo)), x2: hi, y2: neat(E(hi)), tone: 'blue', thick: true }), ...(x - 1 >= lo ? [p('line', 's1', { x: back, y: neat(E(back)), x2: x, y2: neat(E(back)), tone: 'green' }), p('line', 's2', { x, y: neat(E(back)), x2: x, y2: neat(E(x)), tone: 'green', thick: true }), p('text', 'ns', { x: neat(x + (hi - lo) * 0.02), y: neat((E(back) + E(x)) / 2), side: 'right', text: `${said(Number(S.toPrecision(4)))} mV`, tone: 'green' })] : []), p('dot', 'me', { x, y: neat(E(x)), tone: 'hot' }),
        p('read', 'S', { is: tidy(S), text: z('每差十倍', 'per ten times'), unit: 'mV', ask: true }), p('read', 'E', { is: tidy(E(x)), text: z('样品读到', 'the sample reads'), unit: 'mV' }), p('read', 'c', { is: tidy(10 ** x), text: 'c', unit: 'mol/L' }),
      ]
    },
  }),
  material<{ pieces: string[]; pH: number }>({
    name: 'charge-drift', title: ['电泳：带什么电，往哪头跑', 'Which way a protein runs'], course: 'chemical analysis',
    cue: /电泳(?!.{0,6}(?:条带|片段|DNA))|等电点|\bpI\b|(?:蛋白质|氨基酸).{0,8}(?:带电|电荷|分离)|isoelectric|electrophore(?:sis|tic)(?!.{0,10}DNA)|net charge of (?:a |the )?(?:protein|amino acid)/i,
    shows: 'several proteins set down at one line in a buffer: above its own pI each carries minus charge and runs to the plus end, below it the other way, at its pI it stays',
    inputs: { pieces: { value: ['A 4.7', 'B 6.9', 'C 9.6'], most: 5, is: 'each "name pI"' }, pH: num(6.9, 0, 14, ['缓冲液的 pH', 'pH of the buffer'], { step: 0.5 }) }, end: 1,
    check: ({ pieces }) => (!pieces.length || pieces.some((one) => { const r = readNamed(one); return !r || r.v < 0 || r.v > 14 }) ? 'write each as "A 4.7": name and pI' : undefined),
    parts: ({ pieces, pH }, z) => {
      const list = pieces.map((one) => readNamed(one)!), n = list.length, far = Math.max(1, ...list.map(({ v }) => Math.abs(v - pH))), Y = (i: number): number => neat(((n - 1) / 2 - i) * 0.95), H = n * 0.95, go = list.map(({ v }) => neat(3.1 * (v - pH) / far)), names = (f: (d: number) => boolean): string => list.filter((_, i) => f(go[i]!)).map(({ name }) => name).join(z('、', ', ')) || z('没有', 'none')
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [neat(-H / 2 - 1.6), neat(H / 2 + 0.6)] }), p('box', 'strip', { x: 0, y: 0, w: 7.6, h: neat(H), square: true, tone: 'muted' }), p('text', 'plus', { x: -4.3, y: 0, text: '+', big: true, tone: 'hot' }), p('text', 'minus', { x: 4.3, y: 0, text: '−', big: true, tone: 'blue' }), p('line', 'start', { x: 0, y: neat(-H / 2), x2: 0, y2: neat(H / 2), tone: 'muted', dash: true }),
        ...list.flatMap(({ name }, i) => [p('circle', `s${i}`, { x: 0, y: Y(i), r: 0.32, fill: true, tone: 'green', hide: 1 }), p('text', `sn${i}`, { x: 0, y: Y(i), text: name, tone: 'ink', hide: 1 }), ...(Math.abs(go[i]!) > 0.9 ? [p('arrow', `g${i}`, { x: 0, y: Y(i), x2: neat(go[i]! - Math.sign(go[i]!) * 0.38), y2: Y(i), tone: 'muted', show: 1 })] : []), p('circle', `c${i}`, { x: go[i]!, y: Y(i), r: 0.32, fill: true, tone: go[i]! < -0.02 ? 'blue' : go[i]! > 0.02 ? 'hot' : 'green', show: 1 }), p('text', `n${i}`, { x: go[i]!, y: Y(i), text: name, tone: 'ink', show: 1 })]),
        line(0, 0, neat(-H / 2 - 1.05), z(`pH ${said(pH)}，都点在中间`, `pH ${said(pH)}, all set down in the middle`)), line(1, 0, neat(-H / 2 - 1.05), z('pH 高过 pI 带负电，往正极跑', 'pH above pI: minus charge, to the + end'), true), p('read', 'plus', { is: 0, text: z('往正极', 'to the + end'), options: [names((d) => d < -0.02)], show: 1, ask: true }), p('read', 'minus', { is: 0, text: z('往负极', 'to the − end'), options: [names((d) => d > 0.02)], show: 1 }), p('read', 'stay', { is: 0, text: z('不动', 'stays'), options: [names((d) => Math.abs(d) <= 0.02)], show: 1 }),
      ]
    },
  }),
  material<{ r: number; rpm: number; layers: string[] }>({
    name: 'spin-down', title: ['离心：转多快，等于重力的几倍', 'The centrifuge'], course: 'chemical analysis',
    cue: /离心(?!泵|力)|(?:差速|密度梯度)离心|沉淀.{0,4}上清|上清液|centrifug(?!al (?:force|pump))|\bRCF\b|supernatant|differential spin/i,
    shows: 'a tube before and after spinning: the heavier and bigger pieces pack at the bottom, and the pull worked out as so many times gravity',
    inputs: { r: num(10, 0.1, 100, ['转轴到管底', 'axis to tube bottom'], { step: 1, unit: 'cm' }), rpm: num(3000, 10, 2e5, ['转速', 'speed'], { step: 500, unit: 'r/min' }), layers: { value: ['plasma 55', 'white cells 5', 'red cells 40'], most: 5, is: 'what it separates into from the top down, each "name share"; the share may be left out' } }, end: 1,
    check: ({ layers }) => (layers.length < 2 ? 'name at least two layers' : undefined),
    parts: ({ r, rpm, layers }, z) => {
      const parted = layers.map((one) => { const m = /^(.*?)\s+(\d*\.?\d+)$/.exec(one.trim()); return m ? { name: m[1]!, share: Number(m[2]) } : { name: one.trim(), share: 0 } }), given = parted.some(({ share }) => share > 0), sum = parted.reduce((s, q) => s + (given ? q.share : 1), 0), part = parted.map(({ share }) => Math.max(0.09, (given ? share : 1) / sum)), whole = part.reduce((s, v) => s + v, 0)
      const g = pullOf(r, rpm), n = layers.length, cn: Readonly<Record<string, string>> = { plasma: '血浆', 'white cells': '白细胞', 'red cells': '红细胞' }, H = 3.6, top = 1.5, tube = (x: number): Spot[] => [[x - 0.6, 2.1], [x - 0.6, -1.6], ...range(13).map((i): Spot => [x - 0.6 * Math.cos(Math.PI * i / 12), -1.6 - 0.6 * Math.sin(Math.PI * i / 12)]), [x + 0.6, -1.6], [x + 0.6, 2.1]], tones = ['blue', 'green', 'hot', 'violet', 'muted'], cut = (i: number): number => top - H * part.slice(0, i).reduce((s, v) => s + v, 0) / whole, low = (x: number): Spot[] => range(13).map((i): Spot => [x - 0.57 * Math.cos(Math.PI * i / 12), -1.6 - 0.57 * Math.sin(Math.PI * i / 12)])
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-3.4, 2.5] }), p('poly', 'mix', { points: through([[-3.15, top], ...tube(-2.6).slice(1, -1).map(([x, y]): Spot => [x, y]), [-2, top]].map(([x, y]): Spot => [x! < -2.6 ? Math.max(-3.17, x!) : Math.min(-2.03, x!), y!])), fill: true, tone: 'muted' }), pen('t1', tube(-2.6), { thick: true }), ...range(36).map((i) => p('dot', `m${i}`, { x: neat(-3.02 + ((i * 0.618) % 1) * 0.85), y: neat(-1.9 + i * 3.2 / 36), tone: tones[i % n]! })), p('arrow', 'go', { x: -1.6, y: 0, x2: -0.3, y2: 0, tone: 'ink', thick: true, show: 1 }),
        ...parted.map((_, i) => p('poly', `l${i}`, { points: through(i === n - 1 ? [[-0.17, cut(i)], ...low(0.4), [0.97, cut(i)]] : [[-0.17, cut(i)], [-0.17, cut(i + 1)], [0.97, cut(i + 1)], [0.97, cut(i)]]), fill: true, tone: tones[i]!, show: 1 })), ...parted.map(({ name }, i) => p('text', `n${i}`, { x: 1.2, y: neat((cut(i) + cut(i + 1)) / 2), side: 'right', text: z(cn[name] ?? name, name), tone: tones[i]!, show: 1 })), pen('t2', tube(0.4), { thick: true, show: 1 }),
        line(0, 0, -2.95, z('转之前混在一起', 'mixed before spinning')), line(1, 0, -2.95, z('又重又大的先到底', 'the heavy and big ones reach the bottom'), true), p('read', 'g', { is: tidy(g), text: z('拉力是重力的', 'pull, times gravity'), unit: z('倍', '× g'), ask: true }), p('read', 'twice', { is: tidy(4 * g), text: z('转速翻倍', 'at twice the speed'), unit: z('倍', '× g'), show: 1 }),
      ]
    },
  }),
]
