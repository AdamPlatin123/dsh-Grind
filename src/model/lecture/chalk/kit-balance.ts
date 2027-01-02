/** 身体怎么维持稳定：心动周期、血压、月经周期、生长曲线、微循环和水肿、凝血、免疫应答、抗体、体温和水盐、酸碱。 */
import { line, neat, num, p, range, said } from './kit-parts.js'
import { bell } from './kit-odds.js'
import { blob, curvy, oval, pen, smooth, tidy, type More, type Spot } from './kit-sketch.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const between = (pts: readonly Spot[], x: number): number => { let i = 1; while (i < pts.length - 1 && x > pts[i]![0]) i += 1; const [a, b] = [pts[i - 1]!, pts[i]!]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))) }
/** 身高：年龄、中位数、标准差（厘米），照世界卫生组织的标准取几个年龄。 */
const TALL: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = {
  boy: [[0, 49.9, 1.9], [1, 75.7, 2.4], [2, 87.1, 3.1], [3, 96.1, 3.7], [4, 103.3, 4.2], [5, 110, 4.6], [6, 116, 4.9], [8, 127.3, 5.7], [10, 137.8, 6.4], [12, 149.1, 7.1], [14, 163.2, 7.8], [16, 172.9, 7.6], [18, 176.1, 7.3]],
  girl: [[0, 49.1, 1.9], [1, 74, 2.6], [2, 85.7, 3.2], [3, 95.1, 3.8], [4, 102.7, 4.3], [5, 109.4, 4.8], [6, 115.1, 5.1], [8, 126.6, 5.8], [10, 138.6, 6.4], [12, 151.2, 6.8], [14, 159.8, 6.7], [16, 162.5, 6.6], [18, 163.1, 6.5]],
}
export const heightAt = (sex: string, age: number): readonly [number, number] => { const t = TALL[sex]!; return [between(t.map(([a, m]): Spot => [a, m]), age), between(t.map(([a, , s]): Spot => [a, s]), age)] }
/** 血液的 pH：碳酸氢根和二氧化碳的比。 */
export const bloodPH = (co2: number, hco3: number): number => 6.1 + Math.log10(hco3 / (0.03 * co2))
/** 0 代酸 1 呼酸 2 代碱 3 呼碱 4 正常 5 两边都有，互相抵着 6 混合 */
export function acidKind(co2: number, hco3: number): number { const pH = bloodPH(co2, hco3), hi = co2 > 45, lo = co2 < 35, much = hco3 > 27, little = hco3 < 22; if (pH < 7.35) return hi && little ? 6 : hi ? 1 : 0; if (pH > 7.45) return lo && much ? 6 : lo ? 3 : 2; return (hi && much) || (lo && little) ? 5 : 4 }
/** 凝血因子：名字、格子在哪、前一级。 */
const FACTORS: Readonly<Record<string, readonly [Spot, readonly string[]]>> = { XII: [[-2.9, 2.2], []], XI: [[-2.9, 1.2], ['XII']], IX: [[-2.9, 0.2], ['XI']], VIII: [[-1.1, 0.2], []], VII: [[2.7, 1.2], []], X: [[0, -0.8], ['IX', 'VIII', 'VII']], V: [[1.9, -0.8], []], II: [[0, -1.8], ['X', 'V']], I: [[0, -2.8], ['II']] }
/** 调节：[中文, 英文, 升高时 感受→中枢→做什么×2, 降低时 同样] */
type Loop = readonly [string, string, string, string, readonly [string, string][], readonly [string, string][]]
const LOOPS: Readonly<Record<string, Loop>> = {
  temperature: ['体温', 'temperature', '下丘脑', 'hypothalamus', [['皮肤血管张开', 'skin vessels open'], ['出汗', 'sweating']], [['皮肤血管收紧', 'skin vessels close'], ['发抖产热', 'shivering']]],
  'salt in the blood': ['血的咸淡', 'saltiness', '下丘脑', 'hypothalamus', [['抗利尿激素多，少尿', 'more ADH, less urine'], ['口渴，去喝水', 'thirst: you drink']], [['抗利尿激素少，多尿', 'less ADH, more urine'], ['不想喝水', 'no thirst']]],
  calcium: ['血钙', 'calcium', '甲状腺、甲状旁腺', 'thyroid and its neighbours', [['降钙素：钙存进骨', 'calcitonin: into bone'], ['肾多排一点', 'kidneys let more go']], [['甲状旁腺素：从骨里取', 'PTH: out of bone'], ['维生素 D：肠多吸收', 'vitamin D: gut takes more']]],
  'blood pressure': ['血压', 'blood pressure', '脑干', 'brain stem', [['心跳慢下来', 'heart slows'], ['小动脉松开', 'small arteries relax']], [['心跳加快', 'heart speeds up'], ['小动脉收紧', 'small arteries tighten']]],
  'thyroid hormone': ['甲状腺激素', 'thyroid hormone', '下丘脑和垂体', 'hypothalamus, pituitary', [['TRH 减少', 'less TRH'], ['TSH 减少', 'less TSH']], [['TRH 增加', 'more TRH'], ['TSH 增加', 'more TSH']]],
}

