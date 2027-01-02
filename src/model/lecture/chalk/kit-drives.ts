/** 机械原理和机械设计补的：急回、槽轮、飞轮、转子平衡、带和链、轴承寿命、螺纹、自由度。 */
import { line, neat, num, p, range, said, through } from './kit-parts.js'
import { powers } from './kit-charge.js'
import { pin } from './kit-loads.js'
import { oval, pen, sweep, tidy, type More, type Spot } from './kit-sketch.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const RAD = Math.PI / 180
const bar = (id: string, a: Spot, b: Spot, tone: string, more: More = {}): Part => p('line', id, { x: neat(a[0]), y: neat(a[1]), x2: neat(b[0]), y2: neat(b[1]), tone, thick: true, ...more })
const joint = (id: string, a: Spot, more: More = {}): Part => p('circle', id, { x: neat(a[0]), y: neat(a[1]), r: 0.1, tone: 'ink', fill: true, thick: true, ...more })
const fix = (n: number, k = 360): number => ((n % k) + k) % k
/** 机构：活动构件几个、低副几个、高副几个，再画出来。 */
const LINKS: Readonly<Record<string, readonly [number, number, number, string, string]>> = { 'four-bar': [3, 4, 0, '四杆机构', 'four-bar linkage'], 'five-bar': [4, 5, 0, '五杆机构', 'five-bar linkage'], 'slider-crank': [3, 4, 0, '曲柄滑块', 'slider-crank'], cam: [2, 2, 1, '凸轮', 'cam and follower'], triangle: [2, 3, 0, '三根杆拼的三角形', 'three bars in a triangle'] }

