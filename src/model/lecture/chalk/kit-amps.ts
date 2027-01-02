/** 电路和模电第二批：参考方向、网孔、受控源、双口、三种放大接法、多级、电流镜、功放、四种负反馈、积分微分、有源滤波、正弦振荡。 */
import { metric } from './kit-charge.js'
import { line, neat, num, p, range, said, through } from './kit-parts.js'
import { capacitor, ground, joint, opamp, pin, resistor, ripple, source, transistor, wire } from './kit-symbols.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const tidy = (v: number, n = 5): number => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-15 ? 0 : neat(t) }
const short = (v: number, n = 4): string => said(String(Number(v.toPrecision(n))))
/** 三种接法的放大倍数、输入输出电阻；电阻用 Ω，电流用 mA。 */
export function stageOf(how: string, I: number, beta: number, R: number, rb: number): { rbe: number; A: number; Ri: number; Ro: number } {
  const rbe = rb + (1 + beta) * 26 / I, k = 1 + beta
  return how === 'common emitter' ? { rbe, A: -beta * R / rbe, Ri: rbe, Ro: R } : how === 'common collector' ? { rbe, A: k * R / (rbe + k * R), Ri: rbe + k * R, Ro: 1 / (k / rbe + 1 / R) } : { rbe, A: beta * R / rbe, Ri: rbe / k, Ro: R }
}
/** 积分或微分电路一点点算过去，碰到电源就停住。 */
export function reshape(how: string, shape: string, RC: number, U: number, T: number, rail: number): { t: number; u: number; o: number }[] {
  const u = (t: number): number => { const s = ((t / T) % 1 + 1) % 1; return shape === 'sine' ? U * Math.sin(2 * Math.PI * s) : shape === 'square' ? (s < 0.5 ? U : -U) : s < 0.25 ? 4 * U * s : s < 0.75 ? U * (2 - 4 * s) : U * (4 * s - 4) }
  const n = 1200, h = 2.5 * T / n, cap = (v: number): number => Math.max(-rail, Math.min(rail, v)); let o = 0
  return range(n + 1).map((i) => { const t = i * h; if (how === 'integrator') { const now = o; o = cap(o - u(t + h / 2) * h / RC); return { t, u: u(t + h / 1000), o: now } } return { t, u: u(t + h / 1000), o: cap(-RC * (u(t + h * 0.6) - u(t + h * 0.4)) / (0.2 * h)) } })
}

