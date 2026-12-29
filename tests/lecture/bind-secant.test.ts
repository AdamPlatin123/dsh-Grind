import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { chord } from '../../src/model/lecture/labs/math.js'

function ready(text: string, point: number, stepX: number) {
  const b = bindVisual('secant', text)
  expect(b.status, text + ' / ' + b.reason).toBe('ready')
  const p = Object.fromEntries(b.params.map(x => [x.key, x.value]))
  expect(p).toEqual({ point, stepX })
  const start = chord(p, 0), end = chord(p, 4)
  expect(start.b).not.toBe(point)
  expect(start.slope).toBeCloseTo((start.b ** 2 - point ** 2) / stepX)
  expect(end.slope).toBe(2 * point)
}

it('uses the stated anchor and signed initial interval, including an explicit Q', () => {
  ready('在 y=x² 上标出 (−2,4)，从左侧让割线靠近切线。', -2, -1)
  ready('平方函数，点 P=(0, 0)，动点 Q=(−3, 9)，求斜率极限。', 0, -3)
  ready(String.raw`在 \(f(x)=x^{2}\) 上取 \(x_{0}=-1.5\)，\(\Delta x=+0.5\)。`, -1.5, .5)
  ready('求 x² 在 x=负 2 处的导数。', -2, 1)
  ready('f(x)=x^2，求 f′(−4)。', -4, 2)
  ready('Find the tangent to y=x² at P (2,4) with Q at (1,1).', 2, -1)
  ready('Differentiate x² at x = -1 from the left.', -1, -1)
  ready('y=x²，P(0.1,0.01)，Q(0.3,0.09)，h=0.2。', .1, .2)
  ready('y=x²，在 x=-100 处，Δx=100。', -100, 100)
})

it('requires the actual square function, a unique anchor and a compatible initial gap', () => {
  for (const text of ['在抛物线上过点 (1,1) 作切线', 'y=x²，切线斜率为 2。', 'y=x²，当时读到 x=1。',
    '平方函数，给定 Q(3,9)。', '求 x²+1 在 x=1 处的导数。', '求 −x² 在 x=1 处的导数。']) {
    expect(bindVisual('secant', text).status, text).not.toBe('ready')
  }
  for (const rhs of ['-x²', '2x²', 'x²+1', 'x²+x', 'x²/2', 'x²(x+1)', 'x³', 'x²−x', 'sin(x)', '|x|']) {
    const text = '在 y=' + rhs + ' 上，求 x=1 处的导数。'
    expect(bindVisual('secant', text).status, text).toBe('conflict')
  }
  for (const extra of ['P=(2,4)', '点 (1,-1)', '点 (1,1) 或 (-1,1)', 'x=1 或 2', 'x=1、2', 'x=±1',
    'x=-1', 'x=1/2', 'Q=(1,1)', 'Q=(2,5)', 'Q=(0,0)，h=+1', 'Q在(2,4)，从左侧趋近',
    'h=0', 'h=±1', 'h=1/2', 'h=1到2', 'h=-1，Δx=1', '从左右两侧', 'h=-101', 'y=x³', '改成 f(x)=x²+1']) {
    const b = bindVisual('secant', 'y=x²，P(1,1)。' + extra)
    expect(b.status, extra).not.toBe('ready')
  }
  expect(bindVisual('secant', 'y=x²，x=101，求切线。').status).toBe('conflict')
})

it('keeps the original anchor and gap when describing moving points or the resulting line', () => {
  ready('y=x²，点 P(1,1)，初始间隔 h=2。\n此时 Q(1.5,2.25)，此时 h=0.5。切线方程为 y=2x-1。', 1, 2)
  ready('At x=1 on y=x², h=1. The tangent line is y=2x-1.', 1, 1)
  ready('f(x)=x²，求 x=负 2 处的切线，令 h→0⁻。', -2, -1)
})

it('uses explicit starting positions and one-sided limits, including a negative initial h', () => {
  ready('y=x²，x=1，令 h 从 −0.5 逐渐趋于 0。', 1, -.5)
  ready('y=x²，点 P(1,1)，让 Q 从 x=-2 靠近 P。', 1, -3)
  ready('y=x²，点 P(1,1)，Q 位于 P 的左侧。', 1, -1)
  ready('y=x²，点 P(1,1)，指定 h<0。', 1, -1)
  ready(String.raw`y=x^2，x=1，\Delta x \to 0^{-}。`, 1, -1)
  ready('y=x², P(1,1). Q starts at x=3.', 1, 2)
})

it('does not infer a missing function, point or sign from unrelated speech', () => {
  for (const line of [
    'y 等于 x 的平方加 1，标出点 1，1。', 'y 等于 x 的平方，标出点 负2，负4。',
    'y 等于 x 的平方，标出点 1，1，2。', 'y 等于 x 的平方，读到斜率 1，1。',
    'y=x^2.5，求 x=1 处的切线。', 'y=x²，P(1,1)，改用 x³。', '在 x² 和 x³ 上求 x=1 处的导数。',
    '不是平方函数，过点 (1,1) 作切线。', 'y=x²，P(1,1)，h=+1 但 h<0。',
    'y=x²，P(1,1)，从左或从右都演示。', 'y=x²，P(1,1)，改成 P(-2,4)。',
    'y=x²，P(1,1)，Q=(±2,4)。', 'y=x²，P(1,1)，指定 Δx≈−2。',
  ]) expect(bindVisual('secant', line).status, line).not.toBe('ready')
})
