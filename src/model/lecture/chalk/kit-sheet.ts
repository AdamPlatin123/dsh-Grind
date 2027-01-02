/** 工程制图补的：投影法、空间直线、剖法、规定画法、拆零件、房子、键和销、齿轮、轴承、弹簧、零件图、尺寸、公差、粗糙度、焊缝。 */
import { line, neat, num, p, range, said } from './kit-parts.js'
import { atlas, curvy, pen, smooth, sweep, tidy, type More, type Spot } from './kit-sketch.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

/** 一块矩形里的 45° 剖面线；way 是 -1 就往另一边斜（挨着的零件要反着画）。 */
const shade = (id: string, x0: number, y0: number, x1: number, y1: number, more: More = {}, way = 1, gap = 0.3): Part[] => { const w = x1 - x0, h = y1 - y0, out: Part[] = []; for (let t = gap / 2, i = 0; t < w + h && i < 60; t += gap, i += 1) { const a: Spot = t <= h ? [x0, y1 - t] : [x0 + t - h, y0], b: Spot = t <= w ? [x0 + t, y1] : [x1, y1 - (t - w)], f = ([x, y]: Spot): Spot => (way > 0 ? [x, y] : [x0 + x1 - x, y]), [u, v] = [f(a), f(b)]; out.push(p('line', `${id}${i}`, { x: neat(u[0]), y: neat(u[1]), x2: neat(v[0]), y2: neat(v[1]), thin: true, tone: 'hot', ...more })) } return out }
const rect = (id: string, x0: number, y0: number, x1: number, y1: number, more: More = {}): Part => pen(id, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], { thick: true, ...more })
const centre = (id: string, x: number, y: number, x2: number, y2: number, more: More = {}): Part => p('line', id, { x: neat(x), y: neat(y), x2: neat(x2), y2: neat(y2), tone: 'muted', dash: true, thin: true, ...more })
/** 普通平键（GB/T 1095）：轴径到多少，键宽、键高、轴上的槽深、孔上的槽深。 */
const KEYS = [[8, 2, 2, 1.2, 1], [10, 3, 3, 1.8, 1.4], [12, 4, 4, 2.5, 1.8], [17, 5, 5, 3, 2.3], [22, 6, 6, 3.5, 2.8], [30, 8, 7, 4, 3.3], [38, 10, 8, 5, 3.3], [44, 12, 8, 5, 3.3], [50, 14, 9, 5.5, 3.8], [58, 16, 10, 6, 4.3], [65, 18, 11, 7, 4.4], [75, 20, 12, 7.5, 4.9], [85, 22, 14, 9, 5.4], [95, 25, 14, 9, 5.4], [110, 28, 16, 10, 6.4]] as const
export const keyFor = (d: number): readonly [number, number, number, number] => { const [, b, h, t, u] = KEYS.find(([most]) => d <= most) ?? KEYS.at(-1)!; return [b, h, t, u] }
/** 滚动轴承代号后两位管内径。 */
export const boreOf = (code: string): number => { const k = Number(code.slice(-2)); return [10, 12, 15, 17][k] ?? k * 5 }
const LINES = [['一般位置直线', 'general line'], ['正平线', 'line parallel to the front plane'], ['水平线', 'level line'], ['侧平线', 'line parallel to the side plane'], ['铅垂线', 'upright line'], ['正垂线', 'line square to the front plane'], ['侧垂线', 'line square to the side plane']] as const
/** 空间直线属于哪一种 */
export const lineKind = (a: readonly number[], b: readonly number[]): number => { const [x, y, h] = [0, 1, 2].map((i) => Math.abs(a[i]! - b[i]!) < 1e-9); return x && y ? 4 : x && h ? 5 : y && h ? 6 : y ? 1 : h ? 2 : x ? 3 : 0 }
const RULES: Readonly<Record<string, readonly [string, string, string, string]>> = { enlarged: ['局部放大图：小地方单独画大', 'a small spot, drawn larger', '比例写自己的，和主图无关', 'it has its own scale'], broken: ['断裂画法：太长就画短', 'a long part is drawn short', '尺寸还写原来的长度', 'the true length is still written'], rib: ['肋板纵着剖：不打剖面线', 'a rib cut lengthways: no hatching', '用粗线和旁边隔开', 'a thick line parts it from the rest'], 'same holes': ['一排一样的孔：只画一个', 'equal holes: draw only one', '别的只画中心线，写上个数', 'the others: centre lines and a count'] }
const WELDS: Readonly<Record<string, readonly [string, string, string, string]>> = { fillet: ['角焊缝', 'fillet weld', '两块板搭成直角，填在角上', 'two plates at a right angle'], 'V butt': ['V 形焊缝', 'V weld', '板厚，先开出 V 形坡口', 'thick plates, cut to a V first'], 'square butt': ['I 形焊缝', 'square weld', '薄板对齐，直接焊', 'thin plates, edge to edge'] }

