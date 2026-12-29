import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { compileExpr } from '../../src/model/lecture/expr.js'
import { resolve } from '../../src/model/lecture/plane.js'
import { ActionSchema } from '../../src/model/lecture/schema.js'
import type { Action } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

function draw<T extends Action['type']>(type: T, kind: string, line: string, context: string[] = []) {
  const action = sketchVisual(kind, [], line, context, 'fig', /[\u4e00-\u9fff]/.test(line))
  expect(action, line).toMatchObject({ id: 'fig', type })
  expect(ActionSchema.parse(action)).toEqual(action)
  expect(checkSteps({ steps: [{ say: line, do: action }], kind: 'lesson', onBoard: new Map(), checkTex: () => null }), line).toEqual([])
  return action as Extract<Action, { type: T }>
}

it.each([
  ['画出 y = 2x² - 3x + 1 的曲线，区间 [-1, 4]。', -1, 4, 3],
  ['把函数 $f(x)=\\sin x$ 在 $[-\\pi,\\pi]$ 上画出来。', -Math.PI, Math.PI, Math.sin(2)],
  ['Plot y = cos(x) from 0 to 2π.', 0, 2 * Math.PI, Math.cos(2)],
  ['画出 y = |x| 的图像，-2 ≤ x ≤ 3。', -2, 3, 2],
  ['Plot the square root function on [0, 9].', 0, 9, Math.sqrt(2)],
  ['在区间 [0,3] 上，画出 $y=\\frac{x^2}{2}$。', 0, 3, 2],
] as const)('完整读取函数与区间 %s', (line, min, max, y) => {
  const p = draw('plot', 'function', line)
  expect(p.xMin).toBeCloseTo(min, 10)
  expect(p.xMax).toBeCloseTo(max, 10)
  expect(compileExpr(p.fn)(2)).toBeCloseTo(y, 10)
})

it('只有当步明确回指，才读取最近同题公式。换题后不套上题的公式', () => {
  const prior = ['现在给定 f(x)=x³。', '上一题 f(x)=x²。']
  expect(draw('plot', 'function', '现在把这个函数画出来。', prior).fn).toBe('x^3')
  expect(draw('plot', 'function', '画出 y=x+3 的图像。', prior).fn).toBe('x+3')
  expect(sketchVisual('function', ['sine'], '画一个二次函数。', prior, 'fig', true)).toBeUndefined()
})

it('坐标和向量不混用，向量和由白板按给定分量生成', () => {
  const p = draw('plane', 'geometry', '在坐标平面上标出点 A(-2,1.5) 和 B（3，0）。')
  expect(p.vectors).toEqual([{ name: 'A', x: -2, y: 1.5, as: 'point' }, { name: 'B', x: 3, y: 0, as: 'point' }])
  const v = draw('plane', 'geometry', 'Draw vectors u=(2,3) and v=(-4,1) and their sum.')
  expect(resolve(v.vectors)[2]).toMatchObject({ x: -2, y: 4, label: 'u + v' })
})
it('切线经过切点且垂直于半径，三角形把直角留在指定顶点', () => {
  const p = draw('scene', 'geometry', '画出圆 O 的半径和切线，切点为 P。')
  expect(p.parts.find(x => x.id === 'tangent')).toMatchObject({ x: 66, x2: 66 })
  expect(p.parts.find(x => x.id === 'radius')).toMatchObject({ x2: 66, y: 35, y2: 35 })
  expect(p.parts.find(x => x.id === 'point')?.text).toBe('P')
  const t = draw('scene', 'geometry', '画直角三角形 ABC，∠C=90°。')
  expect(t.parts.find(x => x.id === 'b')?.text).toBe('C')
  draw('scene', 'geometry', 'Draw an equilateral triangle.')
})

