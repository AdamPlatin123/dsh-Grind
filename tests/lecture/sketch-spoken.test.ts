import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { compileExpr } from '../../src/model/lecture/expr.js'
import { aloudOf } from '../../src/model/lecture/said.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Action } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

const prompts: [string, string, string[], Partial<Action>][] = [
  ['function', '画出函数 y = x^2 的图像，沿着曲线从左往右看，先下降再上升。', ['函数图像', '坐标轴'], { type: 'plot', fn: 'x^2' }],
  ['function', '看这条抛物线 y=x^2，最低点在原点。', ['二次函数', '函数的图像'], { type: 'plot', fn: 'x^2' }],
  ['structure', '画出单链表 A → B → C，沿着 next 指针从 A 找到 C。', ['单链表', '数据结构'], { type: 'diagram' }],
  ['timeline', '在时间轴上标出 1911 年辛亥革命和 1912 年中华民国成立。', ['时间轴', '近代史'], { type: 'timeline' }],
]
it.each(prompts)('原讲稿、宿主口读和带原问题的当步均保留完整对象 %s · %s', (kind, say, context, expected) => {
  const spoken = aloudOf(say)
  for (const line of [say, spoken, spoken + '。' + say]) {
    const action = sketchVisual(kind, kind === 'structure' ? ['linked'] : [], line, context, 'figure', true)
    expect(action, line).toMatchObject(expected)
    const step = StepSchema.parse({ say, do: action })
    expect(checkSteps({ kind: 'lesson', steps: [step], onBoard: new Map(), checkTex: () => null })).toEqual([])
    if (action?.type === 'plot') {
      expect(action.xMin).toBeLessThan(0)
      expect(action.xMax).toBeGreaterThan(0)
      const f = compileExpr(action.fn)
      expect([f(-1), f(0), f(1)]).toEqual([1, 0, 1])
    }
    if (action?.type === 'diagram') {
      expect(action.nodes.map(n => n.label)).toEqual(['A', 'B', 'C'])
      expect(action.edges.map(e => [e.from, e.to, e.label])).toEqual([['n0', 'n1', 'next'], ['n1', 'n2', 'next']])
    }
    if (action?.type === 'timeline') expect(action.events).toEqual([{ when: '1911 年', what: '辛亥革命' }, { when: '1912 年', what: '中华民国成立' }])
  }
})

it('迁移到其它表达式、链表和由“以及”分隔的日期，保留明确区间', () => {
  const line = aloudOf('画出 $y=2x^2+3x-4$ 在区间 [-3,5] 的图像。')
  expect(sketchVisual('function', [], line, [], 'g', true)).toMatchObject({ fn: '2*x^2+3*x-4', xMin: -3, xMax: 5 })
  expect(sketchVisual('function', [], aloudOf('Plot $y=x^3$ from -1 to 2.'), [], 'g', false)).toMatchObject({ fn: 'x^3', xMin: -1, xMax: 2 })
  expect(sketchVisual('function', [], '看这条抛物线，最低点在原点。', ['给定 y=2x²。'], 'g', true)).toMatchObject({ fn: '2*x^2' })
  expect(sketchVisual('structure', [], '从 P 沿着 next 指针找到 R。', ['单链表 P → Q → R'], 'l', true)).toMatchObject({ nodes: [{ label: 'P' }, { label: 'Q' }, { label: 'R' }] })
  expect(sketchVisual('timeline', [], '把上述事件放在时间轴上。', ['2024 年乙以及 2020 年甲。'], 't', true)).toMatchObject({
    events: [{ when: '2020 年', what: '甲' }, { when: '2024 年', what: '乙' }],
  })
})

it('只给年份且只要年标时，原句只画年份，不能补历史事件', () => {
  const a = sketchVisual('timeline', ['surrender'], '在时间轴上标出 1911 年和 1912 年。', ['历史'], 'figure', true)
  expect(a?.type).toBe('scene')
  if (a?.type === 'scene') expect(a.parts.filter(p => p.text).map(p => p.text)).toEqual(['1911 年', '1912 年'])
})

it.each([
  ['function', '画出 y = x² 的图像。画出 y = x³ 的图像。'],
  ['function', '看 y=x^2+1 这条抛物线，最低点在原点。'],
  ['function', aloudOf('画出 $y=(x+1)^2$ 的图像。')],
  ['function', aloudOf('在 $[-2,3]$ 上画出 $y=x^2$。')],
  ['structure', '单链表 P → Q → R，沿 next 指针从 R 找到 P。'],
  ['structure', '画出单链表 P → Q → R，沿 next 指针从 P 找到 Z。'],
  ['structure', '画出单链表 P → Q → R 和 P → X → R 的交点。'],
  ['timeline', '在时间轴上标出 1911 年和 1912 年发生的事件。'],
  ['timeline', '在时间轴上标出 1911 年的两次改革。'],
])('不从冲突或已丢失关键信息的口读还原 %s · %s', (kind, line) => {
  expect(sketchVisual(kind, [], line, [], 'figure', true)).toBeUndefined()
})
