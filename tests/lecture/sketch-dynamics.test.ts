import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { molecule } from '../../src/model/lecture/labs/chemistry.js'
import { section } from '../../src/model/lecture/labs/discrete-geometry.js'
import { layoutDiagram } from '../../src/model/lecture/layout.js'
import { checkModel, modelOf, settings } from '../../src/model/lecture/physics/registry.js'
import { aloudOf } from '../../src/model/lecture/said.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Action } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

const draw = <T extends Action['type']>(kind: string, line: string, type: T, spoken = false) => {
  const action = sketchVisual(kind, [], spoken ? aloudOf(line) : line, [], 'fig', /[\u4e00-\u9fff]/.test(line))
  expect(action, line).toMatchObject({ type })
  const step = StepSchema.parse({ say: line, do: action })
  expect(checkSteps({ steps: [step], kind: 'lesson', onBoard: new Map(), checkTex: () => null })).toEqual([])
  if (action?.type === 'physics') {
    const spec = modelOf(action.model)!
    expect(action.params?.map(p => p.key)).toEqual(spec.controls.map(c => c.key))
    expect(checkModel(action)).toEqual([])
  }
  return action as Extract<Action, { type: T }>
}

it('平抛的每个取样端点都在同一个抛物线上，没有伪造落点', () => {
  for (const d of ['向右', '向左']) {
    const { parts } = draw('force', '小球' + d + '平抛，在空中划过怎样的轨迹？', 'scene')
    const origin = parts.find(p => p.id === 'start')!
    const knots = parts.filter(p => p.id.startsWith('arc'))
    expect(knots.length).toBeGreaterThan(10)
    const ratio = knots.map(p => (p.y2! - origin.y!) / (p.x2! - origin.x!) ** 2)
    for (const k of ratio) expect(k).toBeCloseTo(ratio[0]!, 9)
    expect(Math.sign(knots.at(-1)!.x2! - origin.x!)).toBe(d === '向右' ? 1 : -1)
    expect(parts.some(p => /地面|落点|\d/.test(p.text ?? ''))).toBe(false)
  }
})
it('受力方向只标题面允许的部分', () => {
  const b = draw('force', '物体浸入水中时，浮力竖直向上。', 'scene')
  expect(b.parts.filter(p => p.arrow).map(p => p.id)).toEqual(['buoyancy'])
})
it('钟沿采样只在题面说随后翻转时画 Q 的过渡，未标定逻辑值', () => {
  const action = draw('timing', '时钟上升沿采样 D，Q 随后翻转。', 'scene')
  const { parts } = action
  expect(parts.find(p => p.id === 'edge')!.x).toBeLessThan(parts.find(p => p.id === 'a')!.x!)
  expect(parts.find(p => p.id === 'sample')?.text).toBe(parts.find(p => p.id === 'new')?.text)
  expect(parts.some(p => /[01]/.test(p.text ?? ''))).toBe(false)
})
it('姐妹染色单体向两极分开；水可双向穿膜，未给净流方向', () => {
  const a = draw('micro', '有丝分裂时，姐妹染色单体向两极分离。', 'scene')
  const l = a.parts.find(p => p.id === 'moveL')!, r = a.parts.find(p => p.id === 'moveR')!
  expect(l.x2).toBeLessThan(l.x!)
  expect(r.x2).toBeGreaterThan(r.x!)
  const b = draw('micro', 'Water molecules move across a semipermeable membrane.', 'scene')
  expect(b.parts.filter(p => p.arrow).map(p => Math.sign(p.x2! - p.x!))).toEqual([1, -1])
  expect(b.parts.find(p => p.id === 'scope')?.text).toContain('unknown')
  expect(draw('micro', '画出 $H_2O$ 的键角。', 'molecule', true).formula).toBe('H2O')
})

it('三维构型和单位立方体中心截面只走真实空间模型并填全设置', () => {
  const m = draw('space', '画出 CH₄ 的正四面体空间构型。', 'physics')
  expect(m.model).toBe('vsepr')
  const z = molecule(settings(modelOf(m.model)!, m), 0)
  expect(z.points).toHaveLength(4)
  expect(z.alpha).toBeCloseTo(109.47122, 5)
  const c = draw('space', '画出单位正方体过中心、法向量为 (1,1,1) 的截面。', 'physics')
  expect(c).toMatchObject({ model: 'cubeplane', at: 'center' })
  const cut = section(settings(modelOf(c.model)!, c), 3)
  expect(cut.edges).toBe(6)
  expect(cut.area).toBeCloseTo(3 * Math.sqrt(3) / 4)
})

it('主谓宾、单链插入和四节点反转在窄屏首屏放得下所有节点', () => {
  for (const [kind, line] of [['process', '画出“She reads books.”的主谓宾结构。'], ['structure', '把新节点插入链表，指针先指向原后继。'], ['structure', '画出链表 A→B→C→D 的反转。'],
    ['structure', '画出单链表 A → B → C，沿着 next 指针从 A 找到 C。'], ['structure', '画出双向链表插入新节点后的指针。'],
    ['process', '介词短语修饰的是动词还是名词？']] as const) {
    const action = draw(kind, line, 'diagram')
    for (const width of [280, 294, 600]) {
      const layout = layoutDiagram(action, width)
      const scale = Math.min(1.25, Math.max(0.8, width / layout.width))
      for (const node of layout.nodes) expect((node.x + node.w) * scale, line).toBeLessThanOrEqual(width)
    }
  }
})

it.each([
  ['force', '考虑空气阻力画出平抛轨迹。'], ['force', '画斜抛运动的完整轨迹。'],
  ['force', '画出水中物体触底时的浮力方向。'], ['force', '画出物体浸没时的受力图与浮力大小。'],
  ['space', '移动截面去切立方体。'], ['space', '画出单位立方体过中心、法向量为(1,1,0)的截面。'],
  ['space', '画出甲烷和水分子空间构型的对比图。'], ['micro', '画出甲烷分子的杂化轨道。'],
  ['micro', '画出水分子通过半透膜的净流向。'], ['micro', '画出有丝分裂中期姐妹染色单体向两极分离的过程。'],
  ['timing', '每次时钟上升沿采样 D，Q 随后一定翻转。'],
])('与题面不符或条件不足不生成 %s · %s', (kind, line) => {
  expect(sketchVisual(kind, [], line, [], 'fig', true)).toBeUndefined()
})