export const BALANCE: readonly Material[] = [
  material<{ full: number; left: number; rate: number }>({
    name: 'heart-cycle', title: ['一次心跳：压力、容积、瓣膜', 'One heartbeat'], course: 'physiology',
    cue: /心动周期|(?:心室|心脏)(?:的)?(?:收缩期|舒张期|射血|充盈)|(?:每搏|心)(?:输)?出量|射血分数|等容(?:收缩|舒张)|心音|cardiac cycle|(?:systole|diastole)(?! pressure)|stroke volume|ejection fraction|cardiac output|isovolum|heart sounds?/i,
    shows: 'pressure in the left ventricle and the aorta through one beat, the volume below it, and where the valves open and shut: blood flows only when the pressure behind is higher',
    inputs: { full: num(130, 40, 400, ['装满时', 'when full'], { step: 5, unit: 'mL' }), left: num(60, 5, 350, ['射完剩下', 'left after the beat'], { step: 5, unit: 'mL' }), rate: num(75, 30, 220, ['每分钟心跳', 'beats a minute'], { step: 5 }) },
    check: ({ full, left }) => (left >= full ? 'what is left must be less than what it held' : undefined),
    parts: ({ full, left, rate }, z) => {
      const LV: readonly Spot[] = smooth([[0, 5], [0.08, 9], [0.1, 10], [0.15, 80], [0.25, 120], [0.34, 100], [0.42, 8], [0.5, 4], [0.8, 6]]), AO = smooth([[0, 84], [0.15, 80], [0.25, 119], [0.34, 100], [0.37, 105], [0.55, 92], [0.8, 82]]), sv = full - left, V: readonly Spot[] = [[0, full - sv * 0.18], [0.06, full - sv * 0.05], [0.1, full], [0.15, full], [0.2, full - sv * 0.45], [0.26, full - sv * 0.85], [0.34, left], [0.42, left], [0.5, left + sv * 0.5], [0.6, left + sv * 0.72], [0.8, full - sv * 0.18]], marks: readonly (readonly [number, string, string])[] = [[0.1, '二尖瓣关', 'S1'], [0.34, '主动脉瓣关', 'S2']]
      return [
        p('axes', 'pr', { x: [0, 0.84], y: [0, 155], xLabel: 's', yLabel: 'mmHg' }), pen('ao', AO, { in: 'pr', tone: 'violet', thick: true }), pen('lv', LV, { in: 'pr', tone: 'hot', thick: true }), p('text', 'an', { in: 'pr', x: 0.63, y: 105, text: z('主动脉', 'aorta'), tone: 'violet' }), p('text', 'ln', { in: 'pr', x: 0.55, y: 24, text: z('左心室', 'left ventricle'), tone: 'hot' }), ...marks.map(([t], i) => p('line', `m${i}`, { in: 'pr', x: t, y: 0, x2: t, y2: 136, tone: 'muted', dash: true, thin: true })), ...marks.map(([t, , s], i) => p('text', `s${i}`, { in: 'pr', x: t, y: 146, text: z(i ? '第二心音' : '第一心音', s), tone: 'muted' })),
        p('axes', 'vo', { x: [0, 0.84], y: [0, neat(full * 1.25)], xLabel: 's', yLabel: z('心室里 / mL', 'in it / mL') }), pen('v', V, { in: 'vo', tone: 'blue', thick: true }), ...marks.map(([t], i) => p('line', `w${i}`, { in: 'vo', x: t, y: 0, x2: t, y2: neat(full * 1.1), tone: 'muted', dash: true, thin: true })), p('text', 'ej', { in: 'vo', x: 0.22, y: neat(full * 0.14), text: z('射血', 'out'), tone: 'hot' }), p('text', 'fi', { in: 'vo', x: 0.6, y: neat(full * 0.14), text: z('充盈', 'filling'), tone: 'blue' }), p('read', 'SV', { is: tidy(sv), text: z('一次射出', 'one beat'), unit: 'mL', ask: true }), p('read', 'EF', { is: tidy(100 * sv / full, 3), text: z('射血分数', 'ejection fraction'), unit: '%' }), p('read', 'CO', { is: tidy(sv * rate / 1000, 3), text: z('每分钟', 'each minute'), unit: 'L' }),
      ]
    },
  }),
  material<{ high: number; low: number; flow: number }>({
    name: 'pressure-around', title: ['血压：一路走一路降，降在哪一段', 'Blood pressure along the vessels'], course: 'physiology',
    cue: /血压(?!计)|(?:收缩|舒张|脉)压|平均动脉压|外周(?:血管)?阻力|高血压(?!用药|药)|blood pressure|systolic|diastolic|pulse pressure|mean arterial|peripheral resistance|hypertension/i,
    shows: 'pressure from the aorta to the veins: it swings between the two numbers, then falls steeply in the smallest arteries, which are the taps that set it',
    inputs: { high: num(120, 50, 280, ['收缩压', 'upper number'], { step: 5, unit: 'mmHg' }), low: num(80, 20, 180, ['舒张压', 'lower number'], { step: 5, unit: 'mmHg' }), flow: num(5, 0.5, 40, ['每分钟流过', 'flow a minute'], { step: 0.5, unit: 'L', opt: true, unsaid: 5 }) },
    check: ({ high, low }) => (low >= high ? 'the lower number must be below the upper one' : undefined),
    parts: ({ high, low, flow }, z) => {
      const mean = low + (high - low) / 3, shape: readonly Spot[] = [[0, 1], [1.5, 0.99], [3, 0.95], [3.6, 0.86], [4.8, 0.42], [5.2, 0.34], [6.4, 0.18], [7.2, 0.1], [9, 0.03]], swing = (x: number): number => Math.max(0, 1 - Math.max(0, x - 2.8) / 1.7), at = (x: number): number => mean * between(shape, x), names: readonly (readonly [number, string, string])[] = [[1.3, '大动脉', 'arteries'], [4, '小动脉', 'small ones'], [5.9, '毛细血管', 'capillary'], [8, '静脉', 'veins']]
      return [
        p('axes', 'plane', { x: [0, 9.3], y: [neat(-high * 0.2), neat(high * 1.15)], yLabel: 'mmHg', bare: true }), ...[high, low].map((v, i) => p('text', `n${i}`, { x: 0.25, y: neat(v + (i ? -high * 0.07 : high * 0.07)), side: 'right', text: said(v), tone: i ? 'blue' : 'hot' })), pen('w', range(181).map((i): Spot => { const x = i / 20, s = Math.sin(x * 7), up = s > 0 ? s * (high - mean) : s * (mean - low); return [x, at(x) + up * swing(x)] }), { tone: 'hot', thick: true }), pen('m', range(46).map((i): Spot => [i / 5, at(i / 5)]), { tone: 'violet', dash: true }), ...[3.1, 4.95, 6.9].map((x, i) => p('line', `c${i}`, { x, y: 0, x2: x, y2: neat(high * 1.02), tone: 'muted', thin: true })), p('line', 'z', { x: 0, y: 0, x2: 9, y2: 0, tone: 'ink' }), ...names.map(([x, cn, en], i) => p('text', `t${i}`, { x, y: neat(-high * (i % 2 ? 0.17 : 0.07)), text: z(cn, en), tone: i === 1 ? 'hot' : 'ink' })),
        p('read', 'MAP', { is: tidy(mean, 3), text: z('平均动脉压', 'mean pressure'), unit: 'mmHg', ask: true }), p('read', 'pp', { is: tidy(high - low, 3), text: z('脉压', 'pulse pressure'), unit: 'mmHg' }), p('read', 'R', { is: tidy(mean / flow, 3), text: z('阻力', 'resistance'), unit: 'mmHg·min/L' }), p('read', 'hi', { is: high >= 140 || low >= 90 ? 0 : 1, text: z('到 140/90 了吗', '140/90 or more'), options: z('到了|没有', 'yes|no').split('|') }),
      ]
    },
  }),
  material<{ long: number; day: number }>({
    name: 'month-cycle', title: ['月经周期：四种激素和子宫内膜', 'The menstrual cycle'], course: 'physiology',
    cue: /月经(?:周期)?|排卵(?:期|日)?|卵泡(?:期|刺激)?|黄体(?:期|生成素|酮)?|子宫内膜|雌激素.{0,8}(?:孕激素|变化|周期)|安全期|menstrua|ovulat|follicular|luteal|endometri|(?:o)?estrogen|progesterone|corpus luteum/i,
    shows: 'hormones over one cycle above and the lining of the womb below: estrogen builds it, a sharp LH peak frees the egg, progesterone keeps the lining, and when that falls it is shed',
    inputs: { long: num(28, 20, 45, ['一个周期几天', 'days in the cycle'], { step: 1 }), day: num(14, 1, 45, ['今天第几天', 'day now'], { step: 1 }) },
    check: ({ long, day }) => (day > long ? 'the day must lie inside the cycle' : undefined),
    parts: ({ long, day }, z) => {
      const ov = long - 14, map = (pts: readonly Spot[]): Spot[] => smooth(pts.map(([d, v]): Spot => [d <= 14 ? 1 + (d - 1) * (ov - 1) / 13 : ov + d - 14, v])).map(([a, b]): Spot => [a, Math.max(0, b)]), E = map([[1, 0.12], [6, 0.2], [10, 0.5], [12.5, 0.95], [14, 0.6], [16, 0.35], [21, 0.6], [25, 0.4], [28, 0.12]]), P = map([[1, 0.04], [13, 0.06], [15, 0.2], [18, 0.65], [21, 0.9], [24, 0.7], [28, 0.06]]), L = map([[1, 0.08], [12, 0.14], [13.2, 0.7], [13.7, 1.15], [14.3, 0.7], [15.5, 0.14], [28, 0.07]]), lining = map([[1, 0.7], [3, 0.3], [5, 0.15], [9, 0.4], [14, 0.72], [19, 0.95], [25, 0.98], [28, 0.85]]), phase = day <= 5 ? 0 : day < ov - 1 ? 1 : day <= ov + 1 ? 2 : 3
      return [
        p('axes', 'ho', { x: [0, neat(long + 1)], y: [0, 1.35], xLabel: z('天', 'day'), yLabel: z('激素', 'hormones') }), pen('E', E, { in: 'ho', tone: 'hot', thick: true }), pen('P', P, { in: 'ho', tone: 'blue', thick: true }), pen('L', L, { in: 'ho', tone: 'green', thick: true }), p('text', 'En', { in: 'ho', x: neat(ov * 0.42), y: 0.68, text: z('雌激素', 'estrogen'), tone: 'hot' }), p('text', 'Pn', { in: 'ho', x: neat(ov + 9), y: 1.02, text: z('孕激素', 'progesterone'), tone: 'blue' }), p('text', 'Ln', { in: 'ho', x: ov, y: 1.27, text: 'LH', tone: 'green' }), p('line', 'now', { in: 'ho', x: day, y: 0, x2: day, y2: 1.12, tone: 'muted', dash: true }),
        p('axes', 'li', { x: [0, neat(long + 1)], y: [0, 1.25], xLabel: z('天', 'day'), yLabel: z('内膜厚度', 'lining') }), p('poly', 'fill', { in: 'li', fill: true, points: [...lining, [long, 0], [1, 0]].map(([a, b]) => `${neat(a!)},${neat(b!)}`), tone: 'violet' }), pen('li1', lining, { in: 'li', tone: 'violet', thick: true }), p('line', 'now2', { in: 'li', x: day, y: 0, x2: day, y2: 1.1, tone: 'muted', dash: true }), p('read', 'ov', { is: ov, text: z('大约第几天排卵', 'the egg leaves about day'), ask: true }), p('read', 'ph', { is: phase, text: z(`第 ${said(day)} 天`, `day ${said(day)}`), options: z('月经期|卵泡期|排卵前后|黄体期', 'bleeding|follicular phase|around ovulation|luteal phase').split('|') }),
      ]
    },
  }),
  material<{ child: string; age: number; cm: number }>({
    name: 'growth-curve', title: ['身高曲线：在同龄人里排第几', 'A child’s growth chart'], course: 'physiology',
    cue: /(?:儿童|孩子|婴儿|青少年)?(?:生长|身高|体重)(?:发育)?曲线(?!图像)|(?:身高|体重).{0,8}(?:百分位|标准差|矮小)|生长(?:迟缓|发育评价)|growth (?:chart|curve)(?!.{0,12}bacteri)|height[- ]for[- ]age|percentile.{0,16}(?:height|child)|short stature/i,
    shows: 'height against age with the middle line and the band that holds 94 of every 100 children, and one child as a point: where it lies says more than the number in centimetres',
    inputs: { child: { value: 'boy', pick: ['boy', 'girl'] }, age: num(6, 0, 18, ['几岁', 'age'], { step: 0.5 }), cm: num(112, 30, 220, ['身高', 'height'], { step: 1, unit: 'cm' }) },
    parts: ({ child, age, cm }, z) => {
      const curve = (k: number): Spot[] => smooth(TALL[child]!.map(([a, m, s]): Spot => [a, m + k * s])), [m, s] = heightAt(child, age), score = (cm - m) / s, pct = 100 * bell(score), lo = Math.max(0, age - 5), hi = Math.min(18, lo + 10), lo2 = hi - 10, cut = (k: number): Spot[] => curve(k).filter(([a]) => a >= lo2 - 1e-9 && a <= hi + 1e-9), all = [...cut(-1.88), ...cut(1.88)].map(([, v]) => v), [y0, y1] = [Math.min(...all, cm) - 8, Math.max(...all, cm) + 8]
      return [
        p('axes', 'plane', { x: [neat(lo2 - 0.2), neat(hi + 1.3)], y: [neat(y0), neat(y1)], xLabel: z('岁', 'years'), yLabel: 'cm' }), p('poly', 'band', { fill: true, points: [...cut(1.88), ...cut(-1.88).reverse()].map(([a, b]) => `${neat(a)},${neat(b)}`), tone: 'green' }), ...([[1.88, '97%'], [0, '50%'], [-1.88, '3%']] as const).flatMap(([k, name], i) => [pen(`c${i}`, cut(k), { tone: 'green', ...(k ? {} : { thick: true }) }), p('text', `n${i}`, { x: neat(hi + 0.1), y: neat(cut(k).at(-1)![1]), side: 'right', text: name, tone: 'green' })]), p('dot', 'me', { x: age, y: cm, tone: 'hot' }),
        p('read', 'mid', { is: tidy(m, 4), text: z('同龄的中间值', 'the middle at this age'), unit: 'cm' }), p('read', 'z', { is: tidy(score, 2), text: z('差几个标准差', 'standard deviations off') }), p('read', 'pct', { is: tidy(pct, 2), text: z('比多少同龄人高', 'taller than'), unit: '%', ask: true }),
      ]
    },
  }),
  material<{ start: number; end: number; pull: number }>({
    name: 'capillary-forces', title: ['微循环：水从哪头出去、哪头回来', 'Fluid in and out of a capillary'], course: 'physiology',
    cue: /微循环|组织液(?:的)?(?:生成|回流)?|水肿|(?:有效)?滤过压|(?:血浆)?胶体渗透压|(?:低|白)(?:白)?蛋白(?:血症)?.{0,6}(?:水肿|渗透)|淋巴(?:液)?回流|microcirculation|(?:o)?edema|starling (?:force|equation)|oncotic|tissue fluid|capillary (?:exchange|pressure|filtration)/i,
    shows: 'pressure falling along a capillary against the steady pull of the blood proteins: more push than pull at the start, so fluid leaves; more pull at the end, so it comes back',
    inputs: { start: num(35, 5, 100, ['动脉端的压力', 'pressure at the start'], { step: 1, unit: 'mmHg' }), end: num(15, 0, 80, ['静脉端的压力', 'pressure at the end'], { step: 1, unit: 'mmHg' }), pull: num(25, 2, 60, ['蛋白质往回拉', 'pull of the proteins'], { step: 1, unit: 'mmHg' }) },
    check: ({ start, end }) => (end >= start ? 'pressure falls along the capillary' : undefined),
    parts: ({ start, end, pull }, z) => {
      const top = Math.max(start, pull) * 1.45, P = (x: number): number => start + (end - start) * x / 9, cross = Math.min(9, Math.max(0, 9 * (start - pull) / (start - end))), out = cross * Math.max(0, start - pull) / 2 + (cross >= 9 ? 9 * (end - pull) / 2 : 0), back = (9 - cross) * Math.max(0, pull - end) / 2 + (cross <= 0 ? 9 * (pull - start) / 2 : 0), swell = back <= 0 ? 99 : out / back, pts = (a: number, b: number): string[] => [[a, P(a)], [b, P(b)], [b, pull], [a, pull]].map(([x, y]) => `${neat(x!)},${neat(y!)}`)
      return [
        p('axes', 'plane', { x: [0, 9.6], y: [0, neat(top)], yLabel: 'mmHg', bare: true }), ...(cross > 0.05 ? [p('poly', 'o', { points: pts(0, cross), fill: true, tone: 'hot' })] : []), ...(cross < 8.95 ? [p('poly', 'b', { points: pts(cross, 9), fill: true, tone: 'blue' })] : []), pen('P', [[0, start], [9, end]], { tone: 'hot', thick: true }), pen('pi', [[0, pull], [9, pull]], { tone: 'blue', thick: true }), ...(cross > 1.2 ? [p('arrow', 'ua', { x: neat(cross * 0.3), y: neat(P(cross * 0.3) + top * 0.03), x2: neat(cross * 0.3), y2: neat(P(cross * 0.3) + top * 0.17), tone: 'hot', thick: true }), p('text', 'ut', { x: neat(cross * 0.3 + 0.25), y: neat(P(cross * 0.3) + top * 0.13), side: 'right', text: z('水出去', 'fluid out'), tone: 'hot' })] : []), ...(cross < 7.8 ? [p('arrow', 'ba', { x: neat(cross + (9 - cross) * 0.7), y: neat(pull + top * 0.17), x2: neat(cross + (9 - cross) * 0.7), y2: neat(pull + top * 0.03), tone: 'blue', thick: true }), p('text', 'bt', { x: neat(cross + (9 - cross) * 0.7), y: neat(pull + top * 0.24), text: z('水回来', 'fluid back'), tone: 'blue' })] : []), p('text', 'ax1', { x: 0.1, y: neat(top * 0.06), side: 'right', text: z('动脉端', 'start'), tone: 'muted' }), p('text', 'ax2', { x: 9, y: neat(top * 0.06), side: 'left', text: z('静脉端', 'end'), tone: 'muted' }),
        p('read', 'a', { is: tidy(start - pull, 3), text: z('动脉端净往外', 'net out at the start'), unit: 'mmHg', ask: true }), p('read', 'v', { is: tidy(pull - end, 3), text: z('静脉端净往里', 'net in at the end'), unit: 'mmHg' }), p('read', 'sw', { is: swell > 1.5 ? 0 : 1, text: z('会不会肿', 'will it swell'), options: z('会：出去的比回来的多得多|不会：多的一点走淋巴', 'yes: far more out than back|no: the rest goes by lymph').split('|') }),
      ]
    },
  }),
  material<{ missing: string }>({
    name: 'clot-cascade', title: ['凝血：一个叫醒下一个，最后织成网', 'How blood clots'], course: 'physiology',
    cue: /血液凝固|凝血(?:因子|酶|过程|瀑布|机制|途径|时间)?|血友病|纤维蛋白(?:原)?|(?:内|外)源性(?:凝血)?(?:途径)?|(?<![A-Za-z])(?:PT|APTT|INR)(?![A-Za-z])|止血(?:过程|机制)|(?:blood )?clotting|coagulation|h(?:a)?emophilia|fibrin|thrombin|prothrombin time|h(?:a)?emostasis/i,
    shows: 'the clotting factors as two ways in that meet at X, then thrombin, then the net of fibrin; with one missing, everything behind it stays dark and one or both tests take longer',
    inputs: { missing: { value: 'VIII', pick: ['none', ...Object.keys(FACTORS)] } }, end: 1,
    parts: ({ missing }, z) => {
      const ok: Record<string, boolean> = {}, works = (k: string): boolean => { if (ok[k] !== undefined) return ok[k]!; if (k === missing) return (ok[k] = false); const before = FACTORS[k]![1]; return (ok[k] = k === 'X' ? (works('IX') && works('VIII')) || works('VII') : before.every(works)) }; Object.keys(FACTORS).forEach(works)
      const inner = ['XII', 'XI', 'IX', 'VIII'], shared = ['X', 'V', 'II', 'I'], aptt = inner.includes(missing) || shared.includes(missing), pt = missing === 'VII' || shared.includes(missing), dark = (k: string): boolean => !ok[k], bleeds = missing === 'none' || missing === 'XII' ? 1 : 0
      const link = Object.entries(FACTORS).flatMap(([k, [, before]]) => before.map((b) => [b, k] as const))
      return [
        p('space', 'sheet', { x: [-4.1, 4.1], y: [-4.2, 3.4] }), p('text', 'hi', { x: -2.9, y: 2.9, text: z('血管里面自己开始', 'from inside'), tone: 'blue' }), p('text', 'he', { x: 2.7, y: 1.9, text: z('血管外面破了', 'from a wound'), tone: 'hot' }), ...link.map(([a, b], i) => p('arrow', `l${i}`, { from: a, to: b, tone: ok[a] ? 'green' : 'muted', ...(ok[a] ? { thick: true } : { dash: true }), show: 1 })), ...Object.entries(FACTORS).map(([k, [[x, y]]]) => p('box', k, { x, y, w: k === missing ? 1.5 : 1.25, h: 0.66, fill: true, tone: k === missing ? 'hot' : dark(k) ? 'muted' : 'green', text: k === missing ? `${k} ✕` : k })), p('text', 'net', { x: 0.95, y: -2.8, side: 'right', text: z('纤维蛋白网', 'fibrin net'), tone: ok.I ? 'green' : 'muted' }), p('text', 'thr', { x: 0.95, y: -1.8, side: 'right', text: z('凝血酶', 'thrombin'), tone: ok.II ? 'green' : 'muted' }),
        line(0, 0, -3.8, missing === 'none' ? z('两条路都通到 X', 'both ways lead to X') : z(`缺了因子 ${missing}`, `factor ${missing} is missing`)), line(1, 0, -3.8, missing === 'none' ? z('一级叫醒一级，越来越多', 'each wakes many of the next') : shared.includes(missing) ? z('在合起来那段：两条路都断', 'in the shared part: both ways stop') : z('只断了一条路', 'only one of the ways is broken'), true), p('read', 'pt', { is: pt ? 0 : 1, text: 'PT', options: z('变长|正常', 'longer|normal').split('|'), show: 1 }), p('read', 'aptt', { is: aptt ? 0 : 1, text: 'APTT', options: z('变长|正常', 'longer|normal').split('|'), show: 1, ask: true }), p('read', 'bleed', { is: bleeds, text: z('容易出血吗', 'bleeds easily'), options: z('容易|不会', 'yes|no').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ enemy: string }>({
    name: 'immune-teams', title: ['免疫应答：谁先上，谁后上', 'The immune response'], course: 'physiology',
    cue: /免疫(?:应答|系统|细胞|反应(?!法))|(?:体液|细胞|特异性|非特异性|先天|获得性)免疫|(?:辅助|杀伤|细胞毒)性?\s*T|浆细胞|(?<![A-Za-z])[TB]\s*(?:淋巴)?细胞|吞噬细胞|抗原呈递|immune (?:response|system|cell)|(?:humoral|cell-?mediated|adaptive|innate) immunity|(?:helper|killer|cytotoxic) T|plasma cell|macrophage/i,
    shows: 'an eater cell shows a piece of the invader to a helper T cell, which wakes the others: B cells make antibodies against what is outside, killer T cells finish cells already taken',
    inputs: { enemy: { value: 'in the blood', pick: ['in the blood', 'inside cells'] } }, end: 3,
    parts: ({ enemy }, z) => {
      const free = enemy === 'in the blood', cell = (id: string, x: number, y: number, r: number, tone: string, name: string, k: number, side?: 'left' | 'right' | 'under'): Part[] => [p('circle', id, { x, y, r, fill: true, tone, ...(k ? { show: k } : {}) }), p('text', `${id}n`, { ...(side === 'under' ? { x, y: neat(y - r - 0.35) } : { x: neat(x + (side === 'left' ? -r - 0.15 : r + 0.15)), y, side: side ?? 'right' }), text: name, tone, ...(k ? { show: k } : {}) })], germ = (id: string, x: number, y: number, k: number): Part => p('dot', id, { x, y, tone: 'hot', ...(k ? { show: k } : {}) })
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.9, 2.9] }), ...([[-3.7, 2.4], [-3.3, 1.7], [-3.9, 1.5]] as const).map(([x, y], i) => germ(`g${i}`, x, y, 0)), p('text', 'gn', { x: -3.6, y: 0.95, text: z('病原体', 'invader'), tone: 'hot' }), blob('mac', [[-1.9, 2.5], [-0.9, 2.6], [-0.5, 1.9], [-0.9, 1.3], [-1.8, 1.35], [-2.35, 1.9]], { fill: true, tone: 'violet' }), germ('ge', -1.4, 1.95, 0), p('text', 'mn', { x: -0.3, y: 2.35, side: 'right', text: z('吞噬细胞：吃掉，举出一块', 'eater: shows a piece'), tone: 'violet' }), p('arrow', 'a0', { x: -3, y: 1.95, x2: -2.45, y2: 1.95, tone: 'hot' }),
        p('arrow', 'a1', { x: -0.55, y: 1.55, x2: 0.05, y2: 1.15, tone: 'ink', show: 1 }), ...cell('th', 0.45, 0.85, 0.42, 'green', z('辅助性 T：吹哨子的', 'helper T: calls the rest'), 1), p('arrow', 'a2', { x: 0.1, y: 0.45, x2: -1.5, y2: -0.35, tone: free ? 'hot' : 'ink', show: 2 }), p('arrow', 'a3', { x: 0.75, y: 0.45, x2: 2, y2: -0.35, tone: free ? 'ink' : 'hot', show: 2 }), ...cell('b', -1.8, -0.75, 0.42, 'blue', z('B 细胞', 'B cell'), 2, 'left'), ...cell('tc', 2.3, -0.75, 0.42, 'hot', z('杀伤性 T', 'killer T'), 2),
        ...(free ? [p('arrow', 'a4', { x: -1.8, y: -1.25, x2: -1.8, y2: -1.65, tone: 'blue', show: 3 }), ...cell('pl', -1.8, -2.1, 0.36, 'blue', z('浆细胞', 'plasma cell'), 3, 'left'), ...range(3).flatMap((i) => { const x = -0.9 + i * 0.75, y = -2.15 + (i % 2) * 0.35; return [pen(`y${i}s`, [[x, y - 0.25], [x, y]], { tone: 'blue', thick: true, show: 3 }), pen(`y${i}v`, [[x - 0.17, y + 0.22], [x, y], [x + 0.17, y + 0.22]], { tone: 'blue', thick: true, show: 3 }), germ(`yg${i}`, x, y + 0.3, 3)] }), p('text', 'abn', { x: 1.1, y: -2.1, side: 'right', text: z('抗体粘住外面的', 'antibodies grip it'), tone: 'blue', show: 3 })] : [p('arrow', 'a4', { x: 2.3, y: -1.25, x2: 1.95, y2: -1.7, tone: 'hot', show: 3 }), blob('sick', [[1, -1.9], [1.7, -1.75], [2.1, -2.2], [1.7, -2.75], [0.95, -2.65], [0.7, -2.25]], { fill: true, tone: 'muted', show: 3 }), ...([[1.2, -2.15], [1.6, -2.4], [1.35, -2.5]] as const).map(([x, y], i) => germ(`s${i}`, x, y, 3)), p('text', 'sn', { x: 0.45, y: -2.25, side: 'left', text: z('被占的细胞，连它一起拆', 'the taken cell is destroyed too'), tone: 'ink', show: 3 })]),
        line(0, 0, -3.45, z('先来的什么都吃，不认人', 'the first ones eat anything')), line(1, 0, -3.45, z('认出来了，叫帮手', 'now it is recognised: call for help')), line(2, 0, -3.45, z('两队分头准备', 'two teams get ready')), line(3, 0, -3.45, free ? z('在细胞外面：靠抗体', 'outside cells: antibodies') : z('躲进细胞里：抗体够不着，靠杀伤 T', 'hidden inside: killer T does it'), true), p('read', 'who', { is: free ? 0 : 1, text: z('主要靠', 'mostly by'), options: z('体液免疫（抗体）|细胞免疫（T 细胞）', 'antibodies|T cells').split('|'), show: 3, ask: true }), p('read', 'mem', { is: 0, text: z('打完以后留下', 'what stays'), options: z('记忆细胞', 'memory cells').split('|'), show: 3 }),
      ]
    },
  }),
  material<{ type: string; fits: string }>({
    name: 'antibody-grip', title: ['抗体：两只手，只抓对得上的', 'How an antibody grips'], course: 'physiology',
    cue: /抗(?:原|体)(?:的)?(?:结合|结构|特异性|决定簇|抗体反应)|抗原.{0,3}抗体|(?:表位|互补位)|(?<![A-Za-z])Ig\s*[GMAED](?![A-Za-z])|免疫球蛋白|(?:单|多)克隆(?:抗体)?|antibody[–-]antigen|antigen[–-]antibody|epitope|immunoglobulin|\bIg[GMAED]\b|monoclonal/i,
    shows: 'a Y of four chains with two gripping ends whose shape fits just one kind of piece; joined to many, the invaders are tied into a clump that eater cells can take',
    inputs: { type: { value: 'IgG', pick: ['IgG', 'IgM'] }, fits: { value: 'yes', pick: ['yes', 'no'] } }, end: 2,
    parts: ({ type, fits }, z) => {
      const good = fits === 'yes', big = type === 'IgM', Y = (id: string, x: number, y: number, s: number, turn: number, more: More): Part[] => { const a = turn * Math.PI / 180, q = (u: number, v: number): Spot => [x + s * (u * Math.cos(a) - v * Math.sin(a)), y + s * (u * Math.sin(a) + v * Math.cos(a))]; return [pen(`${id}l`, [q(-0.1, -1), q(-0.1, 0.05), q(-0.75, 0.8)], { tone: 'blue', thick: true, ...more }), pen(`${id}r`, [q(0.1, -1), q(0.1, 0.05), q(0.75, 0.8)], { tone: 'blue', thick: true, ...more }), pen(`${id}a`, [q(-0.42, 0.2), q(-1, 0.85)], { tone: 'green', thick: true, ...more }), pen(`${id}b`, [q(0.42, 0.2), q(1, 0.85)], { tone: 'green', thick: true, ...more })] }, piece = (id: string, x: number, y: number, more: More): Part => (good ? p('poly', id, { points: [[-0.32, 0.45], [0.32, 0.45], [0.1, -0.1], [-0.1, -0.1]].map(([u, v]) => `${neat(x + u!)},${neat(y + v!)}`), fill: true, tone: 'hot', ...more }) : p('circle', id, { x, y: neat(y + 0.45), r: 0.34, fill: true, tone: 'muted', ...more }))
      const nets: readonly (readonly [Spot, number])[] = [[[-1.5, 0.55], 0], [[0, -0.35], 180], [[1.5, 0.55], 0]]
      return [
        p('space', 'sheet', { x: [-4.2, 4.2], y: [-2.9, 2.5] }), ...Y('y', 0, -0.4, 1.5, 0, { hide: 2 }), p('text', 'hn', { x: 0.35, y: -1.5, side: 'right', text: z('重链 ×2（蓝）', 'heavy chains ×2'), tone: 'blue', hide: 2 }), p('text', 'ln', { x: 1.45, y: 0, side: 'right', text: z('轻链 ×2（绿）', 'light chains ×2'), tone: 'green', hide: 2 }), ...[-1.32, 1.32].map((x, i) => piece(`p${i}`, x, good ? 0.95 : 1.15, { show: 1, hide: 2 })),
        ...(good ? [...nets.flatMap(([[x, y], t], i) => Y(`n${i}`, x, y, 0.9, t, { show: 2 })), ...([[-2.3, 1.55], [-0.75, 0.6], [0.75, 0.6], [2.3, 1.55]] as const).map(([x, y], i) => oval(`v${i}`, x, i === 1 || i === 2 ? 0.95 : y, 0.42, 0.36, { fill: true, tone: 'hot', show: 2 }))] : [...Y('n', 0, -0.4, 1.5, 0, { show: 2 }), ...[-2.6, 2.6].map((x, i) => piece(`q${i}`, x, 1, { show: 2 }))]),
        line(0, 0, -2.5, z('尖上那一段人人不同，专认一样东西', 'the tips differ: each knows one thing')), line(1, 0, -2.5, good ? z('形状对上了，抓住', 'the shape fits: it grips') : z('形状对不上，抓不住', 'the shape does not fit')), line(2, 0, -2.5, good ? z('一手一个，串成一团，好吃掉', 'one in each hand: a clump, easy to eat') : z('它就漂走了，换别的抗体来', 'it drifts away: another must come'), true), p('read', 'n', { is: big ? 10 : 2, text: z(`${type} 有几个抓手`, `grips on ${type}`), show: 1, ask: true }), p('read', 'when', { is: big ? 0 : 1, text: z('什么时候来', 'it comes'), options: z('最先来，个头大|后来，量多，能过胎盘', 'first, and is large|later, plenty, crosses the placenta').split('|'), show: 2 }),
      ]
    },
  }),
  material<{ what: string; goes: string }>({
    name: 'hold-steady', title: ['稳住：偏了就往回拉', 'Keeping things steady'], course: 'physiology',
    cue: /(?:体温|水盐|水平衡|渗透压|血钙|钙磷|甲状腺(?:激素)?)(?:的)?(?:分泌)?(?:调节|平衡|稳定|稳态)|(?<!直流|交流)稳态(?!浓度|血药|误差|解|响应|电路|分析|下|值|时)|内环境|负反馈调节|(?:激素|体温|血糖|血钙|水盐|甲状腺).{0,20}负反馈|负反馈.{0,20}(?:激素|体温|血糖|血钙|水盐|甲状腺)|(?:body )?temperature regulation|thermoregulation|water balance|osmoregulation|calcium (?:balance|regulation)|homeostasis|internal environment/i,
    shows: 'a ring: something drifts up or down, a centre notices, two answers push it back the other way, and once it is back they stop',
    inputs: { what: { value: 'temperature', pick: Object.keys(LOOPS) }, goes: { value: 'up', pick: ['up', 'down'] } }, end: 3,
    parts: ({ what, goes }, z) => {
      const [cn, en, ccn, cen, ups, downs] = LOOPS[what]!, up = goes === 'up', acts = up ? ups : downs, last = 3
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-3.6, 2.7] }), p('line', 'set', { x: -4, y: 0, x2: -1.9, y2: 0, tone: 'green', dash: true, thick: true }), p('text', 'st', { x: -2.95, y: up ? -0.4 : 0.4, text: z('该在的地方', 'where it should be'), tone: 'green' }), curvy('dr', [[-3.9, 0], [-3.4, 0], [-2.9, up ? 0.7 : -0.7], [-2.4, up ? 1.2 : -1.2]], { tone: 'hot', thick: true }), p('dot', 'now', { x: -2.4, y: up ? 1.2 : -1.2, tone: 'hot' }), p('text', 'nt', { x: -2.9, y: up ? 1.75 : -1.75, text: z(`${cn}${up ? '高了' : '低了'}`, `${en} ${up ? 'up' : 'down'}`), tone: 'hot' }),
        p('box', 'c', { x: 2, y: 1.7, w: 4.3, h: 0.85, fill: true, tone: 'violet', text: z(ccn, cen), show: 1 }), p('arrow', 'a1', { x: -1.5, y: up ? 1.4 : 0.9, x2: -0.3, y2: 1.7, tone: 'violet', show: 1 }), ...acts.map(([a, b], i) => p('box', `r${i}`, { x: 2, y: neat(0.3 - i * 1.15), w: 4.3, h: 0.85, fill: true, tone: 'blue', text: z(a, b), show: 2 })), p('arrow', 'a2', { x: 2, y: 1.2, x2: 2, y2: 0.8, tone: 'blue', show: 2 }), pen('back', smooth([[2, -1.35], [1.6, -2.1], [0, -2.35], [-2.2, -2.3]]), { tone: 'green', thick: true, show: last }), p('arrow', 'a3', { x: -2.2, y: -2.3, x2: -2.9, y2: up ? -0.85 : -2.1, tone: 'green', thick: true, show: last }),
        line(0, 0, -3.2, z('先偏了', 'it drifts')), line(1, 0, -3.2, z('有地方一直盯着它', 'something is always watching')), line(2, 0, -3.2, up ? z('两样办法都往下拉', 'both answers pull it down') : z('两样办法都往上拉', 'both answers push it up')), line(3, 0, -3.2, z('回去了就停：这叫负反馈', 'back again, they stop: negative feedback'), true), p('read', 'dir', { is: up ? 1 : 0, text: z('办法把它往哪推', 'pushed which way'), options: z('上|下', 'up|down').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ co2: number; hco3: number }>({
    name: 'acid-base-map', title: ['酸碱平衡：看血气，判断是哪边出了事', 'Reading acid–base balance'], course: 'physiology',
    cue: /酸碱(?:平衡|失衡|紊乱)|(?:代谢|呼吸)性?(?:酸|碱)中毒|血气(?:分析)?|(?:HCO|碳酸氢)\s*₃?.{0,8}(?:CO₂|血|缓冲|降|升)|acid[–-]base (?:balance|disorder)|(?:metabolic|respiratory) (?:acid|alkal)osis|blood gas|henderson/i,
    shows: 'carbon dioxide against bicarbonate with lines of equal pH: the point of the patient shows at once whether the lungs or the rest of the body started it, and which one is helping',
    inputs: { co2: num(28, 8, 130, ['PCO₂', 'PCO₂'], { step: 1, unit: 'mmHg' }), hco3: num(14, 2, 60, ['HCO₃⁻', 'HCO₃⁻'], { step: 1, unit: 'mmol/L' }) },
    parts: ({ co2, hco3 }, z) => {
      const pH = bloodPH(co2, hco3), k = acidKind(co2, hco3), xm = Math.max(85, co2 * 1.15), ym = Math.max(46, hco3 * 1.15), ray = (v: number): Spot[] => { const s = 0.03 * 10 ** (v - 6.1), x = Math.min(xm * 0.97, ym * 0.92 / s); return [[0, 0], [x, s * x]] }, kinds = z('代谢性酸中毒|呼吸性酸中毒|代谢性碱中毒|呼吸性碱中毒|正常|两边抵着，pH 正常|两种凑在一起', 'metabolic acidosis|respiratory acidosis|metabolic alkalosis|respiratory alkalosis|normal|both off, pH normal|two at once').split('|'), help = k === 0 ? (co2 < 35 ? 0 : 1) : k === 1 ? (hco3 > 27 ? 0 : 1) : k === 2 ? (co2 > 45 ? 0 : 1) : k === 3 ? (hco3 < 22 ? 0 : 1) : -1
      return [
        p('axes', 'plane', { x: [0, neat(xm)], y: [0, neat(ym)], xLabel: 'PCO₂', yLabel: 'HCO₃⁻' }), p('box', 'ok', { x: 40, y: 24.5, w: 10, h: 5, square: true, fill: true, tone: 'green' }), ...[7.2, 7.4, 7.6].flatMap((v, i) => { const r = ray(v), [x, y] = r[1]!; return [pen(`r${i}`, r, { tone: i === 1 ? 'green' : 'muted', dash: true }), p('text', `t${i}`, { x: neat(x - xm * (x > xm * 0.9 ? 0.05 : 0)), y: neat(y + ym * 0.05), text: `pH ${v}`, tone: i === 1 ? 'green' : 'muted' })] }), p('arrow', 'mv', { x: 40, y: 24.5, x2: co2, y2: hco3, tone: 'hot' }), p('dot', 'me', { x: co2, y: hco3, tone: 'hot' }),
        p('read', 'pH', { is: Number(pH.toFixed(2)), text: 'pH' }), p('read', 'kind', { is: k, text: z('是哪一种', 'it is'), options: kinds, ask: true }), ...(help >= 0 ? [p('read', 'help', { is: help, text: k === 0 || k === 2 ? z('肺在帮忙吗', 'are the lungs helping') : z('肾在帮忙吗', 'are the kidneys helping'), options: z('在|还没有', 'yes|not yet').split('|') })] : []),
      ]
    },
  }),
]
