/** 身体里的燃料账：辅酶、糖原、造脂肪酸、酮体、脱氨、核苷酸原料、脂蛋白、血糖和激素、几个器官怎么分工。 */
import { line, neat, num, p, range, said } from './kit-parts.js'
import { pen, sweep, tidy, type More, type Spot } from './kit-sketch.js'
import { mol } from './kit-electrons.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

/** 维生素 → 辅酶、搬的东西、哪个反应、缺了什么病。 */
const VITAMINS: Readonly<Record<string, readonly [string, string, string, string, string, string, string]>> = {
  B1: ['TPP', '醛基（两个碳）', 'aldehyde', '丙酮酸 → 乙酰辅酶 A', 'pyruvate → acetyl-CoA', '脚气病', 'beriberi'], B2: ['FAD', '2 个 H', '2 H', '琥珀酸 → 延胡索酸', 'succinate → fumarate', '口角炎', 'sore mouth'], B3: ['NAD⁺', '2 个电子和 H⁺', '2 e⁻ + H⁺', '乳酸 ⇌ 丙酮酸', 'lactate ⇌ pyruvate', '糙皮病', 'pellagra'], B5: ['CoA', '酰基', 'acyl', '进柠檬酸循环', 'into the citric acid cycle', '少见', 'rare'],
  B6: ['PLP', '氨基', 'amino', '转氨基', 'transamination', '抽搐、贫血', 'fits, anaemia'], B7: ['生物素', 'CO₂', 'CO₂', '丙酮酸 → 草酰乙酸', 'pyruvate → oxaloacetate', '皮炎', 'skin rash'], B9: ['THF', '一个碳', 'one carbon', '造嘌呤和 dTMP', 'making purines and dTMP', '巨幼贫血', 'megaloblastic anaemia'], B12: ['甲钴胺', '甲基', 'methyl', '同型半胱氨酸 → 甲硫氨酸', 'homocysteine → Met', '巨幼贫血、手脚麻', 'anaemia, numb limbs'],
}
const COENZYME_EN: Readonly<Record<string, string>> = { B7: 'biotin', B12: 'methyl-B₁₂' }
/** 脂蛋白：直径、密度、从里到外 [甘油三酯, 胆固醇, 磷脂, 蛋白] 的份额。 */
const CARRIERS: Readonly<Record<string, readonly [string, string, readonly number[], string, string, string, string]>> = { CM: ['75–1200', '< 0.95', [86, 5, 7, 2], '小肠', 'gut', '把吃进来的脂肪送到全身', 'carries fat from food to the body'], VLDL: ['30–80', '0.95–1.006', [55, 20, 18, 7], '肝', 'liver', '把肝里造的脂肪送出去', 'carries fat made by the liver'], LDL: ['18–25', '1.019–1.063', [6, 50, 22, 22], 'VLDL 变来', 'from VLDL', '把胆固醇送到各处：多了堵血管', 'brings cholesterol out: too much clogs'], HDL: ['5–12', '1.063–1.21', [4, 20, 30, 46], '肝和小肠', 'liver, gut', '把多的胆固醇运回肝', 'takes spare cholesterol back'] }
/** 嘌呤环、嘧啶环上每个原子从哪儿来。 */
const BASES: Readonly<Record<string, readonly (readonly [string, Spot, string, string])[]>> = {
  purine: [['N1', [-1.55, 0.45], 'Asp', 'hot'], ['C2', [-1.55, -0.55], 'THF', 'green'], ['N3', [-0.7, -1.05], 'Gln', 'blue'], ['C4', [0.15, -0.55], 'Gly', 'violet'], ['C5', [0.15, 0.45], 'Gly', 'violet'], ['C6', [-0.7, 0.95], 'CO₂', 'ink'], ['N7', [1.1, 0.76], 'Gly', 'violet'], ['C8', [1.7, -0.05], 'THF', 'green'], ['N9', [1.1, -0.86], 'Gln', 'blue']],
  pyrimidine: [['N1', [0, -1.05], 'Asp', 'hot'], ['C2', [-0.87, -0.55], 'CO₂', 'ink'], ['N3', [-0.87, 0.45], 'Gln', 'blue'], ['C4', [0, 0.95], 'Asp', 'hot'], ['C5', [0.87, 0.45], 'Asp', 'hot'], ['C6', [0.87, -0.55], 'Asp', 'hot']],
}
const TIES: Readonly<Record<string, readonly (readonly [number, number])[]>> = { purine: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [4, 6], [6, 7], [7, 8], [8, 3]], pyrimidine: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] }
/** 饭后 t 分钟的血糖和胰岛素：示意曲线，单位 mmol/L 和相对值。 */
const WHO: Readonly<Record<string, readonly [number, number, number, number, number]>> = { healthy: [5, 2.8, 35, 1, 30], 'type 2': [8, 7, 75, 0.9, 80], 'type 1': [11, 9, 95, 0, 40] }
export const sugarAt = (who: string, t: number): number => { const [base, rise, peak] = WHO[who]!; return t <= 0 ? base : base + rise * (t / peak) * Math.exp(1 - t / peak) }
const insulinAt = (who: string, t: number): number => { const [, , , h, peak] = WHO[who]!; return t <= 0 ? h * 0.1 : h * (0.1 + 0.9 * (t / peak) * Math.exp(1 - t / peak)) }
/** 三种日子里，几个器官之间走的是什么。从哪到哪、走什么。 */
type Way = readonly [string, string, string, string]
const DAYS: Readonly<Record<string, readonly [readonly Way[], string, string, string, string, string]>> = {
  fed: [[['gut', 'liver', '葡萄糖', 'glucose'], ['liver', 'muscle', '葡萄糖', 'glucose'], ['liver', 'brain', '葡萄糖', 'glucose'], ['liver', 'fat', '脂肪', 'fat']], '胰岛素', 'insulin', '葡萄糖', 'glucose', '刚吃饱：用得完就用，用不完存起来|just fed: burn it, store the rest'],
  overnight: [[['liver', 'brain', '葡萄糖', 'glucose'], ['fat', 'muscle', '脂肪酸', 'fatty acids'], ['fat', 'liver', '脂肪酸', 'fatty acids']], '胰高血糖素', 'glucagon', '葡萄糖', 'glucose', '一夜没吃：肝把糖原拆开供大脑|overnight: liver glycogen feeds the brain'],
  starving: [[['liver', 'brain', '酮体', 'ketones'], ['liver', 'muscle', '酮体', 'ketones'], ['fat', 'liver', '脂肪酸', 'fatty acids'], ['muscle', 'liver', '氨基酸', 'amino acids']], '胰高血糖素', 'glucagon', '酮体', 'ketones', '饿了很多天：脂肪变酮体，省下肌肉|many days: fat becomes ketones, muscle spared'],
}
const ORGAN: Readonly<Record<string, readonly [Spot, string, string, string]>> = { gut: [[-3.2, 1.1], '小肠', 'gut', 'muted'], liver: [[0, 1.1], '肝', 'liver', 'hot'], brain: [[3.2, 1.1], '大脑', 'brain', 'violet'], muscle: [[2.2, -1.2], '肌肉', 'muscle', 'blue'], fat: [[-2.2, -1.2], '脂肪', 'fat', 'green'] }

