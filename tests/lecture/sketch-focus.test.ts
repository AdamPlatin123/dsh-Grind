import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { resolve, tailOf, tipOf } from '../../src/model/lecture/plane.js'
import type { SceneAction } from '../../src/model/lecture/scene.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Action } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

const cases = [
  ['micro', '在 PN 结两边加正向电压，观察耗尽层变窄。', ['PN 结', '半导体物理'], 'scene'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，沿着 u 的末端平移 v。', ['向量平移', '线性代数'], 'plane'],
  ['distribution', '画出正态分布曲线，标出均值。', ['正态分布', '概率'], 'scene'],
  ['space', '画出日食、月食时太阳地球月亮的位置。', ['日食与月食', '天文'], 'scene'],
  ['timeline', '请把现在完成时表示的时间范围画在时间线上。', ['现在完成时', '英语时态'], 'scene'],
  ['micro', '画出光电效应中遏止电压与入射光频率的关系，标出阈频。', ['光电效应', '近代物理'], 'scene'],
] as const

function checked<T extends Action['type']>(kind: string, say: string, type: T, context: readonly string[] = []) {
  const doAction = sketchVisual(kind, [], say, context, 'evidence', /[\u4e00-\u9fff]/.test(say))
  expect(doAction, say).toMatchObject({ id: 'evidence', type })
  const step = StepSchema.parse({ say, do: doAction })
  expect(checkSteps({ steps: [step], kind: 'lesson', onBoard: new Map(), checkTex: () => null })).toEqual([])
  return doAction as Extract<Action, { type: T }>
}
function part(a: SceneAction, id: string) {
  const p = a.parts.find(item => item.id === id)
  if (p?.x === undefined || p.y === undefined) throw new Error('缺少定位坐标 ' + id)
  return { ...p, x: p.x, y: p.y }
}
const texts = (a: SceneAction) => a.parts.map(p => p.text).filter(Boolean).join(' ')

it.each(cases)('按完整原句和相邻标题核验 %s · %s', (kind, line, context, type) => {
  const a = checked(kind, line, type, context)
  expect(checked(kind, line, type)).toEqual(a)
  expect(sketchVisual(kind, ['pnfield', 'eclipse', 'expectation'], line, context, 'evidence', true)).toEqual(a)
  for (const prefix of ['先别画，', '请预测，', '只用文字。']) {
    expect(sketchVisual(kind, [], prefix + line, context, 'evidence', true)).toBeUndefined()
  }
})

it('正反偏必须交换外接电源极性；同一尺度下零偏宽度介于正反偏之间', () => {
  const forward = checked('micro', cases[0][1], 'scene')
  const reverse = checked('micro', '在 P-N 结的两端加反向偏压，观察耗尽区的宽度变化。', 'scene')
  for (const [a, p, n, direction] of [[forward, '+', '−', -1], [reverse, '−', '+', 1]] as const) {
    const before = part(a, 'zeroBand'), after = part(a, 'biasedBand')
    expect(before.x2!).toBeGreaterThan(before.x!)
    expect(after.x2!).toBeGreaterThan(after.x!)
    expect(Math.sign((after.x2! - after.x!) - (before.x2! - before.x!))).toBe(direction)
    expect(part(a, 'zeroBase').x).toBe(part(a, 'biasedBase').x)
    expect(part(a, 'zeroBase').x2).toBe(part(a, 'biasedBase').x2)
    expect(part(a, 'biasedP').text).toContain(p)
    expect(part(a, 'biasedN').text).toContain(n)
    expect(part(a, 'result').text).toContain(direction > 0 ? 'W > W₀' : 'W < W₀')
    expect(part(a, 'guideL')).toMatchObject({ x: before.x, x2: after.x })
    expect(part(a, 'guideR')).toMatchObject({ x: before.x2, x2: after.x2 })
    expect(texts(a)).not.toMatch(/\d|μm|mV/)
  }
  expect(part(forward, 'zeroBand')).toEqual(part(reverse, 'zeroBand'))
  expect(checked('micro', '画 PN 结两端 P 接正极、N 接负极时的耗尽层宽度变化。', 'scene')).toEqual(forward)
  expect(checked('micro', 'P 端接负极，N 端接正极，看看 PN 结耗尽区宽度。', 'scene')).toEqual(reverse)
  expect(checked('micro', '观察耗尽层变窄。', 'scene', ['在 PN 结两边加正向电压。'])).toEqual(forward)
  expect(checked('micro', '给 PN 结加反向电压，P 端接负极，N 端接正极，画出耗尽区宽度的变化。', 'scene')).toEqual(reverse)
  expect(part(checked('micro', 'Sketch the depletion width in a forward-biased PN junction.', 'scene'), 'biasedN').text).toBe('N to −')
})

it('平移向量保留原向量并跟随两支箭头。换名、换序或拖动均从指定末端出发', () => {
  const a = checked('geometry', cases[1][1], 'plane')
  expect(a.vectors.map(v => v.name)).toEqual(['u', 'v', 'shift'])
  const pair = '画向量 u=(2,1) 和向量 v=(1,3)，沿着 u 的末端平移 v'
  expect(checked('geometry', pair + '。', 'plane')).toEqual(a)
  const sum = checked('geometry', pair + ' 并画出和向量。', 'plane')
  expect(sum.vectors[3]).toMatchObject({ combo: [{ of: 'u', by: 1 }, { of: 'v', by: 1 }] })
  expect(a.vectors[2]).toMatchObject({ from: 'u', combo: [{ of: 'v', by: 1 }] })
  const first = resolve(a.vectors)
  expect(tailOf(first, first[2]!)).toEqual({ x: 2, y: 1 })
  expect(tipOf(first, first[2]!)).toEqual({ x: 3, y: 4 })
  for (const [x, y] of [[-2, 4], [0.5, 3], [3, -2]] as const) {
    const arrows = resolve(a.vectors.map(v => v.name === 'v' ? { ...v, x, y } : v.name === 'u' ? { ...v, x: y, y: 1 } : v))
    const copy = arrows[2]!
    expect(tailOf(arrows, copy)).toEqual(tipOf(arrows, arrows[0]!))
    expect(copy).toMatchObject({ x, y })
    expect(tipOf(arrows, copy)).toEqual({ x: y + x, y: 1 + y })
  }
  const b = checked('geometry', '画向量 a=(4,3)，b=(-3,4)，把 a 平移到 b 的终点。', 'plane')
  expect(b.vectors[2]).toMatchObject({ from: 'b', combo: [{ of: 'a', by: 1 }] })
  const c = checked('geometry', 'Draw vectors a=(4,3) and b=(-3,4). Translate a to the tip of b.', 'plane')
  expect(c.vectors).toEqual(b.vectors)
  expect(checked('geometry', '把 v 平移到 u 的末端。', 'plane', ['给定向量 u=(2,1) 和 v=(1,3)。'])).toEqual(a)
})

it('原有起点与终点描述仍用一支向量连接两点', () => {
  const a = checked('geometry', '画从起点 A(1,2) 到终点 B(3,4) 的向量 AB。', 'plane')
  expect(a.vectors.map(v => v.name)).toEqual(['A', 'B', 'AB'])
  const vectors = resolve(a.vectors)
  expect(tailOf(vectors, vectors[2]!)).toEqual({ x: 1, y: 2 })
  expect(tipOf(vectors, vectors[2]!)).toEqual({ x: 3, y: 4 })
})

it('正态图按 σ 同距标记，峰值在 μ，所有折线采样点都在密度曲线上，尾部高于轴', () => {
  const a = checked('distribution', cases[2][1], 'scene')
  const axis = part(a, 'axis').y!, x = part(a, 'center').x!, height = axis - part(a, 'center').y2!
  const spread = part(a, 'plusTick').x! - x
  expect(part(a, 'minusTick').x).toBe(x - spread)
  expect(part(a, 'mean')).toMatchObject({ x, text: '均值 μ' })
  expect(texts(a)).toMatch(/示意/)
  expect(texts(a)).not.toMatch(/\d/)
  const curves = a.parts.filter(p => p.id.startsWith('pdf'))
  expect(curves).toHaveLength(16)
  const pdf = (p: number) => Math.exp(-0.5 * ((p - x) / spread) ** 2)
  for (const [i, line] of curves.entries()) {
    const mirror = curves.at(-i - 1)!
    if (i) expect(line).toMatchObject({ x: curves[i - 1]!.x2, y: curves[i - 1]!.y2 })
    expect(line.x! + mirror.x2!).toBeCloseTo(x * 2, 10)
    expect(line.y).toBeCloseTo(mirror.y2!, 10)
    expect(line.y!).toBeLessThan(axis)
    expect((axis - line.y!) / height).toBeCloseTo(pdf(line.x!), 10)
    expect((axis - line.y2!) / height).toBeCloseTo(pdf(line.x2!), 10)
    for (let j = 0; j <= 100; j++) {
      const t = j / 100, xAt = line.x! + t * (line.x2! - line.x!), yAt = line.y! + t * (line.y2! - line.y!)
      expect(Math.abs((axis - yAt) / height - pdf(xAt))).toBeLessThan(0.0065)
    }
  }
  const peak = curves.find(p => p.x === x)!
  expect(peak.y).toBe(part(a, 'center').y2)
})

it('已有均值、方差或标准差时不替换数字，也不把方差误标成标准差', () => {
  const a = checked('distribution', '画出正态分布曲线，标出均值。', 'scene', ['均值为 -3，方差为 9。'])
  expect(part(a, 'mean').text).toBe('μ = -3')
  expect(part(a, 'density').text).toContain('σ² = 9')
  const b = checked('distribution', '画标准差为 3.5 的正态分布曲线，标出中心。', 'scene')
  expect(part(b, 'density').text).toContain('σ = 3.5')
  expect(part(b, 'mean').text).toBe('均值 μ')
  const c = checked('distribution', '画标准正态分布的曲线，标出均值。', 'scene')
  expect(part(c, 'mean').text).toBe('μ = 0')
  expect(part(c, 'density').text).toContain('σ = 1')
  const symbolic = checked('distribution', cases[2][1], 'scene')
  for (const stale of ['泊松分布均值为 3。', '前面考卷的均值为 78。', '上一题正态分布均值为 5。']) {
    expect(checked('distribution', cases[2][1], 'scene', [stale])).toEqual(symbolic)
  }
})

it('日食月在中间，月食地在中间。保持同一视角，按话中顺序对读', () => {
  const a = checked('space', cases[3][1], 'scene')
  for (const row of ['solar', 'lunar']) {
    const bodies = ['sun', 'moon', 'earth'].map(k => part(a, row + k))
    expect(new Set(bodies.map(b => b.y))).toHaveLength(1)
    const order = bodies.sort((p, r) => p.x! - r.x!).map(p => p.id.slice(row.length))
    expect(order).toEqual(row === 'solar' ? ['sun', 'moon', 'earth'] : ['sun', 'earth', 'moon'])
    for (const id of ['sun', 'earth']) expect(part(a, 'solar' + id).x).toBe(part(a, 'lunar' + id).x)
    expect(part(a, row + 'Rays').about).toBe(row + 'sun')
  }
  expect(part(a, 'solar').y).toBeLessThan(part(a, 'lunar').y!)
  expect(texts(a)).toContain('非等比')
  const b = checked('space', '画出月食和日食时日地月的相对位置。', 'scene')
  expect(part(b, 'solar').y).toBeGreaterThan(part(b, 'lunar').y!)
  const c = checked('space', 'Draw the positions of the Sun, Earth and Moon during a solar eclipse.', 'scene')
  expect(c.parts.some(p => p.id.includes('lunar'))).toBe(false)
  expect(part(c, 'solarmoon').x).toBeLessThan(part(c, 'solarearth').x!)
})

it.each([
  ['micro', '观察 PN 结正向电压减小时耗尽层的变化。'],
  ['micro', 'PN 结加正向偏压 P 为负、N 为正，观察耗尽层宽度。'],
  ['micro', 'PN 结加正向偏压 P- N+，观察耗尽层宽度。'],
  ['micro', 'Sketch the depletion width of a reverse-biased P-N junction with P positive.'],
  ['micro', '给 PN 结外加反向偏压，耗尽层也随之收缩。'],
  ['micro', '给 PN 结外加反向偏压，观察耗尽层消失。'],
  ['micro', '给 PN 结加正向偏压，耗尽层是否变窄？'],
  ['distribution', '画出服从正态分布的钟形曲线，将均值标在右侧。'],
  ['distribution', '画出均值为5公斤的正态分布曲线。'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，沿着 u 的末端平移 v，再画出 u+u+v。'],
  ['space', '画月食，太阳在地球和月亮正中。'],
  ['micro', '画 PN 结 P 接正极时的耗尽层宽度变化。'],
  ['micro', '画 PN 结 P 接正极、N 接正极时的耗尽层宽度变化。'],
  ['micro', '画出 PN 结的耗尽层。'],
  ['micro', '比较 PN 结正偏和反偏时的耗尽层宽度。'],
  ['micro', '给 PN 结加正向偏压，观察耗尽层变宽。'],
  ['micro', '给 PN 结加反向偏压，观察耗尽层变窄。'],
  ['micro', '给 PN 结加正向偏压，P 端接负极，N 端接正极，画出耗尽层。'],
  ['micro', '给 PN 结加正向偏压 0.2V，算出耗尽层宽度。'],
  ['micro', '画出反向击穿后 PN 结的耗尽层宽度和电流。'],
  ['micro', '给 PN 结加正向偏压，按不同的掺杂浓度比较耗尽层。'],
  ['micro', '给 PN 结加正向偏压，画出耗尽层里的电场和固定电荷。'],
  ['micro', '画出 MOS 管正向电压下耗尽层的变化。'],
  ['geometry', '将向量 v 平移到 u 的末端。'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，把 v 平移到 w 的终点。'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，把 v 的末端移到 u 的起点。'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，把 v 平移到 u 的末端，再旋转。'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，把 2v 平移到 u 的末端。'],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，将 v 平移到 u 的末端，再将 u 平移到 v 的末端。'],
  ['geometry', '画向量 u=(2,1) 和 v=(0,0)，沿着 u 的末端平移 v。'],
  ['geometry', '画向量 u=(2,1) 和 u=(1,3)，沿着 u 的末端平移 u。'],
  ['distribution', '画出正态分布的累积分布函数。'],
  ['distribution', '画出正态分布的曲线，涂出阴影面积。'],
  ['distribution', '画两个不同方差的正态分布曲线作比较。'],
  ['distribution', '画出正态分布的曲线，标准差为 0。'],
  ['distribution', '画出正态分布的曲线，方差为 -2。'],
  ['distribution', '画出对数正态分布，标出均值。'],
  ['distribution', '画出标准正态分布曲线，均值为 1。'],
  ['space', '画出日食时地球在太阳与月亮之间的位置。'],
  ['space', '画出月食时的本影与半影。'],
  ['space', '画出月食从初亏到复圆的过程。'],
  ['space', '画出日全食和月全食发生时的光线图。'],
  ['space', '画出地球月亮和太阳的位置。'],
])('缺失条件、错误前提或超出示意含义时留空 %s · %s', (kind, line) => {
  expect(sketchVisual(kind, ['pnfield', 'eclipse'], line, [], 'fig', true)).toBeUndefined()
})

it('现在完成时可指已结束的动作与当下的关联，也可指延续至今的状态', () => {
  const a = checked('timeline', cases[4][1], 'scene')
  expect(checked('timeline', '请把这个时态的时间范围画在时间线上。', 'scene', ['现在完成时'])).toEqual(a)
  const now = part(a, 'now').x
  expect(part(a, 'event').x).toBeLessThan(now)
  expect(part(a, 'relevance')).toMatchObject({ x: part(a, 'event').x, x2: now, look: 'ghost' })
  expect(part(a, 'state')).toMatchObject({ x: part(a, 'began').x, x2: now, thick: true })
  expect(part(a, 'state').y).toBeGreaterThan(part(a, 'relevance').y)
  expect(texts(a)).toMatch(/两种常见用法.*动作已完成.*与现在有关.*状态开始.*延续至今/)
  expect(texts(a)).not.toMatch(/\d/)
  const en = checked('timeline', 'Show the present perfect on a timeline.', 'scene')
  expect(texts(en)).toMatch(/Action over.*Relevant now.*Still true/)
})

it('单光子模型的遏止电压大小从正阈频开始，左侧不画零值、负值或外推段', () => {
  const a = checked('micro', cases[5][1], 'scene')
  expect(checked('function', '画出遏止电压随入射光频率变化的直线。', 'scene', ['光电效应'])).toEqual(a)
  const axis = part(a, 'frequency')
  const cutoff = part(a, 'cutoff')
  const ray = part(a, 'allowed')
  expect(cutoff.x).toBeGreaterThan(axis.x)
  expect(cutoff.y).toBe(axis.y)
  expect(ray).toMatchObject({ x: cutoff.x, y: cutoff.y, arrow: true })
  expect(ray.x2).toBeGreaterThan(cutoff.x)
  expect(ray.y2).toBeLessThan(axis.y)
  expect(part(a, 'below').x).toBeLessThan(cutoff.x)
  expect(a.parts.filter(p => p.is === 'line')).toHaveLength(3)
  expect(texts(a)).toMatch(/单光子模型.*定性图.*\|Uₛ\|.*阈频 ν₀.*斜率 h\/e.*无光电子/)
  const en = checked('micro', 'In the photoelectric effect, plot stopping potential versus frequency.', 'scene')
  expect(texts(en)).toMatch(/Threshold ν₀.*Slope h\/e.*No emission/)
})

it.each([
  ['timeline', '画出现在完成进行时的时间线。'],
  ['timeline', '用时间线比较过去完成时和现在完成时。'],
  ['timeline', '用时间线说明现在完成时表示的动作必定都结束了。'],
  ['timeline', '画这个现在完成时例句的时间线，从 2012 年开始。'],
  ['timeline', '画出昨天发生的事在现在完成时的时间线上的位置。'],
  ['timeline', 'Draw a timeline for the present perfect: I have lived here since May.'],
  ['micro', '画出光电效应遏止电压与入射光频率的直线，过原点。'],
  ['micro', '画光电效应中遏止电压对频率的直线，阈频以下也有光电子。'],
  ['micro', '比较两种金属光电效应的遏止电压与频率的关系。'],
  ['micro', '画出不同光强时光电效应中遏止电压对频率的曲线。'],
  ['micro', '画出光电效应遏止电压与波长的关系。'],
  ['micro', '画出光电效应遏止电压与截止频率的关系。'],
  ['micro', '光电效应的遏止电压与频率，画带符号的电压。'],
  ['micro', '画光电效应的频率和遏止电压关系，横轴是遏止电压。'],
  ['function', '画光电效应的电流、遏止电压和频率关系。'],
  ['function', 'Plot frequency versus stopping potential in the photoelectric effect.'],
])('不替代具体例句、时态比较、反向坐标或带额外物理量的要求 %s · %s', (kind, line) => {
  expect(sketchVisual(kind, [], line, [], 'fig', true)).toBeUndefined()
})

it('前一句给出的逸出功不可由通用符号直线代答', () => {
  expect(sketchVisual('micro', [], cases[5][1], ['金属的逸出功 2 eV。'], 'fig', true)).toBeUndefined()
})