export const DRIVES: readonly Material[] = [
  material<{ r: number; l: number; off: number; turn: number }>({
    name: 'quick-return', title: ['急回：去得慢，回得快', 'Quick return'], course: 'engineering mechanics',
    cue: /急回|行程速(?:度|比)|极位夹角|偏置(?:曲柄)?滑块|牛头刨|摆动导杆|quick[- ]return|(?:offset|eccentric) slider|time ratio of/i,
    shows: 'a slider driven by a crank whose centre sits off its line: the two far positions are less than half a turn apart one way, so the trip out takes longer than the trip back',
    inputs: { r: num(50, 0.1, 1e4, ['曲柄', 'crank'], { step: 5, unit: 'mm' }), l: num(150, 0.1, 1e5, ['连杆', 'rod'], { step: 10, unit: 'mm' }), off: num(40, 0, 1e4, ['偏距', 'offset'], { step: 5, unit: 'mm' }), turn: num(60, 0, 360, ['曲柄转到', 'crank angle'], { step: 5, unit: '°' }) },
    check: ({ r, l, off: e }) => (e >= l - r ? 'the crank cannot turn all the way round: rod must be longer than crank plus offset' : undefined),
    parts: ({ r, l, off: e, turn }, z) => {
      const far = Math.sqrt((l + r) ** 2 - e * e), near = Math.sqrt((l - r) ** 2 - e * e), a1 = Math.asin(e / (l + r)), a2 = Math.asin(e / (l - r)), th = (a2 - a1) / RAD, K = (180 + th) / (180 - th), k = Math.min(6.6 / (far + r), 2.6 / (r + e + 1e-9)), ox = -4 + r * k + 0.15, oy = Math.max(0.55, e * k * 0.6), y = oy - e * k, at = (x: number): Spot => [ox + x * k, y], O: Spot = [ox, oy], c = (t: number): Spot => [ox + r * k * Math.cos(t), oy + r * k * Math.sin(t)], A = c(turn * RAD), sx = r * Math.cos(turn * RAD) + Math.sqrt(l * l - (e + r * Math.sin(turn * RAD)) ** 2)
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [neat(Math.min(y - 1.1, oy - r * k - 0.5)), neat(oy + r * k + 0.6)] }), p('circle', 'path', { x: neat(ox), y: neat(oy), r: neat(r * k), dash: true, tone: 'muted' }), p('line', 'rail', { x: neat(at(near)[0] - 0.7), y: neat(y - 0.24), x2: neat(at(far)[0] + 0.6), y2: neat(y - 0.24), tone: 'muted' }), bar('f1', c(-a1), at(far), 'green', { dash: true }), bar('f2', c(Math.PI - a2), at(near), 'violet', { dash: true }), pen('ta', [...sweep(ox, oy, r * k + 0.35, r * k + 0.35, 180 - a2 / RAD, 180 - a1 / RAD, 8)], { tone: 'hot', thick: true }), bar('g1', O, [ox - (r * k + 0.35) * Math.cos(a1), oy + (r * k + 0.35) * Math.sin(a1)], 'muted', { thick: false, dash: true }), bar('cr', O, A, 'hot'), bar('rd', A, at(sx), 'blue'), joint('O', O), joint('A', A), p('box', 'sl', { x: neat(at(sx)[0]), y: neat(y), w: 0.6, h: 0.44, square: true, fill: true, tone: 'ink' }), p('text', 'n1', { x: neat(at(far)[0]), y: neat(y - 0.55), text: z('最远', 'far'), tone: 'green' }), p('text', 'n2', { x: neat(at(near)[0]), y: neat(y - 0.55), text: z('最近', 'near'), tone: 'violet' }),
        p('read', 'th', { is: tidy(th), text: z('极位夹角 θ（橙弧）', 'angle θ (orange arc)'), unit: '°' }), p('read', 'K', { is: tidy(K), text: 'K = (180+θ)/(180−θ)', ask: true }), p('read', 'S', { is: tidy(far - near), text: z('行程', 'stroke'), unit: 'mm' }),
      ]
    },
  }),
  material<{ n: number; turn: number }>({
    name: 'geneva-wheel', title: ['槽轮：一直转，变成转一下停一下', 'The Geneva wheel'], course: 'engineering mechanics',
    cue: /间歇(?:运动)?机构|槽轮|棘轮|(?:步进|分度)机构|马耳他|geneva (?:wheel|drive|mechanism)|maltese cross|intermittent (?:motion|mechanism)|ratchet/i,
    shows: 'a wheel with slots turned by a pin on a driver that never stops: the pin slides into a slot, swings the wheel by one step and leaves; for the rest of the turn the wheel stands still',
    inputs: { n: num(4, 3, 12, ['槽数', 'slots'], { step: 1 }), turn: num(30, -180, 180, ['主动轮转到', 'driver angle'], { step: 5, unit: '°' }) },
    parts: ({ n, turn }, z) => {
      const a = 3.6, b = Math.PI / n, r = a * Math.sin(b), R = a * Math.cos(b), reach = Math.PI / 2 - b, t = turn * RAD, on = Math.abs(t) <= reach + 1e-9, hold = Math.max(-reach, Math.min(reach, t)), psi = Math.atan2(r * Math.sin(hold), a - r * Math.cos(hold)), s = Math.min(1, 4.4 / (a + R + r), 1.9 / Math.max(r, R)), cx = (R - r) / 2 * s + a * s / 2, dx = cx - a * s, base = Math.PI - psi, deep = Math.max(0.15, a - r - 0.12) * s, w = Math.min(0.13, r * s * 0.16), outline: Spot[] = range(n).flatMap((i) => { const g = base + 2 * b * i, [c, d] = [Math.cos(g), Math.sin(g)], q = (u: number, v: number): Spot => [cx + u * c - v * d, u * d + v * c], g2 = g + b, mid: Spot = [cx + a * s * Math.cos(g2), a * s * Math.sin(g2)], rr = Math.hypot(...([0, 1] as const).map((j) => q(R * s * 0.985, w * 2.6)[j] - mid[j]) as [number, number]), from = Math.atan2(q(R * s * 0.985, w * 2.6)[1] - mid[1], q(R * s * 0.985, w * 2.6)[0] - mid[0]), end = (() => { const h = g + 2 * b, [c2, d2] = [Math.cos(h), Math.sin(h)], e: Spot = [cx + R * s * 0.985 * c2 + w * 2.6 * d2, R * s * 0.985 * d2 - w * 2.6 * c2]; return Math.atan2(e[1] - mid[1], e[0] - mid[0]) })(), gap = fix((end - from) / RAD + 180) - 180; return [q(R * s, -w * 2.6), q(R * s, -w), q(deep, -w), q(deep, w), q(R * s, w), ...range(9).map((k): Spot => { const f = from + gap * RAD * k / 8; return [mid[0] + rr * Math.cos(f), mid[1] + rr * Math.sin(f)] })] })
      return [
        p('space', 'sheet', { x: [neat(Math.min(-4, dx - r * s - 0.5)), neat(Math.max(4, cx + R * s + 0.4))], y: [-2.7, 2.5] }), p('poly', 'wh', { points: through(outline), fill: true, thick: true, tone: on ? 'hot' : 'blue' }), p('circle', 'dr', { x: neat(dx), y: 0, r: neat(r * s + 0.25), tone: 'muted' }), bar('ar', [dx, 0], [dx + r * s * Math.cos(t), r * s * Math.sin(t)], 'green'), p('dot', 'pi', { x: neat(dx + r * s * Math.cos(t)), y: neat(r * s * Math.sin(t)), tone: 'green' }), joint('O1', [dx, 0]), joint('O2', [cx, 0]), p('text', 'n1', { x: neat(dx - 0.5), y: -2.45, text: z('一直在转', 'never stops'), tone: 'green' }), p('text', 'n2', { x: neat(cx + 0.5), y: -2.45, text: on ? z('正在被拨动', 'being turned') : z('停着', 'stands still'), tone: on ? 'hot' : 'blue' }),
        p('read', 'step', { is: tidy(360 / n), text: z('每次转', 'each step'), unit: '°' }), p('read', 'k', { is: tidy((n - 2) / (2 * n), 3), text: z('动的时间占一圈 (n−2)/2n', 'moving share (n−2)/2n'), ask: true }), p('read', 'on', { is: tidy(180 - 360 / n), text: z('拨动时主动轮转过', 'driver turns while moving it'), unit: '°' }),
      ]
    },
  }),
  material<{ work: number; n: number; d: number }>({
    name: 'flywheel-swing', title: ['飞轮：把多出来的功存起来，再还回去', 'What a flywheel does'], course: 'engineering mechanics',
    cue: /飞轮|盈亏功|速度(?:不均匀|波动)|调速|flywheel|(?:speed|cyclic) fluctuation|coefficient of fluctuation|surplus work/i,
    shows: 'the driving turn effort rising and falling over one cycle above and below the steady load: the surplus speeds the wheel up, the shortage slows it; a heavier wheel makes the swing smaller',
    inputs: { work: num(800, 0.001, 1e7, ['最大盈亏功', 'greatest surplus work'], { step: 50, unit: 'J' }), n: num(300, 1, 1e5, ['平均转速', 'mean speed'], { step: 50, unit: 'r/min' }), d: num(0.05, 0.0005, 0.5, ['允许的不均匀系数', 'allowed fluctuation'], { step: 0.005 }) }, end: 1,
    parts: ({ work, n, d }, z) => {
      const w = 2 * Math.PI * n / 60, X = (u: number): number => neat(-3.9 + 7.8 * u), T = (u: number): number => 1 + 0.85 * Math.sin(2 * Math.PI * u), W = (u: number): number => -Math.cos(2 * Math.PI * u), big = Math.min(0.6, 0.6 * d / 0.05)
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.9, 3] }), p('line', 'x0', { x: -3.9, y: 0.35, x2: 4.1, y2: 0.35, tone: 'muted' }), p('poly', 'up', { points: through([...range(21).map((i): Spot => [X(i / 40), 0.45 + T(i / 40)]), [X(0), 1.45]]), fill: true, tone: 'hot' }), p('poly', 'dn', { points: through([...range(21).map((i): Spot => [X(0.5 + i / 40), 0.45 + T(0.5 + i / 40)]), [X(0.5), 1.45]]), fill: true, tone: 'blue' }), pen('T', range(61).map((i): Spot => [X(i / 60), 0.45 + T(i / 60)]), { thick: true }), p('line', 'L', { x: -3.9, y: 1.45, x2: 3.9, y2: 1.45, tone: 'green', thick: true }), p('text', 'tl', { x: 3.9, y: 1.75, side: 'left', text: z('阻力矩', 'load'), tone: 'green' }), p('text', 'tu', { x: X(0.25), y: 1.82, text: z('多：加速', 'extra: faster'), tone: 'hot' }), p('text', 'td', { x: X(0.75), y: 1.05, text: z('少：减速', 'short: slower'), tone: 'blue' }), p('text', 'tT', { x: X(0.25), y: 2.62, text: z('驱动力矩', 'driving effort'), tone: 'ink' }),
        p('line', 'w0', { x: -3.9, y: -1.4, x2: 3.9, y2: -1.4, tone: 'muted', dash: true, show: 1 }), pen('w', range(61).map((i): Spot => [X(i / 60), -1.4 + big * W(i / 60)]), { tone: 'hot', thick: true, show: 1 }), p('text', 'wn', { x: 0, y: -2.45, text: z('转速：在平均值上下晃', 'speed swings about its mean'), tone: 'ink', show: 1 }),
        p('read', 'J', { is: tidy(work / (w * w * d)), text: z('飞轮转动惯量 W/(ω²δ)', 'flywheel inertia W/(ω²δ)'), unit: 'kg·m²', ask: true }), p('read', 'hi', { is: tidy(n * (1 + d / 2)), text: z('最快', 'fastest'), unit: 'r/min', show: 1 }), p('read', 'lo', { is: tidy(n * (1 - d / 2)), text: z('最慢', 'slowest'), unit: 'r/min', show: 1 }),
      ]
    },
  }),
  material<{ m: number[]; r: number[]; way: number[]; add: number }>({
    name: 'rotor-balance', title: ['转子平衡：偏心的几块，靠一块配重抵掉', 'Balancing a rotor'], course: 'engineering mechanics',
    cue: /(?:转子|静|动)(?:的)?(?:不)?平衡(?!常数|状态|膜|态)|质径积|配重|(?:回转件|刚性转子)|(?:static|dynamic) balanc|balanc(?:ing|e) (?:of )?(?:a )?rotor|unbalanced mass|counterweight/i,
    shows: 'a disc with lumps off its centre, and the pulls they make laid head to tail; the arrow that closes the chain is the lump that must be added, and where',
    inputs: { m: { value: [2, 3, 2.5], most: 6, is: 'mass of each lump, kg' }, r: { value: [120, 90, 100], most: 6, is: 'distance of each from the centre, mm' }, way: { value: [20, 130, 250], most: 6, is: 'angle of each, degrees anticlockwise from the right' }, add: num(120, 0.1, 1e5, ['配重装在多远处', 'distance for the added lump'], { step: 10, unit: 'mm' }) }, end: 1,
    check: ({ m, r, way }) => (m.length !== r.length || r.length !== way.length || !m.length ? 'needs a mass, a distance and an angle for every lump' : [...m, ...r].some((v) => v <= 0) ? 'masses and distances must be above zero' : undefined),
    parts: ({ m, r, way, add }, z) => {
      const d = m.map((k, i): Spot => [k * r[i]! * Math.cos(way[i]! * RAD), k * r[i]! * Math.sin(way[i]! * RAD)]), sum = d.reduce<Spot>((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]), size = Math.hypot(...sum), none = size < 1e-6 * Math.max(...d.map((q) => Math.hypot(...q))), face = fix(Math.atan2(-sum[1], -sum[0]) / RAD), R = Math.max(...r, add), far = (q: number): number => 0.5 + 1.15 * q / R, big = Math.max(...m, size / add), tones = ['blue', 'green', 'violet'], pts = [[0, 0] as Spot, ...d.map((_, i) => d.slice(0, i + 1).reduce<Spot>((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]))], [x0, x1, y0, y1] = [Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[1]))], k = Math.min(3.2 / (x1 - x0 || 1), 3.4 / (y1 - y0 || 1)), to = ([x, y]: Spot): Spot => [2.5 + (x - (x0 + x1) / 2) * k, (y - (y0 + y1) / 2) * k], lump = (id: string, q: number, a: number, mass: number, tone: string, more: More = {}): Part[] => { const [x, y] = [-2 + far(q) * Math.cos(a * RAD), far(q) * Math.sin(a * RAD)]; return [bar(`${id}l`, [-2, 0], [x, y], tone, { thick: false, ...more }), p('circle', id, { x: neat(x), y: neat(y), r: neat(0.12 + 0.16 * Math.sqrt(mass / big)), fill: true, thick: true, tone, ...more })] }
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.3, 2.3] }), p('circle', 'di', { x: -2, y: 0, r: 2.05, tone: 'muted', thick: true }), joint('O', [-2, 0]), ...m.flatMap((q, i) => lump(`m${i}`, r[i]!, way[i]!, q, tones[i % 3]!)), ...d.map((_, i) => { const [a, b] = [to(pts[i]!), to(pts[i + 1]!)]; return p('arrow', `g${i}`, { x: neat(a[0]), y: neat(a[1]), x2: neat(b[0]), y2: neat(b[1]), tone: tones[i % 3]!, thick: true }) }), ...(none ? [] : [...lump('add', add, face, size / add, 'hot', { show: 1 }), p('arrow', 'cl', { x: neat(to(sum)[0]), y: neat(to(sum)[1]), x2: neat(to([0, 0])[0]), y2: neat(to([0, 0])[1]), tone: 'hot', thick: true, show: 1 })]),
        ...(none ? [p('read', 'ok', { is: 0, text: z('首尾', 'the chain'), options: z('正好接上，已经平衡', 'closes: already balanced').split('|'), ask: true })] : [p('read', 'mr', { is: tidy(size), text: z('要补的 质量×半径', 'needed mass × distance'), unit: 'kg·mm', show: 1 }), p('read', 'mass', { is: tidy(size / add), text: z('配重', 'add'), unit: 'kg', show: 1, ask: true }), p('read', 'a', { is: tidy(face), text: z('装在', 'at'), unit: '°', show: 1 })]),
      ]
    },
  }),
  material<{ how: string; d1: number; d2: number; gap: number; n1: number }>({
    name: 'belt-drive', title: ['带传动和链传动', 'Belt and chain drives'], course: 'engineering mechanics',
    cue: /(?:皮带|V ?带|带|链)传动|(?:小|大)?带轮|包角|(?:皮带|同步带|链条)(?:长|轮)|(?:紧边|松边)|弹性滑动|打滑.{0,6}带|belt (?:drive|length|pulley)|chain drive|angle of (?:wrap|contact)|V-belt|sprocket|pulley ratio/i,
    shows: 'two wheels joined by a belt or chain drawn to scale: how far it wraps round the small wheel, how long it must be, and how fast the second wheel turns',
    inputs: { how: { value: 'belt', pick: ['belt', 'chain'] }, d1: num(125, 1, 1e4, ['小轮直径', 'small wheel'], { step: 5, unit: 'mm' }), d2: num(315, 1, 1e4, ['大轮直径', 'large wheel'], { step: 5, unit: 'mm' }), gap: num(500, 1, 1e5, ['中心距', 'centre distance'], { step: 10, unit: 'mm' }), n1: num(1440, 0.1, 1e5, ['小轮转速', 'speed of the small wheel'], { step: 10, unit: 'r/min' }) },
    check: ({ d1, d2, gap }) => (d2 < d1 ? 'put the smaller wheel first' : gap <= (d1 + d2) / 2 ? 'the wheels would overlap: the centre distance must be more than half the two diameters' : undefined),
    parts: ({ how, d1, d2, gap, n1 }, z) => {
      const [r1, r2] = [d1 / 2, d2 / 2], k = Math.min(7.8 / (gap + r1 + r2), 2 / r2), b = Math.asin((r2 - r1) / gap), x1 = -(gap + r1 + r2) * k / 2 + r1 * k, x2 = x1 + gap * k, edge = (s: number, x: number, r: number): Spot => [x - r * k * Math.sin(b), s * r * k * Math.cos(b)], wrap = 180 - 2 * b / RAD, L = 2 * gap + Math.PI / 2 * (d1 + d2) + (d2 - d1) ** 2 / (4 * gap), i = d2 / d1, belt = how === 'belt', more = belt ? {} : { dash: true }, B = b / RAD
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [-2.8, 2.5] }), p('circle', 'w1', { x: neat(x1), y: 0, r: neat(r1 * k), fill: true, tone: 'blue', thick: true }), p('circle', 'w2', { x: neat(x2), y: 0, r: neat(r2 * k), fill: true, tone: 'muted', thick: true }), bar('t', edge(1, x1, r1), edge(1, x2, r2), 'ink', more), bar('b', edge(-1, x1, r1), edge(-1, x2, r2), 'hot', more), pen('wr', sweep(x1, 0, r1 * k + 0.07, r1 * k + 0.07, 90 + B, 270 - B), { tone: 'hot', thick: true }), pen('wl', sweep(x2, 0, r2 * k + 0.07, r2 * k + 0.07, 90 + B, -90 - B), { thick: true, ...more }), joint('O1', [x1, 0]), joint('O2', [x2, 0]), p('text', 'n1', { x: neat((x1 + x2) / 2 - 0.2), y: neat((r1 + r2) / 2 * k + 0.35), side: 'left', text: z('松边', 'slack side'), tone: 'ink' }), p('text', 'n2', { x: neat((x1 + x2) / 2 - 0.2), y: neat(-(r1 + r2) / 2 * k - 0.35), side: 'left', text: z('紧边', 'tight side'), tone: 'hot' }), p('arrow', 'tu', { x: neat(x1 + 0.25), y: neat(-0.25), x2: neat(x1 - 0.25), y2: neat(-0.25), bend: -0.35, tone: 'green' }),
        p('read', 'a', { is: tidy(wrap), text: z('小轮包角（橙）', 'wrap on the small wheel'), unit: '°', ask: true }), p('read', 'L', { is: tidy(L), text: belt ? z('带长', 'belt length') : z('链长', 'chain length'), unit: 'mm' }), p('read', 'n2', { is: tidy(n1 / i), text: z('大轮转速', 'large wheel turns'), unit: 'r/min' }), p('read', 'slip', { is: belt ? 0 : 1, text: z('会打滑吗', 'can it slip'), options: z('会，靠摩擦|不会，靠齿咬住', 'yes, friction drives it|no, teeth drive it').split('|') }),
      ]
    },
  }),
  material<{ balls: string; C: number; P: number; n: number }>({
    name: 'bearing-life', title: ['滚动轴承：力压在哪几个球上，能转多久', 'How long a bearing lasts'], course: 'engineering mechanics',
    cue: /轴承(?:的)?(?:受力|寿命|载荷|选(?:型|择))|(?:额定|当量)(?:动|静)(?:载荷|负荷)|基本额定寿命|L_?\{?10h?\}?(?![0-9])|bearing (?:life|load)|(?:basic|dynamic) load rating|rating life/i,
    shows: 'a ball bearing under a load: only the balls in the lower half push back, the one straight under the shaft the most; its life falls with the cube of the load',
    inputs: { balls: { value: 'balls', pick: ['balls', 'rollers'] }, C: num(25.5, 0.01, 1e5, ['额定动载荷', 'load rating'], { step: 1, unit: 'kN' }), P: num(5, 0.001, 1e5, ['当量载荷', 'load'], { step: 0.5, unit: 'kN' }), n: num(960, 0.1, 1e5, ['转速', 'speed'], { step: 10, unit: 'r/min' }) },
    check: ({ C, P }) => (P > C ? 'the load is above the rating: this bearing is too small' : undefined),
    parts: ({ balls, C, P, n }, z) => {
      const e = balls === 'balls' ? 3 : 10 / 3, rev = (C / P) ** e, h = rev * 1e6 / (60 * n), N = 10, R = 1.35
      return [
        p('space', 'sheet', { x: [-4, 4], y: [-2.9, 2.6] }), p('circle', 'o', { x: 0, y: 0, r: 2, thick: true, tone: 'ink' }), p('circle', 'o2', { x: 0, y: 0, r: 1.68, tone: 'ink' }), p('circle', 'i2', { x: 0, y: 0, r: 1.02, tone: 'ink' }), p('circle', 'i', { x: 0, y: 0, r: 0.72, thick: true, fill: true, tone: 'muted' }), ...range(N).flatMap((i) => { const a = -90 + i * 360 / N, [c, s] = [Math.cos(a * RAD), Math.sin(a * RAD)], f = s < -1e-9 ? (-s) ** 1.5 : 0; return [p('circle', `b${i}`, { x: neat(R * c), y: neat(R * s), r: 0.3, fill: true, tone: f ? 'hot' : 'blue', thick: !!f }), ...(f > 0.3 ? [p('arrow', `a${i}`, { x: neat((2.08 + 0.75 * f) * c), y: neat((2.08 + 0.75 * f) * s), x2: neat(2.06 * c), y2: neat(2.06 * s), tone: 'hot', thick: true })] : [])] }), p('arrow', 'P', { x: 0, y: 0.55, x2: 0, y2: -0.6, tone: 'green', thick: true }), p('text', 'Pn', { x: 0.14, y: 0.2, side: 'right', text: said(P), tone: 'green' }), p('text', 't', { x: 2.35, y: 1.5, side: 'right', text: z('上半圈不受力', 'no load here'), tone: 'blue' }), p('text', 't2', { x: 2.35, y: -1.7, side: 'right', text: z('下面的顶着', 'these push'), tone: 'hot' }),
        p('read', 'h', { is: 0, text: z('大约能转（小时）', 'about, hours'), options: [h >= 1e5 ? powers(tidy(h, 3)) : said(tidy(h, 3))], ask: true }), p('read', 'rev', { is: tidy(rev), text: z('也就是（百万转）', 'millions of turns') }), p('read', 'two', { is: tidy(2 ** e, 3), text: z('载荷减半，寿命变几倍', 'half the load: life times') }),
      ]
    },
  }),
  material<{ lead: number; d: number; f: number; F: number }>({
    name: 'screw-forces', title: ['螺纹摊平了就是一个斜坡', 'A screw thread is a ramp'], course: 'engineering mechanics',
    cue: /螺(?:纹|旋|杆|栓)(?:的)?(?:受力|自锁|效率|升角|预紧|传动|副)|自锁|螺旋升角|(?:拧紧|预紧)力矩|螺旋千斤顶|screw (?:efficiency|thread force|jack)|lead angle|self-?locking|power screw|tightening torque/i,
    shows: 'one turn of a thread unrolled into a ramp as long as the way round and as high as the lead, with the nut as a block on it; if the ramp is flatter than the friction angle the nut stays put',
    inputs: { lead: num(6, 0.01, 1000, ['导程', 'lead'], { step: 1, unit: 'mm' }), d: num(33, 0.1, 1e4, ['中径', 'middle diameter'], { step: 1, unit: 'mm' }), f: num(0.1, 0, 2, ['摩擦系数', 'friction'], { step: 0.01 }), F: num(20, 0.001, 1e6, ['轴向力', 'axial load'], { step: 5, unit: 'kN' }) },
    check: ({ lead, d, f }) => (Math.atan(lead / (Math.PI * d)) + Math.atan(f) >= Math.PI / 2 ? 'so steep and rough that it cannot be turned: lower the lead or the friction' : undefined),
    parts: ({ lead, d, f, F }, z) => {
      const a = Math.atan(lead / (Math.PI * d)), q = Math.atan(f), T = F * d / 2 * Math.tan(a + q), eta = Math.tan(a) / Math.tan(a + q), show = Math.min(0.85, Math.max(a, 0.1) * 2.2), W = Math.min(6.4, 3 / Math.tan(show)), H = W * Math.tan(show), x0 = -W / 2, y0 = -1.1, m = 0.55, [c, s] = [Math.cos(show), Math.sin(show)], on = (u: number, v: number): Spot => [x0 + W * m + u * c - v * s, y0 + H * m + u * s + v * c], mid = on(0, 0.35), lock = a <= q + 1e-12
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.3, 2.9] }), p('poly', 'rp', { points: through([[x0, y0], [x0 + W, y0], [x0 + W, y0 + H]]), fill: true, thick: true, tone: 'blue' }), p('poly', 'nu', { points: through([on(-0.55, 0), on(0.55, 0), on(0.55, 0.7), on(-0.55, 0.7)]), fill: true, tone: 'muted', thick: true }), p('arrow', 'F', { x: neat(mid[0]), y: neat(mid[1] + 1.2), x2: neat(mid[0]), y2: neat(mid[1]), tone: 'ink', thick: true }), p('text', 'Fn', { x: neat(mid[0] + 0.15), y: neat(mid[1] + 1.05), side: 'right', text: `${said(F)} kN`, tone: 'ink' }), p('arrow', 'H', { x: neat(mid[0] - 1.7), y: neat(mid[1]), x2: neat(mid[0] - 0.5), y2: neat(mid[1]), tone: 'green', thick: true }), p('text', 'Hn', { x: neat(mid[0] - 1.8), y: neat(mid[1] + 0.05), side: 'left', text: z('拧', 'turn'), tone: 'green' }), p('dim', 'w', { x: neat(x0), y: neat(y0 - 0.35), x2: neat(x0 + W), y2: neat(y0 - 0.35), text: `πd = ${said(tidy(Math.PI * d))}`, tone: 'blue' }), p('dim', 'h', { x: neat(x0 + W + 0.35), y: y0, x2: neat(x0 + W + 0.35), y2: neat(y0 + H), text: said(lead), tone: 'blue' }),
        p('read', 'a', { is: tidy(a / RAD), text: z('升角 ψ（图上画陡了）', 'lead angle ψ (drawn steeper)'), unit: '°' }), p('read', 'q', { is: tidy(q / RAD), text: z('摩擦角 ρ', 'friction angle ρ'), unit: '°' }), p('read', 'lock', { is: lock ? 0 : 1, text: z('松手后', 'let go and it'), options: z('自锁，不会退|自己往下转', 'locks itself|runs back by itself').split('|'), ask: true }), p('read', 'T', { is: tidy(T), text: z('拧上去要', 'effort to raise'), unit: 'N·m' }), p('read', 'e', { is: tidy(100 * eta, 3), text: z('效率', 'efficiency'), unit: '%' }),
      ]
    },
  }),
  material<{ how: string }>({
    name: 'linkage-freedom', title: ['机构自由度：要几个电机才管得住', 'How freely a linkage moves'], course: 'engineering mechanics',
    cue: /机构(?:的)?自由度|(?:低|高|转动|移动|运动)副|3n ?[-−] ?2|活动构件|局部自由度|虚约束|复合铰链|机构运动简图|degrees? of freedom of (?:a |the )?(?:mechanism|linkage)|mobility of|kinematic pair|gruebler|grübler|kutzbach/i,
    shows: 'a linkage with its moving parts numbered and its joints marked: count the parts and the joints, take away what the joints forbid, and the rest is how many drives it needs',
    inputs: { how: { value: 'slider-crank', pick: Object.keys(LINKS) } }, end: 2,
    parts: ({ how }, z) => {
      const [n, low, high, cn, en] = LINKS[how]!, F = 3 * n - 2 * low - high, tones = ['hot', 'blue', 'green', 'violet'], tag = (i: number, x: number, y: number): Part => p('text', `n${i}`, { x, y, text: String(i + 1), tone: tones[i]! }), chain = (pts: readonly Spot[], off: readonly Spot[]): Part[] => [...pts.slice(1).map((b, i) => bar(`l${i}`, pts[i]!, b, tones[i]!)), ...pts.map((a, i) => joint(`j${i}`, a)), ...pts.slice(1).map((b, i) => tag(i, neat((pts[i]![0] + b[0]) / 2 + off[i]![0]), neat((pts[i]![1] + b[1]) / 2 + off[i]![1])))]
      const set: Readonly<Record<string, () => Part[]>> = {
        'four-bar': () => [...pin('A', -2.2, -0.6), ...pin('B', 2, -0.6), ...chain([[-2.2, -0.6], [-1.6, 0.9], [1.3, 1.7], [2, -0.6]], [[-0.3, 0.1], [0, 0.3], [0.35, 0.1]])],
        'five-bar': () => [...pin('A', -2.2, -0.6), ...pin('B', 2.2, -0.6), ...chain([[-2.2, -0.6], [-2.6, 1], [-0.2, 1.9], [2.4, 1.1], [2.2, -0.6]], [[-0.35, 0], [-0.1, 0.35], [0.1, 0.35], [0.35, 0]])],
        'slider-crank': () => [...pin('A', -2.6, -0.1), p('line', 'rl', { x: 0.9, y: -0.36, x2: 3.8, y2: -0.36, tone: 'muted' }), ...chain([[-2.6, -0.1], [-1.7, 1.3], [2.3, -0.1]], [[-0.3, 0.1], [0.1, 0.35]]), p('box', 'sl', { x: 2.3, y: -0.1, w: 0.8, h: 0.5, square: true, fill: true, tone: 'green' }), tag(2, 3, 0.2)],
        cam: () => [...pin('A', -0.2, -0.4), oval('cm', 0.1, -0.1, 1.05, 0.75, { tone: 'hot', thick: true, fill: true }, 30), joint('j0', [-0.2, -0.4]), tag(0, 0.5, 0.15), bar('fo', [0.1, 0.86], [0.1, 2], 'blue'), bar('ff', [-0.5, 0.86], [0.7, 0.86], 'blue'), tag(1, 0.45, 2.15), ...[-0.2, 0.4].map((x, i) => p('box', `g${i}`, { x, y: 1.45, w: 0.28, h: 0.4, square: true, fill: true, tone: 'muted' })), p('dot', 'hp', { x: 0.3, y: 0.83, tone: 'hot', show: 1 }), p('text', 'hn', { x: 1, y: 0.95, side: 'right', text: z('高副：点碰着', 'high pair: a touch'), tone: 'hot', show: 1 })],
        triangle: () => [...pin('A', -1.6, -0.5), ...pin('B', 1.6, -0.5), ...chain([[-1.6, -0.5], [0.2, 1.8], [1.6, -0.5]], [[-0.3, 0.2], [0.35, 0.2]])],
      }
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [-2.3, 2.4] }), ...set[how]!(), line(0, 0, -1.9, z(`${cn}：会动的有 ${n} 件`, `${en}: ${n} moving parts`)), line(1, 0, -1.9, z(`低副 ${low} 个，每个管住 2 样`, `${low} low pairs, each forbids 2`)), line(2, 0, -1.9, F === 0 ? z('一样不剩：动不了，是个架子', 'none left: it is a rigid frame') : z(`剩下 ${F} 样：要 ${F} 个原动件`, `${F} left: it needs ${F} drive${F > 1 ? 's' : ''}`), true), p('read', 'n', { is: n, text: z('活动构件 n', 'moving parts n') }), p('read', 'l', { is: low, text: z('低副', 'low pairs'), show: 1 }), p('read', 'h', { is: high, text: z('高副', 'high pairs'), show: 1 }), p('read', 'F', { is: F, text: 'F = 3n−2PL−PH', show: 2, ask: true }),
      ]
    },
  }),
]