export const SHEET: readonly Material[] = [
  material<{ how: string; s: number; u: number; v: number }>({
    name: 'projection-kinds', title: ['投影法：光怎么照，影子多大', 'Kinds of projection'], course: 'engineering drawing',
    cue: /投影法|(?:中心|平行|斜|正)投影(?!面|变换|矩阵|算子)|投射(?:线|中心)|(?:central|parallel|oblique|orthographic|perspective) projection|projection method|projectors/i,
    shows: 'an object, its rays and its image on a plane: rays from one point make it larger, parallel rays keep the size, and rays square to the plane keep it in place as well',
    inputs: { how: { value: 'straight on', pick: ['from a point', 'slanting', 'straight on'] }, s: num(20, 0.1, 1e4, ['物体', 'object'], { step: 5, unit: 'mm' }), u: num(100, 1, 1e5, ['光源到物体', 'source to object'], { step: 10, unit: 'mm', opt: true, unsaid: 100, need: (v) => v.how === 'from a point' }), v: num(200, 1, 1e5, ['光源到投影面', 'source to plane'], { step: 10, unit: 'mm', opt: true, unsaid: 200, need: (v) => v.how === 'from a point' }) },
    check: ({ how, u, v }) => (how === 'from a point' && v <= u ? 'the plane must lie behind the object, so the second distance is the larger' : undefined),
    parts: ({ how, s, u, v }, z) => {
      const point = how === 'from a point', k = point ? v / u : 1, sx = -4, px = 2.8, ox = point ? sx + (px - sx) * Math.min(0.85, Math.max(0.2, u / v)) : -1.2, kk = point ? (px - sx) / (ox - sx) : 1, h = Math.min(1.5, 3.6 / kk), down = how === 'slanting' ? -1.3 : 0, ends = [h / 2, -h / 2]
      return [
        p('space', 'sheet', { x: [-4.5, 4.4], y: [-2.8, 2.7] }), p('line', 'pl', { x: px, y: -2.3, x2: px, y2: 2.3, tone: 'blue', thick: true }), p('text', 'pn', { x: neat(px + 0.15), y: 2.3, side: 'right', text: z('投影面', 'plane'), tone: 'blue' }), ...(point ? [p('dot', 'S', { x: sx, y: 0, tone: 'green' }), p('text', 'Sn', { x: sx, y: 0.45, text: z('光源', 'source'), tone: 'green' })] : []), ...ends.map((y, i) => p('line', `r${i}`, { x: point ? sx : neat(ox - 2.2), y: point ? 0 : neat(y - down * 2.2 / (px - ox)), x2: px, y2: neat(y * kk + down), tone: 'green' })), p('line', 'ob', { x: neat(ox), y: neat(ends[0]!), x2: neat(ox), y2: neat(ends[1]!), tone: 'ink', thick: true }), p('text', 'on', { x: neat(ox), y: neat(ends[1]! - 0.45), text: z('物体', 'object'), tone: 'ink' }), p('line', 'im', { x: px, y: neat(ends[0]! * kk + down), x2: px, y2: neat(ends[1]! * kk + down), tone: 'hot', thick: true }), ...(how === 'straight on' ? [pen('sq', [[px - 0.25, h / 2], [px - 0.25, h / 2 + 0.25], [px, h / 2 + 0.25]], { tone: 'muted' })] : []),
        p('read', 'im', { is: tidy(s * k), text: z('影子', 'image'), unit: 'mm', ask: true }), p('read', 'k', { is: point ? 0 : 1, text: z('物体挪近挪远，影子', 'moving the object'), options: z('会变大小|大小不变', 'changes the size|keeps the size').split('|') }), p('read', 'use', { is: point ? 0 : how === 'slanting' ? 1 : 2, text: z('用在', 'used for'), options: z('透视图、照相|斜二测立体图|三视图、零件图', 'perspective, photographs|oblique pictures|three views').split('|') }),
      ]
    },
  }),
  material<{ A: number[]; B: number[] }>({
    name: 'line-views', title: ['一条直线的三面投影，哪一面是真长', 'A line in three views'], course: 'engineering drawing',
    cue: /(?:直线|线段|平面|点、线、面)的(?:三面)?投影|(?:一般位置|投影面(?:平行|垂直))(?:直)?线|(?:正平|侧平|铅垂|正垂|侧垂)线|(?:真|实)长|直角三角形法|projections? of (?:a |the )?(?:line|plane)|true length|(?:frontal|profile) line/i,
    shows: 'the two ends of a line in front, top and side views joined by thin lines; the view where it shows its true length, or shrinks to a point, tells what kind of line it is',
    inputs: { A: { value: [50, 10, 10], most: 3, is: 'x, y, z of one end: x from the side plane, y from the front plane, z from the ground' }, B: { value: [10, 40, 35], most: 3, is: 'x, y, z of the other end' } }, end: 1,
    check: ({ A, B }) => (A.length !== 3 || B.length !== 3 ? 'needs three numbers for each end' : [...A, ...B].some((v) => v < 0 || v > 1e4) ? 'keep the coordinates between 0 and 10000' : A.every((v, i) => Math.abs(v - B[i]!) < 1e-9) ? 'the two ends are the same point' : undefined),
    parts: ({ A, B }, z) => {
      const R = Math.max(...A, ...B) * 1.25, u = (v: number): number => neat(v / R * 3.6), view = { a: [A, B].map(([x, , h]): Spot => [-u(x!), u(h!)]), b: [A, B].map(([x, y]): Spot => [-u(x!), -u(y!)]), c: [A, B].map(([, y, h]): Spot => [u(y!), u(h!)]) }, kind = lineKind(A, B), L = Math.hypot(...A.map((v, i) => v - B[i]!)), flat = { a: Math.hypot(A[0]! - B[0]!, A[2]! - B[2]!), b: Math.hypot(A[0]! - B[0]!, A[1]! - B[1]!), c: Math.hypot(A[1]! - B[1]!, A[2]! - B[2]!) }, mark = { a: '′', b: '', c: '″' }
      return [
        p('space', 'sheet', { x: [-4.2, 4.2], y: [-4.1, 4.1] }), p('line', 'X', { x: -4, y: 0, x2: 4, y2: 0, tone: 'muted' }), p('line', 'Z', { x: 0, y: -3.9, x2: 0, y2: 3.9, tone: 'muted' }), p('text', 'nV', { x: -3.6, y: 3.8, text: z('主视', 'front'), tone: 'muted' }), p('text', 'nH', { x: -3.6, y: -3.8, text: z('俯视', 'top'), tone: 'muted' }), p('text', 'nW', { x: 3.6, y: 3.8, text: z('左视', 'side'), tone: 'muted' }), ...(['a', 'b', 'c'] as const).flatMap((k) => { const [[x, y], [x2, y2]] = view[k] as [Spot, Spot], real = Math.abs(flat[k] - L) < 1e-6 * L, dot = flat[k] < 1e-9, way = x > x2 ? 1 : -1; return [...(dot ? [] : [p('line', `l${k}`, { x, y, x2, y2, thick: true, tone: real ? 'hot' : 'blue' })]), p('dot', `p${k}`, { x, y, tone: 'ink' }), ...(dot ? [] : [p('dot', `q${k}`, { x: x2, y: y2, tone: 'ink' })]), p('text', `s${k}`, { x: neat(x + way * 0.28), y: neat(y + 0.28), text: dot ? `a${mark[k]}(b${mark[k]})` : `a${mark[k]}`, tone: 'ink' }), ...(dot ? [] : [p('text', `t${k}`, { x: neat(x2 - way * 0.28), y: neat(y2 + 0.28), text: `b${mark[k]}`, tone: 'ink' })])] }),
        ...[0, 1].flatMap((i) => [centre(`v${i}`, view.a[i]![0], view.a[i]![1], view.b[i]![0], view.b[i]![1], { show: 1 }), centre(`h${i}`, view.a[i]![0], view.a[i]![1], view.c[i]![0], view.c[i]![1], { show: 1 })]), p('read', 'kind', { is: kind, text: z('这是', 'it is a'), options: LINES.map(([cn, en]) => z(cn, en)), ask: true }), p('read', 'L', { is: tidy(L), text: z('真长', 'true length') }), p('read', 'see', { is: kind === 0 ? 0 : kind > 3 ? 2 : 1, text: z('看得出真长的', 'true length shows'), options: z('一面也没有|有一面（橙）|有两面（橙），另一面是点', 'in no view|in one view (orange)|in two (orange), a point in the third').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ how: string }>({
    name: 'section-ways', title: ['阶梯剖和旋转剖：一刀切不到，就拐弯切', 'Stepped and turned sections'], course: 'engineering drawing',
    cue: /(?:阶梯|旋转|全|半|局部|复合)剖(?!面线)|剖(?:视图|切面|切位置|切符号)|几个(?:平行|相交)的剖切|(?:stepped|offset|aligned|revolved|full|half) section|section(?:al)? view|cutting plane/i,
    shows: 'a plate with holes, the line along which it is cut, and the section it gives: one straight cut misses a hole, a stepped one catches both, a turned one swings a slanted hole into line',
    inputs: { how: { value: 'stepped', pick: ['one cut', 'stepped', 'turned'] } }, end: 2,
    parts: ({ how }, z) => {
      const turned = how === 'turned', both = how !== 'one cut', [cx, sx] = [Math.cos(-40 * Math.PI / 180), Math.sin(-40 * Math.PI / 180)], more = { show: 2 }
      const body = turned ? [p('circle', 'd', { x: -2, y: 0.2, r: 1.7, thick: true, tone: 'ink' }), p('circle', 'd0', { x: -2, y: 0.2, r: 0.4, thick: true, tone: 'ink' }), p('circle', 'd1', { x: -2, y: 1.35, r: 0.24, thick: true, tone: 'ink' }), p('circle', 'd2', { x: neat(-2 + 1.15 * cx), y: neat(0.2 + 1.15 * sx), r: 0.24, thick: true, tone: 'ink' }), pen('cut', [[-2, 2.2], [-2, 0.2], [-2 + 2.05 * cx, 0.2 + 2.05 * sx]], { tone: 'green', dash: true, thick: true, show: 1 })] : [rect('pl', -3.6, -1.7, 3.6, 0.5), p('circle', 'h1', { x: -2, y: 0, r: 0.3, thick: true, tone: 'ink' }), p('circle', 'h1b', { x: -2, y: 0, r: 0.46, tone: 'ink' }), p('circle', 'h2', { x: 1.7, y: -1.15, r: 0.34, thick: true, tone: 'ink' }), pen('cut', both ? [[-4.1, 0], [0, 0], [0, -1.15], [4.1, -1.15]] : [[-4.1, 0], [4.1, 0]], { tone: 'green', dash: true, thick: true, show: 1 })]
      const slab = (id: string, x0: number, x1: number): Part[] => [rect(id, x0, 1.3, x1, 2.3, more), ...shade(`${id}_`, x0, 1.3, x1, 2.3, more)]
      const cut = turned ? [[-1.5, -1.19], [-0.71, -0.2], [0.6, 1.11], [1.59, 1.9]].flatMap(([a, b], i) => [rect(`s${i}`, 1.9, a!, 2.9, b!, more), ...shade(`q${i}_`, 1.9, a!, 2.9, b!, more)]) : [pen('s0', [[-3.6, 1.3], [-2.3, 1.3], [-2.3, 1.85], [-2.46, 1.85], [-2.46, 2.3], [-3.6, 2.3], [-3.6, 1.3]], { thick: true, ...more }), ...shade('q0_', -3.6, 1.3, -2.46, 2.3, more), ...(both ? [...slab('s1', -1.54, 1.36), ...slab('s2', 2.04, 3.6), ...[1.3, 2.3].map((y, i) => p('line', `f${i}`, { x: 1.36, y, x2: 2.04, y2: y, tone: 'ink', ...more }))] : slab('s1', -1.54, 3.6)), pen('s1b', [[-1.54, 1.85], [-1.7, 1.85], [-1.7, 1.3], [-1.54, 1.3]], { thick: true, ...more }), p('line', 'f2', { x: -2.46, y: 2.3, x2: -1.54, y2: 2.3, tone: 'ink', ...more }), p('line', 'f3', { x: -2.3, y: 1.3, x2: -1.7, y2: 1.3, tone: 'ink', ...more })]
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3, 2.7] }), ...body, ...cut, ...(turned ? [centre('ax', 1.6, 0.2, 3.2, 0.2, more), p('text', 'tw', { x: 3.1, y: -0.95, side: 'right', text: z('转正了', 'swung'), tone: 'green', ...more })] : []),
        line(0, 0, -2.5, turned ? z('两个小孔不在一条直线上', 'the two small holes are not in line') : z('两个孔，一前一后', 'two holes, one behind the other')), line(1, 0, -2.5, turned ? z('沿中心拐个弯切', 'bend the cut at the centre') : both ? z('切到一半拐个直角，再接着切', 'halfway, step across and go on') : z('直着切一刀', 'one straight cut')), line(2, 0, -2.5, turned ? z('斜着的那半转到竖直再画', 'the slanted half is swung upright') : both ? z('两个孔都剖到了，拐弯处不画线', 'both shown; no line at the step') : z('右边那个孔没剖到', 'the right hole is missed'), true), p('read', 'n', { is: turned ? 3 : both ? 2 : 1, text: z('剖到几个孔', 'holes shown'), show: 2, ask: true }), ...(both ? [p('read', 'bend', { is: 1, text: z('拐弯的地方画线吗', 'a line at the bend'), options: z('画|不画', 'yes|no').split('|'), show: 2 })] : []),
      ]
    },
  }),
  material<{ rule: string }>({
    name: 'drawing-rules', title: ['几条规定画法：省事，但别人看得懂', 'Agreed short cuts in drawing'], course: 'engineering drawing',
    cue: /局部放大(?:图)?|(?:规定|简化)画法|断裂画法|肋板|(?:均布|相同)(?:的)?孔|enlarged (?:detail|view)|detail view|conventional (?:representation|break)|simplified (?:drawing|representation)|\brib\b.{0,20}(?:section|hatch)/i,
    shows: 'one of the agreed short cuts drawn out: a spot shown larger beside, a long bar cut short, a rib left without hatching, or equal holes drawn once with a count',
    inputs: { rule: { value: 'enlarged', pick: Object.keys(RULES) } },
    parts: ({ rule }, z) => {
      const own = RULES[rule]!, set: Readonly<Record<string, () => Part[]>> = {
        enlarged: () => [pen('sh', [[-4, 0.9], [-1.9, 0.9], [-1.9, 0.72], [-1.7, 0.72], [-1.7, 1.2], [0, 1.2], [0, -0.6], [-1.7, -0.6], [-1.7, -0.12], [-1.9, -0.12], [-1.9, -0.3], [-4, -0.3], [-4, 0.9]], { thick: true }), centre('ax', -4.2, 0.3, 0.3, 0.3), p('circle', 'c', { x: -1.8, y: 0.85, r: 0.42, tone: 'hot' }), p('text', 'I', { x: -2.4, y: 1.45, text: 'I', tone: 'hot' }), pen('big', [[1, 0.6], [2, 0.6], [2, 0.05], [2.15, -0.1], [2.55, -0.1], [2.7, 0.05], [2.7, 1.5], [3.9, 1.5]], { thick: true, tone: 'ink' }), curvy('w', [[1, 0.6], [1.15, -0.2], [0.95, -0.9]], { tone: 'muted' }), curvy('w2', [[3.9, 1.5], [3.75, 0.4], [3.95, -0.9]], { tone: 'muted' }), ...shade('hh', 1.15, -0.9, 3.8, -0.12), p('text', 'sc', { x: 2.5, y: 2.1, text: 'I   5:1', tone: 'hot' })],
        broken: () => [pen('a1', [[-0.35, 0.9], [-4, 0.9], [-4, 0], [-0.35, 0]], { thick: true }), pen('a2', [[0.35, 0.9], [4, 0.9], [4, 0], [0.35, 0]], { thick: true }), ...[-0.35, 0.35].map((x, i) => curvy(`w${i}`, [[x, 0.9], [x + 0.16, 0.65], [x - 0.12, 0.3], [x, 0]], { tone: 'hot' })), centre('ax', -4.2, 0.45, 4.2, 0.45), p('dim', 'L', { x: -4, y: -0.55, x2: 4, y2: -0.55, text: '2000', tone: 'blue' })],
        rib: () => [pen('o', [[-2.6, -0.9], [2.6, -0.9], [2.6, -0.4], [-1.7, -0.4], [-1.7, 1.7], [-2.6, 1.7], [-2.6, -0.9]], { thick: true }), pen('r', [[-1.7, 1.3], [1.9, -0.4]], { thick: true }), ...shade('h1', -2.6, -0.4, -1.7, 1.7), ...shade('h2', -2.6, -0.9, 2.6, -0.4), p('text', 'rn', { x: 0.1, y: 1.05, side: 'right', text: z('肋板：空着', 'rib: left blank'), tone: 'hot' }), p('arrow', 'ra', { x: 0.3, y: 0.85, x2: -0.9, y2: 0.2, tone: 'hot' })],
        'same holes': () => [rect('pl', -4, -0.5, 4, 1.3), p('circle', 'h', { x: -3.3, y: 0.4, r: 0.3, thick: true, tone: 'ink' }), ...range(7).flatMap((i) => { const x = -3.3 + i * 1.1; return [centre(`cv${i}`, x, 0, x, 0.8), centre(`ch${i}`, x - 0.4, 0.4, x + 0.4, 0.4)] }), pen('ld', [[-3.1, 0.62], [-2.5, 1.85], [-1.2, 1.85]], { tone: 'blue' }), p('text', 'n', { x: -1.85, y: 2.15, text: '7 × φ6', tone: 'blue' })],
      }
      return [p('space', 'sheet', { x: [-4.5, 4.5], y: [-2.9, 2.6] }), ...set[rule]!(), p('text', 't1', { x: 0, y: -1.65, text: z(own[0], own[1]), tone: 'ink' }), p('text', 't2', { x: 0, y: -2.4, text: z(own[2], own[3]), tone: 'hot' }), p('read', 'real', { is: 0, text: z('尺寸数字写', 'the sizes written are'), options: z('真实的大小', 'the true ones').split('|'), ask: true })]
    },
  }),
  material<{ part: string }>({
    name: 'take-apart', title: ['装配图里拆出一个零件', 'One part out of an assembly drawing'], course: 'engineering drawing',
    cue: /装配图|拆画(?:零件)?|由装配|螺栓连接(?:的)?画法|assembly drawing|(?:part|component) from (?:an )?assembly|bolted (?:joint|connection) drawing/i,
    shows: 'a cover bolted on a base in section: neighbours are hatched opposite ways and the bolt is left plain, so each part can be traced, then drawn by itself with the edges that were hidden',
    inputs: { part: { value: 'cover', pick: ['cover', 'base', 'bolt'] } }, end: 2,
    parts: ({ part }, z) => {
      type Put = (x: number, id: string, more: More, t: string) => Part[]
      const names: Readonly<Record<string, string>> = { cover: z('盖子', 'cover'), base: z('底座', 'base'), bolt: z('螺栓', 'bolt') }, tone = (k: string): string => (k === part ? 'hot' : 'muted')
      const cover: Put = (x, id, more, t) => [-1, 1].flatMap((s) => { const [a, b] = s < 0 ? [x - 1.6, x - 0.25] : [x + 0.25, x + 1.6]; return [rect(`${id}a${s}`, a, 0.3, b, 1.05, { tone: t, ...more }), ...shade(`${id}c${s}_`, a, 0.3, b, 1.05, { tone: t, ...more })] })
      const base: Put = (x, id, more, t) => [pen(`${id}a`, [[x - 0.19, 0.3], [x - 1.6, 0.3], [x - 1.6, -1.3], [x + 1.6, -1.3], [x + 1.6, 0.3], [x + 0.19, 0.3]], { thick: true, tone: t, ...more }), pen(`${id}h`, [[x - 0.19, 0.3], [x - 0.19, -0.75], [x, -0.9], [x + 0.19, -0.75], [x + 0.19, 0.3]], { thick: true, tone: t, ...more }), ...shade(`${id}c`, x - 1.6, -1.3, x - 0.19, 0.3, { tone: t, ...more }, -1), ...shade(`${id}d`, x + 0.19, -1.3, x + 1.6, 0.3, { tone: t, ...more }, -1)]
      const bolt: Put = (x, id, more, t) => [rect(`${id}a`, x - 0.48, 1.05, x + 0.48, 1.42, { tone: t, ...more }), rect(`${id}b`, x - 0.17, -0.6, x + 0.17, 1.05, { tone: t, ...more }), ...[-0.1, 0.1].map((d, i) => p('line', `${id}t${i}`, { x: neat(x + d), y: -0.6, x2: neat(x + d), y2: 0.15, tone: t, thin: true, ...more }))]
      const put: Readonly<Record<string, Put>> = { base, cover, bolt }, edges = part === 'cover' ? [1.05, 0.3] : part === 'base' ? [0.3] : [], half = part === 'cover' ? 0.25 : 0.19
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-2.5, 2.4] }), ...Object.keys(put).flatMap((k) => [...put[k]!(-2.4, `m${k}`, { hide: 1 }, 'ink'), ...put[k]!(-2.4, `n${k}`, { show: 1 }, tone(k))]), ...put[part]!(2.4, 'out', { show: 2 }, 'ink'), ...edges.map((y, i) => p('line', `e${i}`, { x: neat(2.4 - half), y, x2: neat(2.4 + half), y2: y, tone: 'green', thick: true, show: 2 })), p('arrow', 'go', { x: -0.55, y: 0, x2: 0.55, y2: 0, tone: 'hot', show: 2 }), p('text', 'nm', { x: 2.4, y: 1.95, text: names[part]!, tone: 'hot', show: 2 }),
        line(0, 0, -2.05, z('剖面线方向不同，就是不同的零件', 'hatched differently: different parts')), line(1, 0, -2.05, part === 'bolt' ? z('不打剖面线的那个：螺栓', 'the one left plain: the bolt') : z(`顺着同一种剖面线找：${names[part]}`, `follow one hatching: the ${part}`)), line(2, 0, -2.05, part === 'bolt' ? z('实心的螺栓不打剖面线', 'a solid bolt is never hatched') : z('被挡住的边（绿）要补上', 'add the edges that were hidden (green)'), true), p('read', 'h', { is: part === 'bolt' ? 1 : 0, text: z('它打剖面线吗', 'is it hatched'), options: z('打|不打', 'yes|no').split('|'), show: 1, ask: true }), p('read', 'nb', { is: 1, text: z('挨着的两个零件', 'two neighbours'), options: z('同一方向|方向相反', 'hatched alike|hatched opposite ways').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ wide: number; deep: number; high: number }>({
    name: 'house-views', title: ['房子的平面图、立面图、剖面图', 'Plan, elevation and section of a house'], course: 'engineering drawing',
    cue: /建筑(?:的)?(?:平|立|剖|施工)|(?:立面图)|(?:房屋|房子|住宅|楼层).{0,6}(?:平面|立面|剖面)|户型图|建筑平、立|floor plan|elevation drawing|architectural (?:drawing|section|plan)|building (?:plan|section|elevation)/i,
    shows: 'one small house three ways: seen from the front, cut level at window height and seen from above, and cut upright from front to back',
    inputs: { wide: num(6, 2, 60, ['面宽', 'width'], { step: 0.3, unit: 'm' }), deep: num(4.5, 2, 60, ['进深', 'depth'], { step: 0.3, unit: 'm' }), high: num(3, 2, 30, ['层高', 'storey height'], { step: 0.1, unit: 'm' }) }, end: 2,
    parts: ({ wide, deep, high }, z) => {
      const k = Math.min(4 / wide, 3.2 / deep, 2 / high), [W, D, H] = [wide * k, deep * k, high * k], t = Math.min(0.24, W * 0.08), x0 = -4.1, y0 = 0.5, py = y0 - 1.1, rx = x0 + Math.max(W, 3) + 1.1, roof = Math.min(0.9, W * 0.2), door = W * 0.17
      return [
        p('space', 'sheet', { x: [-4.5, neat(Math.max(4.4, rx + D + 0.9))], y: [neat(py - D - 0.9), neat(y0 + H + roof + 0.4)] }), rect('el', x0, y0, x0 + W, y0 + H), pen('rf', [[x0 - 0.15, y0 + H], [x0 + W / 2, y0 + H + roof], [x0 + W + 0.15, y0 + H], [x0 - 0.15, y0 + H]], { thick: true }), rect('dr', x0 + W * 0.15, y0, x0 + W * 0.32, y0 + H * 0.7, { tone: 'green' }), rect('wi', x0 + W * 0.55, y0 + H * 0.35, x0 + W * 0.85, y0 + H * 0.75, { tone: 'blue' }), p('text', 'n1', { x: neat(x0 + W / 2), y: neat(y0 - 0.4), text: z('立面图：正着看', 'elevation'), tone: 'ink' }),
        rect('po', x0, py - D, x0 + W, py, { show: 1 }), rect('pi', x0 + t, py - D + t, x0 + W - t, py - t, { show: 1 }), p('box', 'pd', { x: neat(x0 + W * 0.15 + door / 2), y: neat(py - D + t / 2), w: neat(door), h: neat(t), square: true, fill: true, tone: 'green', show: 1 }), pen('pq', sweep(x0 + W * 0.15, py - D + t, door, door, 0, 90), { tone: 'green', show: 1 }), p('line', 'pl', { x: neat(x0 + W * 0.15), y: neat(py - D + t), x2: neat(x0 + W * 0.15), y2: neat(py - D + t + door), tone: 'green', thick: true, show: 1 }), p('box', 'pw', { x: neat(x0 + W * 0.7), y: neat(py - D + t / 2), w: neat(W * 0.3), h: neat(t), square: true, fill: true, tone: 'blue', show: 1 }), p('text', 'n2', { x: neat(x0 + W / 2), y: neat(py - D - 0.45), text: z('平面图：齐窗切，往下看', 'plan: cut at window height'), tone: 'ink', show: 1 }),
        rect('so', rx, y0, rx + D, y0 + H, { show: 2 }), rect('si', rx + t, y0 + t, rx + D - t, y0 + H - t, { show: 2 }), pen('sr', [[rx, y0 + H + roof], [rx + D, y0 + H + roof], [rx + D, y0 + H]], { thick: true, show: 2 }), p('line', 'sl', { x: neat(rx), y: neat(y0 + H), x2: neat(rx), y2: neat(y0 + H + roof), thick: true, tone: 'ink', show: 2 }), p('box', 'sw', { x: neat(rx + t / 2), y: neat(y0 + H * 0.55), w: neat(t), h: neat(H * 0.4), square: true, fill: true, tone: 'blue', show: 2 }), p('text', 'n3', { x: neat(rx + D / 2), y: neat(y0 - 0.4), text: z('剖面图：竖着切', 'section'), tone: 'ink', show: 2 }), p('dim', 'dh', { x: neat(rx + D + 0.25), y: y0, x2: neat(rx + D + 0.25), y2: neat(y0 + H), text: said(high), tone: 'hot', show: 2 }), p('read', 'A', { is: tidy(wide * deep), text: z('占地（外墙算起）', 'area, outside walls'), unit: 'm²', show: 1, ask: true }), p('read', 'who', { is: 1, text: z('层高看哪张', 'storey height is in the'), options: z('平面图|剖面图', 'plan|section').split('|'), show: 2 }),
      ]
    },
  }),
  material<{ d: number; T: number; l: number }>({
    name: 'key-slot', title: ['键和键槽：轴怎么带着轮子一起转', 'A key in a shaft'], course: 'engineering drawing',
    cue: /(?:平|半圆|花)键(?!盘|入)|键(?:槽|连接|与销|和销)|(?:圆柱|圆锥|开口|定位)销|销连接|(?:parallel|flat|woodruff) key|keyway|key ?seat|spline shaft|(?:dowel|taper|cotter) pin/i,
    shows: 'the end of a shaft in its wheel with the key standing half in each: its width and height follow from the shaft, and the turning force squeezes its sides and shears it across',
    inputs: { d: num(40, 6, 110, ['轴径', 'shaft'], { step: 1, unit: 'mm' }), T: num(200, 0.1, 1e5, ['扭矩', 'torque'], { step: 10, unit: 'N·m' }), l: num(50, 2, 500, ['键的工作长度', 'working length of the key'], { step: 5, unit: 'mm' }) },
    parts: ({ d, T, l }, z) => {
      const [b, h, t, u] = keyFor(d), R = 1.55, k = R / (d / 2), bw = b * k, bottom = R - t * k, top = bottom + h * k, F = 2 * T * 1000 / d, x = -1.7
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.7, 2.9] }), p('circle', 'hub', { x, y: 0, r: 2.45, tone: 'blue', thick: true }), p('circle', 'sh', { x, y: 0, r: R, fill: true, tone: 'muted', thick: true }), p('box', 'kw', { x, y: neat((bottom + R + u * k) / 2), w: neat(bw), h: neat(R + u * k - bottom), square: true, tone: 'ink' }), p('box', 'key', { x, y: neat((bottom + top) / 2), w: neat(bw), h: neat(h * k), square: true, fill: true, thick: true, tone: 'hot' }), centre('c1', x - 2.7, 0, x + 2.7, 0), centre('c2', x, -2.6, x, 2.8), p('text', 'n1', { x, y: -0.75, text: z('轴', 'shaft'), tone: 'ink' }), p('text', 'n2', { x, y: -2, text: z('轮子', 'wheel'), tone: 'blue' }), p('line', 'ld', { x: neat(x + bw / 2), y: neat(top - 0.1), x2: 1.15, y2: 1.9, tone: 'hot', thin: true }), p('text', 'n3', { x: 1.25, y: 1.9, side: 'right', text: z(`键 ${said(b)}×${said(h)}`, `key ${said(b)}×${said(h)}`), tone: 'hot' }), p('text', 'n4', { x: 1.25, y: 1.15, side: 'right', text: z(`轴上挖 ${said(t)}`, `shaft slot ${said(t)}`), tone: 'ink' }), p('text', 'n5', { x: 1.25, y: 0.4, side: 'right', text: z(`孔里挖 ${said(u)}`, `hub slot ${said(u)}`), tone: 'blue' }),
        p('read', 'F', { is: tidy(F / 1000), text: z('键上受的力', 'force on the key'), unit: 'kN' }), p('read', 'crush', { is: tidy(4 * T * 1000 / (d * h * l)), text: z('挤压 4T/dhl', 'crushing 4T/dhl'), unit: 'MPa', ask: true }), p('read', 'shear', { is: tidy(2 * T * 1000 / (d * b * l)), text: z('剪切 2T/dbl', 'shearing 2T/dbl'), unit: 'MPa' }),
      ]
    },
  }),
  material<{ m: number; z: number; B: number }>({
    name: 'gear-sheet', title: ['齿轮画在图纸上是什么样', 'A gear on a drawing'], course: 'engineering drawing',
    cue: /齿轮(?:的)?(?:规定|零件|视图)?(?:画法|图(?!像)|绘制)|(?:齿顶|齿根|分度)圆(?:用|画)|gear (?:drawing|representation)|(?:draw|drawing) (?:a |of a )?gear/i,
    shows: 'a gear in two views as the rules ask: tip circle thick, pitch circle chain-dotted, root circle thin, no teeth drawn one by one, and in section the teeth are left without hatching',
    inputs: { m: num(3, 0.1, 50, ['模数', 'module'], { step: 0.5, unit: 'mm' }), z: num(20, 8, 300, ['齿数', 'teeth'], { step: 1 }), B: num(25, 1, 1000, ['齿宽', 'face width'], { step: 5, unit: 'mm' }) },
    parts: ({ m, z: n, B }, z) => {
      const d = m * n, da = d + 2 * m, df = d - 2.5 * m, Ra = 2.05, k = Ra / (da / 2), [R, Rf] = [d / 2 * k, df / 2 * k], w = Math.min(1.6, Math.max(0.4, B * k)), x = -1.9, sx = 2.4, hole = Math.min(0.55, Rf * 0.45), [x0, x1] = [sx - w / 2, sx + w / 2]
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [-2.9, 2.5] }), p('circle', 'a', { x, y: 0, r: Ra, thick: true, tone: 'ink' }), p('circle', 'p', { x, y: 0, r: neat(R), dash: true, tone: 'hot' }), p('circle', 'f', { x, y: 0, r: neat(Rf), tone: 'blue' }), p('circle', 'h', { x, y: 0, r: neat(hole), thick: true, tone: 'ink' }), centre('c1', x - 2.3, 0, x + 2.3, 0), centre('c2', x, -2.3, x, 2.3), ...[1, -1].flatMap((s) => { const [y0, y1] = s > 0 ? [hole, Rf] : [-Rf, -hole]; return [rect(`s${s}`, x0, y0, x1, y1), ...shade(`q${s}_`, x0, y0, x1, y1, {}, 1, 0.26), rect(`t${s}`, x0, s > 0 ? Rf : -Ra, x1, s > 0 ? Ra : -Rf), centre(`pp${s}`, x0 - 0.25, s * R, x1 + 0.25, s * R, { tone: 'hot' })] }), ...[x0, x1].map((at, i) => p('line', `e${i}`, { x: neat(at), y: neat(-hole), x2: neat(at), y2: neat(hole), tone: 'ink' })), centre('c3', sx - 1.2, 0, sx + 1.2, 0), ...([[-3.1, z('黑粗：齿顶', 'black: tip'), 'ink'], [0, z('橙虚：分度', 'orange: pitch'), 'hot'], [3, z('蓝细：齿根', 'blue: root'), 'blue']] as const).map(([at, t, tone], i) => p('text', `k${i}`, { x: at, y: -2.6, text: t, tone })),
        p('read', 'd', { is: tidy(d), text: z('分度圆 mz', 'pitch mz'), unit: 'mm' }), p('read', 'da', { is: tidy(da), text: z('齿顶圆 m(z+2)', 'tip m(z+2)'), unit: 'mm', ask: true }), p('read', 'df', { is: tidy(df), text: z('齿根圆 m(z−2.5)', 'root m(z−2.5)'), unit: 'mm' }),
      ]
    },
  }),
  material<{ code: string }>({
    name: 'bearing-code', title: ['滚动轴承：代号和画法', 'Rolling bearings'], course: 'engineering drawing',
    cue: /(?:滚动|深沟球|圆锥滚子|推力球|角接触(?:球)?)轴承|轴承(?:代号|型号|画法|的类型)|(?:rolling|ball|roller|thrust) bearing|bearing (?:number|code|designation)|deep groove/i,
    shows: 'a bearing cut through its axis with rings and rolling bodies, chosen by its number; the first figure gives the kind, the last two the bore, and so which way it can take a push',
    inputs: { code: { value: '6206', is: 'the number on the bearing, such as 6206, 30206, 51206, 7206' } },
    check: ({ code }) => (/^(?:6\d{3}|7\d{3}|3\d{4}|5\d{4})$/.test(code) ? undefined : 'use a number such as 6206, 7206, 30206 or 51206'),
    parts: ({ code }, z) => {
      const kind = ['6', '7', '3', '5'].indexOf(code[0]!), names = z('深沟球轴承|角接触球轴承|圆锥滚子轴承|推力球轴承', 'deep groove ball|angular contact ball|tapered roller|thrust ball').split('|'), takes = z('主要径向，也能扛一点轴向|径向和一边的轴向|径向和一边的轴向，更重|只能扛轴向', 'mostly across, a little along|across, and along one way|heavier, and along one way|only along the shaft').split('|')
      const flip = (s: number, pts: readonly Spot[]): Spot[] => pts.map(([x, y]): Spot => [x, s * y]), slab = (id: string, s: number, x0: number, y0: number, x1: number, y1: number, way = 1): Part[] => { const [a, b] = s > 0 ? [y0, y1] : [-y1, -y0]; return [rect(id, x0, a, x1, b), ...shade(`${id}_`, x0, a, x1, b, {}, way, 0.24)] }
      const half = (s: number): Part[] => (kind === 3 ? [...slab(`w${s}`, s, -0.95, 0.75, -0.45, 1.95), ...slab(`v${s}`, s, 0.45, 0.75, 0.95, 1.95, -1), p('circle', `b${s}`, { x: 0, y: s * 1.35, r: 0.5, fill: true, thick: true, tone: 'blue' })]
        : kind === 2 ? [p('poly', `o${s}`, { points: flip(s, [[-0.7, 1.95], [0.55, 1.95], [0.55, 1.5], [-0.7, 1.78]]).map(([x, y]) => `${x},${neat(y)}`), fill: true, thick: true, tone: 'hot' }), p('poly', `i${s}`, { points: flip(s, [[-0.55, 0.75], [0.7, 0.75], [0.7, 0.98], [-0.55, 1.28]]).map(([x, y]) => `${x},${neat(y)}`), fill: true, thick: true, tone: 'hot' }), p('poly', `b${s}`, { points: flip(s, [[-0.42, 1.7], [0.48, 1.48], [0.42, 1.06], [-0.48, 1.28]]).map(([x, y]) => `${x},${neat(y)}`), fill: true, thick: true, tone: 'blue' })]
          : [...slab(`o${s}`, s, -0.7, 1.62, 0.7, 1.95), ...slab(`i${s}`, s, -0.7, 0.75, 0.7, 1.08), p('circle', `b${s}`, { x: 0, y: s * 1.35, r: 0.36, fill: true, thick: true, tone: 'blue' }), ...(kind === 1 ? [p('line', `k${s}`, { x: -0.55, y: s * 2.3, x2: 0.55, y2: s * 0.4, tone: 'green', dash: true })] : [])])
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.6, 2.6] }), ...half(1), ...half(-1), centre('ax', -2, 0, 2, 0), p('dim', 'bo', { x: -1.5, y: -0.75, x2: -1.5, y2: 0.75, text: `φ${boreOf(code)}`, tone: 'hot' }), ...(kind !== 3 ? [p('arrow', 'fr', { x: 2.2, y: 2.1, x2: 2.2, y2: 1.1, tone: 'green', thick: true }), p('text', 'fn', { x: 2.4, y: 1.7, side: 'right', text: z('径向', 'across'), tone: 'green' })] : []), p('arrow', 'fa', { x: 3.3, y: -0.55, x2: 2.1, y2: -0.55, tone: kind === 0 ? 'muted' : 'green', thick: true }), p('text', 'fm', { x: 2.7, y: -1, text: z('轴向', 'along'), tone: kind === 0 ? 'muted' : 'green' }), p('text', 'cd', { x: -3.2, y: 2, text: code, tone: 'hot' }),
        p('read', 'kind', { is: kind, text: z(`${code[0]} 打头`, `it starts with ${code[0]}`), options: names }), p('read', 'd', { is: boreOf(code), text: z('内径', 'bore'), unit: 'mm', ask: true }), p('read', 'load', { is: kind, text: z('能扛', 'it carries'), options: takes }),
      ]
    },
  }),
  material<{ d: number; D: number; t: number; n: number }>({
    name: 'spring-sheet', title: ['圆柱弹簧画在图纸上', 'A coil spring on a drawing'], course: 'engineering drawing',
    cue: /弹簧(?:的)?(?:规定)?(?:画法|图(?!像)|绘制|零件图|自由高度|支承圈|节距|中径)|螺旋(?:压缩)?弹簧|(?:coil|helical|compression) spring(?! constant)|spring (?:drawing|representation)|free length/i,
    shows: 'a coil spring in section with the middle turns left out, and its one-line sign beside: wire, middle diameter, pitch and free height are all marked',
    inputs: { d: num(5, 0.1, 100, ['簧丝', 'wire'], { step: 0.5, unit: 'mm' }), D: num(40, 1, 1000, ['中径', 'middle diameter'], { step: 1, unit: 'mm' }), t: num(11, 0.2, 500, ['节距', 'pitch'], { step: 0.5, unit: 'mm' }), n: num(7, 1, 60, ['有效圈数', 'working turns'], { step: 0.5 }) },
    check: ({ d, D, t }) => (t <= d ? 'the pitch must be larger than the wire, or the turns already touch' : D <= d * 1.5 ? 'the middle diameter must be well above the wire' : undefined),
    parts: ({ d, D, t, n }, z) => {
      const H = n * t + 2 * d, x = -1.9, k = Math.min(4 / H, 3 / (D + d)), R = Math.max(0.5, D * k / 2), top = Math.max(1, H * k / 2), few = t * k >= 0.55 ? Math.floor(n + 1e-9) : 0, step = few ? t * k : 0.62, r = few ? Math.max(0.05, d * k / 2) : Math.min(0.2, step * d / t / 2 + 0.03), rows = few ? range(few + 1).map((i) => top - r - i * step) : [top - r, top - r - step, -top + r + 1.5 * step, -top + r + 0.5 * step]
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [neat(-top - 1.1), neat(top + 0.5)] }), ...rows.filter((y) => y - step / 2 > -top - r).flatMap((y, i) => [p('circle', `l${i}`, { x: neat(x - R), y: neat(y), r: neat(r), fill: true, tone: 'hot' }), p('circle', `r${i}`, { x: neat(x + R), y: neat(y - step / 2), r: neat(r), fill: true, tone: 'hot' }), ...[1, -1].map((s) => p('line', `w${i}_${s}`, { x: neat(x - R), y: neat(y + s * r), x2: neat(x + R), y2: neat(y - step / 2 + s * r), tone: 'ink' }))]), ...[-1, 1].map((s) => centre(`c${s}`, x + s * R, -top - 0.15, x + s * R, top + 0.2)), centre('ax', x, -top - 0.2, x, top + 0.3), p('dim', 'H', { x: neat(x + R + 0.6), y: neat(-top), x2: neat(x + R + 0.6), y2: neat(top), text: said(tidy(H)), tone: 'blue' }), p('dim', 'D', { x: neat(x - R), y: neat(-top - 0.45), x2: neat(x + R), y2: neat(-top - 0.45), text: `φ${said(D)}`, tone: 'blue' }), pen('sg', range(9).map((i): Spot => [3.2 + (i % 2 ? 0.5 : -0.5), 1.3 - i * 0.33]), { thick: true }), p('text', 'sn', { x: 3.2, y: -1.8, text: z('示意画法', 'the sign'), tone: 'muted' }),
        p('read', 'H', { is: tidy(H), text: z('自由高度 nt + 2d', 'free height nt + 2d'), unit: 'mm', ask: true }), p('read', 'Do', { is: tidy(D + d), text: z('外径', 'outside'), unit: 'mm' }), p('read', 'L', { is: tidy((n + 2.5) * Math.hypot(Math.PI * D, t)), text: z('簧丝要多长', 'wire needed'), unit: 'mm' }),
      ]
    },
  }),
  atlas({
    name: 'part-drawing', title: ['一张零件图上有什么', 'What a part drawing holds'], course: 'engineering drawing',
    cue: /(?<!弹簧)零件图(?:的)?(?:内容|包括|组成|读)?|技术要求|标题栏|(?:part|detail|working) drawing|title block|machining drawing/i,
    shows: 'a whole drawing of one shaft: its view, its sizes, the demands on surface and accuracy, and the block in the corner that names it; each pointed at and explained',
    y: [-3.8, 2.9], first: 'sizes',
    places: {
      views: ['视图', 'view', [-1.3, 0.95], [-2.4, 2.45], 'left', '把形状说清楚，用得越少越好', 'the shape, in as few views as will do'],
      sizes: ['尺寸', 'sizes', [-1, -0.85], [-2.4, -1.75], 'left', '照着它能做出来，不多不少', 'enough to make it, and none twice'],
      demands: ['技术要求', 'demands', [1.3, 1.05], [1.2, 2.45], 'right', '表面多光、多准、要不要淬火', 'how smooth, how exact, how hard'],
      block: ['标题栏', 'title block', [2.2, -1.95], [0.4, -2.6], 'left', '叫什么、什么材料、比例多少', 'name, material and scale'],
    },
    draw: () => [rect('fr', -4.2, -2.2, 4.2, 2.1, { tone: 'muted' }), rect('bl', 1.6, -2.2, 4.2, -1.3), p('line', 'b1', { x: 1.6, y: -1.75, x2: 4.2, y2: -1.75, tone: 'ink' }), p('line', 'b2', { x: 2.9, y: -2.2, x2: 2.9, y2: -1.3, tone: 'ink' }), rect('s1', -2.9, -0.15, -1.6, 0.85), rect('s2', -1.6, -0.45, 0.8, 1.15), rect('s3', 0.8, -0.1, 2.9, 0.8), centre('ax', -3.2, 0.35, 3.2, 0.35), p('dim', 'L', { x: -2.9, y: -0.85, x2: 2.9, y2: -0.85, text: '120', tone: 'blue' }), pen('ra', [[1.1, 1.05], [1.25, 0.8], [1.55, 1.4], [2.9, 1.4]], { tone: 'green' }), p('text', 'rt', { x: 2.3, y: 1.15, text: 'Ra 1.6', tone: 'green' })],
  }),
  atlas({
    name: 'size-marks', title: ['尺寸怎么标：一个尺寸由哪几样组成', 'How a size is written'], course: 'engineering drawing',
    cue: /尺寸标注|标注尺寸|(?:标|注)(?:出)?尺寸|尺寸(?:线|界线|数字|基准|三要素)|定(?:形|位)尺寸|dimension(?:ing|s)? (?:a |the )?(?:drawing|line|rule|part)|extension line|dimensioning/i,
    shows: 'a plate with a hole and its sizes: the thin lines led out, the line with its two arrows, the number in millimetres, where things are measured from, and the size that places the hole',
    y: [-4, 2.9], first: 'base',
    places: {
      ext: ['尺寸界线', 'leader', [-2, -1.25], [-2.75, -2.2], 'left', '从轮廓引出来，离开一点点', 'led out from the edge'],
      line: ['尺寸线', 'line', [-0.9, -1.6], [-0.9, -2.45], 'right', '细线，两头箭头顶到界线', 'thin, arrows touch the leaders'],
      number: ['数字', 'number', [0.2, -1.5], [2.6, -2.2], 'right', '毫米不用写单位，写真实大小', 'the true size, no unit for mm'],
      base: ['基准', 'base', [-2, 0.9], [-2.75, 2], 'left', '都从这条边量，误差不会一路加', 'measure from here: errors do not add'],
      place: ['定位尺寸', 'place size', [-0.8, 1.75], [1.4, 2.45], 'right', '孔在哪儿，和孔多大是两回事', 'where the hole is, not how big'],
      shape: ['定形尺寸', 'shape size', [1.5, 0.75], [2.6, 1.5], 'right', 'φ 是直径，孔有多大', 'φ means diameter: how big it is'],
    },
    draw: () => [rect('pl', -2, -0.8, 2, 1.3), p('line', 'bs', { x: -2, y: -0.8, x2: -2, y2: 1.3, tone: 'hot', thick: true }), p('circle', 'h', { x: -0.3, y: 0.3, r: 0.45, thick: true, tone: 'ink' }), centre('cv', -0.3, -0.4, -0.3, 2), centre('ch', -0.95, 0.3, 0.4, 0.3), ...[-2, 2].map((x, i) => p('line', `e${i}`, { x, y: -0.9, x2: x, y2: -1.75, tone: 'blue', thin: true })), p('dim', 'L', { x: -2, y: -1.6, x2: 2, y2: -1.6, text: '80', tone: 'blue' }), p('line', 'e3', { x: -2, y: 1.4, x2: -2, y2: 1.95, tone: 'blue', thin: true }), p('dim', 'P', { x: -2, y: 1.75, x2: -0.3, y2: 1.75, text: '34', tone: 'blue' }), pen('ld', [[0.02, 0.62], [0.45, 0.75], [1.6, 0.75]], { tone: 'blue' }), p('text', 'dt', { x: 1.05, y: 0.45, text: 'φ18', tone: 'blue' })],
  }),
  material<{ D: number; up: number; low: number; got: number }>({
    name: 'size-limits', title: ['尺寸公差：做到多少算合格', 'The limits of a size'], course: 'engineering drawing',
    cue: /(?:尺寸|加工)公差|(?:极限|上|下)偏差|(?:最大|最小|上|下)极限尺寸|(?:工件|零件).{0,6}合格|公差等级|(?:size|dimensional) tolerance|limits? of size|(?:upper|lower) deviation|within tolerance/i,
    shows: 'the basic size as a line with the allowed band beside it, magnified, and the size measured on one piece as a dot: inside the band it passes',
    inputs: { D: num(50, 0.1, 5000, ['基本尺寸', 'basic size'], { step: 1, unit: 'mm' }), up: num(0.025, -5, 5, ['上偏差', 'upper deviation'], { step: 0.005, unit: 'mm' }), low: num(0, -5, 5, ['下偏差', 'lower deviation'], { step: 0.005, unit: 'mm' }), got: num(50.018, 0.01, 5010, ['量出来', 'measured'], { step: 0.001, unit: 'mm' }) },
    check: ({ up, low, D, got }) => (up <= low ? 'the upper deviation must be above the lower one' : Math.abs(got - D) > 40 * (Math.abs(up) + Math.abs(low)) ? 'the measured size is nowhere near the basic size' : undefined),
    parts: ({ D, up, low, got }, z) => {
      const e = got - D, all = [0, up, low, e], [hi, lo] = [Math.max(...all), Math.min(...all)], k = 3 / (hi - lo), Y = (v: number): number => neat((v - (hi + lo) / 2) * k), um = (v: number): string => `${v > 0 ? '+' : ''}${said(tidy(v))}`, ok = e <= up + 1e-9 && e >= low - 1e-9, side = Math.abs(up) > Math.abs(low) ? -0.35 : 0.35
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.3, 2.3] }), p('box', 'band', { x: -0.6, y: neat((Y(up) + Y(low)) / 2), w: 2.2, h: neat(Y(up) - Y(low)), square: true, fill: true, tone: 'green' }), p('line', 'zero', { x: -4.2, y: Y(0), x2: 4.2, y2: Y(0), tone: 'ink', thick: true }), p('text', 'z0', { x: -4.2, y: neat(Y(0) + side), side: 'right', text: z(`基本尺寸 ${said(D)}`, `basic ${said(D)}`), tone: 'ink' }), p('text', 'u', { x: 0.65, y: neat(Y(up) + (Math.abs(Y(up) - Y(0)) < 0.5 ? 0.3 : 0)), side: 'right', text: um(up), tone: 'green' }), p('text', 'l', { x: 0.65, y: neat(Y(low) - (Math.abs(Y(low) - Y(0)) < 0.5 ? 0.3 : 0)), side: 'right', text: um(low), tone: 'green' }), centre('ml', -1.7, Y(e), 2.5, Y(e), { tone: 'hot' }), p('dot', 'me', { x: 2.5, y: Y(e), tone: 'hot' }), p('text', 'mn', { x: 2.7, y: Y(e), side: 'right', text: said(got), tone: 'hot' }),
        p('read', 'max', { is: 0, text: z('最大', 'largest'), options: [`${neat(D + up)} mm`] }), p('read', 'min', { is: 0, text: z('最小', 'smallest'), options: [`${neat(D + low)} mm`] }), p('read', 'T', { is: tidy(up - low), text: z('公差', 'tolerance'), unit: 'mm' }), p('read', 'ok', { is: ok ? 0 : e > up ? 1 : 2, text: z('这一件', 'this piece'), options: z('合格|大了|小了', 'passes|is too large|is too small').split('|'), ask: true }),
      ]
    },
  }),
  material<{ heights: number[] }>({
    name: 'rough-profile', title: ['表面粗糙度：Ra 是怎么量出来的', 'Surface roughness'], course: 'engineering drawing',
    cue: /表面(?:结构|粗糙)|粗糙度(?=.{0,8}(?:Ra|符号|代号|标注|μm|微米))|(?<![A-Za-z])R[az]\s*(?:值|\d|=|是|表示)|surface (?:finish|texture|roughness)|\bRa\b (?:value|\d)/i,
    shows: 'the outline of a surface magnified: a middle line with as much above as below, and the average distance from it, which is Ra; the deepest valley to the highest peak is Rz',
    inputs: { heights: { value: [2, 5, 1, -3, -5, -1, 4, 3, -2, -4], most: 20, is: 'heights along the surface in µm, equal steps apart' } }, end: 1,
    check: ({ heights }) => (heights.length < 3 ? 'needs at least three heights' : Math.max(...heights) - Math.min(...heights) < 1e-9 ? 'a perfectly flat line has no roughness: give different heights' : undefined),
    parts: ({ heights }, z) => {
      const n = heights.length, mid = heights.reduce((a, b) => a + b, 0) / n, e = heights.map((v) => v - mid), Ra = e.reduce((a, b) => a + Math.abs(b), 0) / n, hi = Math.max(...e), lo = Math.min(...e), m = Math.max(hi, -lo), X = (i: number): number => neat(0.4 + i * 8 / (n - 1)), top = smooth(e.map((v, i): Spot => [X(i), v]))
      return [
        p('axes', 'plane', { x: [0, 9], y: [neat(-m * 1.45), neat(m * 1.75)], yLabel: 'µm', bare: true }), p('poly', 'sol', { points: [...top, [X(n - 1), -m * 1.35], [X(0), -m * 1.35]].map(([x, y]) => `${neat(x!)},${neat(y!)}`), fill: true, tone: 'muted' }), pen('pr', top, { thick: true }), p('line', 'mid', { x: 0, y: 0, x2: 8.9, y2: 0, tone: 'blue', dash: true }), ...e.map((v, i) => p('line', `h${i}`, { x: X(i), y: 0, x2: X(i), y2: neat(v), tone: 'hot', show: 1 })), ...[1, -1].map((s) => p('line', `ra${s}`, { x: 0.2, y: neat(s * Ra), x2: 8.6, y2: neat(s * Ra), tone: 'hot', dash: true, show: 1 })), p('text', 'rt', { x: 8.75, y: neat(Ra + m * 0.16), text: 'Ra', tone: 'hot', show: 1 }),
        line(0, 4.6, neat(m * 1.55), z('中线：上面和下面一样多', 'middle line: as much above as below')), line(1, 4.6, neat(m * 1.55), z('离中线平均多远，就是 Ra', 'the mean distance from it is Ra'), true), p('read', 'Ra', { is: tidy(Ra, 3), text: 'Ra', unit: 'µm', show: 1, ask: true }), p('read', 'Rz', { is: tidy(hi - lo, 3), text: z('Rz（最高到最低）', 'Rz, highest to lowest'), unit: 'µm', show: 1 }), p('read', 'by', { is: Ra > 6.3 ? 0 : Ra > 1.6 ? 1 : Ra > 0.2 ? 2 : 3, text: z('大概是', 'about what'), options: z('粗车、粗铣|精车、精铣|磨出来的|研磨、抛光', 'rough turning gives|fine turning gives|grinding gives|lapping gives').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ weld: string; K: number }>({
    name: 'weld-marks', title: ['焊缝符号：图上一个小记号，焊出来什么样', 'Weld symbols'], course: 'engineering drawing',
    cue: /焊缝(?:符号|代号|画法|标注|尺寸)?|焊接(?:符号|图|接头)|角焊|坡口|weld(?:ing)? symbol|fillet weld|butt weld|(?:groove|V) weld|weld joint/i,
    shows: 'the joint cut through with its weld on the left, and on the right the sign that asks for it: an arrow to the joint, a line, the little shape of the weld and its size in front',
    inputs: { weld: { value: 'fillet', pick: Object.keys(WELDS) }, K: num(6, 1, 60, ['焊缝尺寸', 'size'], { step: 1, unit: 'mm' }) },
    parts: ({ weld, K }, z) => {
      const own = WELDS[weld]!, f = weld === 'fillet', v = weld === 'V butt', tip: Spot = f ? [-2.05, -0.2] : [-2.4, 0.5], fill = (pts: readonly Spot[]): Part => p('poly', 'w', { points: pts.map(([x, y]) => `${x},${y}`), fill: true, thick: true, tone: 'green' })
      const joint = f ? [rect('a', -4.1, -1.1, -0.6, -0.5), ...shade('ha', -4.1, -1.1, -0.6, -0.5), rect('b', -2.9, -0.5, -2.35, 1.8), ...shade('hb', -2.9, -0.5, -2.35, 1.8, {}, -1), fill([[-2.35, -0.5], [-1.7, -0.5], [-2.35, 0.15]])] : v ? [pen('a', [[-4.1, -0.5], [-2.5, -0.5], [-2.85, 0.5], [-4.1, 0.5], [-4.1, -0.5]], { thick: true }), pen('b', [[-0.7, -0.5], [-2.3, -0.5], [-1.95, 0.5], [-0.7, 0.5], [-0.7, -0.5]], { thick: true }), ...shade('ha', -4.1, -0.5, -2.85, 0.5), ...shade('hb', -1.95, -0.5, -0.7, 0.5, {}, -1), fill([[-2.5, -0.5], [-2.3, -0.5], [-1.95, 0.5], [-2.4, 0.62], [-2.85, 0.5]])] : [rect('a', -4.1, -0.15, -2.52, 0.35), ...shade('ha', -4.1, -0.15, -2.52, 0.35), rect('b', -2.28, -0.15, -0.7, 0.35), ...shade('hb', -2.28, -0.15, -0.7, 0.35, {}, -1), fill([[-2.52, -0.15], [-2.28, -0.15], [-2.2, 0.45], [-2.4, 0.5], [-2.6, 0.45]])]
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.5, 2.4] }), ...joint, p('arrow', 'ar', { x: 0.5, y: 1.3, x2: tip[0], y2: tip[1], tone: 'blue' }), p('line', 'rl', { x: 0.5, y: 1.3, x2: 3.9, y2: 1.3, tone: 'blue', thick: true }), p('line', 'rd', { x: 0.7, y: 1.12, x2: 3.9, y2: 1.12, tone: 'blue', dash: true, thin: true }), ...(f ? [pen('sy', [[2.2, 1.3], [2.2, 1.95], [2.85, 1.3]], { tone: 'hot', thick: true })] : v ? [pen('sy', [[2.1, 1.95], [2.45, 1.3], [2.8, 1.95]], { tone: 'hot', thick: true })] : [2.3, 2.55].map((x, i) => p('line', `sy${i}`, { x, y: 1.3, x2: x, y2: 1.9, tone: 'hot', thick: true }))), p('text', 'kt', { x: 1.45, y: 1.68, text: said(K), tone: 'hot' }), p('text', 'nm', { x: 2.2, y: 0.5, text: z(own[0], own[1]), tone: 'hot' }), p('text', 't2', { x: 0, y: -2, text: z(own[2], own[3]), tone: 'ink' }),
        p('read', 'k', { is: 0, text: z(`${said(K)} 是`, `${said(K)} is`), options: [f ? z('焊脚边长 mm', 'the leg of the weld in mm') : z('焊进去的深度 mm', 'the depth of the weld in mm')], ask: true }), ...(f ? [p('read', 'a', { is: tidy(0.7 * K), text: z('能受力的厚度 0.7K', 'working throat 0.7K'), unit: 'mm' })] : []), p('read', 'side', { is: 0, text: z('记号在实线上', 'sign on the solid line'), options: z('焊在箭头指的这一侧', 'weld on the side the arrow touches').split('|') }),
      ]
    },
  }),
]
