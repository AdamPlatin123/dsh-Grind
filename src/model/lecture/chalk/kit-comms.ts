/** 通信第二批：眼图、匹配滤波、OFDM、扩频、多路复用、卷积码。 */
import { metric } from './kit-charge.js'
import { during, line, neat, num, p, range, said, through } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const tidy = (v: number, n = 5): number => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-12 ? 0 : neat(t) }
const only = (k: number, last: number): Record<string, number> => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) } }
const bitsOk = (s: string, lo: number, hi: number): boolean => /^[01]+$/.test(s) && s.length >= lo && s.length <= hi
/** 正态分布往左的面积。 */
const phi = (x: number): number => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804 * Math.exp(-x * x / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - d : d }
/** 一个码元经过带宽 BT 的高斯低通后，离它中间 t 个码元处还剩多少。 */
export const smear = (t: number, BT: number): number => { const s = Math.sqrt(Math.LN2) / (2 * Math.PI * BT); return phi((t + 0.5) / s) - phi((t - 0.5) / s) }
/** 眼睛最大张开多少：1 是全开，0 是合上了。 */
export const eyeOpen = (BT: number): number => { const side = range(3, 1).reduce((s, k) => s + 2 * smear(k, BT), 0); return Math.max(0, smear(0, BT) - side) }
/** 匹配滤波的输出：方波脉冲和自己滑着重合多少，再加上一串固定的杂音。 */
export function matched(A: number, T: number, N0: number): { dt: number; got: number[]; out: number[] } {
  const per = 24, dt = T / per, sigma = Math.sqrt(N0 / 2 / dt); let seed = 7919; const rnd = (): number => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }, kick = (): number => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd())
  const got = range(per * 3).map((i) => (i >= per / 2 && i < per * 1.5 ? A : 0) + sigma * kick()); return { dt, got, out: range(per * 3).map((i) => range(per).reduce((s, k) => s + (i - k >= 0 ? got[i - k]! * A * dt : 0), 0)) }
}
/** 卷积编码器：每个抽头是一串 0、1，第一位接当前输入。 */
export function convCode(data: string, taps: readonly string[]): { state: string; out: string }[] { const m = taps[0]!.length; let reg = '0'.repeat(m); return [...data].map((b) => { reg = b + reg.slice(0, m - 1); return { state: reg, out: taps.map((t) => [...t].reduce((s, c, i) => s ^ (c === '1' ? Number(reg[i]) : 0), 0)).join('') } }) }

