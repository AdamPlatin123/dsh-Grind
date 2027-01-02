/** 光学和热学第二批：圆孔衍射和分辨率、迈克尔逊干涉仪、布儒斯特角、双折射、布朗运动。 */
import { metric } from './kit-charge.js'
import { line, neat, num, p, range, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const RAD = Math.PI / 180
const tidy = (v: number, n = 5): number => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-15 ? 0 : neat(t) }
const short = (v: number): string => said(String(Number(v.toPrecision(4))))
/** 一阶贝塞尔函数，直接积出来。 */
export const J1 = (x: number): number => { const n = 120; let s = 0; for (let i = 0; i < n; i += 1) { const t = Math.PI * (i + 0.5) / n; s += Math.cos(t - x * Math.sin(t)) } return s / n }
/** 圆孔衍射的亮度：中间是 1，x = πD·sin θ/λ。 */
export const airy = (x: number): number => (Math.abs(x) < 1e-6 ? 1 : (2 * J1(x) / x) ** 2)
/** 两种偏振各反射多少。 */
export const fresnel = (n1: number, n2: number, deg: number): { s: number; p: number } => { const a = Math.cos(deg * RAD), k = n1 / n2 * Math.sin(deg * RAD); if (k >= 1) return { s: 1, p: 1 }; const b = Math.sqrt(1 - k * k); return { s: ((n1 * a - n2 * b) / (n1 * a + n2 * b)) ** 2, p: ((n2 * a - n1 * b) / (n2 * a + n1 * b)) ** 2 } }