export const AMPS: readonly Material[] = [
  material<{ u: number; i: number; how: string }>({
    name: 'chosen-way', title: ['参考方向：算出负数，就是反着来', 'Reference directions'], course: 'circuits',
    cue: /参考方向|关联参考|(?:吸收|发出|提供)(?:的)?功率|电压(?:和|与|、)电流.{0,6}方向|reference direction|passive sign|sign convention|(?:absorb|deliver|suppl)\w* power|power (?:absorbed|delivered|supplied)/i,
    shows: 'one element with the + side and the arrow we chose before knowing the answer, then what really happens: a minus sign turns the arrow round, and the sign of the power says who feeds whom',
    inputs: { u: num(6, -1e6, 1e6, ['选定方向下的 u', 'u as chosen'], { step: 1, unit: 'V' }), i: num(-2, -1e6, 1e6, ['选定方向下的 i', 'i as chosen'], { step: 0.5, unit: 'A' }), how: { value: 'into the + end', pick: ['into the + end', 'into the − end'], opt: true } }, end: 1,
    parts: ({ u, i, how }, z) => {
      const into = how === 'into the + end', P = (into ? 1 : -1) * u * i, right = into === i > 0, plusLeft = u > 0
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-2.6, 2.3] }), p('box', 'E', { x: 0, y: 0, w: 2.4, h: 1, square: true, fill: true, tone: 'muted', text: z('元件', 'element') }), wire('l', ['-4,0', '-1.2,0']), wire('r', ['1.2,0', '4,0']), ...[-4, 4].map((x, k) => joint(`j${k}`, x, 0)), p('text', 'up', { x: -1.55, y: 0.85, text: '+', big: true, tone: 'blue' }), p('text', 'u', { x: 0, y: 0.95, text: `u = ${short(u)} V`, tone: 'blue' }), p('text', 'um', { x: 1.55, y: 0.85, text: '−', big: true, tone: 'blue' }), p('arrow', 'i', into ? { x: -3.6, y: 0.35, x2: -2.2, y2: 0.35, tone: 'blue', thick: true } : { x: -2.2, y: 0.35, x2: -3.6, y2: 0.35, tone: 'blue', thick: true }), p('text', 'ni', { x: -2.9, y: 0.8, text: `i = ${short(i)} A`, tone: 'blue' }),
        ...(i ? [p('arrow', 'real', right ? { x: -3.6, y: -0.4, x2: -2.2, y2: -0.4, tone: 'hot', thick: true, show: 1 } : { x: -2.2, y: -0.4, x2: -3.6, y2: -0.4, tone: 'hot', thick: true, show: 1 })] : []), ...(u ? [p('text', 'rp', { x: plusLeft ? -1.55 : 1.55, y: -0.75, text: '+', big: true, tone: 'hot', show: 1 }), p('text', 'rm', { x: plusLeft ? 1.55 : -1.55, y: -0.75, text: '−', big: true, tone: 'hot', show: 1 })] : []), p('text', 'rn', { x: 0, y: -0.9, text: z('真实的方向', 'what really happens'), tone: 'hot', show: 1 }),
        line(0, 0, -2, z('蓝的是先随便选的，不用管对不对', 'blue: chosen first, right or not')), line(1, 0, -2, i * u < 0 || i < 0 || u < 0 ? z('算出负号：真实的和选的相反', 'a minus sign: really the other way') : z('都是正的：选的就是真实的', 'both positive: the choice was right'), true),
        p('read', 'P', { is: tidy(P), text: into ? 'p = ui' : 'p = −ui', unit: 'W', show: 1, ask: true }), p('read', 'so', { is: P > 0 ? 0 : P < 0 ? 1 : 2, text: z('这个元件在', 'the element'), options: z('吸收功率|发出功率|不吸也不发', 'takes in power|gives out power|does neither').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ U1: number; R1: number; R3: number; R2: number; U2: number }>({
    name: 'mesh-pair', title: ['网孔电流法：给每个圈一个电流', 'Mesh currents'], course: 'circuits',
    cue: /网孔(?:电流|方程|分析)?|回路电流法|自电阻|互电阻|mesh (?:current|analysis|equation)|loop[- ]current/i,
    shows: 'two loops with a resistor shared between them: one current drawn round each, one equation from each loop, and the shared branch carries the difference of the two',
    inputs: { U1: num(10, -1e6, 1e6, ['左边电源', 'left source'], { step: 1, unit: 'V' }), R1: num(2, 0, 1e6, ['左边电阻 R₁', 'left resistor R₁'], { step: 1, unit: 'Ω' }), R3: num(2, 0.001, 1e6, ['中间共用的 R₃', 'shared resistor R₃'], { step: 1, unit: 'Ω' }), R2: num(1, 0, 1e6, ['右边电阻 R₂', 'right resistor R₂'], { step: 1, unit: 'Ω' }), U2: num(3, -1e6, 1e6, ['右边电源（正端朝上）', 'right source, + on top'], { step: 1, unit: 'V' }) }, end: 2,
    check: ({ R1, R2, R3 }) => ((R1 + R3) * (R2 + R3) - R3 * R3 <= 0 ? 'R₁ and R₂ cannot both be zero' : undefined),
    parts: ({ U1, R1, R3, R2, U2 }, z) => {
      const det = (R1 + R3) * (R2 + R3) - R3 * R3, I1 = (U1 * (R2 + R3) - R3 * U2) / det, I2 = (-(R1 + R3) * U2 + R3 * U1) / det
      return [
        p('space', 'sheet', { x: [-5, 5], y: [-3.6, 2.5] }), ...source('U1', -3.4, 0, `${short(U1)} V`, 'V'), ...resistor('R1', -1.7, 1.6, `R₁ = ${short(R1)} Ω`), ...resistor('R3', 0, 0, '', true, { tone: 'hot' }), p('text', 'nR3', { x: 0, y: 1.05, side: 'right', text: ` R₃ = ${short(R3)} Ω`, tone: 'hot' }), ...resistor('R2', 1.7, 1.6, `R₂ = ${short(R2)} Ω`), ...source('U2', 3.4, 0, `${short(U2)} V`, 'V', false, {}, 'right'),
        wire('a', ['-3.4,0.42', '-3.4,1.6', '-2.2,1.6']), wire('b', ['-1.2,1.6', '1.2,1.6']), wire('c', ['2.2,1.6', '3.4,1.6', '3.4,0.42']), wire('d', ['-3.4,-0.42', '-3.4,-1.6', '3.4,-1.6', '3.4,-0.42']), wire('e', ['0,1.6', '0,0.5']), wire('f', ['0,-0.5', '0,-1.6']), joint('j1', 0, 1.6), joint('j2', 0, -1.6),
        ...([[-1.7, 'I₁', 'blue'], [1.7, 'I₂', 'green']] as const).flatMap(([x, t, tone], i) => [p('arc', `m${i}`, { x, y: -0.15, r: 0.72, from: 150, to: -120, arrow: true, tone }), p('text', `n${i}`, { x, y: -0.15, text: t, big: true, tone })]), line(0, 0, -2.6, z('每个圈设一个电流，都顺时针', 'one current per loop, both clockwise')),
        p('text', 'q1', { x: 0, y: -2.3, text: `${short(R1 + R3)} I₁ − ${short(R3)} I₂ = ${short(U1)}`, tone: 'blue', show: 1 }), p('text', 'q2', { x: 0, y: -3, text: `−${short(R3)} I₁ + ${short(R2 + R3)} I₂ = ${short(-U2)}`, tone: 'green', show: 1 }),
        p('read', 'I1', { is: tidy(I1), text: 'I₁', unit: 'A', show: 1 }), p('read', 'I2', { is: tidy(I2), text: 'I₂', unit: 'A', show: 1 }), p('read', 'I3', { is: tidy(I1 - I2), text: z('中间往下的 I₁−I₂', 'down the middle I₁−I₂'), unit: 'A', show: 2, ask: true }),
      ]
    },
  }),
  material<{ how: string; gain: number; c: number; RL: number }>({
    name: 'led-source', title: ['受控源：给多少，由别处说了算', 'Dependent sources'], course: 'circuits',
    cue: /受控(?:电压|电流)?源|(?:电压|电流)控制(?:的)?(?:电压|电流)源|\b(?:VCVS|VCCS|CCVS|CCCS)\b|(?:dependent|controlled) (?:voltage |current )?source/i,
    shows: 'the quantity on the left decides what the diamond on the right gives: a fixed multiple of it, whatever load is hung on; set the left one to zero and the source is gone',
    inputs: { how: { value: 'VCVS', pick: ['VCVS', 'VCCS', 'CCVS', 'CCCS'] }, gain: num(5, -1e6, 1e6, ['倍数', 'factor'], { step: 1, is: 'V/V, A/V, V/A or A/A by kind' }), c: num(2, -1e6, 1e6, ['左边的控制量', 'the controlling amount'], { step: 0.5, is: 'volts or amperes by kind' }), RL: num(10, 0.001, 1e7, ['右边的负载', 'load'], { step: 1, unit: 'Ω' }) },
    parts: ({ how, gain, c, RL }, z) => {
      const byV = how[0] === 'V', giveV = how[2] === 'V', out = gain * c, u = giveV ? out : out * RL, i = giveV ? out / RL : out, [su, mark] = [byV ? 'V' : 'A', byV ? 'u₁' : 'i₁']
      return [
        p('space', 'sheet', { x: [-4.7, 5], y: [-2.5, 2.3] }), p('box', 'case', { x: -0.65, y: 0, w: 5.3, h: 3.3, tone: 'muted', dash: true }), ...[1.1, -1.1].map((y, k) => p('circle', `t${k}`, { x: -4.2, y, r: 0.07, tone: 'blue' })), ...(byV ? [wire('a1', ['-4.13,1.1', '-2.2,1.1']), wire('a2', ['-4.13,-1.1', '-2.2,-1.1']), p('text', 'up', { x: -2.2, y: 0.7, text: '+', tone: 'blue' }), p('text', 'um', { x: -2.2, y: -0.7, text: '−', tone: 'blue' }), p('text', 'u', { x: -1.9, y: 0, text: `u₁ = ${short(c)} V`, tone: 'blue' })] : [wire('a', ['-4.13,1.1', '-2.8,1.1', '-2.8,-1.1', '-4.13,-1.1']), p('arrow', 'ia', { x: -2.8, y: 0.55, x2: -2.8, y2: -0.35, tone: 'blue', thick: true }), p('text', 'u', { x: -2.6, y: 0.1, side: 'right', text: `i₁ = ${short(c)} A`, tone: 'blue' })]),
        ...source('D', 1.2, 0, '', giveV ? 'V' : 'I', true, { tone: 'hot' }), p('text', 'nD', { x: 0.5, y: 1.15, text: `${short(gain)} ${mark}`, tone: 'hot' }), wire('b', ['1.2,0.5', '1.2,1.1', '3.4,1.1', '3.4,0.5']), wire('d', ['1.2,-0.5', '1.2,-1.1', '3.4,-1.1', '3.4,-0.5']), ...resistor('RL', 3.4, 0, `${short(RL)} Ω`, true), p('arrow', 'io', { x: 2, y: 1.4, x2: 2.9, y2: 1.4, tone: 'green', thick: true }), p('text', 'nio', { x: 3.1, y: 1.45, side: 'right', text: 'i₂', tone: 'green' }),
        p('text', 'say', { x: 0, y: -2.1, text: z('左边变成 0，右边也跟着没有', 'left at zero, and the right is gone too'), tone: 'ink' }),
        p('read', 'give', { is: tidy(out), text: z('右边给出', 'the source gives'), unit: giveV ? 'V' : 'A', ask: true }), p('read', 'u2', { is: tidy(u), text: 'u₂', unit: 'V' }), p('read', 'i2', { is: tidy(i), text: 'i₂', unit: 'A' }), p('read', 'unit', { is: 0, text: z('倍数的单位', 'unit of the factor'), options: [`${giveV ? 'V' : 'A'}/${su}`] }),
      ]
    },
  }),
  material<{ Za: number; Zb: number; Zc: number; I1: number; I2: number }>({
    name: 'port-pair', title: ['双口网络：只看两头，里面不管', 'A two-port and its Z parameters'], course: 'circuits',
    cue: /(?:双|二)(?:端)?口(?:网络)?|[ZYHzyh]\s*参数|T\s*形(?:网络|等效)|two[- ]port|(?:Z|Y|h|ABCD)[- ]parameters?|impedance parameters/i,
    shows: 'a box with two pairs of terminals: open one side, feed the other, and two of its four numbers can be read off; do it again from the other side for the last two',
    inputs: { Za: num(2, 0, 1e6, ['左臂', 'left arm'], { step: 1, unit: 'Ω' }), Zb: num(3, 0, 1e6, ['右臂', 'right arm'], { step: 1, unit: 'Ω' }), Zc: num(4, 0.001, 1e6, ['中间竖着的', 'middle'], { step: 1, unit: 'Ω' }), I1: num(1, -1e5, 1e5, ['左边流进', 'current in at left'], { step: 0.5, unit: 'A', opt: true, unsaid: 1 }), I2: num(0.5, -1e5, 1e5, ['右边流进', 'current in at right'], { step: 0.5, unit: 'A', opt: true, unsaid: 0.5 }) }, end: 3,
    parts: ({ Za, Zb, Zc, I1, I2 }, z) => {
      const way = (k: number): Record<string, number> => ({ show: k, hide: k + 1 })
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-3, 2.3] }), p('box', 'case', { x: 0, y: 0.1, w: 6.2, h: 3, tone: 'muted', dash: true }), ...resistor('Za', -1.6, 1.1, `${short(Za)} Ω`), ...resistor('Zb', 1.6, 1.1, `${short(Zb)} Ω`), ...resistor('Zc', 0, 0, `${short(Zc)} Ω`, true), wire('a', ['-4,1.1', '-2.1,1.1']), wire('b', ['-1.1,1.1', '1.1,1.1']), wire('c', ['2.1,1.1', '4,1.1']), wire('d', ['0,1.1', '0,0.5']), wire('e', ['0,-0.5', '0,-1.1']), wire('f', ['-4,-1.1', '4,-1.1']), joint('j1', 0, 1.1), joint('j2', 0, -1.1), ...[[-4, 1.1], [-4, -1.1], [4, 1.1], [4, -1.1]].map(([x, y], k) => p('circle', `t${k}`, { x: x!, y: y!, r: 0.07, tone: 'blue' })), p('text', 'u1', { x: -4, y: 0, text: 'U₁', big: true, tone: 'blue' }), p('text', 'u2', { x: 4, y: 0, text: 'U₂', big: true, tone: 'green' }),
        p('poly', 'loop1', { points: ['-3.6,0.8', '-0.4,0.8', '-0.4,-0.8', '-3.6,-0.8'], open: true, thick: true, tone: 'blue', ...way(1) }), p('poly', 'loop2', { points: ['3.6,0.8', '0.4,0.8', '0.4,-0.8', '3.6,-0.8'].map((s) => s), open: true, thick: true, tone: 'green', ...way(2) }), p('text', 'o1', { x: 4, y: 1.65, text: z('空着', 'open'), tone: 'hot', ...way(1) }), p('text', 'o2', { x: -4, y: 1.65, text: z('空着', 'open'), tone: 'hot', ...way(2) }),
        line(0, 0, -2.4, z('外面只看得到两对接头', 'outside, only two pairs of terminals')), line(1, 0, -2.4, z('右边空着，从左边送电流', 'right side open, current in at the left')), line(2, 0, -2.4, z('左边空着，从右边送电流', 'left side open, current in at the right')), line(3, 0, -2.4, 'U₁ = Z₁₁I₁ + Z₁₂I₂', true),
        p('read', 'Z11', { is: tidy(Za + Zc), text: 'Z₁₁ = U₁/I₁', unit: 'Ω', show: 1 }), p('read', 'Z21', { is: tidy(Zc), text: 'Z₂₁ = U₂/I₁', unit: 'Ω', show: 1 }), p('read', 'Z22', { is: tidy(Zb + Zc), text: 'Z₂₂ = U₂/I₂', unit: 'Ω', show: 2 }), p('read', 'Z12', { is: tidy(Zc), text: 'Z₁₂ = U₁/I₂', unit: 'Ω', show: 2 }), p('read', 'U1', { is: tidy((Za + Zc) * I1 + Zc * I2), text: z(`送 ${short(I1)}、${short(I2)} A 时 U₁`, `U₁ at ${short(I1)}, ${short(I2)} A`), unit: 'V', show: 3, ask: true }), p('read', 'U2', { is: tidy(Zc * I1 + (Zb + Zc) * I2), text: 'U₂', unit: 'V', show: 3 }),
      ]
    },
  }),
  material<{ how: string; I: number; beta: number; R: number; rb: number; u: number }>({
    name: 'three-stages', title: ['共射、共集、共基：从哪儿进，从哪儿出', 'Common emitter, collector and base'], course: 'circuits',
    cue: /共(?:基|集(?:电极)?|射)(?:极|电极)?(?:放大|接法|组态|电路)|(?:射极|电压)跟随器.{0,6}三极管|射极输出器|三种(?:基本)?(?:组态|接法|放大电路)|common[- ](?:base|collector|emitter)|emitter follower/i,
    shows: 'what the signal sees of one transistor stage: which lead it goes in by, which it comes out of and which is tied to ground, whether it turns over, and how hard it is to drive',
    inputs: { how: { value: 'common base', pick: ['common emitter', 'common collector', 'common base'] }, I: num(1, 0.001, 1e4, ['发射极静态电流', 'emitter current'], { step: 0.1, unit: 'mA' }), beta: num(100, 1, 1e4, ['电流放大倍数 β', 'current gain β'], { step: 10 }), R: num(3, 0.001, 1e5, ['出口的总电阻', 'total load there'], { step: 0.5, unit: 'kΩ' }), rb: num(200, 0, 1e4, ['基区电阻', 'base resistance'], { step: 50, unit: 'Ω', opt: true, unsaid: 200 }), u: num(5, 1e-6, 1e6, ['输入幅度', 'input amplitude'], { step: 1, unit: 'mV', opt: true, unsaid: 5 }) },
    parts: ({ how, I, beta, R, rb, u }, z) => {
      const s = stageOf(how, I, beta, R * 1000, rb), ce = how === 'common emitter', cc = how === 'common collector', out = cc ? -1 : 1.1, rail = cc ? -2.5 : -2.1
      return [
        p('space', 'sheet', { x: [-4.9, 5], y: [-3.1, 2.7] }), ...transistor('T', 0, 0), ...(how === 'common base' ? [wire('in', ['-3.1,-1.2', '0.5,-1.2', '0.5,-0.7']), wire('bg', ['-0.5,0', '-1.3,0', '-1.3,-0.3']), ...ground('gb', -1.3, -0.3), ...pin('I', -3.17, -1.2, 'uᵢ', 'left')] : [wire('in', ['-3.1,0', '-0.5,0']), ...pin('I', -3.17, 0, 'uᵢ', 'left')]), ...(cc ? [wire('cg', ['0.5,0.7', '0.5,1.3', '1.4,1.3', '1.4,0.95']), ...ground('gc', 1.4, 0.95)] : [wire('cu', ['0.5,0.7', `0.5,${out}`])]), ...(ce ? [wire('eg', ['0.5,-0.7', `0.5,${rail}`]), ...ground('ge', 0.5, rail)] : cc ? [wire('eo', ['0.5,-0.7', '0.5,-1'])] : []),
        wire('o', [`0.5,${out}`, `3.3,${out}`]), ...pin('O', 3.37, out, 'uₒ', 'right', { tone: 'hot' }), joint('j', 2.2, out), wire('r1', [`2.2,${out}`, `2.2,${neat((out + rail) / 2 + 0.5)}`]), ...resistor('R', 2.2, neat((out + rail) / 2), `${short(R)} kΩ`, true), wire('r2', [`2.2,${neat((out + rail) / 2 - 0.5)}`, `2.2,${rail}`]), ...ground('gr', 2.2, rail), ...ripple('wi', -3.4, how === 'common base' ? -0.1 : 1.1, 1.6, 0.45, true, 'blue'), ...ripple('wo', 3.9, cc ? 0.1 : 2, 1.6, 0.45, !ce, 'hot'),
        p('read', 'A', { is: tidy(s.A, 4), text: z('放大倍数', 'gain'), ask: true }), p('read', 'out', { is: 0, text: z(`${short(u)} mV 进，出来`, `${short(u)} mV in gives`), options: [metric(Math.abs(s.A) * u / 1000, 'V')] }), p('read', 'Ri', { is: 0, text: z('输入电阻', 'input resistance'), options: [metric(s.Ri, 'Ω')] }), p('read', 'Ro', { is: 0, text: z('输出电阻', 'output resistance'), options: [metric(s.Ro, 'Ω')] }), p('read', 'flip', { is: ce ? 0 : 1, text: z('波形', 'the wave'), options: z('倒过来|不倒', 'turns over|stays upright').split('|') }),
      ]
    },
  }),
  material<{ stages: string[]; Rs: number; RL: number; u: number }>({
    name: 'stage-chain', title: ['多级放大：一级接一级，接头处要打折', 'Several amplifier stages in a row'], course: 'circuits',
    cue: /多级(?:放大|电路)|级联(?:放大)?|(?:前|后)级.{0,8}(?:输入|输出)电阻|级间耦合|multi[- ]?stage|cascad(?:e|ed|ing) (?:amplifier|stage)|loading (?:effect|between stages)/i,
    shows: 'each stage multiplies, but at every join part of the signal is lost across the output resistance before it: the total is all the gains times all the shares that get through',
    inputs: { stages: { value: ['-100 1 3', '-50 2 2'], most: 4, is: 'one stage each: "gain Ri Ro", gain with nothing connected, kΩ' }, Rs: num(0.25, 0, 1e5, ['信号源内阻', 'source resistance'], { step: 0.25, unit: 'kΩ', opt: true, unsaid: 0 }), RL: num(2, 0.0001, 1e6, ['负载', 'load'], { step: 1, unit: 'kΩ' }), u: num(0.1, 1e-9, 1e6, ['信号幅度', 'signal amplitude'], { step: 0.1, unit: 'mV', opt: true, unsaid: 1 }) },
    check: ({ stages }) => { const v = stages.map((s) => s.trim().split(/[\s,，]+/).map(Number)); return v.some((q) => q.length !== 3 || !q.every(Number.isFinite) || !(q[1]! > 0) || q[2]! < 0) ? 'write each stage as "-100 1 3": gain, Ri, Ro in kΩ' : undefined },
    parts: ({ stages, Rs, RL, u }, z) => {
      const v = stages.map((s) => s.trim().split(/[\s,，]+/).map(Number) as [number, number, number]), n = v.length, share = range(n + 1).map((i) => { const before = i ? v[i - 1]![2] : Rs, after = i < n ? v[i]![1] : RL; return after / (after + before) }), total = v.reduce((a, [g], i) => a * g * share[i]!, 1) * share[n]!, step = 9.4 / (n + 1), X = (i: number): number => neat(-4.7 + step * (i + 0.95)), w = Math.min(1.5, step * 0.58); let now = u / 1000
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-2.3, 1.7] }), p('text', 'src', { x: -4.7, y: 0, side: 'right', text: z('信号', 'signal'), tone: 'blue' }), ...v.flatMap(([g], i) => { const a = now * share[i]!; now = a * g; const left = i ? neat(X(i - 1) + w / 2) : -3.6, right = neat(X(i) - w / 2); return [p('arrow', `a${i}`, { x: left, y: 0, x2: right, y2: 0, tone: 'ink' }), p('text', `s${i}`, { x: neat((left + right) / 2), y: -0.95, text: `×${short(share[i]!, 2)}`, tone: 'hot' }), p('box', `b${i}`, { x: X(i), y: 0, w: neat(w), h: 1.1, fill: true, tone: 'blue', text: `×${short(g)}` }), p('text', `v${i}`, { x: X(i), y: 1.05, text: metric(Math.abs(now), 'V'), tone: 'green' })] }), p('arrow', 'end', { x: neat(X(n - 1) + w / 2), y: 0, x2: 4, y2: 0, tone: 'ink' }), p('text', 'se', { x: neat((X(n - 1) + w / 2 + 4) / 2), y: -0.95, text: `×${short(share[n]!, 2)}`, tone: 'hot' }), p('text', 'load', { x: 4.05, y: 0, side: 'right', text: z('负载', 'load'), tone: 'blue' }),
        p('text', 'say', { x: 0, y: -1.85, text: z('橙色是接头处剩下的那一份', 'orange: the share that gets through a join'), tone: 'ink' }), p('read', 'A', { is: tidy(total), text: z('从头到尾的放大倍数', 'gain from end to end'), ask: true }), p('read', 'dB', { is: tidy(20 * Math.log10(Math.abs(total)), 4), text: z('合', 'that is'), unit: 'dB' }), p('read', 'out', { is: 0, text: z('负载上', 'at the load'), options: [metric(Math.abs(total) * u / 1000, 'V')] }),
      ]
    },
  }),
  material<{ V: number; R: number; beta: number; size: number }>({
    name: 'twin-mirror', title: ['电流镜：一边定多少，另一边照着来', 'The current mirror'], course: 'circuits',
    cue: /电流镜|镜像电流源|(?:微|比例)?电流源电路|恒流源.{0,8}(?:三极管|偏置)|current mirror|widlar|current source.{0,10}(?:transistor|bias)/i,
    shows: 'two matched transistors with their bases tied together: the resistor sets the current on the left, both get the same base voltage, so the right one carries the same current whatever hangs above it',
    inputs: { V: num(12, 1, 1000, ['电源', 'supply'], { step: 1, unit: 'V' }), R: num(11.3, 0.001, 1e5, ['定电流的电阻', 'setting resistor'], { step: 0.5, unit: 'kΩ' }), beta: num(100, 1, 1e5, ['β', 'β'], { step: 10, opt: true, unsaid: 100 }), size: num(1, 0.01, 1000, ['右管是左管的几倍大', 'size of the right one'], { step: 1, opt: true, unsaid: 1 }) }, end: 1,
    parts: ({ V, R, beta, size }, z) => {
      const I = (V - 0.7) / R, out = I * size / (1 + (1 + size) / beta)
      return [
        p('space', 'sheet', { x: [-4.6, 4.7], y: [-3.4, 3.2] }), ...transistor('A', -1.5, -0.9, -1), ...transistor('B', 1.5, -0.9), wire('bb', ['-1,-0.9', '1,-0.9']), joint('j', 0, -0.9), wire('tie', ['0,-0.9', '0,0.2', '-2,0.2']), joint('k', -2, 0.2), wire('l1', ['-2,-0.2', '-2,0.7']), ...resistor('R', -2, 1.2, '', true), p('text', 'nR', { x: -2.35, y: 1.2, side: 'left', text: `${short(R)} kΩ`, tone: 'ink' }), wire('l2', ['-2,1.7', '-2,2.4', '2,2.4', '2,1.7']), p('text', 'nV', { x: 0, y: 2.75, text: `+${short(V)} V`, tone: 'ink' }), p('box', 'load', { x: 2, y: 1.2, w: 1.2, h: 1, square: true, tone: 'muted', text: z('负载', 'load') }), wire('r1', ['2,0.7', '2,-0.2']), wire('e', ['-2,-1.6', '-2,-2.1', '2,-2.1', '2,-1.6']), wire('e2', ['0,-2.1', '0,-2.3']), ...ground('g', 0, -2.3),
        p('arrow', 'I1', { x: -2.35, y: 0.55, x2: -2.35, y2: -0.35, tone: 'blue', thick: true }), p('text', 'n1', { x: -2.5, y: 0.1, side: 'left', text: metric(I / 1000, 'A'), tone: 'blue' }), p('arrow', 'I2', { x: 2.35, y: 0.55, x2: 2.35, y2: -0.35, tone: 'hot', thick: true, show: 1 }), p('text', 'n2', { x: 2.5, y: 0.1, side: 'right', text: metric(out / 1000, 'A'), tone: 'hot', show: 1 }),
        line(0, 0, -3.05, z('左边的电流由电阻定下来', 'the resistor sets the left current')), line(1, 0, -3.05, z('两管基极电压一样，右边照着来', 'same base voltage: the right one follows'), true), p('read', 'I', { is: tidy(I), text: '(V − 0.7)/R', unit: 'mA' }), p('read', 'out', { is: tidy(out), text: z('右边的电流', 'current on the right'), unit: 'mA', show: 1, ask: true }), p('read', 'off', { is: tidy(100 * (1 - out / (I * size)), 3), text: z('被基极分走', 'lost to the bases'), unit: '%', show: 1 }),
      ]
    },
  }),
  material<{ V: number; RL: number; U: number }>({
    name: 'push-pair', title: ['功率放大：两只管子各管半边', 'A push-pull power stage'], course: 'circuits',
    cue: /功率放大(?:电路|器)?|功放.{0,10}(?:效率|管耗|输出功率)|最大输出功率|管耗|(?:OCL|OTL).{0,10}(?:效率|功率)|power amplifier|(?:efficiency|dissipation) of (?:a |the )?(?:class|amplifier|output stage)|output stage/i,
    shows: 'the upper transistor feeds the load during the positive half, the lower one during the negative half, and how much of what the supply gives reaches the load',
    inputs: { V: num(12, 0.1, 1e4, ['电源 ±', 'supply ±'], { step: 1, unit: 'V' }), RL: num(8, 0.01, 1e6, ['负载', 'load'], { step: 1, unit: 'Ω' }), U: num(9, 0.001, 1e4, ['输出峰值', 'output peak'], { step: 1, unit: 'V', opt: true, unsaid: (v) => v.V as number }) }, end: 2,
    check: ({ V, U }) => (U > V ? 'the output peak cannot be higher than the supply' : undefined),
    parts: ({ V, RL, U }, z) => {
      const Po = U * U / 2 / RL, Pv = 2 * V * U / Math.PI / RL, peak = U / RL, on = (k: number): Record<string, number> => (k ? { show: 1, hide: 2 } : { hide: 1 })
      return [
        p('space', 'top', { x: [-4.4, 4.9], y: [-3, 3.1] }), ...transistor('A', 0, 1.2, 1, false, { in: 'top' }), ...transistor('B', 0, -1.2, 1, true, { in: 'top' }), wire('c1', ['0.5,1.9', '0.5,2.4'], { in: 'top' }), wire('c2', ['0.5,-1.9', '0.5,-2.4'], { in: 'top' }), p('text', 'v1', { x: 0.7, y: 2.45, side: 'right', text: `+${short(V)} V`, tone: 'ink', in: 'top' }), p('text', 'v2', { x: 0.7, y: -2.45, side: 'right', text: `−${short(V)} V`, tone: 'ink', in: 'top' }), wire('m', ['0.5,0.5', '0.5,-0.5'], { in: 'top' }), joint('j', 0.5, 0, { in: 'top' }), wire('o', ['0.5,0', '2.6,0', '2.6,-0.4'], { in: 'top' }), ...resistor('RL', 2.6, -0.9, `${short(RL)} Ω`, true, { in: 'top' }), wire('rg', ['2.6,-1.4', '2.6,-1.7'], { in: 'top' }), ...ground('g', 2.6, -1.7, { in: 'top' }), wire('b', ['-0.5,1.2', '-1.4,1.2', '-1.4,-1.2', '-0.5,-1.2'], { in: 'top' }), joint('k', -1.4, 0, { in: 'top' }), wire('i', ['-3,0', '-1.4,0'], { in: 'top' }), ...pin('I', -3.07, 0, 'uᵢ', 'left', { in: 'top' }),
        wire('p1', ['0.5,2.4', '0.5,0', '2.6,0', '2.6,-1.6'], { tone: 'hot', thick: true, in: 'top', ...on(0) }), wire('p2', ['2.6,-1.6', '2.6,0', '0.5,0', '0.5,-2.4'], { tone: 'blue', thick: true, in: 'top', ...on(1) }), p('arrow', 'h1', { x: 1, y: 0.3, x2: 2.2, y2: 0.3, tone: 'hot', thick: true, in: 'top', ...on(0) }), p('arrow', 'h2', { x: 2.2, y: 0.3, x2: 1, y2: 0.3, tone: 'blue', thick: true, in: 'top', ...on(1) }),
        p('axes', 'low', { x: [0, 2.4], y: [neat(-peak * 1.3), neat(peak * 1.3)], xLabel: 't / T', yLabel: z('负载电流 / A', 'load current / A') }), ...range(4).map((i) => p('curve', `w${i}`, { y: `${neat(peak)}*sin(2*pi*x)`, from: i / 2, to: i / 2 + 0.5, tone: i % 2 ? 'blue' : 'hot', thick: true, in: 'low', ...(i % 2 ? { show: 1 } : {}) })),
        p('read', 'Po', { is: tidy(Po), text: z('负载得到 U²/2R', 'load gets U²/2R'), unit: 'W', show: 2, ask: true }), p('read', 'Pv', { is: tidy(Pv), text: z('电源给出', 'supply gives'), unit: 'W', show: 2 }), p('read', 'eta', { is: tidy(100 * Po / Pv, 4), text: z('效率', 'efficiency'), unit: '%', show: 2 }), p('read', 'PT', { is: tidy((Pv - Po) / 2), text: z('每只管子发热', 'heat in each transistor'), unit: 'W', show: 2 }),
      ]
    },
  }),
  material<{ how: string; D: number; Ri: number; Ro: number }>({
    name: 'four-feedbacks', title: ['四种负反馈：进口怎么接，出口取什么', 'The four kinds of negative feedback'], course: 'circuits',
    cue: /(?:电压|电流)(?:串联|并联)(?:负)?反馈|四种(?:组态|负反馈)|反馈(?:的)?(?:组态|类型)|(?:串联|并联)反馈|负反馈.{0,10}(?:输入|输出)电阻|(?:series|shunt)[- ](?:series|shunt)|(?:voltage|current)[- ](?:series|shunt) feedback|feedback (?:topolog|configuration)/i,
    shows: 'the amplifier and the way back from its output: how the input side is joined decides the input resistance, what is taken at the output decides which quantity is held steady',
    inputs: { how: { value: 'voltage series', pick: ['voltage series', 'voltage shunt', 'current series', 'current shunt'] }, D: num(100, 1, 1e9, ['反馈深度 1 + AF', 'amount of feedback 1 + AF'], { step: 10 }), Ri: num(10, 1e-6, 1e9, ['原来的输入电阻', 'input resistance before'], { step: 1, unit: 'kΩ', opt: true, unsaid: 10 }), Ro: num(1, 1e-6, 1e9, ['原来的输出电阻', 'output resistance before'], { step: 1, unit: 'kΩ', opt: true, unsaid: 1 }) },
    parts: ({ how, D, Ri, Ro }, z) => {
      const volt = how.startsWith('voltage'), series = how.endsWith('series'), nearA = { tone: 'green', thick: true }, nearB = { tone: 'hot', thick: true }
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-2.9, 2.3] }), p('box', 'A', { x: 0, y: 1.1, w: 2.2, h: 1.3, square: true, fill: true, tone: 'blue', text: 'A' }), p('box', 'F', { x: 0, y: -1.1, w: 2.2, h: 1.3, square: true, fill: true, tone: 'hot', text: 'F' }), ...pin('i1', -4, 1.4, z('进', 'in'), 'above'), ...pin('i2', -4, -1.4, '', 'below'),
        ...(series ? [wire('a', ['-3.93,1.4', '-1.1,1.4']), wire('b', ['-1.1,0.8', '-2.2,0.8', '-2.2,-0.8', '-1.1,-0.8'], nearA), wire('c', ['-3.93,-1.4', '-1.1,-1.4'])] : [wire('a', ['-3.93,1.4', '-1.1,1.4']), wire('b', ['-2.9,1.4', '-2.9,-0.8', '-1.1,-0.8'], nearA), joint('ja', -2.9, 1.4), wire('b2', ['-1.1,0.8', '-1.9,0.8', '-1.9,-1.4']), joint('jb', -1.9, -1.4), wire('c', ['-3.93,-1.4', '-1.1,-1.4'])]),
        ...(volt ? [wire('d', ['1.1,1.4', '3.6,1.4', '3.6,0.5']), wire('e', ['2.8,1.4', '2.8,-0.8', '1.1,-0.8'], nearB), joint('jc', 2.8, 1.4), wire('f', ['1.1,0.8', '1.9,0.8', '1.9,-1.4']), joint('jd', 1.9, -1.4), wire('g', ['1.1,-1.4', '3.6,-1.4', '3.6,-0.5'])] : [wire('d', ['1.1,1.4', '3.6,1.4', '3.6,0.5']), wire('e', ['3.6,-0.5', '3.6,-0.8', '1.1,-0.8'], nearB), wire('f', ['1.1,0.8', '2.2,0.8', '2.2,-1.4', '1.1,-1.4'])]), ...resistor('RL', 3.6, 0, z('负载', 'load'), true),
        p('text', 'say', { x: 0, y: -2.45, text: z(`绿：${series ? '串在输入里，比电压' : '并在输入上，比电流'}`, `green: ${series ? 'in series, comparing voltages' : 'in parallel, comparing currents'}`), tone: 'green' }), p('read', 'hold', { is: volt ? 0 : 1, text: z('稳住的是', 'what is held steady'), options: z('输出电压|输出电流', 'output voltage|output current').split('|'), ask: true }), p('read', 'Ri', { is: 0, text: z('输入电阻变成', 'input resistance becomes'), options: [metric((series ? Ri * D : Ri / D) * 1000, 'Ω')] }), p('read', 'Ro', { is: 0, text: z('输出电阻变成', 'output resistance becomes'), options: [metric((volt ? Ro / D : Ro * D) * 1000, 'Ω')] }),
      ]
    },
  }),
  material<{ how: string; shape: string; R: number; C: number; U: number; T: number; rail: number }>({
    name: 'rc-reshape', title: ['积分和微分运放：把波形变个样', 'Op-amp integrator and differentiator'], course: 'circuits',
    cue: /(?:积分|微分)(?:运放|运算电路|放大器|电路|器)|运放.{0,10}(?:积分|微分)|方波.{0,8}(?:变成|变|得到)三角波|op[- ]?amp.{0,10}(?:integrat|differentiat)|(?:integrator|differentiator)(?: circuit| op[- ]?amp)?|square wave.{0,12}triang/i,
    shows: 'the circuit with its capacitor, and the input wave with the output under it: the integrator adds up the input, the differentiator follows its slope, both turned over',
    inputs: { how: { value: 'integrator', pick: ['integrator', 'differentiator'] }, shape: { value: 'square', pick: ['square', 'triangle', 'sine'], opt: true }, R: num(10, 1e-6, 1e6, ['电阻', 'resistor'], { step: 1, unit: 'kΩ' }), C: num(0.1, 1e-6, 1e6, ['电容', 'capacitor'], { step: 0.05, unit: 'μF' }), U: num(2, 1e-6, 1000, ['输入幅度', 'input amplitude'], { step: 0.5, unit: 'V' }), T: num(4, 1e-6, 1e7, ['周期', 'period'], { step: 0.5, unit: 'ms' }), rail: num(12, 0.1, 1000, ['电源 ±', 'supply ±'], { step: 1, unit: 'V', opt: true, unsaid: 12 }) },
    check: ({ how, shape }) => (how === 'differentiator' && shape === 'square' ? 'a square wave jumps, and the slope of a jump has no end: give the differentiator a triangle or a sine' : undefined),
    parts: ({ how, shape, R, C, U, T, rail }, z) => {
      const int = how === 'integrator', RC = R * C, all = reshape(how, shape, RC, U, T, rail), peak = Math.max(...all.map((q) => Math.abs(q.o))), top = Math.max(U, peak) * 1.25, cut = peak > rail * 0.999, some = all.filter((_, i) => i % 6 === 0), inp: (readonly [number, number])[] = shape === 'square' ? range(6).flatMap((i) => i < 5 ? [[i * T / 2, i % 2 ? -U : U] as const, [(i + 1) * T / 2, i % 2 ? -U : U] as const] : []) : some.map((q) => [q.t, q.u] as const)
      const r = (id: string, x: number, y: number): Part[] => resistor(id, x, y, `${short(R)} kΩ`, false, { in: 'top' }), c = (id: string, x: number, y: number): Part[] => capacitor(id, x, y, `${short(C)} μF`, false, { in: 'top' })
      return [
        p('space', 'top', { x: [-4.6, 4.2], y: [-2, 3] }), ...opamp('amp', 0, 0, false, { in: 'top' }), ...pin('I', -3.6, 0.55, 'uᵢ', 'left', { in: 'top' }), ...(int ? [wire('w1', ['-3.53,0.55', '-2.8,0.55'], { in: 'top' }), ...r('R', -2.3, 0.55), wire('w2', ['-1.8,0.55', '0,0.55'], { in: 'top' }), wire('w3', ['-0.7,0.55', '-0.7,2', '0.88,2'], { in: 'top' }), ...c('C', 1, 2), wire('w4', ['1.12,2', '2.6,2', '2.6,0'], { in: 'top' })] : [wire('w1', ['-3.53,0.55', '-2.42,0.55'], { in: 'top' }), ...c('C', -2.3, 0.55), wire('w2', ['-2.18,0.55', '0,0.55'], { in: 'top' }), wire('w3', ['-0.7,0.55', '-0.7,2', '0.5,2'], { in: 'top' }), ...r('R', 1, 2), wire('w4', ['1.5,2', '2.6,2', '2.6,0'], { in: 'top' })]), joint('j', -0.7, 0.55, { in: 'top' }), joint('k', 2.6, 0, { in: 'top' }), wire('o', ['2,0', '3.3,0'], { in: 'top' }), ...pin('O', 3.37, 0, 'uₒ', 'right', { tone: 'hot', in: 'top' }), wire('g', ['0,-0.55', '-0.7,-0.55', '-0.7,-1.2'], { in: 'top' }), ...ground('gg', -0.7, -1.2, { in: 'top' }),
        p('axes', 'low', { x: [0, neat(2.55 * T)], y: [neat(-top), neat(top)], xLabel: 'ms', yLabel: 'V' }), p('poly', 'ui', { points: through(inp), open: true, tone: 'blue', in: 'low' }), p('poly', 'uo', { points: through(some.map((q) => [q.t, q.o] as const)), open: true, tone: 'hot', thick: true, in: 'low' }),
        p('read', 'RC', { is: tidy(RC), text: 'RC', unit: 'ms' }), p('read', 'peak', { is: tidy(peak, 4), text: z('输出最大到', 'the output reaches'), unit: 'V', ask: true }), p('read', 'so', { is: cut ? 1 : 0, text: int ? 'uₒ = −(1/RC)∫uᵢdt' : 'uₒ = −RC duᵢ/dt', options: z('没碰到电源|顶到电源，削平了', 'within the supply|cut off by the supply').split('|') }),
      ]
    },
  }),
  material<{ how: string; R: number; C: number; K: number }>({
    name: 'active-filter', title: ['有源滤波：加个运放，拐弯更利落', 'A second-order active filter'], course: 'circuits',
    cue: /有源滤波|(?:二阶|压控电压源)(?:低通|高通|滤波)|滤波器.{0,8}(?:运放|品质因数|二阶)|巴特沃(?:斯|思)|active filter|sallen|(?:second[- ]order|butterworth) (?:low|high)?[- ]?(?:pass)?\s*filter/i,
    shows: 'two equal RC pairs round an amplifier, and how much of each frequency gets through: past the corner it falls 40 dB for every ten times, and the gain K sets how the corner bends',
    inputs: { how: { value: 'low-pass', pick: ['low-pass', 'high-pass'] }, R: num(10, 1e-4, 1e6, ['两个电阻', 'both resistors'], { step: 1, unit: 'kΩ' }), C: num(10, 1e-4, 1e7, ['两个电容', 'both capacitors'], { step: 1, unit: 'nF' }), K: num(1.586, 1, 2.99, ['放大倍数 K', 'gain K'], { step: 0.1, opt: true, unsaid: 1.586 }) },
    parts: ({ how, R, C, K }, z) => {
      const f0 = 1 / (2 * Math.PI * R * 1e3 * C * 1e-9), Q = 1 / (3 - K), low = how === 'low-pass', m = Math.log10(f0), dB = (x: number, q: number): number => { const w = 10 ** (x - m), a = (1 - w * w) ** 2 + (w / q) ** 2; return 20 * Math.log10(K * (low ? 1 : w * w)) - 10 * Math.log10(a) }, [from, to] = [neat(m - 1.6), neat(m + 1.6)], xs = range(161).map((i) => from + (to - from) * i / 160), top = Math.max(...xs.map((x) => dB(x, Q))), up = 20 * Math.log10(K)
      const el = (id: string, x: number, res: boolean): Part[] => (res ? resistor(id, x, 0, 'R', false, { in: 'top' }) : capacitor(id, x, 0, 'C', false, { in: 'top' })), gapOf = (res: boolean): number => (res ? 0.5 : 0.12), g = gapOf(low), gg = gapOf(!low)
      return [
        p('space', 'top', { x: [-5, 4.6], y: [-2.9, 2.4] }), ...pin('I', -4.3, 0, 'uᵢ', 'above', { in: 'top' }), wire('w1', ['-4.23,0', `${neat(-3.3 - g)},0`], { in: 'top' }), ...el('E1', -3.3, low), wire('w2', [`${neat(-3.3 + g)},0`, `${neat(-1.3 - g)},0`], { in: 'top' }), ...el('E2', -1.3, low), wire('w3', [`${neat(-1.3 + g)},0`, '0.9,0'], { in: 'top' }), p('poly', 'amp', { points: ['0.9,1', '0.9,-1', '2.7,0'], tone: 'ink', fill: true, in: 'top' }), p('text', 'nK', { x: 1.5, y: 0, text: '×K', tone: 'ink', in: 'top' }), wire('o', ['2.7,0', '3.8,0'], { in: 'top' }), ...pin('O', 3.87, 0, 'uₒ', 'above', { tone: 'hot', in: 'top' }), joint('j1', -2.3, 0, { in: 'top' }), joint('j2', 0, 0, { in: 'top' }), joint('j3', 3.2, 0, { in: 'top' }),
        wire('u1', ['-2.3,0', '-2.3,1.6', `${neat(-0.4 - gg)},1.6`], { in: 'top' }), ...(low ? capacitor('E3', -0.4, 1.6, 'C', false, { in: 'top' }) : resistor('E3', -0.4, 1.6, 'R', false, { in: 'top' })), wire('u2', [`${neat(-0.4 + gg)},1.6`, '3.2,1.6', '3.2,0'], { in: 'top' }), wire('d1', ['0,0', `0,${neat(-1.2 + gg)}`], { in: 'top' }), ...(low ? capacitor('E4', 0, -1.2, 'C', true, { in: 'top' }) : resistor('E4', 0, -1.2, 'R', true, { in: 'top' })), wire('d2', [`0,${neat(-1.2 - gg)}`, '0,-2.1'], { in: 'top' }), ...ground('gr', 0, -2.1, { in: 'top' }),
        p('axes', 'low', { x: [from, to], y: [neat(up - 62), neat(Math.max(top, up) + 8)], xLabel: 'lg f', yLabel: 'dB' }), p('poly', 'g', { points: through(xs.map((x) => [x, Math.max(up - 62, dB(x, Q))] as const)), open: true, tone: 'blue', thick: true, in: 'low' }), p('line', 'c', { x: neat(m), y: neat(up - 62), x2: neat(m), y2: neat(dB(m, Q)), tone: 'green', dash: true, in: 'low' }), p('dot', 'at', { x: neat(m), y: neat(dB(m, Q)), tone: 'hot', in: 'low' }),
        p('read', 'f0', { is: 0, text: z('拐弯处 1/(2πRC)', 'corner 1/(2πRC)'), options: [metric(f0, 'Hz')], ask: true }), p('read', 'Q', { is: tidy(Q, 4), text: 'Q = 1/(3 − K)' }), p('read', 'bend', { is: Q > 0.75 ? 2 : Q > 0.66 ? 1 : 0, text: z('拐弯处', 'the corner'), options: z('提前塌下来|最平|鼓起一个包', 'sags early|is as flat as can be|stands up in a hump').split('|') }),
      ]
    },
  }),
  material<{ R: number; C: number; Rf: number; R1: number }>({
    name: 'wien-maker', title: ['正弦振荡：自己喂自己，越荡越大', 'A Wien bridge oscillator'], course: 'circuits',
    cue: /正弦(?:波)?(?:振荡|发生|产生)|文氏(?:电)?桥|(?:起振|自激振荡|振荡)条件|(?:RC|LC|石英晶体)\s*振荡(?:电路|器)|wien[- ]?bridge|oscillator (?:circuit|start|condition)|barkhausen|sine[- ]wave (?:generator|oscillator)/i,
    shows: 'an amplifier fed back through an RC network that lets one frequency through without a delay: with a gain above 3 a tiny start grows by itself until the output can grow no more',
    inputs: { R: num(10, 1e-4, 1e6, ['选频的 R', 'R of the network'], { step: 1, unit: 'kΩ' }), C: num(10, 1e-4, 1e7, ['选频的 C', 'C of the network'], { step: 1, unit: 'nF' }), Rf: num(21, 1e-4, 1e6, ['反馈电阻 Rf', 'feedback resistor Rf'], { step: 1, unit: 'kΩ' }), R1: num(10, 1e-4, 1e6, ['接地电阻 R₁', 'resistor to ground R₁'], { step: 1, unit: 'kΩ' }) },
    parts: ({ R, C, Rf, R1 }, z) => {
      const K = 1 + Rf / R1, f0 = 1 / (2 * Math.PI * R * 1e3 * C * 1e-9), mu = Math.max(-3, Math.min(3, K - 3)), N = 14, h = 2 * Math.PI / 90, grows = K > 3.0005, even = Math.abs(K - 3) <= 0.0005; let [x, v] = [grows ? 0.06 : 1, 0]
      const acc = (a: number, b: number): number => mu * (1 - (grows ? 4 * a * a : 0)) * b - a, pts: [number, number][] = []; for (let i = 0; i <= N * 90; i += 1) { if (i % 3 === 0) pts.push([i / 90, x]); const k1 = [v, acc(x, v)] as const, k2 = [v + h / 2 * k1[1], acc(x + h / 2 * k1[0], v + h / 2 * k1[1])] as const; x += h * k2[0]; v += h * k2[1] }
      const t = { in: 'top' }
      return [
        p('space', 'top', { x: [-3.9, 4.5], y: [-3.7, 2.7] }), ...opamp('amp', 0.4, 0, false, t), wire('o', ['2.4,0', '3.7,0'], t), ...pin('O', 3.77, 0, 'uₒ', 'above', { tone: 'hot', ...t }), joint('j', 2.9, 0, t), wire('a1', ['2.9,0', '2.9,1.9', '2,1.9'], t), ...resistor('Rf', 1.5, 1.9, 'Rf', false, t), wire('a2', ['1,1.9', '-0.3,1.9', '-0.3,0.55', '0.4,0.55'], t), joint('k', -0.3, 1.9, t), wire('a3', ['-0.3,1.9', '-0.9,1.9'], t), ...resistor('R1', -1.4, 1.9, 'R₁', false, t), wire('a4', ['-1.9,1.9', '-2.6,1.9', '-2.6,1.5'], t), ...ground('g1', -2.6, 1.5, t),
        wire('b1', ['2.9,0', '2.9,-1.6', '2.42,-1.6'], t), ...capacitor('Ca', 2.3, -1.6, '', false, t), p('text', 'nCa', { x: 2.3, y: -2.25, text: 'C', tone: 'ink', ...t }), wire('b2', ['2.18,-1.6', '1.6,-1.6'], t), ...resistor('Ra', 1.1, -1.6, '', false, t), p('text', 'nRa', { x: 1.1, y: -2.1, text: 'R', tone: 'ink', ...t }), wire('b3', ['0.6,-1.6', '-1.7,-1.6', '-1.7,-1.9'], t), wire('b4', ['-0.3,-0.55', '0.4,-0.55'], t), wire('b5', ['-0.3,-0.55', '-0.3,-2.28'], t), joint('m', -0.3, -1.6, t), ...resistor('Rb', -1.7, -2.4, '', true, t), p('text', 'nRb', { x: -2, y: -2.4, side: 'left', text: 'R', tone: 'ink', ...t }), ...capacitor('Cb', -0.3, -2.4, 'C', true, t), wire('b6', ['-1.7,-2.9', '-1.7,-3.1', '-0.3,-3.1', '-0.3,-2.52'], t), ...ground('g2', -1, -3.1, t),
        p('axes', 'low', { x: [0, N], y: [-1.35, 1.35], xLabel: '', yLabel: z('uₒ（横着是第几个来回）', 'uₒ (across: cycles)') }), p('poly', 'w', { points: through(pts.map(([a, b]) => [a, Math.max(-1.3, Math.min(1.3, b))] as const)), open: true, tone: 'hot', thick: true, in: 'low' }),
        p('read', 'f0', { is: 0, text: z('振荡频率 1/(2πRC)', 'frequency 1/(2πRC)'), options: [metric(f0, 'Hz')], ask: true }), p('read', 'K', { is: tidy(K, 4), text: z('放大倍数 1 + Rf/R₁', 'gain 1 + Rf/R₁') }), p('read', 'so', { is: grows ? 0 : even ? 1 : 2, text: z('要超过 3，所以', 'it has to pass 3, so'), options: z('能起振|刚好维持|起不来', 'it starts by itself|it just keeps going|it dies out').split('|') }),
      ]
    },
  }),
]