it.each([20, 30, 45, 60, 70])('斜面 %i° 分量正交，和等于重力，支持力不混入分解图', angle => {
  for (const direction of ['左高右低', '右高左低']) {
    const p = draw('scene', 'force', `画出${direction}、倾角为${angle}°的斜面上的重力分解。`)
    const vector = (id: string) => {
      const part = p.parts.find(x => x.id === id)!
      return { x: part.x2! - part.x!, y: part.y2! - part.y! }
    }
    const a = vector('along'), b = vector('into'), g = vector('weight')
    expect(a.x * b.x + a.y * b.y).toBeCloseTo(0, 9)
    expect(a.x + b.x).toBeCloseTo(0)
    expect(a.y + b.y).toBeCloseTo(g.y)
    expect(Math.sign(a.x)).toBe(direction.startsWith('左') ? 1 : -1)
    expect(Math.hypot(a.x, a.y)).toBeCloseTo(g.y * Math.sin(angle * Math.PI / 180))
    expect(p.parts.some(x => x.id === 'normal')).toBe(false)
  }
})
it('受力图只画外力，滑动摩擦力反向，静止时平衡', () => {
  const action = (s: string) => draw('scene', 'force', s).parts.filter(x => x.arrow)
  expect(action('画出光滑斜面上物块的受力图。').map(x => x.id)).toEqual(['weight', 'normal'])
  const still = action('粗糙斜面上的木块保持静止，画出受力图。')
  expect(still.map(x => x.id)).toEqual(['weight', 'normal', 'friction'])
  expect(still.reduce((x, p) => x + p.x2! - p.x!, 0)).toBeCloseTo(0)
  expect(still.reduce((y, p) => y + p.y2! - p.y!, 0)).toBeCloseTo(0)
  expect(action('木块沿粗糙斜面上滑，画出受力图。')[2]!.y2).toBeGreaterThan(33)
  expect(action('Draw a free-body diagram of a block sliding down a rough incline.')[2]!.y2).toBeLessThan(33)
  expect(action('小球在真空中做平抛运动，画出受力图。').map(x => x.id)).toEqual(['weight'])
  draw('scene', 'force', '请画这个物体的受力图。', ['一块木块静止在水平桌面上。'])
})

it('只用指定的内置分子和本步需要的图层', () => {
  expect(draw('molecule', 'micro', '看水分子的键角和孤对电子。')).toMatchObject({ formula: 'H2O', show: ['angle', 'pairs'] })
  expect(draw('molecule', 'micro', 'Draw the shape of CO₂.')).toMatchObject({ formula: 'CO2', show: [] })
  expect(draw('molecule', 'micro', '把这个分子的极性标出来。', ['二氧化硫的结构'])).toMatchObject({ formula: 'SO2', show: ['charge'] })
})

it.each([
  ['function', '画出 y=x²+k 的曲线。'], ['function', '比较 y=x 和 y=x² 的交点。'],
  ['function', '画出 y=x² 的切线。'], ['function', '画出 y=x²，x>0。'],
  ['function', '画出 x+y=2 的图像。'], ['function', '画出 y=ln(-x²-1) 的函数图像。'],
  ['function', '画出 y=x²+θ 的图像。'], ['function', '画出 y=x²，在区间 [2,-1] 上。'],
  ['function', '先猜一猜 y=x² 的图像。'], ['function', '不用画 y=x² 的图像。'],
  ['geometry', '画出向量 a=(1,2) 和 b=(3,k)。'], ['geometry', '画出点 A(0,1) 与 B(4,5) 的连线。'],
  ['geometry', '画出三角形 ABC，已知 AB=5，AC=6。'], ['geometry', '画直角三角形 ABC。'],
  ['geometry', '画出点 A(101,0)。'], ['geometry', '画出两个圆的公切线。'],
  ['force', '画出斜面上物体的受力图。'], ['force', '粗糙斜面上的滑块，画摩擦力方向。'],
  ['force', '画出物块受绳子拉力沿光滑斜面上滑的受力图。'], ['force', '画出自由落体和速度方向。'],
  ['force', '画出水平桌面上的两个木块的受力图。'], ['force', '画出物体在斜面上重力和支持力的分解。'],
  ['micro', '比较 H₂O 和 CO₂ 的形状。'], ['micro', '画出 NO₂⁻ 的分子构型。'],
  ['micro', '画出水分子之间的氢键。'], ['micro', '画出 H2O2 的形状。'],
  ['micro', '画出氨分子的结构。'], ['micro', '画出水分子键角 120° 的图。'],
  ['space', '画出圆柱体与圆锥的相贯线。'], ['map', '画出山脉的分布图。'],
  ['wiring', '画出三极管接线图。'], ['process', '解释一下分子。'],
])('不猜条件，不拿已知图顶替任务 %s %s', (kind, line) => {
  expect(sketchVisual(kind, ['motion', 'bjtload'], line, [], 'fig', true)).toBeUndefined()
})