export const FUEL: readonly Material[] = [
  material<{ vitamin: string }>({
    name: 'coenzyme-jobs', title: ['维生素和辅酶：每个管搬一样东西', 'Vitamins and coenzymes'], course: 'biochemistry',
    cue: /辅(?:酶|基|因子)|(?:水溶性|B\s*族|维生素\s*B)|维生素.{0,8}(?:缺乏|辅酶|作用)|(?<![A-Za-z])(?:TPP|FAD|NAD|PLP|THF|CoA)(?![A-Za-z]).{0,10}(?:作用|携带|传递|辅酶)|coenzyme|cofactor|vitamin B|(?:thiamine|riboflavin|niacin|folate|biotin|cobalamin)/i,
    shows: 'an enzyme with its coenzyme in place, the small group it hands over, the vitamin it is made from, the reaction that stops without it and the illness that follows',
    inputs: { vitamin: { value: 'B1', pick: Object.keys(VITAMINS) } }, end: 2,
    parts: ({ vitamin }, z) => {
      const [co, load, loadEn, rx, rxEn, ill, illEn] = VITAMINS[vitamin]!, name = z(co, COENZYME_EN[vitamin] ?? co)
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.1, 2.2] }), p('box', 'v', { x: -2.9, y: 1.4, w: 2.2, h: 0.8, fill: true, tone: 'green', text: z(`维生素 ${vitamin}`, `vitamin ${vitamin}`) }), p('arrow', 'a', { from: 'v', to: 'c', tone: 'muted', show: 1 }), p('box', 'c', { x: 0.6, y: 1.4, w: 2, h: 0.8, fill: true, tone: 'hot', text: name, show: 1 }), pen('e', [...sweep(0.6, -0.6, 2.1, 1.15, 125, 415, 30), [0.95, 0.35], [0.95, -0.2], [0.25, -0.2], [0.25, 0.35], ...sweep(0.6, -0.6, 2.1, 1.15, 125, 125, 1)], { tone: 'blue', thick: true }), p('text', 'en', { x: 0.6, y: -1.1, text: z('酶', 'enzyme'), tone: 'blue' }), p('circle', 'ld', { x: 0.6, y: 0.1, r: 0.24, fill: true, tone: 'hot', show: 1 }),
        p('text', 'ln', { x: 2.05, y: 0.75, side: 'right', text: z(`搬${load}`, loadEn), tone: 'hot', show: 1 }), p('line', 'll', { x: 2, y: 0.7, x2: 0.86, y2: 0.18, tone: 'hot', thin: true, show: 1 }), line(0, 0, -2.3, z('酶自己抓不住那一小块', 'the enzyme cannot hold the small group')), line(1, 0, -2.3, z(`${co} 坐进去，来回搬`, `${name} sits in and carries it`)), line(2, 0, -2.3, z(rx, rxEn), true), p('text', 'il', { x: 0, y: -2.85, text: z(`缺了就停：${ill}`, `without it: ${illEn}`), tone: 'violet', show: 2 }), p('read', 'co', { is: 0, text: z('辅酶是', 'the coenzyme'), options: [name], show: 1 }), p('read', 'ld', { is: 0, text: z('搬的是', 'it carries'), options: [z(load, loadEn)], show: 1, ask: true }),
      ]
    },
  }),
  material<{ state: string; n: number; each: number }>({
    name: 'glycogen-ends', title: ['糖原：分叉多，拆得快，存得也快', 'Glycogen, built and broken'], course: 'biochemistry',
    cue: /糖原(?:的)?(?:代谢|合成|分解|结构|磷酸化酶|合酶)?|支链(?:淀粉|结构).{0,6}(?:末端|分支)|glycogen(?: (?:metabolism|synthase|phosphorylase|breakdown|synthesis))?|glycogenolysis|glycogenesis/i,
    shows: 'a branched tree of glucose with all its free ends: one switch sets both enzymes, so at any time it is either being built at every end or taken apart at every end',
    inputs: { state: { value: 'glucagon', pick: ['insulin', 'glucagon'] }, n: num(5, 2, 6, ['分几层叉', 'levels of branches'], { step: 1, opt: true, unsaid: 5 }), each: num(13, 4, 30, ['每段几个葡萄糖', 'glucose in each piece'], { step: 1, opt: true, unsaid: 13 }) }, end: 1,
    parts: ({ state, n: many, each }, z) => {
      const n = Math.round(many), build = state === 'insulin', twigs: { a: Spot; b: Spot; k: number }[] = [], tips: [Spot, number][] = []
      const grow = (at: Spot, dir: number, k: number, wide: number): void => { const L = [1.05, 0.85, 0.66, 0.5, 0.36, 0.27][k]!, b: Spot = [at[0] + L * Math.cos(dir), at[1] + L * Math.sin(dir)]; twigs.push({ a: at, b, k }); if (k + 1 >= n) { tips.push([b, dir]); return } grow(b, dir + wide, k + 1, wide * 0.72); grow(b, dir - wide, k + 1, wide * 0.72) }
      grow([-2.9, 0.2], 0, 0, 0.72)
      const ends = tips.length, few = tips.filter((_, i) => i % Math.max(1, Math.ceil(ends / 6)) === 0)
      return [
        p('space', 'sheet', { x: [-3.9, 3.9], y: [-2.9, 2.4] }), p('circle', 'g', { x: -2.95, y: 0.2, r: 0.24, fill: true, tone: 'violet' }), ...twigs.map(({ a, b, k }, i) => p('line', `t${i}`, { x: neat(a[0]), y: neat(a[1]), x2: neat(b[0]), y2: neat(b[1]), tone: 'blue', ...(k < 3 ? { thick: true } : {}) })), ...tips.map(([[x, y]], i) => p('dot', `e${i}`, { x: neat(x), y: neat(y), tone: 'hot' })), ...few.map(([[x, y], d], i) => { const near: Spot = [x + 0.2 * Math.cos(d), y + 0.2 * Math.sin(d)], far: Spot = [x + 0.75 * Math.cos(d), y + 0.75 * Math.sin(d)], [s, e] = build ? [far, near] : [near, far]; return p('arrow', `m${i}`, { x: neat(s[0]), y: neat(s[1]), x2: neat(e[0]), y2: neat(e[1]), tone: build ? 'green' : 'hot', show: 1 }) }),
        line(0, 0, -2.45, z('橙点是末端，酶只能从末端动手', 'orange: the ends, where enzymes work')), line(1, 0, -2.45, build ? z('胰岛素：合酶开，磷酸化酶关', 'insulin: synthase on, phosphorylase off') : z('胰高血糖素：磷酸化酶开，合酶关', 'glucagon: phosphorylase on, synthase off'), true), p('read', 'ends', { is: ends, text: z('图里的末端', 'ends here'), ask: true }), p('read', 'glc', { is: Math.round((2 ** n - 1) * each), text: z('一共几个葡萄糖', 'glucose in all') }), p('read', 'P', { is: build ? 1 : 0, text: z('两种酶带磷酸吗', 'phosphate on the enzymes'), options: z('带|不带', 'yes|no').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ n: number }>({
    name: 'fat-build', title: ['脂肪酸合成：每一圈长两个碳', 'Building a fatty acid'], course: 'biochemistry',
    cue: /脂肪酸(?:的)?(?:从头)?合成|(?:乙酰|丙二酰)\s*(?:CoA|辅酶).{0,10}(?:羧化|合成|脂肪酸)|脂肪酸合(?:成)?酶|软脂酸.{0,6}合成|fatty acid (?:synthesis|synthase|building)|lipogenesis|malonyl|acetyl-CoA carboxylase/i,
    shows: 'the chain growing by two carbons a round: acetyl-CoA is first loaded with CO₂, which leaves again as the two carbons join; then the account of ATP and NADPH',
    inputs: { n: num(16, 4, 24, ['要做几个碳（双数）', 'carbons wanted, even'], { step: 2 }) }, end: ({ n }) => Math.min(5, n / 2 - 1),
    check: ({ n }) => (n % 2 ? 'this way makes chains with an even number of carbons' : undefined),
    parts: ({ n }, z) => {
      const rounds = n / 2 - 1, last = Math.min(5, rounds), g = Math.min(0.7, 7.8 / n), x0 = neat(-(n - 1) / 2 * g), done = (k: number): number => (k === last ? n : 2 + 2 * k), at = (i: number): number => (i < 2 ? 0 : Math.min(last, Math.floor((i - 2) / 2) + 1))
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-2.6, 2.3] }), ...range(n).flatMap((i) => { const x = neat(x0 + i * g), y = i % 2 ? 0.25 : -0.05, more: More = at(i) ? { show: at(i) } : {}; return [...(i ? [p('line', `b${i}`, { x: neat(x - g), y: i % 2 ? -0.05 : 0.25, x2: x, y2: y, tone: 'ink', ...more })] : []), p('circle', `c${i}`, { x, y, r: neat(Math.min(0.2, g * 0.34)), fill: true, tone: i < 2 ? 'green' : Math.floor(i / 2) % 2 ? 'hot' : 'blue', ...more })] }),
        p('text', 'm', { x: 0, y: 1.6, text: z('+ 丙二酰 CoA（3 碳）− CO₂', '+ malonyl-CoA (3 C) − CO₂'), tone: 'hot', show: 1 }), line(0, 0, -1.2, z('从一个乙酰 CoA 开始：2 个碳', 'start: one acetyl-CoA, 2 carbons')), ...range(last).map((k) => line(k + 1, 0, -1.2, k + 1 === last ? z(`转 ${rounds} 圈：${n} 个碳`, `${rounds} rounds: ${n} carbons`) : z(`第 ${k + 1} 圈：${done(k + 1)} 个碳`, `round ${k + 1}: ${done(k + 1)} carbons`), k + 1 === last)),
        p('text', 'sum', { x: 0, y: -1.95, text: z(`一圈用 1 ATP、2 NADPH`, '1 ATP and 2 NADPH a round'), tone: 'muted' }), p('read', 'ac', { is: n / 2, text: z('乙酰 CoA', 'acetyl-CoA'), show: last }), p('read', 'atp', { is: rounds, text: 'ATP', show: last }), p('read', 'nadph', { is: 2 * rounds, text: 'NADPH', show: last, ask: true }),
      ]
    },
  }),
  material<{ days: number }>({
    name: 'ketone-days', title: ['酮体：饿久了，大脑换一种燃料', 'Ketones in fasting'], course: 'biochemistry',
    cue: /酮体|酮(?:症|血症|尿)|乙酰乙酸(?!乙酯)|β[-–]?羟(?:基)?丁酸|生酮|(?:长期)?(?:饥饿|禁食).{0,10}(?:代谢|供能|大脑)|ketone bod|ketosis|ketogenesis|ketoacidosis|hydroxybutyrate|fasting.{0,16}(?:fuel|metabol|brain)/i,
    shows: 'ketones, fatty acids and glucose in the blood over the days of a fast: glucose settles a little lower, ketones climb until they feed most of the brain',
    inputs: { days: num(5, 0, 30, ['饿到第几天', 'day of the fast'], { step: 1 }) },
    parts: ({ days }, z) => {
      const ket = (d: number): number => 0.05 + 6.5 * (1 - Math.exp(-((d / 6) ** 1.5))), glu = (d: number): number => 3.7 + 1.4 * Math.exp(-d / 1.6), fa = (d: number): number => 0.5 + 0.9 * (1 - Math.exp(-d / 1.5)), draw = (id: string, f: (d: number) => number, tone: string): Part => pen(id, range(61).map((i): Spot => [i / 2, f(i / 2)]), { tone, thick: true }), share = Math.min(0.65, 0.65 * ket(days) / 6)
      return [
        p('axes', 'plane', { x: [0, 31], y: [0, 8.6], xLabel: z('天', 'days'), yLabel: 'mmol/L' }), draw('k', ket, 'hot'), draw('g', glu, 'blue'), draw('f', fa, 'green'), p('text', 'kn', { x: 22, y: 7.3, text: z('酮体', 'ketones'), tone: 'hot' }), p('text', 'gn', { x: 22, y: 4.5, text: z('葡萄糖', 'glucose'), tone: 'blue' }), p('text', 'fn', { x: 22, y: 2.2, text: z('脂肪酸', 'fatty acids'), tone: 'green' }), p('line', 'now', { x: days, y: 0, x2: days, y2: 8, tone: 'muted', dash: true }), p('dot', 'd1', { x: days, y: tidy(ket(days)), tone: 'hot' }), p('dot', 'd2', { x: days, y: tidy(glu(days)), tone: 'blue' }),
        p('read', 'k', { is: tidy(ket(days), 2), text: z('酮体大约', 'ketones, about'), unit: 'mmol/L', ask: true }), p('read', 'b', { is: tidy(100 * share, 2), text: z('大脑靠它的大约', 'brain runs on them, about'), unit: '%' }), p('read', 'fa', { is: 0, text: z('大脑能直接烧脂肪酸吗', 'can the brain burn fatty acids'), options: z('不能，进不去|能', 'no, they cannot get in|yes').split('|') }),
      ]
    },
  }),
  material<{ R: string; acid: string; keto: string }>({
    name: 'drop-nitrogen', title: ['脱氨：先把氨基交给谷氨酸，再变成尿素', 'How amino acids lose nitrogen'], course: 'biochemistry',
    cue: /脱氨|转氨(?:酶|基|作用)?|(?<![A-Za-z])(?:ALT|AST|GPT|GOT)(?![A-Za-z])|氨基酸(?:的)?(?:分解|一般|代谢)(?:代谢)?|α[-–]?酮酸|氨(?:的)?(?:来源|去路|转运)|deaminat|transaminat|aminotransferase|keto acid|amino acid (?:breakdown|catabolism)/i,
    shows: 'an amino acid hands its –NH₂ to α-ketoglutarate and is left as a keto acid; the glutamate lets it go as ammonium, and the liver turns that into urea',
    inputs: { R: { value: 'CH₃', is: 'the side chain' }, acid: { value: 'Ala', is: 'the amino acid' }, keto: { value: 'pyruvate', is: 'the keto acid it becomes' } }, end: 2,
    parts: ({ R, acid, keto }, z) => [
      p('space', 'sheet', { x: [-4.6, 4.6], y: [-3.2, 2.2] }), ...mol('a', { R: [-3.9, 0.7, R], C: [-2.8, 0.7, 'CH'], N: [-2.8, 1.75, 'NH₂', 'hot'], O: [-1.55, 0.7, 'COO⁻', 'green'] }, 'R-C C-N C-O'), p('text', 'an', { x: -2.8, y: -0.05, text: acid, tone: 'ink' }), p('arrow', 'go', { x: -0.7, y: 0.7, x2: 0.8, y2: 0.7, tone: 'ink', show: 1 }), ...mol('k', { R: [1.6, 0.7, R], C: [2.7, 0.7, 'C'], N: [2.7, 1.75, 'O', 'blue'], O: [3.95, 0.7, 'COO⁻', 'green'] }, 'R-C C=N C-O', { show: 1 }), p('text', 'kn', { x: 2.7, y: -0.05, text: keto, tone: 'ink', show: 1 }),
      p('text', 'kg', { x: -3, y: -1.2, text: z('α-酮戊二酸', 'α-KG'), tone: 'blue', show: 1 }), p('arrow', 'up', { x: -1.55, y: -1.2, x2: -0.15, y2: -1.2, tone: 'hot', show: 1 }), p('text', 'nh', { x: -0.85, y: -0.75, text: '+ NH₂', tone: 'hot', show: 1 }), p('text', 'glu', { x: 0.55, y: -1.2, text: 'Glu', big: true, tone: 'hot', show: 1 }), p('arrow', 'nh4', { x: 1.1, y: -1.2, x2: 2, y2: -1.2, tone: 'hot', show: 2 }), p('text', 'am', { x: 2.5, y: -1.2, text: 'NH₄⁺', tone: 'hot', show: 2 }), p('arrow', 'ure', { x: 3, y: -1.2, x2: 3.5, y2: -1.2, tone: 'hot', show: 2 }), p('text', 'ur', { x: 4, y: -1.2, text: z('尿素', 'urea'), tone: 'violet', show: 2 }),
      line(0, 0, -2.6, z('氨基（橙）不能直接当燃料', 'the amino group (orange) is no fuel')), line(1, 0, -2.6, z(`转氨：${acid} 变成 ${keto}`, `transamination: ${acid} becomes ${keto}`)), line(2, 0, -2.6, z('Glu 放掉氨，肝把它做成尿素', 'Glu lets it go, the liver makes urea'), true), p('read', 'n', { is: 2, text: z('一个尿素带走几个 N', 'N in one urea'), show: 2, ask: true }), p('read', 'who', { is: 0, text: z('氨基先都集中到', 'amino groups are gathered on'), options: ['Glu'], show: 1 }),
    ],
  }),
  material<{ base: string }>({
    name: 'base-atoms', title: ['嘌呤和嘧啶：环上每个原子从哪儿来', 'Where the atoms of a base come from'], course: 'biochemistry',
    cue: /(?:核苷酸|嘌呤|嘧啶)(?:环)?(?:的)?(?:从头|补救)?(?:合成|代谢|来源|原子|元素)|嘌呤环|嘧啶环|尿酸|痛风|(?:purine|pyrimidine|nucleotide) (?:synthesis|metabolism|ring|biosynthesis)|de novo|salvage pathway|uric acid|gout/i,
    shows: 'the ring of a base with each atom coloured by what gave it: glycine, aspartate, glutamine, a one-carbon unit from folate, or carbon dioxide',
    inputs: { base: { value: 'purine', pick: ['purine', 'pyrimidine'] } }, end: 1,
    parts: ({ base }, z) => {
      const at = BASES[base]!, ties = TIES[base]!, from = [...new Set(at.map((a) => a[2]))], mid: Spot = base === 'purine' ? [-0.1, 0] : [0, -0.05], out = ([x, y]: Spot): Spot => { const d = Math.hypot(x - mid[0], y - mid[1]); return [neat(x + (x - mid[0]) / d * 0.85), neat(y + (y - mid[1]) / d * 0.62)] }, pu = base === 'purine'
      return [
        p('space', 'sheet', { x: [-3.6, 3.7], y: [-2.8, 2.2] }), ...ties.map(([a, b], i) => p('line', `t${i}`, { x: at[a]![1][0], y: at[a]![1][1], x2: at[b]![1][0], y2: at[b]![1][1], tone: 'ink', thick: true })), ...at.flatMap(([name, [x, y], who, tone], i) => { const [u, v] = out([x, y]); return [p('circle', `c${i}`, { x, y, r: 0.3, fill: true, tone: 'muted', hide: 1 }), p('circle', `d${i}`, { x, y, r: 0.3, fill: true, tone, show: 1 }), p('text', `n${i}`, { x, y, text: name[0]!, tone: 'ink' }), p('text', `w${i}`, { x: u, y: v, text: who, tone, show: 1 })] }), line(0, 0, -2.4, pu ? z('两个环，4 个 N、5 个 C', 'two rings: 4 N and 5 C') : z('一个环，2 个 N、4 个 C', 'one ring: 2 N and 4 C')), line(1, 0, -2.4, pu ? z('在核糖上一个个搭起来', 'built piece by piece on the ribose') : z('先做好环，再接到核糖上', 'the ring first, then put on the ribose'), true),
        p('read', 'n', { is: from.length, text: z('几种原料', 'kinds of source'), show: 1, ask: true }), p('read', 'end', { is: pu ? 0 : 1, text: z('拆到最后是', 'broken down to'), options: z('尿酸|能溶的小分子', 'uric acid|small soluble pieces').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ look: string }>({
    name: 'lipoprotein-route', title: ['脂蛋白：脂肪和胆固醇坐什么车', 'Lipoproteins'], course: 'biochemistry',
    cue: /脂蛋白|胆固醇(?:的)?(?:运输|代谢|逆向|合成)|(?<![A-Za-z])(?:LDL|HDL|VLDL)(?![A-Za-z])|乳糜微粒|(?:好|坏)胆固醇|血脂|lipoprotein|chylomicron|\b(?:V?LDL|HDL)\b|cholesterol (?:transport|metabolism)|blood lipid/i,
    shows: 'four kinds of fat carriers side by side by size, what each is filled with, and which way it runs: out from the gut or liver, or back to the liver',
    inputs: { look: { value: 'LDL', pick: Object.keys(CARRIERS) } }, end: 1,
    parts: ({ look }, z) => {
      const keys = Object.keys(CARRIERS), R = [1.05, 0.75, 0.5, 0.34], X = [-3.1, -1, 0.7, 2], own = CARRIERS[look]!, parts = [['甘油三酯', 'fat', 'hot'], ['胆固醇', 'chol.', 'green'], ['磷脂', 'PL', 'blue'], ['蛋白', 'protein', 'violet']] as const; let x = -3.9
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.9, 2.4] }), ...keys.flatMap((k, i) => [p('circle', `c${k}`, { x: X[i]!, y: 1, r: R[i]!, fill: true, tone: k === look ? 'hot' : 'muted', thick: k === look }), p('text', `n${k}`, { x: X[i]!, y: -0.45, text: k, tone: k === look ? 'hot' : 'ink' })]), p('text', 'sz', { x: 2.7, y: 1, side: 'right', text: z('越小越重', 'smaller, denser'), tone: 'muted' }), ...own[2].flatMap((v, i) => { const w = 7.8 * v / 100, cx = x + w / 2; x += w; return [p('box', `b${i}`, { x: neat(cx), y: -1.4, w: neat(w), h: 0.55, square: true, fill: true, tone: parts[i]![2], show: 1 }), ...(v >= 18 ? [p('text', `l${i}`, { x: neat(cx), y: -2, text: z(parts[i]![0], parts[i]![1]), tone: parts[i]![2], show: 1 })] : [])] }),
        line(0, 0, -3.4, z('脂不溶于水，要包上一层才能进血里', 'fat needs a coat to travel in blood')), line(1, 0, -3.4, z(own[5], own[6]), true), p('text', 'where', { x: 0, y: -2.75, text: z(`${own[3]}做的，直径 ${own[0]} nm`, `from: ${own[4]}, ${own[0]} nm`).replace('变来做的', '变来的'), tone: 'muted', show: 1 }), p('read', 'most', { is: own[2].indexOf(Math.max(...own[2])), text: z('装得最多的是', 'mostly'), options: parts.map((q) => z(q[0], q[1])), show: 1, ask: true }), p('read', 'd', { is: 0, text: z('密度', 'density'), options: [`${own[1]} g/mL`], show: 1 }),
      ]
    },
  }),
  material<{ who: string; t: number }>({
    name: 'glucose-day', title: ['一顿饭以后的血糖和胰岛素', 'Blood sugar after a meal'], course: 'biochemistry',
    cue: /血糖(?:的)?(?:激素)?(?:调节|曲线|浓度|平衡|稳定)|胰岛(?:素|细胞)|胰高血糖素|糖尿病|糖耐量|(?:餐后|空腹)血糖|blood (?:sugar|glucose)|insulin|glucagon|diabet|glucose tolerance/i,
    shows: 'blood sugar and insulin for three hours after eating: in health insulin rises at once and sugar is soon back; in type 2 cells answer badly, in type 1 no insulin comes',
    inputs: { who: { value: 'type 2', pick: Object.keys(WHO) }, t: num(120, 0, 180, ['饭后几分钟', 'minutes after the meal'], { step: 10, unit: 'min' }) },
    parts: ({ who, t }, z) => {
      const draw = (id: string, f: (x: number) => number, more: More): Part => pen(id, range(61).map((i): Spot => [3 * i, f(3 * i)]), more), v = sugarAt(who, t), sick = who !== 'healthy', cause = who === 'healthy' ? z('胰岛素马上跟上', 'insulin follows at once') : who === 'type 2' ? z('胰岛素有，细胞不听', 'insulin is there, cells do not listen') : z('胰岛 β 细胞没了，没有胰岛素', 'the β cells are gone: no insulin')
      return [
        p('axes', 'sugar', { x: [0, 190], y: [3, 23], xLabel: 'min', yLabel: z('血糖 / mmol·L⁻¹', 'sugar / mmol·L⁻¹') }), ...(sick ? [draw('h', (x) => sugarAt('healthy', x), { in: 'sugar', tone: 'muted', dash: true }), p('text', 'hn', { in: 'sugar', x: 150, y: 3.9, text: z('健康的人', 'healthy'), tone: 'muted' })] : []), draw('s', (x) => sugarAt(who, x), { in: 'sugar', tone: 'hot', thick: true }), p('line', 'cut', { in: 'sugar', x: 120, y: 3, x2: 120, y2: 21, tone: 'muted', dash: true, thin: true }), p('dot', 'now', { in: 'sugar', x: t, y: tidy(v), tone: 'hot' }),
        p('axes', 'ins', { x: [0, 190], y: [0, 1.25], xLabel: 'min', yLabel: z('胰岛素（相对）', 'insulin (relative)') }), ...(sick ? [draw('ih', (x) => insulinAt('healthy', x), { in: 'ins', tone: 'muted', dash: true })] : []), draw('i', (x) => insulinAt(who, x), { in: 'ins', tone: 'blue', thick: true }), p('read', 'v', { is: tidy(v, 2), text: z(`饭后 ${said(t)} 分钟`, `at ${said(t)} min`), unit: 'mmol/L', ask: true }), p('read', 'two', { is: sugarAt(who, 120) >= 11.1 ? 0 : 1, text: z('2 小时够 11.1 吗', '11.1 or more at 2 h'), options: z('够|不够', 'yes|no').split('|') }), p('read', 'why', { is: 0, text: z('因为', 'because'), options: [cause] }),
      ]
    },
  }),
  material<{ day: string }>({
    name: 'fuel-map', title: ['吃饱、过夜、挨饿：几个器官怎么分燃料', 'How organs share fuel'], course: 'biochemistry',
    cue: /(?:代谢|物质代谢)(?:的)?(?:整合|联系|相互|全貌|总图|调控网)|器官(?:间|之间)?.{0,6}(?:代谢|供能|燃料)|(?:吃饱|饱食|空腹|禁食).{0,10}(?:代谢|状态)|(?:metabolic|fuel) (?:integration|map|overview)|integration of metabolism|(?:fed|fasting|starved) state|inter-?organ/i,
    shows: 'liver, brain, muscle and fat with arrows for what moves between them, in three kinds of day: just fed, after a night, and after many days without food',
    inputs: { day: { value: 'overnight', pick: Object.keys(DAYS) } }, end: 1,
    parts: ({ day }, z) => {
      const [ways, hcn, hen, bcn, ben, say] = DAYS[day]!, [scn, sen] = say.split('|'), used = new Set(ways.flatMap(([a, b]) => [a, b]))
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [-3, 2.1] }), ...Object.entries(ORGAN).map(([k, [[x, y], cn, en, tone]]) => p('box', k, { x, y, w: 1.65, h: 0.85, fill: true, tone: used.has(k) ? tone : 'muted', text: z(cn, en) })), ...ways.flatMap(([a, b, cn, en], i) => { const [[x, y]] = ORGAN[a]!, [[u, v]] = ORGAN[b]!, flat = y === v, back = ways.some(([c, d]) => c === b && d === a), side = back ? a === 'liver' : x + u > 0; return [p('arrow', `a${i}`, { from: a, to: b, tone: 'hot', thick: true, show: 1 }), p('text', `t${i}`, flat ? { x: neat((x + u) / 2), y: neat(y + (y > 0 ? 0.55 : -0.4)), text: z(cn, en), tone: 'ink', show: 1 } : { x: neat((x + u) / 2 + (side ? 0.45 : -0.45)), y: neat((y + v) / 2), side: side ? 'right' : 'left', text: z(cn, en), tone: 'ink', show: 1 })] }),
        line(0, 0, -2.5, z('肝在中间，给别人分', 'the liver sits in the middle and shares out')), line(1, 0, -2.5, z(scn!, sen!), true), p('read', 'h', { is: 0, text: z('说了算的激素', 'the hormone in charge'), options: [z(hcn, hen)], show: 1, ask: true }), p('read', 'b', { is: 0, text: z('大脑主要烧', 'the brain burns mostly'), options: [z(bcn, ben)], show: 1 }),
      ]
    },
  }),
]
