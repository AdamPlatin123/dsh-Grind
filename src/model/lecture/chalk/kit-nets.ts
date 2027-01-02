/** 人工智能：训练时看什么、网络里的一块块怎么接、生成和搜索怎么走。 */
import { line, neat, num, p, range, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const

/** 四种优化器在同一个碗上走。碗的两个方向陡得不一样。 */
export function descend(how: string, rate: number, steep: number, steps: number): [number, number][] {
  let x = -4, y = 1.6, vx = 0, vy = 0, sx = 0, sy = 0
  const out: [number, number][] = [[x, y]]
  for (let t = 1; t <= steps; t += 1) {
    const gx = x, gy = steep * y
    if (how === 'momentum') { vx = 0.8 * vx + gx; vy = 0.8 * vy + gy; x -= rate * vx; y -= rate * vy } else if (how === 'adam') {
      vx = 0.9 * vx + 0.1 * gx; vy = 0.9 * vy + 0.1 * gy; sx = 0.999 * sx + 0.001 * gx * gx; sy = 0.999 * sy + 0.001 * gy * gy
      x -= 5 * rate * (vx / (1 - 0.9 ** t)) / (Math.sqrt(sx / (1 - 0.999 ** t)) + 1e-8); y -= 5 * rate * (vy / (1 - 0.9 ** t)) / (Math.sqrt(sy / (1 - 0.999 ** t)) + 1e-8)
    } else { x -= rate * gx; y -= rate * gy }
    out.push([x, y])
  }
  return out
}

/** 小网络一层层算。每个神经元一行：几个权重，最后一个是偏置。 */
export function forward(x: readonly number[], layers: readonly (readonly (readonly number[])[])[], act: string): { sum: number[]; out: number[] }[] {
  const f = (v: number): number => (act === 'relu' ? Math.max(0, v) : act === 'sigmoid' ? 1 / (1 + Math.exp(-v)) : v)
  let now = [...x]
  return layers.map((rows) => { const sum = rows.map((row) => row.slice(0, -1).reduce((s, w, i) => s + w * now[i]!, row.at(-1)!)), out = sum.map(f); now = out; return { sum, out } })
}
const nums = (text: string): number[] => text.split(/[,，\s]+/).filter(Boolean).map((one) => Number(one.replace('−', '-')))

/** 极小化极大加剪枝。叶子从左往右，两层分叉，记下哪些叶子没看。 */
export function alphaBeta(leaves: readonly number[], each: number): { value: number[]; best: number; skipped: number[] } {
  const groups = range(Math.ceil(leaves.length / each)).map((g) => leaves.slice(g * each, (g + 1) * each)), value: number[] = [], skipped: number[] = []
  let best = Number.NEGATIVE_INFINITY
  groups.forEach((group, g) => { let low = Number.POSITIVE_INFINITY; group.forEach((v, i) => { if (low <= best) { skipped.push(g * each + i); return } low = Math.min(low, v) }); value.push(low); best = Math.max(best, low) })
  return { value, best, skipped }
}
const d2 = (n: number): string => said(neat(Math.round(n * 1000) / 1000))

export const NETS: readonly Material[] = [
  material<{ shape: string }>({
    name: 'loss-curves', title: ['看两条损失曲线：学得怎么样了', 'Reading the two loss curves'], course: 'machine learning',
    cue: /损失曲线|学习曲线|训练(?:集)?(?:和|与)验证(?:集)?(?:的)?(?:损失|误差)|早停|提前停止|(?:loss|learning) curves?|early stopping|(?:training|validation) loss/i,
    shows: 'training and validation loss against epochs in the typical shapes: good, overfitting, underfitting, learning rate too high; the epoch to stop at is marked',
    inputs: { shape: { value: 'overfitting', pick: ['good', 'overfitting', 'underfitting', 'rate too high'] } },
    parts: ({ shape }, z) => {
      const train = { good: '0.2+0.77*e^(-x/8)', overfitting: '0.03+0.92*e^(-x/9)', underfitting: '0.72+0.22*e^(-x/15)', 'rate too high': '0.56+0.003*x+0.13*sin(0.85*x)' }[shape]!, test = { good: '0.28+0.71*e^(-x/8)', overfitting: '0.25+0.72*e^(-x/6)+0.00026*(x-4)^2', underfitting: '0.76+0.2*e^(-x/15)', 'rate too high': '0.7+0.003*x+0.14*sin(0.85*x+0.5)' }[shape]!
      const loss = (x: number): number => 0.25 + 0.72 * Math.exp(-x / 6) + 0.00026 * (x - 4) ** 2, stop = range(50).reduce((best, x) => (loss(x) < loss(best) ? x : best), 0), say = { good: z('两条一起降，挨得近：可以', 'both go down and stay close: fine'), overfitting: z('一条还在降，一条回升：在死记', 'one still falls, one rises: memorising'), underfitting: z('两条都停在高处：还没学会', 'both stay high: not learned yet'), 'rate too high': z('上下乱跳不往下走：步子太大', 'jumps about: the steps are too big') }[shape]!
      return [
        p('axes', 'plane', { x: [0, 50], y: [0, 1.25], xLabel: z('训练了几轮', 'epochs'), yLabel: z('损失', 'loss') }), p('curve', 'train', { y: train, from: 0, to: 48, tone: 'blue', thick: true }), p('curve', 'test', { y: test, from: 0, to: 48, tone: 'hot', thick: true }),
        p('text', 'nTrain', { x: 48, y: shape === 'good' ? 0.12 : shape === 'underfitting' ? 0.62 : shape === 'overfitting' ? 0.13 : 0.4, side: 'left', text: z('训练集', 'training'), tone: 'blue' }), p('text', 'nTest', { x: 48, y: shape === 'good' ? 0.42 : shape === 'underfitting' ? 0.92 : shape === 'overfitting' ? 0.72 : 1.08, side: 'left', text: z('验证集', 'validation'), tone: 'hot' }),
        ...(shape === 'overfitting' ? [p('line', 'stop', { x: stop, y: 0, x2: stop, y2: 1, dash: true, tone: 'green' }), p('text', 'nStop', { x: stop, y: 1, side: 'above', text: z('停在这里', 'stop here'), tone: 'green', secret: true })] : []), p('text', 'say', { x: 27, y: 1.2, text: say, tone: 'ink' }),
        ...(shape === 'overfitting' ? [p('read', 'best', { is: stop, text: z('该停在第几轮', 'epoch to stop at'), ask: true })] : []), p('read', 'gap', { is: shape === 'overfitting' ? 2 : shape === 'underfitting' ? 1 : shape === 'good' ? 0 : 3, text: z('这是哪种情况', 'what is going on'), options: z('正常|欠拟合|过拟合|学习率太大', 'fine|underfitting|overfitting|learning rate too high').split('|'), ...(shape === 'overfitting' ? {} : { ask: true }) }),
      ]
    },
  }),
  material<{ rate: number; steep: number; steps: number }>({
    name: 'optimizer-race', title: ['几种优化器从同一点出发，谁走得稳', 'Optimizers racing from the same point'], course: 'machine learning',
    cue: /优化器|动量法|\bAdam\b|\bRMSProp\b|\bSGD\b|optimi[sz]ers?\b|momentum (?:method|descent)/i,
    shows: 'a long narrow valley seen from above with the paths of plain gradient descent, momentum and Adam; drag the learning rate and the number of steps',
    inputs: { rate: num(0.05, 0.01, 0.3, ['学习率', 'learning rate'], { step: 0.01 }), steep: num(10, 1, 20, ['窄的那边陡几倍', 'how much steeper'], { step: 1, opt: true }), steps: num(20, 1, 40, ['走几步', 'steps'], INT) },
    parts: ({ rate, steep, steps }, z) => {
      const ways = ['plain', 'momentum', 'adam'] as const, tones = ['blue', 'hot', 'green'] as const, keep = (path: [number, number][]): [number, number][] => { const at = path.findIndex(([x, y]) => Math.abs(x) > 5.2 || Math.abs(y) > 2.6); if (at < 0) return path; const [x, y] = path[at]!; return [...path.slice(0, at), [Math.max(-5.2, Math.min(5.2, x)), Math.max(-2.6, Math.min(2.6, y))]] }, paths = ways.map((how) => descend(how, rate, steep, steps)), names = z('普通梯度下降|动量|Adam', 'plain|momentum|Adam').split('|'), far = paths.map((path) => { const [x, y] = path.at(-1)!; return Math.hypot(x, y) })
      return [
        p('space', 'sheet', { x: [-5.3, 5.3], y: [-4, 2.7] }), ...[1, 2, 3, 4].map((k) => p('curve', `c${k}`, { x: `${k * 1.15}*cos(t)`, y: `${neat(k * 1.15 / Math.sqrt(steep))}*sin(t)`, t: [0, 6.2832], tone: 'muted' })), p('text', 'goal', { x: 0, y: 0, text: '★', tone: 'violet' }),
        ...ways.flatMap((_, i) => { const path = keep(paths[i]!), end = path.at(-1)!; return [p('poly', `p${i}`, { points: through(path), open: true, tone: tones[i]!, thick: true }), p('dot', `d${i}`, { x: neat(end[0]), y: neat(end[1]), tone: tones[i]! })] }), ...names.map((name, i) => p('text', `n${i}`, { x: [-3, 0.9, 3.5][i]!, y: -3, text: name, tone: tones[i]! })), p('dot', 'start', { x: -4, y: 1.6, tone: 'ink', text: z('起点', 'start') }),
        ...names.flatMap((name, i) => (far[i]! < 6 ? [p('read', `r${i}`, { is: neat(Math.round(far[i]! * 1000) / 1000), text: z(`${name}离最低点`, `${name}: distance left`) })] : [p('text', `gone${i}`, { x: [-3, 0.9, 3.5][i]!, y: -3.6, text: z('步子太大，飞走了', 'too big a step: gone'), tone: 'muted' })])),
      ]
    },
  }),
  material<{ d: number; pos: number; n: number }>({
    name: 'position-waves', title: ['位置编码：一排快慢不同的波', 'Position encoding: waves of different speed'], course: 'machine learning',
    cue: /位置编码|位置嵌入|position(?:al)? (?:encoding|embedding)|旋转位置|\bRoPE\b/i,
    shows: 'sine waves of different lengths over the positions in the sentence; the values where one position cuts them are its code. Drag the position',
    inputs: { d: num(8, 4, 64, ['向量有几维', 'dimensions'], { step: 2 }), pos: num(5, 0, 30, ['第几个字', 'position'], INT), n: num(30, 10, 60, ['画到第几个', 'positions shown'], { step: 5, opt: true }) },
    check: ({ pos, n }) => (pos > n ? 'the position is past the last one shown' : undefined),
    parts: ({ d, pos, n }, z) => {
      const few = [0, 1, 2], speed = (i: number): number => 1 / 10000 ** (2 * i / d), tones = ['blue', 'hot', 'green'] as const
      return [
        p('space', 'sheet', { x: [-1.9, 10.6], y: [-8.2, 1.5] }), ...few.flatMap((i) => [p('line', `z${i}`, { x: 0, y: -i * 2.6, x2: 10, y2: -i * 2.6, tone: 'muted' }), p('curve', `w${i}`, { x: `10*t/${n}`, y: `${-i * 2.6}+sin(t*${neat(speed(i))})`, t: [0, n], tone: tones[i]!, thick: true }), p('text', `n${i}`, { x: -0.2, y: -i * 2.6, side: 'left', text: z(`第 ${2 * i} 维`, `dim ${2 * i}`), tone: tones[i]! }), p('dot', `d${i}`, { x: `10*pos/${n}`, y: `${-i * 2.6}+sin(pos*${neat(speed(i))})`, tone: tones[i]! })]), p('line', 'here', { x: `10*pos/${n}`, y: 1.25, x2: `10*pos/${n}`, y2: -6.6, dash: true, tone: 'ink' }), p('text', 'at', { x: `10*pos/${n}`, y: -6.9, text: z(`第 ${pos} 个字`, `position ${pos}`), tone: 'ink' }), p('text', 'say', { x: 4.4, y: -7.75, text: z('快的分得清左右邻居，慢的看得出大概在哪', 'fast ones tell neighbours apart, slow ones give the rough place'), tone: 'muted' }),
        ...few.map((i) => p('read', `v${i}`, { is: neat(Math.round(Math.sin(pos * speed(i)) * 1000) / 1000), text: z(`${2 * i} 维`, `dim ${2 * i}`) })),
      ]
    },
  }),
  material<{ list: number[]; scale: number; shift: number }>({
    name: 'batch-norm', title: ['批归一化：先拉回 0 附近，再让它自己调', 'Batch normalisation'], course: 'machine learning',
    cue: /批(?:量)?(?:归一化|标准化|规范化)|层归一化|\bBatchNorm\b|\bLayerNorm\b|(?:batch|layer) normali[sz]ation/i,
    shows: 'the values of one batch on a number line: take away the mean, divide by the standard deviation, then stretch and move by the two learned numbers',
    inputs: { list: { value: [2, 4, 6, 8], most: 8, is: 'the values of the batch' }, scale: num(1.5, 0.1, 5, ['学出来的放大 γ', 'learned scale γ'], { step: 0.1, opt: true, unsaid: 1 }), shift: num(0.5, -5, 5, ['学出来的平移 β', 'learned shift β'], { step: 0.1, opt: true, unsaid: 0 }) }, end: 3,
    check: ({ list }) => (list.length < 2 || new Set(list).size < 2 ? 'at least two different values' : undefined),
    parts: ({ list, scale, shift }, z) => {
      const mean = list.reduce((a, b) => a + b, 0) / list.length, dev = Math.sqrt(list.reduce((a, b) => a + (b - mean) ** 2, 0) / list.length), rows = [list, list.map((v) => v - mean), list.map((v) => (v - mean) / dev), list.map((v) => (v - mean) / dev * scale + shift)], names = [z('原来的', 'as they come'), z(`减平均 ${d2(mean)}`, `minus mean ${d2(mean)}`), z(`除标准差 ${d2(dev)}`, `over ${d2(dev)}`), z(`×${d2(scale)} 再 +${d2(shift)}`, `×${d2(scale)}, +${d2(shift)}`)], far = Math.max(...rows.flat().map(Math.abs)), x = (v: number): number => neat(1.1 + v / far * 3.4)
      return [
        p('space', 'sheet', { x: [-5.3, 4.9], y: [-5.9, 0.8] }), p('line', 'zero', { x: x(0), y: 0.45, x2: x(0), y2: -4.35, dash: true, tone: 'muted' }), p('text', 'n0', { x: x(0), y: -4.65, text: '0', tone: 'muted' }), ...rows.flatMap((row, r) => [p('line', `l${r}`, { x: -2.3, y: -r * 1.3, x2: 4.5, y2: -r * 1.3, tone: 'muted', show: r }), p('text', `n${r}`, { x: -2.45, y: -r * 1.3, side: 'left', text: names[r]!, tone: r === 3 ? 'hot' : 'ink', show: r }), ...row.map((v, i) => p('dot', `d${r}_${i}`, { x: x(v), y: -r * 1.3, tone: (['blue', 'violet', 'green', 'hot'] as const)[r]!, show: r }))]),
        line(0, -0.2, -5.45, z('一批里同一个位置的几个数', 'one value of every sample in the batch')), line(1, -0.2, -5.45, z('减掉平均数，中心挪到 0', 'take away the mean: centred on 0')), line(2, -0.2, -5.45, z('除以标准差，散开的程度变成 1', 'divide by the deviation: spread of 1')), line(3, -0.2, -5.45, z('γ 和 β 是学出来的，让网络自己定', 'γ and β are learned, the network decides'), true),
        p('read', 'first', { is: neat((list[0]! - mean) / dev), text: z(`${d2(list[0]!)} 归一化以后`, `${d2(list[0]!)} after normalising`), show: 2, ask: true }),
      ]
    },
  }),
  material<{ sizes: number[]; keep: number }>({
    name: 'dropout-net', title: ['丢弃法：每次训练随机关掉几个', 'Dropout: some neurons sit out each time'], course: 'machine learning',
    cue: /丢弃法|随机失活|暂退法|\bdropout\b/i,
    shows: 'a small network where each training step switches off a different set of hidden neurons and their lines; at test time all are on',
    inputs: { sizes: { value: [3, 5, 5, 2], most: 5, is: 'neurons in every layer, at most 6 each' }, keep: num(60, 10, 100, ['留下几成', 'kept'], { step: 10, unit: '%' }) }, end: 3,
    check: ({ sizes }) => (sizes.length < 3 || sizes.some((v) => !Number.isInteger(v) || v < 1 || v > 6) ? 'at least three layers of 1 to 6 neurons' : undefined),
    parts: ({ sizes, keep }, z) => {
      const gap = 7.6 / (sizes.length - 1), at = (l: number, i: number): { x: number; y: number } => ({ x: neat((l - (sizes.length - 1) / 2) * gap), y: neat(((sizes[l]! - 1) / 2 - i) * 0.95) }), high = Math.max(...sizes) * 0.95 / 2 + 0.25, inner = (l: number): boolean => l > 0 && l < sizes.length - 1
      const off = (k: number, l: number, i: number): boolean => { if (!inner(l) || k === 3) return false; const n = sizes[l]!, out = Math.min(n - 1, Math.round(n * (1 - keep / 100))), order = range(n).map((j) => ({ j, r: Math.abs(Math.sin((j + 1) * 12.9898 + (k + 1) * 78.233 + l * 37.719) * 43758.5453) % 1 })).sort((a, b) => a.r - b.r); return order.slice(0, out).some(({ j }) => j === i) }
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-high - 0.95, high] }), ...range(4).flatMap((k) => { const see = { show: k, ...(k === 3 ? {} : { hide: k + 1 }) }; return sizes.flatMap((n, l) => range(n).flatMap((i): Part[] => [...(l + 1 < sizes.length && !off(k, l, i) ? range(sizes[l + 1]!).filter((j) => !off(k, l + 1, j)).map((j) => p('line', `l${k}_${l}_${i}_${j}`, { x: at(l, i).x, y: at(l, i).y, x2: at(l + 1, j).x, y2: at(l + 1, j).y, tone: 'muted', thin: true, ...see })) : [])])) }),
        ...range(4).flatMap((k) => { const see = { show: k, ...(k === 3 ? {} : { hide: k + 1 }) }; return sizes.flatMap((n, l) => range(n).map((i) => p('circle', `n${k}_${l}_${i}`, { ...at(l, i), r: 0.3, fill: !off(k, l, i), dash: off(k, l, i), tone: off(k, l, i) ? 'muted' : inner(l) ? 'hot' : 'blue', ...see }))) }),
        ...range(3).map((k) => line(k, 0, -high - 0.5, z(`第 ${k + 1} 次训练：虚线的这次不参加`, `training step ${k + 1}: the dashed ones sit out`))), line(3, 0, -high - 0.5, z('真正用的时候，全部都在', 'when it is really used, all of them are on'), true), p('read', 'kept', { is: neat(keep / 100), text: z('为了平均不变，留下的要除以', 'to keep the average, the kept are divided by'), show: 3, ask: true }),
      ]
    },
  }),
  material<{ list: number[]; bits: number }>({
    name: 'quantise-weights', title: ['量化：权重只许取几个格子上的数', 'Quantising the weights'], course: 'machine learning',
    cue: /量化(?!宽松|交易|投资|分析指标|能级|轨道)|蒸馏(?!水|塔|柱|实验|烧瓶|分离|操作|装置|法)|\bint8\b|\bint4\b|quanti[sz](?:e|ation|ing) (?:the )?(?:weights?|model|network)|(?:weights?|model) quanti[sz]ation/i,
    shows: 'weights as dots above a ruler with few allowed values; each one drops to the nearest mark. Fewer bits, wider gaps, bigger errors',
    inputs: { list: { value: [-0.82, -0.31, 0.07, 0.44, 0.93], most: 9, is: 'the weights' }, bits: num(3, 2, 8, ['用几位存', 'bits'], INT) }, end: 1,
    check: ({ list }) => (list.every((v) => v === 0) ? 'some weight has to differ from 0' : undefined),
    parts: ({ list, bits }, z) => {
      const top = Math.max(...list.map(Math.abs)), m = 2 ** (bits - 1) - 1, step = top / m, x = (v: number): number => neat(v / top * 4.3), snap = list.map((v) => Math.round(v / step) * step), worst = Math.max(...list.map((v, i) => Math.abs(v - snap[i]!)))
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-2.7, 2.1] }), p('line', 'up', { x: -4.6, y: 1, x2: 4.6, y2: 1, tone: 'muted' }), p('line', 'down', { x: -4.6, y: -0.9, x2: 4.6, y2: -0.9, tone: 'ink' }), ...range(2 * m + 1, -m).map((k) => p('line', `t${k + m}`, { x: x(k * step), y: -0.9 - (m > 20 ? 0.1 : 0.18), x2: x(k * step), y2: -0.9 + (m > 20 ? 0.1 : 0.18), tone: 'ink', thin: m > 8 })),
        ...list.flatMap((v, i) => [p('dot', `a${i}`, { x: x(v), y: 1, tone: 'blue' }), p('text', `n${i}`, { x: x(v), y: 1.15, side: 'above', text: said(v), tone: 'blue' }), p('arrow', `m${i}`, { x: x(v), y: 0.85, x2: x(snap[i]!), y2: -0.72, tone: 'hot', show: 1 }), p('dot', `b${i}`, { x: x(snap[i]!), y: -0.9, tone: 'hot', show: 1 }), p('text', `k${i}`, { x: x(snap[i]!), y: -1.1, side: 'below', text: d2(snap[i]!), tone: 'hot', show: 1 })]),
        line(0, 0, -2.3, z(`${bits} 位只排得下 ${2 * m + 1} 个格子`, `${bits} bits give only ${2 * m + 1} marks`)), line(1, 0, -2.3, z('每个数挪到最近的格子上，省地方，差一点', 'each moves to the nearest mark: smaller, slightly off'), true), p('read', 'step', { is: neat(Math.round(step * 1e4) / 1e4), text: z('两格隔多远', 'distance between marks'), show: 1, ask: true }), p('read', 'worst', { is: neat(Math.round(worst * 1e4) / 1e4), text: z('最多差多少', 'largest error'), show: 1 }), p('read', 'less', { is: neat(32 / bits), text: z('比 32 位小几倍', 'times smaller than 32 bits'), show: 1 }),
      ]
    },
  }),
  material<{ votes: string[] }>({
    name: 'forest-vote', title: ['随机森林：每棵树各看一点，再投票', 'A random forest votes'], course: 'machine learning',
    cue: /随机森林|集成学习|\bbagging\b|袋装|多数投票|random forest|ensemble (?:learning|method)|majority vote/i,
    shows: 'several small trees, each grown from its own sample of the data, each giving an answer; then the answers are counted',
    inputs: { votes: { value: ['cat', 'dog', 'cat', 'cat', 'dog'], most: 7, is: 'the answer of each tree' } }, end: 2,
    check: ({ votes }) => (votes.length < 3 ? 'at least three trees' : undefined),
    parts: ({ votes }, z) => {
      const n = votes.length, gap = 9 / n, x = (i: number): number => neat((i - (n - 1) / 2) * gap), count = new Map<string, number>(); for (const v of votes) count.set(v, (count.get(v) ?? 0) + 1)
      const order = [...count].sort((a, b) => b[1] - a[1]), tie = order.length > 1 && order[0]![1] === order[1]![1], tones = ['hot', 'blue', 'green', 'violet'] as const, tone = (v: string): string => tones[order.findIndex(([name]) => name === v) % 4]!, r = Math.min(0.16, gap * 0.12), names = order.map(([name]) => name).sort()
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-3.9, 2.4] }), p('box', 'data', { x: 0, y: 1.95, w: 4.2, h: 0.72, text: z('全部数据', 'all the data'), tone: 'ink', fill: true }), ...votes.flatMap((v, i) => [p('arrow', `s${i}`, { x: neat(x(i) * 0.4), y: 1.55, x2: x(i), y2: 0.72, tone: 'muted' }), ...[[0, 0.45], [-0.26, -0.1], [0.26, -0.1], [-0.38, -0.65], [-0.14, -0.65], [0.14, -0.65], [0.38, -0.65]].flatMap(([dx, y], k): Part[] => [...(k ? [p('line', `b${i}_${k}`, { x: neat(x(i) + [0, 0, 0, -0.26, -0.26, 0.26, 0.26][k]! * gap * 0.62), y: k < 3 ? 0.45 : -0.1, x2: neat(x(i) + dx! * gap * 0.62), y2: y!, tone: 'muted' })] : []), p('circle', `c${i}_${k}`, { x: neat(x(i) + dx! * gap * 0.62), y: y!, r, fill: true, tone: 'green' })]), p('box', `v${i}`, { x: x(i), y: -1.5, w: neat(Math.min(1.7, gap * 0.92)), h: 0.7, square: true, text: v, tone: tone(v), fill: true, show: 1 })]),
        ...order.map(([name, c], k) => p('text', `t${k}`, { x: neat((k - (order.length - 1) / 2) * 2.8), y: -2.45, text: `${name}：${c}`.replace('：', z('：', ': ')), big: k === 0, tone: tone(name), show: 2 })), line(0, 0, -3.4, z('每棵树拿到的数据和看的特征都不一样', 'every tree gets other data and other features')), line(1, 0, -3.4, z('各说各的', 'each says what it thinks')), line(2, 0, -3.4, tie ? z('票数一样多，最好用单数棵树', 'a tie: better to use an odd number of trees') : z('少数几棵看错了，不影响结果', 'a few wrong trees do not change the result'), true),
        ...(tie ? [] : [p('read', 'answer', { is: names.indexOf(order[0]![0]), text: z('最后的答案', 'final answer'), options: names.length > 1 ? names : [...names, z('别的', 'another')], show: 2, ask: true })]), p('read', 'most', { is: order[0]![1], text: z('最多的得了几票', 'votes for the winner'), show: 2, ...(tie ? { ask: true } : {}) }),
      ]
    },
  }),
  material<{ x: number[]; layer1: string[]; layer2: string[]; act: string }>({
    name: 'forward-pass', title: ['多层网络：一层算完交给下一层', 'A forward pass, layer by layer'], course: 'machine learning',
    cue: /(?:多层|全连接|前馈)(?:神经)?网络(?:.{0,6}(?:前向|计算|传播))?|前向(?:传播|计算)|多层感知机|\bMLP\b|forward (?:pass|propagation)|feed[- ]?forward/i,
    shows: 'a small network with its weights given: the numbers go in on the left and every step works out one layer, with the sum and the value after the activation',
    inputs: { x: { value: [1, 2], most: 3, is: 'inputs' }, layer1: { value: ['0.5 -1 1', '1 0.5 0'], most: 3, is: 'one row per hidden neuron: weights, then bias' }, layer2: { value: ['2 -1 0.5'], most: 2, is: 'one row per output: weights, then bias' }, act: { value: 'relu', pick: ['relu', 'sigmoid', 'none'] } }, end: 2,
    check: ({ x, layer1, layer2 }) => ([...layer1.map((r) => nums(r).length === x.length + 1), ...layer2.map((r) => nums(r).length === layer1.length + 1)].every(Boolean) && ![...layer1, ...layer2].some((r) => nums(r).some((v) => !Number.isFinite(v))) ? undefined : 'every row has one weight per incoming neuron and then the bias'),
    parts: ({ x, layer1, layer2, act }, z) => {
      const a = layer1.map(nums), b = layer2.map(nums), [one, two] = [forward(x, [a], act)[0]!, forward(forward(x, [a], act)[0]!.out, [b], 'none')[0]!], spot = (n: number, i: number): number => neat(((n - 1) / 2 - i) * 1.9), xs = [-3.8, 0, 3.8], high = Math.max(x.length, a.length, b.length) * 0.95 + 0.25
      const lane = (id: string, l: number, rows: readonly (readonly number[])[], from: number): Part[] => rows.flatMap((row, j) => row.slice(0, -1).map((w, i) => p('arrow', `${id}${i}_${j}`, { x: xs[l]! + 0.64, y: spot(from, i), x2: xs[l + 1]! - 0.68, y2: spot(rows.length, j), tone: w < 0 ? 'hot' : 'blue', text: said(w) })))
      const dot = (id: string, px: number, py: number, text: string, more: object): Part[] => [p('box', id, { x: px, y: py, w: 1.24, h: 0.84, text, fill: true, ...more })]
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-high - 1, high] }), ...lane('w', 0, a, x.length), ...lane('v', 1, b, a.length), ...x.flatMap((v, i) => dot(`x${i}`, xs[0]!, spot(x.length, i), said(v), { tone: 'blue' })),
        ...a.flatMap((_, j) => [p('box', `h${j}`, { x: 0, y: spot(a.length, j), w: 1.24, h: 0.84, tone: 'muted', text: '?', hide: 1 }), ...dot(`g${j}`, 0, spot(a.length, j), d2(one.out[j]!), { tone: 'violet', show: 1 }), ...(act === 'none' ? [] : [p('text', `s${j}`, { x: 0, y: spot(a.length, j) - 0.42, side: 'below', text: z(`加起来 ${d2(one.sum[j]!)}`, `sum ${d2(one.sum[j]!)}`), tone: 'muted', show: 1, hide: 2 })])]), ...b.flatMap((_, j) => [p('box', `o${j}`, { x: xs[2]!, y: spot(b.length, j), w: 1.24, h: 0.84, tone: 'muted', text: '?', hide: 2 }), ...dot(`y${j}`, xs[2]!, spot(b.length, j), d2(two.out[j]!), { tone: 'green', show: 2, secret: true })]),
        line(0, 0, -high - 0.55, z('线上是权重，偏置没画出来，也要加', 'weights on the lines; the biases are added too')), line(1, 0, -high - 0.55, act === 'relu' ? z('每个乘权重加起来，负的变成 0', 'weighted sums, negatives become 0') : act === 'sigmoid' ? z('加起来，再压到 0 和 1 之间', 'weighted sums squeezed between 0 and 1') : z('每个乘权重再加起来', 'multiply by the weights and add')), line(2, 0, -high - 0.55, z('中间这层的结果当作下一层的输入', 'the middle layer feeds the next one'), true),
        p('read', 'out', { is: neat(Math.round(two.out[0]! * 1e4) / 1e4), text: b.length > 1 ? z('第一个输出', 'first output') : z('输出', 'output'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ leaves: number[]; each: number }>({
    name: 'game-tree', title: ['树搜索：我挑最大，对手挑最小', 'Game tree: I take the largest, they the smallest'], course: 'machine learning',
    cue: /树搜索|极大极小|极小化极大|博弈树|(?:α|alpha)[-–\s]*(?:β|beta)|剪枝(?!.{0,4}(?:果树|树枝|苗))|蒙特卡洛树|minimax|game tree|tree search|pruning/i,
    shows: 'a two-level game tree: values at the bottom, the other side takes the smallest of each group, I take the largest of those; branches that cannot matter are crossed out',
    inputs: { leaves: { value: [3, 12, 8, 2, 4, 6, 14, 5, 2], most: 9, is: 'values at the bottom, left to right' }, each: num(3, 2, 3, ['每组几个', 'moves in each group'], INT) },
    end: ({ leaves, each }) => Math.ceil(leaves.length / each) + 1,
    check: ({ leaves, each }) => (leaves.length % each || leaves.length / each < 2 ? 'the values have to fill at least two whole groups' : undefined),
    parts: ({ leaves, each }, z) => {
      const { value, best, skipped } = alphaBeta(leaves, each), groups = leaves.length / each, q = 9 / leaves.length, x = (i: number): number => neat((i - (leaves.length - 1) / 2) * q), gx = (g: number): number => neat((x(g * each) + x(g * each + each - 1)) / 2), last = groups + 1, so = range(groups).map((g) => Math.max(...value.slice(0, g + 1)))
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-5.2, 0.75] }), ...range(groups).flatMap((g) => [p('line', `a${g}`, { x: 0, y: -0.42, x2: gx(g), y2: -1.48, tone: value[g] === best && value.indexOf(best) === g ? 'hot' : 'muted', ...(value[g] === best && value.indexOf(best) === g ? { thick: true } : {}) }), ...range(each).map((i) => { const k = g * each + i, cut = skipped.includes(k); return p('line', `b${k}`, { x: gx(g), y: -2.32, x2: x(k), y2: -3.25, tone: 'muted', dash: cut }) })]),
        p('box', 'me', { x: 0, y: 0, w: 2.6, h: 0.82, square: true, text: z('我：挑最大', 'me: largest'), tone: 'blue', fill: true, hide: last }), p('box', 'won', { x: 0, y: 0, w: 2.6, h: 0.82, square: true, text: z(`我：${said(best)}`, `me: ${said(best)}`), tone: 'hot', fill: true, show: last, secret: true }),
        ...range(groups).flatMap((g) => { const cut = range(each).some((i) => skipped.includes(g * each + i)), w = Math.min(2.4, 8.6 / groups), at = { x: gx(g), y: -1.9, w, h: 0.82, square: true }; return [p('box', `o${g}`, { ...at, text: z('对手', 'they'), tone: 'violet', hide: g + 1 }), p('box', `v${g}`, { ...at, text: cut ? z(`最多 ${said(value[g]!)}`, `≤ ${said(value[g]!)}`) : said(value[g]!), tone: 'violet', fill: true, show: g + 1 })] }),
        ...leaves.flatMap((v, k) => { const cut = skipped.includes(k); return [p('box', `l${k}`, { x: x(k), y: -3.65, w: neat(Math.min(0.9, q * 0.9)), h: 0.72, square: true, text: said(v), tone: 'green', fill: true, ...(cut ? { hide: Math.floor(k / each) + 1 } : {}) }), ...(cut ? [p('box', `c${k}`, { x: x(k), y: -3.65, w: neat(Math.min(0.9, q * 0.9)), h: 0.72, square: true, text: '✗', tone: 'muted', dash: true, show: Math.floor(k / each) + 1 })] : [])] }),
        line(0, 0, -4.75, z('最下面是走到那一步值多少', 'the bottom row says what each ending is worth')), ...range(groups).map((g) => line(g + 1, 0, -4.75, range(each).some((i) => skipped.includes(g * each + i)) ? z(`已经有 ${said(so[g - 1]!)} 了，这边最多 ${said(value[g]!)}，不用看完`, `${said(so[g - 1]!)} is safe and this gives at most ${said(value[g]!)}: stop`) : z(`对手会挑最小的 ${said(value[g]!)}`, `they pick the smallest: ${said(value[g]!)}`))), line(last, 0, -4.75, z('从这几个里挑最大的', 'take the largest of these'), true),
        p('read', 'best', { is: best, text: z('我能保证拿到', 'what I can be sure of'), show: last, ask: true }), p('read', 'skipped', { is: skipped.length, text: z('有几个不用看', 'endings never looked at'), show: last }),
      ]
    },
  }),
]