export const RAYS: readonly Material[] = [
  material<{ D: number; wave: number; gap: number }>({
    name: 'round-hole', title: ['圆孔衍射：两个亮斑分不分得开', 'Two stars through a round opening'], course: 'optics and waves',
    cue: /圆孔(?:的)?衍射|艾里斑|(?:瑞利|分辨)(?:判据|率|本领|极限)|(?:望远镜|显微镜|眼睛).{0,10}分(?:辨|得清|开)|airy (?:disc|disk|pattern)|rayleigh criterion|resolv(?:e|ing power)|diffraction limit|angular resolution|circular aperture/i,
    shows: 'each point of light spreads into a round blur; two blurs close together run into one, and they can just be told apart when the middle of one sits on the first dark ring of the other',
    inputs: { D: num(100, 1e-3, 1e5, ['孔的直径 D', 'opening D'], { step: 5, unit: 'mm' }), wave: num(550, 10, 1e10, ['波长', 'wavelength'], { step: 10, unit: 'nm' }), gap: num(1.38, 1e-4, 1e5, ['两个光点隔开的角', 'angle between the two points'], { step: 0.1, unit: '″', opt: true, unsaid: (v) => tidy(1.21967 * (v.wave as number) * 1e-9 / ((v.D as number) * 1e-3) / RAD * 3600, 3) }) },
    parts: ({ D, wave, gap }, z) => {
      const least = 1.21967 * wave * 1e-9 / (D * 1e-3) / RAD * 3600, k = 3.8317 / least, W = Math.max(least * 2.1, gap / 2 + least * 1.6), a = (x: number): number => airy(k * (x + gap / 2)), b = (x: number): number => airy(k * (x - gap / 2)), xs = range(201).map((i) => -W + 2 * W * i / 200), dip = (a(0) + b(0)) / Math.max(...xs.map((x) => a(x) + b(x))), ratio = gap / least, u = 4.2 / W, R = Math.min(2.1, least * u)
      const spot = (id: string, x: number): Part[] => [[1, 'muted'], [0.72, 'blue'], [0.42, 'hot']].map(([f, tone], i) => p('circle', `${id}${i}`, { x: neat(x * u), y: 0, r: neat(R * (f as number)), fill: true, tone: tone as string, in: 'top' }))
      return [
        p('space', 'top', { x: [-4.5, 4.5], y: [neat(-R - 0.35), neat(R + 0.35)] }), ...spot('a', -gap / 2), ...spot('b', gap / 2),
        p('axes', 'low', { x: [neat(-W), neat(W)], y: [0, neat(Math.max(1, ...xs.map((x) => a(x) + b(x))) * 1.15)], xLabel: z('角 / ″', 'angle / ″'), yLabel: z('亮度', 'brightness') }), p('poly', 'one', { points: through(xs.map((x) => [x, a(x)] as const)), open: true, tone: 'blue', in: 'low' }), p('poly', 'two', { points: through(xs.map((x) => [x, b(x)] as const)), open: true, tone: 'green', in: 'low' }), p('poly', 'sum', { points: through(xs.map((x) => [x, a(x) + b(x)] as const)), open: true, tone: 'hot', thick: true, in: 'low' }),
        p('read', 'least', { is: tidy(least), text: z('最小能分的角 1.22λ/D', 'smallest angle 1.22λ/D'), unit: '″', ask: true }), p('read', 'so', { is: ratio > 1.005 ? 0 : ratio < 0.995 ? 1 : 2, text: z(`隔 ${short(gap)}″`, `at ${short(gap)}″`), options: z('分得开|糊成一个|刚好分得开', 'two can be seen|they look like one|just told apart').split('|') }), p('read', 'dip', { is: Number((100 * dip).toFixed(1)), text: z('中间的亮度是最亮处的', 'brightness in the middle'), unit: '%' }),
      ]
    },
  }),
  material<{ wave: number; d: number }>({
    name: 'two-arm', title: ['迈克尔逊干涉仪：镜子一挪，条纹就跑', 'The Michelson interferometer'], course: 'optics and waves',
    cue: /迈克(?:尔|耳)(?:逊|孙)|干涉仪|michelson|interferometer/i,
    shows: 'one beam split in two, sent down two arms and brought together again: moving one mirror by half a wavelength makes that path one whole wave longer, so one fringe goes by',
    inputs: { wave: num(632.8, 1, 1e7, ['波长', 'wavelength'], { step: 1, unit: 'nm' }), d: num(0.1, 0, 1e5, ['镜子挪了多少', 'mirror moved by'], { step: 0.01, unit: 'mm' }) }, end: 2,
    parts: ({ wave, d }, z) => {
      const N = 2 * d * 1e6 / wave, part = N - Math.floor(N + 1e-9), bright = Math.cos(Math.PI * part) ** 2, rings = [0.18, 0.5, 0.72, 0.89], say = -3.75
      const beam = (id: string, pts: readonly string[], tone: string, show: number): Part => p('poly', id, { points: [...pts], open: true, tone, thick: true, ...(show ? { show } : {}) })
      return [
        p('space', 'sheet', { x: [-4.5, 4.6], y: [-4.2, 3.7] }), p('box', 'lamp', { x: -3.7, y: 0, w: 1.2, h: 0.7, square: true, fill: true, tone: 'hot', text: z('光源', 'light') }), p('line', 'split', { x: -0.6, y: -0.6, x2: 0.6, y2: 0.6, tone: 'ink', thick: true }), p('box', 'M1', { x: 0, y: 2.85, w: 1.5, h: 0.22, square: true, fill: true, tone: 'ink' }), p('box', 'M2', { x: 3.1, y: 0, w: 0.22, h: 1.5, square: true, tone: 'muted', dash: true, show: 2 }), p('box', 'M2a', { x: 3.1, y: 0, w: 0.22, h: 1.5, square: true, fill: true, tone: 'ink', hide: 2 }), p('box', 'M2b', { x: 3.6, y: 0, w: 0.22, h: 1.5, square: true, fill: true, tone: 'ink', show: 2 }), p('text', 'n1', { x: -1, y: 2.85, side: 'left', text: z('镜 1', 'mirror 1'), tone: 'muted' }), p('text', 'n2', { x: 3.2, y: 1.15, text: z('镜 2', 'mirror 2'), tone: 'muted' }),
        p('arrow', 'in', { x: -3.05, y: 0, x2: -0.1, y2: 0, tone: 'hot', thick: true }), beam('up', ['-0.06,0.05', '-0.06,2.72'], 'blue', 0), beam('right', ['0.1,0.06', '2.98,0.06'], 'green', 0), beam('far', ['2.98,0.06', '3.48,0.06'], 'green', 2), p('arrow', 'd1', { x: -0.1, y: -0.2, x2: -0.1, y2: -2, tone: 'blue', thick: true, show: 1 }), p('arrow', 'd2', { x: 0.1, y: -0.2, x2: 0.1, y2: -2, tone: 'green', thick: true, show: 1 }),
        ...rings.map((r, i) => p('circle', `r${i}`, { x: 0, y: -2.9, r: neat(0.8 * r), tone: i % 2 ? 'hot' : bright > 0.5 ? 'hot' : 'muted', ...(i === 0 && bright > 0.5 ? { fill: true } : {}), show: 1 })), line(0, 0, say - 0.15, z('一束劈成两束，各走一条路', 'one beam split into two arms')), line(1, 0, say - 0.15, z('回来合在一起，叠出一圈圈条纹', 'back together they make rings')), line(2, 0, say - 0.15, z('镜子退一段，路就长两段', 'moving the mirror counts twice'), true),
        p('read', 'N', { is: tidy(N, 6), text: z('跑过去几条条纹 2d/λ', 'fringes gone by 2d/λ'), show: 2, ask: true }), p('read', 'step', { is: tidy(wave / 2), text: z('跑一条只要挪', 'one fringe needs only'), unit: 'nm', show: 2 }),
      ]
    },
  }),
  material<{ n1: number; n2: number; angle: number }>({
    name: 'glare-angle', title: ['布儒斯特角：反射光只剩一个方向在振', 'Brewster’s angle'], course: 'optics and waves',
    cue: /布儒斯特|起偏(?:角|振)|反射.{0,8}(?:偏振|起偏)|偏振(?:太阳镜|墨镜)|菲涅(?:耳|尔)(?:公式|方程)|brewster|polari[sz](?:ed|ation) by reflection|fresnel equations?|glare/i,
    shows: 'light reaching a surface with both kinds of vibration: at one angle the reflected and the bent ray stand at a right angle, and the kind drawn as dashes is not reflected at all',
    inputs: { n1: num(1, 1, 5, ['上面的折射率 n₁', 'index above n₁'], { step: 0.01 }), n2: num(1.5, 1, 5, ['下面的折射率 n₂', 'index below n₂'], { step: 0.01 }), angle: num(56.3, 1, 89, ['入射角', 'angle of incidence'], { step: 1, unit: '°', opt: true, unsaid: (v) => tidy(Math.atan((v.n2 as number) / (v.n1 as number)) / RAD, 4) }) },
    check: ({ n1, n2 }) => (Math.abs(n1 - n2) < 1e-9 ? 'both sides have the same index: nothing is reflected' : undefined),
    parts: ({ n1, n2, angle }, z) => {
      const B = Math.atan(n2 / n1) / RAD, k = n1 / n2 * Math.sin(angle * RAD), all = k >= 1, out = all ? 90 : Math.asin(k) / RAD, R = fresnel(n1, n2, angle), L = 2.9, a = angle * RAD, b = out * RAD, near = Math.abs(angle - B) < 0.3
      const marks = (id: string, from: readonly [number, number], to: readonly [number, number], dots: boolean, dashes: boolean): Part[] => { const d = Math.hypot(to[0] - from[0], to[1] - from[1]), [ux, uy] = [(to[0] - from[0]) / d, (to[1] - from[1]) / d]; return range(6).flatMap((i) => { const s = 0.22 + i * 0.13, [x, y] = [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s]; return i % 2 ? (dots ? [p('circle', `${id}o${i}`, { x: neat(x), y: neat(y), r: 0.075, fill: true, tone: 'ink', in: 'top' })] : []) : dashes ? [p('line', `${id}l${i}`, { x: neat(x - uy * 0.2), y: neat(y + ux * 0.2), x2: neat(x + uy * 0.2), y2: neat(y - ux * 0.2), tone: 'ink', in: 'top' })] : [] }) }
      const P = [-L * Math.sin(a), L * Math.cos(a)] as const, Q = [L * Math.sin(a), L * Math.cos(a)] as const, T = [L * 0.92 * Math.sin(b), -L * 0.92 * Math.cos(b)] as const, O = [0, 0] as const, xs = range(91).map((i) => i === 90 ? 89.99 : i)
      return [
        p('space', 'top', { x: [-4, 4], y: [-3, 3.1] }), p('poly', 'glass', { points: ['-4,0', '4,0', '4,-3', '-4,-3'], fill: true, tone: 'blue', in: 'top' }), p('line', 'normal', { x: 0, y: 2.9, x2: 0, y2: -2.8, dash: true, tone: 'muted', in: 'top' }), p('arrow', 'in', { x: neat(P[0]), y: neat(P[1]), x2: 0, y2: 0, tone: 'hot', thick: true, in: 'top' }), p('arrow', 'back', { x: 0, y: 0, x2: neat(Q[0]), y2: neat(Q[1]), tone: 'hot', thick: true, in: 'top' }), ...(all ? [] : [p('arrow', 'bent', { x: 0, y: 0, x2: neat(T[0]), y2: neat(T[1]), tone: 'hot', thick: true, in: 'top' }), ...marks('t', O, T, true, true)]), ...marks('i', P, O, true, true), ...marks('r', O, Q, true, R.p > 0.002), ...(near ? [p('arc', 'square', { x: 0, y: 0, r: 0.55, from: neat(-90 + out), to: neat(90 - angle), tone: 'green', text: '90°', in: 'top' })] : []),
        p('axes', 'low', { x: [0, 90], y: [0, 1.08], xLabel: z('入射角 / °', 'angle / °'), yLabel: z('反射多少', 'share reflected') }), p('poly', 's', { points: through(xs.map((x) => [x, fresnel(n1, n2, x).s] as const)), open: true, thick: true, tone: 'blue', in: 'low' }), p('poly', 'p', { points: through(xs.map((x) => [x, fresnel(n1, n2, x).p] as const)), open: true, thick: true, tone: 'green', in: 'low' }), p('text', 'ns', { x: 5, y: 0.9, side: 'right', text: z('蓝：圆点那种', 'blue: dots'), tone: 'blue', in: 'low' }), p('text', 'np', { x: 5, y: 0.74, side: 'right', text: z('绿：短线那种', 'green: dashes'), tone: 'green', in: 'low' }), p('dot', 'hs', { x: angle, y: neat(R.s), tone: 'blue', in: 'low' }), p('dot', 'hp', { x: angle, y: neat(R.p), tone: 'green', in: 'low' }),
        p('read', 'B', { is: tidy(B), text: z('布儒斯特角 arctan(n₂/n₁)', 'Brewster’s angle arctan(n₂/n₁)'), unit: '°', ask: true }), p('read', 's', { is: tidy(100 * R.s, 4), text: z('圆点反射', 'dots reflected'), unit: '%' }), p('read', 'p', { is: Number((100 * R.p).toFixed(2)), text: z('短线反射', 'dashes reflected'), unit: '%' }),
      ]
    },
  }),
  material<{ no: number; ne: number; d: number; wave: number }>({
    name: 'split-ray', title: ['双折射：一束光进去，两束光出来', 'Double refraction and wave plates'], course: 'optics and waves',
    cue: /双折射|寻常光|非(?:寻)?常光|\bo\s*光|\be\s*光|波片|冰洲石|方解石.{0,6}(?:光|像)|birefringen|double refraction|(?:extra)?ordinary ray|wave ?plates?|calcite/i,
    shows: 'a crystal that treats the two directions of vibration differently: one ray goes straight on, the other leaves it, and after the thickness d one wave is behind the other',
    inputs: { no: num(1.658, 1, 5, ['o 光折射率 nₒ', 'index of the ordinary ray nₒ'], { step: 0.001 }), ne: num(1.486, 1, 5, ['e 光折射率 nₑ', 'index of the extraordinary ray nₑ'], { step: 0.001 }), d: num(0.01, 1e-6, 1e4, ['厚度 d', 'thickness d'], { step: 0.001, unit: 'mm' }), wave: num(589, 10, 1e7, ['波长', 'wavelength'], { step: 1, unit: 'nm', opt: true, unsaid: 589 }) }, end: 1,
    check: ({ no, ne }) => (no === ne ? 'both indices are the same: nothing splits' : undefined),
    parts: ({ no, ne, d, wave }, z) => {
      const waves = Math.abs(no - ne) * d * 1e6 / wave, part = waves - Math.floor(waves + 1e-9), near = (v: number): boolean => Math.min(Math.abs(part - v), Math.abs(part - v - 1), Math.abs(part - v + 1)) < 0.01, off = 1.15
      const marks = (id: string, x: number, x2: number, y: number, y2: number, dots: boolean, dashes: boolean): Part[] => range(6).flatMap((i) => { const s = (i + 0.7) / 6.4, X = neat(x + (x2 - x) * s), Y = neat(y + (y2 - y) * s); return (i % 2 || !dashes) && dots ? [p('circle', `${id}o${i}`, { x: X, y: Y, r: 0.08, fill: true, tone: 'ink' })] : dashes ? [p('line', `${id}l${i}`, { x: X, y: neat(Y - 0.22), x2: X, y2: neat(Y + 0.22), tone: 'ink' })] : [] })
      return [
        p('space', 'sheet', { x: [-4.6, 4.9], y: [-2.9, 2.6] }), p('poly', 'crystal', { points: ['-1.6,-1.6', '1.6,-1.6', '1.6,2', '-1.6,2'], fill: true, tone: 'blue' }), p('dim', 'd', { x: -1.6, y: -1.9, x2: 1.6, y2: -1.9, text: metric(d * 1e-3, 'm'), tone: 'ink' }), p('arrow', 'in', { x: -4.4, y: 0, x2: -1.6, y2: 0, tone: 'hot', thick: true }), ...marks('i', -4.3, -1.9, 0, 0, true, true),
        p('line', 'o1', { x: -1.6, y: 0, x2: 1.6, y2: 0, tone: 'hot', thick: true }), p('arrow', 'o2', { x: 1.6, y: 0, x2: 4.3, y2: 0, tone: 'hot', thick: true }), ...marks('o', 1.6, 4, 0, 0, true, false), p('line', 'e1', { x: -1.6, y: 0, x2: 1.6, y2: off, tone: 'green', thick: true }), p('arrow', 'e2', { x: 1.6, y: off, x2: 4.3, y2: off, tone: 'green', thick: true }), ...marks('e', 1.6, 4, off, off, false, true), p('text', 'no', { x: 4.45, y: 0, side: 'right', text: 'o', big: true, tone: 'hot' }), p('text', 'ne', { x: 4.45, y: off, side: 'right', text: 'e', big: true, tone: 'green' }),
        line(0, 0, -2.55, z('一束进去，按振动方向分成两束', 'one ray in, two out by way of vibration')), line(1, 0, -2.55, no > ne ? z('o 光走得慢，落在后面', 'the o ray is slower and falls behind') : z('e 光走得慢，落在后面', 'the e ray is slower and falls behind'), true),
        p('read', 'late', { is: tidy(waves), text: z('差几个波长 |nₒ−nₑ|d/λ', 'behind by |nₒ−nₑ|d/λ waves'), show: 1, ask: true }), p('read', 'plate', { is: near(0) ? 0 : near(0.5) ? 1 : near(0.25) || near(0.75) ? 2 : 3, text: z('相当于', 'so it acts as'), options: z('全波片|半波片|四分之一波片|都不是', 'a full-wave plate|a half-wave plate|a quarter-wave plate|none of the usual plates').split('|'), show: 1 }), p('read', 'thin', { is: 0, text: z('最薄的四分之一波片', 'thinnest quarter-wave plate'), options: [metric(wave * 1e-9 / 4 / Math.abs(no - ne), 'm')], show: 1 }),
      ]
    },
  }),
  material<{ T: number; size: number; t: number; eta: number }>({
    name: 'grain-walk', title: ['布朗运动：小颗粒被分子撞得东倒西歪', 'Brownian motion'], course: 'thermal physics',
    cue: /布朗运动|分子(?:的)?(?:无规则|热|不停)?运动|(?:花粉|颗粒).{0,8}(?:无规则|乱动|抖)|扩散现象|随机(?:行走|游走)|brownian|random walk|(?:random|thermal) motion of (?:the )?molecules|diffusion of (?:a )?particles?/i,
    shows: 'the place of one grain marked every second and joined up: no step knows the last one, and how far it gets grows only with the square root of the time',
    inputs: { T: num(300, 1, 5000, ['温度', 'temperature'], { step: 10, unit: 'K', opt: true, unsaid: 293 }), size: num(1, 1e-4, 1000, ['颗粒直径', 'grain size'], { step: 0.1, unit: 'μm' }), t: num(60, 1, 1e6, ['看多久', 'watched for'], { step: 10, unit: 's' }), eta: num(1, 1e-3, 1e6, ['液体黏度', 'viscosity'], { step: 0.1, unit: 'mPa·s', opt: true, unsaid: 1, is: 'water 1' }) },
    parts: ({ T, size, t, eta }, z) => {
      const Dif = 1.380649e-23 * T / (3 * Math.PI * eta * 1e-3 * size * 1e-6), n = 60, s = Math.sqrt(2 * Dif * t / n) * 1e6, far = Math.sqrt(4 * Dif * t) * 1e6
      let seed = 20231; const rnd = (): number => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }, kick = (): number => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd())
      const path = range(n).reduce<[number, number][]>((all) => { const [x, y] = all.at(-1)!; return [...all, [x + s * kick(), y + s * kick()]] }, [[0, 0]]), W = Math.max(far * 1.15, ...path.flat().map(Math.abs)) * 1.08, end = path.at(-1)!
      return [
        p('axes', 'plane', { x: [neat(-W), neat(W)], y: [neat(-W), neat(W)], equal: true, xLabel: 'μm', yLabel: 'μm' }), p('circle', 'far', { x: 0, y: 0, r: neat(far), tone: 'green', dash: true }), p('poly', 'path', { points: through(path), open: true, tone: 'blue' }), p('dot', 'O', { x: 0, y: 0, tone: 'ink' }), p('dot', 'E', { x: neat(end[0]), y: neat(end[1]), tone: 'hot' }),
        p('read', 'far', { is: tidy(far), text: z('一般能离开这么远', 'typical distance from the start'), unit: 'μm', ask: true }), p('read', 'twice', { is: tidy(far * Math.SQRT2), text: z('时间翻倍也才', 'twice the time gives only'), unit: 'μm' }), p('read', 'D', { is: 0, text: z('扩散系数', 'diffusion coefficient'), options: [`${short(Dif * 1e12)} μm²/s`] }),
      ]
    },
  }),
]