export const COMMS: readonly Material[] = [
  material<{ BT: number }>({
    name: 'eye-pattern', title: ['眼图：眼睛睁得越大，越不容易认错', 'The eye diagram'], course: 'signals and control',
    cue: /眼图|码间(?:串扰|干扰)|眼(?:睛|高|宽)?.{0,4}张开|最佳(?:抽样|采样)(?:时刻|点)|eye (?:diagram|pattern|opening)|inter-?symbol interference|\bISI\b/i,
    shows: 'every possible run of bits laid on top of each other, one bit wide: the clear space in the middle is the room left for noise, and it closes as the channel gets narrower',
    inputs: { BT: num(0.5, 0.15, 3, ['带宽 ÷ 码率', 'bandwidth ÷ bit rate'], { step: 0.05 }) },
    parts: ({ BT }, z) => {
      const open = eyeOpen(BT), xs = range(41).map((i) => -1 + i / 20), all = range(32).map((m) => range(5).map((k) => ((m >> k) & 1 ? 1 : -1))), seen = new Set<string>(), traces = all.map((b) => xs.map((x) => [x, b.reduce((s, v, k) => s + v * smear(x - (k - 2), BT), 0)] as const)).filter((t) => { const key = t.map(([, y]) => y.toFixed(2)).join(); return seen.has(key) ? false : Boolean(seen.add(key)) })
      return [
        p('axes', 'plane', { x: [-1, 1], y: [-1.4, 1.4], xLabel: z('码元', 'bits'), yLabel: z('电平', 'level') }), ...traces.map((t, i) => p('poly', `t${i}`, { points: through(t), open: true, tone: 'blue' })), ...(open > 0.02 ? [p('line', 'eye', { x: 0, y: neat(-open), x2: 0, y2: neat(open), tone: 'hot', thick: true }), p('dot', 'up', { x: 0, y: neat(open), tone: 'hot' }), p('dot', 'dn', { x: 0, y: neat(-open), tone: 'hot' })] : []), p('line', 'mid', { x: -1, y: 0, x2: 1, y2: 0, tone: 'muted', dash: true }),
        p('read', 'open', { is: tidy(100 * open, 4), text: z('眼睛张开', 'the eye is open by'), unit: '%', ask: true }), p('read', 'room', { is: tidy(open, 4), text: z('杂音超过这么多就会认错', 'noise beyond this is read wrongly') }), p('read', 'when', { is: open > 0.02 ? 0 : 1, text: z('什么时候看', 'when to look'), options: z('正中间|闭上了，看不清', 'in the middle|closed: no good moment').split('|') }),
      ]
    },
  }),
  material<{ A: number; T: number; N0: number }>({
    name: 'matched-slide', title: ['匹配滤波：拿原样去对，对齐那一刻最响', 'The matched filter'], course: 'signals and control',
    cue: /匹配滤波|相关(?:接收|检测)(?:机|器)?|最佳(?:接收|线性滤波)|脉冲压缩|matched filter|correlation receiver|correlat(?:or|ion) (?:detect|receiv)/i,
    shows: 'a pulse buried in noise and, under it, what comes out when the received signal is slid against a copy of the pulse: it peaks at the moment the two line up',
    inputs: { A: num(1, 1e-6, 1e6, ['脉冲幅度', 'pulse height'], { step: 0.5, unit: 'V' }), T: num(1, 1e-6, 1e6, ['脉冲宽度', 'pulse width'], { step: 0.5, unit: 'ms' }), N0: num(0.04, 0, 1e9, ['杂音功率谱 N₀', 'noise density N₀'], { step: 0.02, unit: 'V²·ms' }) },
    parts: ({ A, T, N0 }, z) => {
      const { dt, got, out } = matched(A, T, N0), E = A * A * T, top = Math.max(...got.map(Math.abs)) * 1.15, peak = 1.5 * T, hi = Math.max(E, ...out) * 1.2, lo = Math.min(0, ...out) * 1.2 - hi * 0.06
      return [
        p('axes', 'up', { x: [0, neat(3 * T)], y: [neat(-top), neat(top)], xLabel: 'ms', yLabel: z('收到的 / V', 'received / V') }), p('poly', 'got', { points: through(got.map((v, i) => [(i + 0.5) * dt, v] as const)), open: true, tone: 'muted', in: 'up' }), p('poly', 'pulse', { points: through([[0, 0], [T / 2, 0], [T / 2, A], [1.5 * T, A], [1.5 * T, 0], [3 * T, 0]]), open: true, thick: true, tone: 'blue', in: 'up' }),
        p('axes', 'low', { x: [0, neat(3 * T)], y: [neat(lo), neat(hi)], xLabel: 'ms', yLabel: z('滤波器出来的', 'filter output') }), p('poly', 'out', { points: through(out.map((v, i) => [(i + 1) * dt, v] as const)), open: true, thick: true, tone: 'hot', in: 'low' }), p('poly', 'clean', { points: through([[0, 0], [T / 2, 0], [peak, E], [2.5 * T, 0], [3 * T, 0]]), open: true, dash: true, tone: 'muted', in: 'low' }), p('line', 'at', { x: neat(peak), y: 0, x2: neat(peak), y2: neat(hi * 0.97), tone: 'green', dash: true, in: 'low' }), p('text', 'nat', { x: neat(peak + 0.08 * T), y: neat(hi * 0.93), side: 'right', text: z('对齐了', 'lined up'), tone: 'green', in: 'low' }),
        p('read', 'E', { is: tidy(E), text: z('脉冲能量 A²T', 'pulse energy A²T'), unit: 'V²·ms' }), ...(N0 > 0 ? [p('read', 'snr', { is: tidy(2 * E / N0), text: z('最大信噪比 2E/N₀', 'best signal-to-noise 2E/N₀'), ask: true }), p('read', 'dB', { is: tidy(10 * Math.log10(2 * E / N0), 4), text: z('合', 'that is'), unit: 'dB' })] : []),
      ]
    },
  }),
  material<{ n: number; gap: number }>({
    name: 'many-carriers', title: ['OFDM：挨得再近，也互不打扰', 'OFDM carriers side by side'], course: 'signals and control',
    cue: /\bOFDMA?\b|正交频分|子载波|多载波|循环前缀|orthogonal frequency|sub-?carriers?|multi-?carrier|cyclic prefix/i,
    shows: 'several carriers drawn by frequency: they overlap, but at the top of each one all the others are exactly zero, so each can be read on its own',
    inputs: { n: num(5, 2, 9, ['几个子载波', 'carriers'], { step: 1 }), gap: num(15, 1e-6, 1e6, ['相邻间隔', 'spacing'], { step: 15, unit: 'kHz' }) }, end: 1,
    parts: ({ n, gap }, z) => {
      const N = Math.round(n), mid = (N - 1) / 2, W = mid + 2, xs = range(241).map((i) => -W + 2 * W * i / 240), s = (x: number): number => (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)), tones = ['blue', 'green', 'violet'] as const, mine = Math.floor(N / 2)
      return [
        p('axes', 'plane', { x: [neat(-W * gap), neat(W * gap)], y: [-0.35, 1.25], xLabel: 'kHz', yLabel: '' }), ...range(N).map((k) => p('poly', `c${k}`, { points: through(xs.map((x) => [x * gap, s(x - (k - mid))] as const)), open: true, tone: k === mine ? 'hot' : tones[k % 3]!, thick: k === mine, ...(k === mine ? {} : { show: 1 }) })), ...range(N).map((k) => p('dot', `d${k}`, { x: neat((k - mid) * gap), y: k === mine ? 1 : 0, tone: 'hot', ...(k === mine ? {} : { show: 1 }) })), p('line', 'at', { x: neat((mine - mid) * gap), y: 0, x2: neat((mine - mid) * gap), y2: 1, dash: true, tone: 'hot', show: 1 }),
        p('read', 'Ts', { is: 0, text: z('一个符号多长 1/Δf', 'symbol length 1/Δf'), options: [metric(1 / (gap * 1e3), 's')] }), p('read', 'others', { is: 0, text: z('在橙色的峰上，别人都是', 'at the orange peak the others are'), show: 1, ask: true }), p('read', 'B', { is: tidy((N + 1) * gap), text: z('一共占', 'band used'), unit: 'kHz', show: 1 }), p('read', 'B0', { is: tidy(2 * N * gap), text: z('不叠着放要', 'without overlap'), unit: 'kHz', show: 1 }),
      ]
    },
  }),
  material<{ data: string; code: string; other: string }>({
    name: 'chip-spread', title: ['扩频：每个比特乘上一串码，再乘一次就回来', 'Spreading with a code'], course: 'signals and control',
    cue: /扩频|码分(?:多址)?|\bCDMA\b|(?:伪随机|PN|码片|扩频)\s*(?:码|序列)|处理增益|spread[- ]spectrum|code[- ]division|chip (?:rate|code|sequence)|processing gain|pseudo-?noise/i,
    shows: 'each bit multiplied by a fast code becomes a wide signal; multiplying by the same code again gives the bit back, while somebody else’s code leaves almost nothing',
    inputs: { data: { value: '10', is: 'the bits to send, 1 to 4' }, code: { value: '1110100', is: 'the code, one chip after another, 3 to 11' }, other: { value: '1001110', is: 'somebody else’s code, just as long', opt: true, unsaid: '' } }, end: ({ other }) => (other ? 3 : 2),
    check: ({ data, code, other }) => (!bitsOk(data, 1, 4) ? 'write 1 to 4 bits' : !bitsOk(code, 3, 11) ? 'the code is 3 to 11 chips of 0 and 1' : other && (!bitsOk(other, 3, 11) || other.length !== code.length) ? 'the other code has to be as long as the first' : undefined),
    parts: ({ data, code, other }, z) => {
      const v = (s: string): number[] => [...s].map((c) => (c === '1' ? 1 : -1)), D = v(data), C = v(code), O = v(other), n = C.length, all = D.length * n, unit = 7.2 / all, sent = D.flatMap((d) => C.map((c) => d * c)), rows: [string, number[], string, number][] = [[z('数据', 'data'), D.flatMap((d) => C.map(() => d)), 'blue', 0], [z('码', 'code'), D.flatMap(() => C), 'green', 0], [z('发出去', 'sent'), sent, 'hot', 1], [z('再乘码', '× code'), sent.map((s, i) => s * C[i % n]!), 'blue', 2], ...(other ? [[z('乘别人的', '× other'), sent.map((s, i) => s * O[i % n]!), 'muted', 3] as [string, number[], string, number]] : [])]
      const sum = (row: readonly number[], k: number): number => row.slice(k * n, (k + 1) * n).reduce((a, b) => a + b, 0), wave = (row: readonly number[], y: number): string[] => row.flatMap((s, i) => [`${neat(i * unit)},${neat(y + s * 0.36)}`, `${neat((i + 1) * unit)},${neat(y + s * 0.36)}`])
      return [
        p('space', 'sheet', { x: [-2.1, 7.4], y: [neat(-1.25 * (rows.length - 1) - 1.35), 0.6] }), ...rows.flatMap(([name, row, tone, show], i) => [p('text', `n${i}`, { x: -0.2, y: neat(-1.25 * i), side: 'left', text: name, tone: 'ink', ...(show ? { show } : {}) }), p('poly', `w${i}`, { points: wave(row, -1.25 * i), open: true, thick: true, tone, ...(show ? { show } : {}) })]), ...range(D.length + 1).map((k) => p('line', `b${k}`, { x: neat(k * n * unit), y: 0.5, x2: neat(k * n * unit), y2: neat(-1.25 * (rows.length - 1) - 0.5), tone: 'muted', dash: true })),
        line(0, 2.7, neat(-1.25 * (rows.length - 1) - 1), z('一个比特配一整串码', 'one whole code for every bit')), line(1, 2.7, neat(-1.25 * (rows.length - 1) - 1), z('相乘以后变化快得多，占的频带宽', 'the product changes faster: a wider band')), line(2, 2.7, neat(-1.25 * (rows.length - 1) - 1), z('同一串码再乘一次，数据回来了', 'the same code again brings the data back'), !other), ...(other ? [line(3, 2.7, neat(-1.25 * (rows.length - 1) - 1), z('拿别人的码去乘，只剩一团乱', 'another code leaves only a jumble'), true)] : []),
        p('read', 'G', { is: n, text: z('扩了几倍', 'spread by') }), p('read', 'dB', { is: tidy(10 * Math.log10(n), 3), text: z('处理增益', 'processing gain'), unit: 'dB' }), p('read', 'mine', { is: 0, text: z('每段加起来', 'sum over each bit'), options: [D.map((_, k) => said(sum(rows[3]![1], k))).join(', ')], show: 2, ask: true }), ...(other ? [p('read', 'theirs', { is: 0, text: z('用别人的码', 'with the other code'), options: [D.map((_, k) => said(sum(rows[4]![1], k))).join(', ')], show: 3 })] : []),
      ]
    },
  }),
  material<{ how: string; n: number; B: number }>({
    name: 'share-channel', title: ['多路复用：一条路怎么分给几个人', 'Sharing one channel'], course: 'signals and control',
    cue: /(?:多路|频分|时分|码分|波分|信道)复用|\b(?:FDM|TDM|CDM|WDM)A?\b|多址(?:接入|方式)?|(?:frequency|time|code|wavelength)[- ]division multiplex|multiplexing|multiple access/i,
    shows: 'time across, frequency up, one colour for each user: by frequency they get strips, by time they take turns, by code they all use everything at once and are told apart by code',
    inputs: { how: { value: 'by time', pick: ['by frequency', 'by time', 'by code'] }, n: num(3, 2, 6, ['几个人', 'users'], { step: 1 }), B: num(12, 1e-6, 1e9, ['总带宽', 'whole band'], { step: 1, unit: 'MHz', opt: true, unsaid: 12 }) },
    parts: ({ how, n, B }, z) => {
      const N = Math.round(n), W = 7.6, H = 4.2, tones = ['blue', 'hot', 'green', 'violet', 'muted', 'ink'], cell = (id: string, x: number, y: number, w: number, h: number, k: number, text: string): Part => p('box', id, { x: neat(x + w / 2), y: neat(y + h / 2), w: neat(w * 0.97), h: neat(h * 0.95), square: true, fill: true, tone: tones[k]!, text }), name = (k: number): string => String.fromCharCode(65 + k), turns = N * Math.max(1, Math.floor(8 / N)), code = how === 'by code', time = how === 'by time'
      return [
        p('space', 'sheet', { x: [-1.1, 8.6], y: [-1.5, 5.1] }), p('arrow', 't', { x: 0, y: 0, x2: 8.2, y2: 0, tone: 'ink' }), p('arrow', 'f', { x: 0, y: 0, x2: 0, y2: 4.8, tone: 'ink' }), p('text', 'nt', { x: 7.7, y: -0.45, text: z('时间', 'time'), tone: 'ink' }), p('text', 'nf', { x: 0.15, y: 4.75, side: 'right', text: z('频率', 'frequency'), tone: 'ink' }),
        ...(time ? range(turns).map((i) => cell(`c${i}`, 0.1 + i * W / turns, 0.1, W / turns, H, i % N, name(i % N))) : code ? range(N).map((k) => cell(`c${k}`, 0.1 + k * 0.28, 0.1 + k * 0.28, W - (N - 1) * 0.28, H - (N - 1) * 0.28, k, k === N - 1 ? range(N).map(name).join(' + ') : '')) : range(N).map((k) => cell(`c${k}`, 0.1, 0.1 + k * H / N, W, H / N, k, name(k)))), p('text', 'say', { x: 4, y: -1.1, text: time ? z('轮流来：每人一小段时间，用满全部频带', 'in turns: a moment each, the whole band') : code ? z('一起来：靠各自的码分开', 'all at once, told apart by their codes') : z('各占一条：一直都在，只用一窄条', 'a strip each, all the time'), tone: 'ink' }),
        p('read', 'each', { is: time || code ? tidy(B) : tidy(B / N), text: z('每个人用的带宽', 'band each one uses'), unit: 'MHz', ask: true }), p('read', 'part', { is: time ? tidy(100 / N, 4) : 100, text: z('占的时间', 'share of the time'), unit: '%' }),
      ]
    },
  }),
  material<{ data: string; taps: string[] }>({
    name: 'rolling-code', title: ['卷积码：每个比特都牵着前面几个', 'A convolutional code'], course: 'signals and control',
    cue: /卷积(?:编)?码|(?:\(|（)\s*2\s*[,，]\s*1\s*[,，]\s*\d\s*(?:\)|）)|维特比|约束长度|convolutional (?:code|encoder)|viterbi|constraint length/i,
    shows: 'bits pushed one by one into a short register, and at every push two sums of chosen places are sent: each bit leaves its mark on several outputs, so a wrong one can be put right',
    inputs: { data: { value: '1011', is: 'the bits to send, 1 to 8' }, taps: { value: ['111', '101'], most: 3, is: 'which places each output adds, the newest first, like 111 and 101' } }, end: ({ data }) => data.length,
    check: ({ data, taps }) => (!bitsOk(data, 1, 8) ? 'write 1 to 8 bits' : taps.length < 2 || taps.some((t) => !bitsOk(t, 2, 5) || t.length !== taps[0]!.length) ? 'give 2 or 3 tap patterns of the same length, 2 to 5 places of 0 and 1' : undefined),
    parts: ({ data, taps }, z) => {
      const run = convCode(data, taps), m = taps[0]!.length, last = data.length, gap = 1.5, X = (i: number): number => neat((i - (m - 1) / 2) * gap), k = taps.length, ys = taps.map((_, j) => neat(k === 2 ? (j ? -1.9 : 1.9) : [1.9, -1.9, -3.1][j]!)), ox = neat(X(m - 1) + 1.5), low = k === 3 ? -4.4 : -3.2, cw = Math.min(0.62, 8.6 / (last * k))
      return [
        p('space', 'sheet', { x: [neat(Math.min(-4.5, X(0) - 2)), neat(Math.max(4.5, ox + 1))], y: [low - 1.3, 2.7] }), p('arrow', 'in', { x: neat(X(0) - 1.6), y: 0, x2: neat(X(0) - 0.6), y2: 0, tone: 'blue', thick: true }), ...range(m).map((i) => p('box', `b${i}`, { x: X(i), y: 0, w: 1.1, h: 0.85, square: true, tone: 'ink', ...(i ? {} : { fill: true }) })), ...range(m - 1).map((i) => p('arrow', `s${i}`, { x: neat(X(i) + 0.56), y: 0, x2: neat(X(i + 1) - 0.56), y2: 0, tone: 'muted' })),
        ...taps.flatMap((t, j) => { const y = ys[j]!, s = y > 0 ? 1 : -1, on = [...t].map((c, i) => (c === '1' ? i : -1)).filter((i) => i >= 0), from = Math.min(...on); return [p('line', `r${j}`, { x: X(from), y, x2: neat(ox - 0.33), y2: y, tone: 'green' }), ...on.map((i) => p('line', `t${j}_${i}`, { x: neat(X(i) + (j === 2 ? 0.2 : 0)), y: neat(0.43 * s), x2: neat(X(i) + (j === 2 ? 0.2 : 0)), y2: y, tone: 'green' })), p('circle', `p${j}`, { x: ox, y, r: 0.3, tone: 'green' }), p('text', `q${j}`, { x: ox, y, text: '+', tone: 'green' })] }),
        ...range(last + 1).flatMap((step) => { const reg = step ? run[step - 1]!.state : '0'.repeat(m), out = step ? run[step - 1]!.out : ''; return [...range(m).map((i) => p('text', `v${step}_${i}`, { x: X(i), y: 0, text: reg[i]!, big: true, tone: reg[i] === '1' ? 'hot' : 'ink', ...only(step, last) })), ...[...out].map((c, j) => p('text', `o${step}_${j}`, { x: neat(ox + 0.45), y: ys[j]!, side: 'right', text: c, big: true, tone: 'hot', ...only(step, last) }))] }),
        ...run.flatMap(({ out }, i) => [...out].map((c, j) => p('box', `c${i}_${j}`, { x: neat((i * k + j - (last * k - 1) / 2) * cw), y: low, w: neat(cw * 0.96), h: 0.6, square: true, fill: j % 2 === 0, tone: i % 2 ? 'blue' : 'hot', text: c, show: i + 1 }))), p('text', 'nc', { x: 0, y: low - 0.8, text: z('送出去的', 'what is sent'), tone: 'muted' }),
        p('read', 'rate', { is: 0, text: z('码率', 'rate'), options: [`1/${k}`] }), p('read', 'out', { is: 0, text: z('编出来', 'coded'), options: [run.map((r) => r.out).join(' ')], show: last, ask: true }),
      ]
    },
  }),
]
