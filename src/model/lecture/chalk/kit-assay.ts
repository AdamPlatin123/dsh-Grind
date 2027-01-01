/** 分析化学：标准曲线、色谱峰分开了没有、薄层板。 */
import { neat, num, p } from './kit-parts.js'
import { material, type Material } from './kit-types.js'

/** 一串点配一条直线：斜率、截距、相关系数。 */
export function lineThrough(x: readonly number[], y: readonly number[]): { k: number; b: number; r: number } {
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n
  const sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i]! - my), 0), sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0), syy = y.reduce((s, v) => s + (v - my) ** 2, 0), k = sxx ? sxy / sxx : 0
  return { k, b: my - k * mx, r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0 }
}

export const ASSAY: readonly Material[] = [
  material<{ c: number[]; A: number[]; sample: number; name: string }>({
    name: 'standard-curve', title: ['标准曲线：由读数查浓度', 'Reading a concentration off a standard curve'], course: 'chemical analysis',
    cue: /标准曲线|工作曲线|吸光度.{0,14}(?:浓度|曲线)|朗伯|比尔定律|分光光度|calibration (?:curve|line)|standard curve|beer[- ]?lambert|absorbance/i,
    shows: 'readings of known solutions, the straight line through them, and the way back: from the reading of the unknown across to the line and down to its concentration',
    inputs: { c: { value: [0, 2, 4, 6, 8], most: 10, is: 'known concentrations in µg/mL' }, A: { value: [0.002, 0.118, 0.243, 0.357, 0.482], most: 10, is: 'their readings' }, sample: num(0.3, 0, 1000, ['样品读数', 'reading of the sample'], { step: 0.01 }), name: { value: '吸光度 A', en: 'absorbance A', opt: true, is: 'what is read' } }, end: 2,
    check: ({ c, A, sample }) => { if (c.length !== A.length || c.length < 3) return 'c and A need the same number of entries, at least three'; const { k, b } = lineThrough(c, A); return k <= 0 ? 'the readings do not rise with the concentration' : sample > 3 * Math.max(...A) ? 'the reading of the sample is far above every known one. Dilute it first' : sample < b ? 'the reading of the sample is below the blank' : undefined },
    parts: ({ c, A, sample, name }, z) => {
      const { k, b, r } = lineThrough(c, A), x = (sample - b) / k, right = neat(Math.max(...c, x) * 1.12), top = Math.max(...A, sample) * 1.18, inside = x <= Math.max(...c) + 1e-9
      return [
        p('axes', 'plane', { x: [0, right], y: [0, neat(top)], xLabel: 'c / (µg/mL)', yLabel: name }), ...c.map((v, i) => p('dot', `d${i}`, { x: v, y: A[i]!, tone: 'blue' })), p('curve', 'line', { y: `${neat(k)}*x+(${neat(b)})`, from: 0, to: right, tone: 'ink', show: 1 }),
        p('line', 'over', { x: 0, y: 'sample', x2: neat(x), y2: 'sample', tone: 'hot', dash: true, show: 2 }), p('line', 'down', { x: neat(x), y: 'sample', x2: neat(x), y2: 0, tone: 'hot', dash: true, show: 2 }), p('dot', 'meet', { x: neat(x), y: 'sample', tone: 'hot', show: 2 }),
        p('read', 'k', { is: neat(k), text: z('斜率', 'slope'), show: 1 }), p('read', 'r', { is: neat(r), text: 'r', show: 1 }), p('read', 'x', { is: neat(x), text: inside ? z('样品浓度', 'concentration') : z('样品浓度（在曲线外，不可靠）', 'concentration (outside the line: unsafe)'), unit: 'µg/mL', show: 2, ask: true }),
      ]
    },
  }),
  material<{ t1: number; t2: number; w1: number; w2: number; h1: number; h2: number; t0: number }>({
    name: 'two-peaks', title: ['两个色谱峰分开了没有', 'Are two chromatographic peaks apart'], course: 'chemical analysis',
    cue: /色谱(?:图|峰|柱)?|分离度|保留时间|塔板(?:数|理论)|峰宽|chromatogra|resolution of .{0,12}peaks|retention time|theoretical plates|peak width/i,
    shows: 'two peaks along the time axis with their widths at the base and the distance between them: resolution is the distance over the mean width, 1.5 or more is apart',
    inputs: { t1: num(6, 0.1, 100, ['第一个峰', 'first peak'], { step: 0.1, unit: 'min' }), t2: num(7, 0.2, 100, ['第二个峰', 'second peak'], { step: 0.1, unit: 'min' }), w1: num(0.6, 0.02, 20, ['第一个峰宽', 'width of the first'], { step: 0.1, unit: 'min' }), w2: num(0.7, 0.02, 20, ['第二个峰宽', 'width of the second'], { step: 0.1, unit: 'min' }), h1: num(1, 0.1, 10, ['第一个高', 'first height'], { step: 0.1, opt: true }), h2: num(0.8, 0.1, 10, ['第二个高', 'second height'], { step: 0.1, opt: true }) }, end: 1,
    check: ({ t1, t2, w1, w2, h1, h2 }) => (t2 <= t1 ? 't2 has to come after t1' : t2 - t1 > 12 * (w1 + w2) || Math.min(w1, w2) < (t2 - t1) / 15 ? 'the peaks are so narrow for their distance that they would look like needles' : Math.max(h1 / h2, h2 / h1) > 20 ? 'one peak is too low to be seen beside the other' : undefined),
    parts: ({ t1, t2, w1, w2, h1, h2 }, z) => {
      const room = Math.max(w1, w2, (t2 - t1) * 0.5), left = neat(Math.max(0, t1 - room)), right = neat(t2 + room), top = Math.max(h1, h2), bell = (h: string, t: string, w: string): string => `${h}*exp(-8*((x-${t})/${w})^2)`, apart = 2 * (t2 - t1) / (w1 + w2)
      return [
        p('axes', 'plane', { x: [left, right], y: [neat(-top * 0.24), neat(top * 1.45)], xLabel: z('时间 / min', 'time / min'), yLabel: z('信号', 'signal') }), p('curve', 'sum', { y: `${bell('h1', 't1', 'w1')}+${bell('h2', 't2', 'w2')}`, from: left, to: right, tone: 'ink', thick: true }),
        p('curve', 'a', { y: bell('h1', 't1', 'w1'), from: neat(Math.max(left, t1 - w1)), to: neat(Math.min(right, t1 + w1)), tone: 'blue', dash: true }), p('curve', 'b', { y: bell('h2', 't2', 'w2'), from: neat(Math.max(left, t2 - w2)), to: neat(Math.min(right, t2 + w2)), tone: 'hot', dash: true }),
        p('dim', 'gap', { x: 't1', y: neat(top * 1.18), x2: 't2', y2: neat(top * 1.18), text: '{t2-t1} min', tone: 'green', show: 1 }), p('line', 'wide1', { x: 't1-w1/2', y: neat(-top * 0.05), x2: 't1+w1/2', y2: neat(-top * 0.05), tone: 'blue', thick: true, show: 1 }), p('line', 'wide2', { x: 't2-w2/2', y: neat(-top * 0.1), x2: 't2+w2/2', y2: neat(-top * 0.1), tone: 'hot', thick: true, show: 1 }),
        p('read', 'Rs', { is: '2*(t2-t1)/(w1+w2)', text: z('分离度', 'resolution'), show: 1, ask: true }), p('read', 'good', { is: apart >= 1.5 - 1e-9 ? 0 : apart >= 1 ? 1 : 2, text: z('两个峰', 'the peaks'), options: z('完全分开|基本分开，底部还连着|没分开', 'fully apart|nearly, still joined at the base|not apart').split('|'), show: 1 }), p('read', 'N', { is: '16*(t2/w2)^2', text: z('塔板数（第二个峰）', 'plates (second peak)'), show: 1 }),
      ]
    },
  }),
  material<{ front: number; spots: number[]; names: string[] }>({
    name: 'thin-layer-plate', title: ['薄层板：算比移值', 'Rf on a thin-layer plate'], course: 'chemical analysis',
    cue: /薄层(?:色谱|层析|板)|纸层析|比移值|展开剂|thin[- ]layer|\bTLC\b|\bRf\b|paper chromatography/i,
    shows: 'a plate with its start line, the front the liquid reached and the spots: Rf is how far a spot went over how far the liquid went',
    inputs: { front: num(8, 1, 30, ['溶剂走了', 'the liquid went'], { step: 0.1, unit: 'cm' }), spots: { value: [2.4, 5.2], most: 4, is: 'how far each spot went, in cm' }, names: { value: ['甲', '乙'], en: ['A', 'B'], most: 4, opt: true, is: 'their names' } }, end: 1,
    check: ({ front, spots }) => (spots.some((v) => v < 0 || v > front) ? 'a spot cannot go further than the liquid' : undefined),
    parts: ({ front, spots, names }, z) => {
      const H = 5, y = (v: number): number => neat(0.7 + v / front * (H - 1.3)), x = (i: number): number => neat((i + 0.5) * 0.95), wide = spots.length * 0.95, tone = ['blue', 'hot', 'green', 'violet']
      return [
        p('space', 'sheet', { x: [-1.6, wide + 1.9], y: [-0.2, H + 0.1] }), p('box', 'plate', { x: wide / 2, y: H / 2, w: wide + 0.3, h: H, square: true, tone: 'ink' }), p('line', 'start', { x: 0, y: y(0), x2: wide, y2: y(0), tone: 'ink', dash: true }), p('line', 'front', { x: 0, y: y(front), x2: wide, y2: y(front), tone: 'blue', dash: true }),
        p('text', 'nFront', { x: wide + 0.25, y: y(front), side: 'right', text: z('溶剂前沿', 'front'), tone: 'blue' }), p('text', 'nStart', { x: wide + 0.25, y: y(0), side: 'right', text: z('起点线', 'start'), tone: 'ink' }), p('dim', 'all', { x: -0.55, y: y(0), x2: -0.55, y2: y(front), text: '{front} cm', tone: 'blue' }),
        ...spots.flatMap((v, i) => [
          p('circle', `s${i}`, { x: x(i), y: y(v), r: 0.24, ry: 0.17, fill: true, tone: tone[i]! }), p('text', `n${i}`, { x: x(i), y: 0.34, text: names[i] ?? String(i + 1), tone: tone[i]! }), ...(v > front * 0.08 ? [p('arrow', `go${i}`, { x: x(i), y: y(0), x2: x(i), y2: neat(y(v) - 0.2), text: `{${v}}`, tone: tone[i]!, show: 1 })] : []),
          p('read', `r${i}`, { is: neat(v / front), text: 'R_f ' + (names[i] ?? String(i + 1)), show: 1, ...(i ? {} : { ask: true }) })]),
      ]
    },
  }),
]
