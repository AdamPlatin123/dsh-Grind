import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { molecule } from '../../src/model/lecture/labs/chemistry.js'
import { modelOf, settings } from '../../src/model/lecture/physics/registry.js'
import { corners, type SceneAction } from '../../src/model/lecture/scene.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Action } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

// 原版 step.say，模型提示来自同一轮的意图判断。没有题设的提示不能变成数据。
const prompts = [
  [1, 'force', '把物块放在倾角为 30° 的光滑斜面上。重力竖直向下，支持力垂直斜面向上。', '斜面受力', '大学物理', ['incline'], 'scene'],
  [9, 'geometry', '画直角三角形 ABC，∠B = 90°，AB = 3，BC = 4。', '直角三角形', '高中数学', [], 'scene'],
  [11, 'micro', '看水分子 H₂O 的空间结构，两根 O-H 键构成一个折角。', '水分子', '中学化学', ['vsepr'], 'physics'],
  [13, 'timeline', '把 1765 年、1785 年和 1825 年标在时间线上。', '工业革命', '历史', [], 'scene'],
  [15, 'structure', '画出二叉搜索树，依次插入 5、3、7。', '二叉树', '计算机', ['bst'], 'scene'],
  [16, 'structure', '沿着链表 A → B → C 移动指针，B 的后继是 C。', '单链表', '编程', ['linked'], 'diagram'],
  [17, 'structure', '画出递归调用栈，从 f(3) 到 f(2)，再到 f(1)。', '递归', '计算机', [], 'scene'],
  [20, 'distribution', '用条形图比较三次结果，甲 3 次、乙 5 次、丙 2 次。', '概率分布', '概率统计', [], 'bars'],
  [23, 'process', '在 I saw a man with a telescope 里，画出介词短语的两种修饰关系。', '句子结构', '英语语法', [], 'diagram'],
  [25, 'structure', '看这里，元素 A、B、C 按顺序入栈，出栈顺序恰好反过来。', '栈', '数据结构', ['lifo'], 'scene'],
  [27, 'function', '画出需求曲线和供给曲线，把它们相交的地方标出来。', '需求和供给', '经济学', ['market'], 'scene'],
] as const

function checked<T extends Action['type']>(kind: string, line: string, type: T, context: readonly string[] = [], models: readonly string[] = []) {
  const a = sketchVisual(kind, models, line, context, 'fig', /[\u4e00-\u9fff]/.test(line))
  expect(a, line).toMatchObject({ id: 'fig', type })
  const step = StepSchema.parse({ say: line, do: a })
  expect(checkSteps({ steps: [step], kind: 'lesson', onBoard: new Map(), checkTex: () => null })).toEqual([])
  return a as Extract<Action, { type: T }>
}

function original<T extends Action['type']>(n: number, type: T) {
  const [, kind, line, title, course, models] = prompts.find(([i]) => i === n)!
  return checked(kind, line, type, [title, course], models)
}

const part = (a: SceneAction, id: string) => a.parts.find(p => p.id === id)!
const texts = (a: SceneAction) => a.parts.map(p => p.text).filter(Boolean)

it.each(prompts)('迁移题 %i · %s 真实原句与无标题时都保留动作和数据', (_, kind, line, title, course, models, type) => {
  const actual = checked(kind, line, type, [title, course], models)
  expect(checked(kind, line, type)).toEqual(actual)
  expect(sketchVisual(kind, models, '先别画，' + line, [title, course], 'fig', true)).toBeUndefined()
  expect(sketchVisual(kind, models, '先猜一下。' + line, [title, course], 'fig', true)).toBeUndefined()
})

it('放在不代表持续静止。法向支承垂直斜面，正方形的两顶点贴合斜面', () => {
  const scene = original(1, 'scene')
  const prior = '把物块放在倾角为 30° 的光滑斜面上。'
  expect(checked('force', '重力竖直向下，支持力垂直斜面向上。', 'scene', [prior])).toEqual(scene)
  const w = part(scene, 'weight'), n = part(scene, 'normal'), slope = part(scene, 'slope')
  expect(scene.parts.filter(p => p.arrow)).toHaveLength(2)
  expect(w.x).toBe(w.x2)
  expect(w.y2).toBeGreaterThan(w.y!)
  expect(n.y2).toBeLessThan(n.y!)
  const dx = slope.x2! - slope.x!, dy = slope.y2! - slope.y!
  expect(-dy / dx).toBeCloseTo(Math.tan(Math.PI / 6), 10)
  expect(dx * (n.x2! - n.x!) + dy * (n.y2! - n.y!)).toBeCloseTo(0, 8)
  expect(Math.hypot(n.x2! - n.x!, n.y2! - n.y!) / (w.y2! - w.y!)).toBeCloseTo(Math.cos(Math.PI / 6), 10)
  const vertices = corners(part(scene, 'block'), { x: w.x!, y: w.y! })
  const above = vertices.map(p => (p.x - slope.x!) * dy - (p.y - slope.y!) * dx)
  expect(above.filter(v => Math.abs(v) < 1e-8)).toHaveLength(2)
  expect(above.filter(v => v > 1)).toHaveLength(2)
})

it('直角与端点按题面命名，换序、改变尺寸与单位后仍按同一比例', () => {
  for (const [a, labels, ratio] of [
    [original(9, 'scene'), ['B', 'A', 'C', '3', '4'], 3 / 4],
    [checked('geometry', '画直角三角形 XYZ，∠Y=90°，ZY=12cm，XY=5cm。', 'scene'), ['Y', 'X', 'Z', '5cm', '12cm'], 5 / 12],
    [checked('geometry', '画直角三角形 PQR，∠PQR=90°，PQ=6.5，QR=8.25。', 'scene'), ['Q', 'P', 'R', '6.5', '8.25'], 6.5 / 8.25],
    [checked('geometry', 'Draw a right triangle ABC, angle C is 90 degrees, AC=5 and CB=12.', 'scene'), ['C', 'A', 'B', '5', '12'], 5 / 12],
  ] as const) {
    const v = part(a, 'upright'), u = part(a, 'base')
    expect(texts(a)).toEqual(labels)
    expect(v.x).toBe(u.x)
    expect(v.y).toBe(u.y)
    expect(v.x2).toBe(v.x)
    expect(u.y2).toBe(u.y)
    expect((v.y! - v.y2!) / (u.x2! - u.x!)).toBeCloseTo(ratio, 10)
  }
})

it('水的空间结构用真实可转动模型，转动保留给定分子与空间夹角', () => {
  const a = original(11, 'physics')
  expect(a.model).toBe('vsepr')
  expect(a.params).toEqual([{ key: 'species', value: 1 }, { key: 'azimuth', value: 0 }])
  for (const t of [0, 2.5, 5]) {
    const z = molecule(settings(modelOf(a.model)!, a), t)
    expect(z.formula).toBe('H₂O')
    expect(z.alpha).toBeCloseTo(104.5, 10)
    expect(z.points).toHaveLength(2)
  }
})

it('年标按实际跨度定位。课程标题不引入事件，逆序和不同间隔也不受候选档案误导', () => {
  const a = original(13, 'scene')
  expect(texts(a)).toEqual(['1765 年', '1785 年', '1825 年'])
  const xs = [0, 1, 2].map(i => part(a, 'mark' + i).x!)
  expect((xs[1]! - xs[0]!) / (xs[2]! - xs[1]!)).toBeCloseTo(0.5, 8)
  const b = checked('timeline', '在时间轴上标出 1900 年、1840 年与 1860 年。', 'scene', ['工业革命'], ['surrender'])
  expect(texts(b)).toEqual(['1840 年', '1860 年', '1900 年'])
})

it('二叉搜索树按输入顺序插入，不把首项换成排序后的中位数', () => {
  const a = original(15, 'scene')
  expect(texts(a).slice(1)).toEqual(['5', '3', '7'])
  expect(part(a, 'key1').x).toBeLessThan(part(a, 'key0').x!)
  expect(part(a, 'key2').x).toBeGreaterThan(part(a, 'key0').x!)
  const b = checked('structure', '画二叉查找树，逐个插入 9、2、5、14、12。', 'scene')
  expect(part(b, 'key0').text).toBe('9')
  expect(part(b, 'key2').y).toBeGreaterThan(part(b, 'key1').y!)
  expect(part(b, 'key2').x).toBeGreaterThan(part(b, 'key1').x!)
  expect(part(b, 'key2').x).toBeLessThan(part(b, 'key0').x!)
  expect(part(b, 'key4').x).toBeLessThan(part(b, 'key3').x!)
})

it('前驱和后继必须相邻，保留两个有向 next', () => {
  const a = original(16, 'diagram')
  expect(a.nodes.map(n => [n.label, n.value])).toEqual([['A', undefined], ['B', '前驱'], ['C', '后继']])
  expect(a.edges).toEqual([{ from: 'n0', to: 'n1', label: 'next' }, { from: 'n1', to: 'n2', label: 'next' }])
  expect(checked('structure', 'C 的前驱是 B。', 'diagram', ['这里是单链表 A → B → C。'])).toEqual(a)
})

it('只用给出的递归栈帧，不额外编造基例、返回值和栈帧', () => {
  const a = original(17, 'scene')
  const frames = a.parts.filter(p => p.id.startsWith('frame')).sort((p, r) => p.y! - r.y!)
  expect(frames.map(f => f.text)).toEqual(['f(1)', 'f(2)', 'f(3)'])
  const b = checked('structure', '看调用栈，fact(6) → fact(5) → fact(4)。', 'scene')
  expect(part(b, 'frame2').text).toBe('fact(4)')
})

it('类别和同一计数单位来自题面，不把“三次”认成图中的数值', () => {
  const { items, unit } = original(20, 'bars')
  expect(items).toEqual([{ label: '甲', value: 3 }, { label: '乙', value: 5 }, { label: '丙', value: 2 }])
  expect(unit).toBe('次')
  expect(checked('distribution', '用条形图比较两组数据，甲组 12 票、乙组 8 票。', 'bars').unit).toBe('票')
})

it('PP 两种附着用原文名词短语和动词短语，不能换成固定实验的另一条例句', () => {
  const a = original(23, 'diagram')
  expect(a.nodes.map(n => n.value ?? n.label)).toEqual(['with a telescope', 'saw a man', 'a man'])
  expect(a.edges.map(e => [e.from, e.to])).toEqual([['pp', 'vp'], ['pp', 'np']])
  const b = checked('process', '画出这句话里介词短语的两种附着。', 'diagram', ['She saw the woman with binoculars.'], ['attachment'])
  expect(b.nodes.map(n => n.value ?? n.label)).toEqual(['with binoculars', 'saw the woman', 'the woman'])
})

it('栈顶元素最后入栈、最先出栈，同一行保留一个元素与两次操作的序号', () => {
  const a = original(25, 'scene')
  const top = part(a, 'frame2')
  expect(top.text).toBe('C')
  expect(top.y).toBeLessThan(part(a, 'frame0').y!)
  for (const i of [0, 1, 2]) {
    const input = part(a, 'in' + i), output = part(a, 'out' + i)
    expect(input.y).toBe(output.y)
    expect(input.text).toBe(String(i + 1))
    expect(output.text).toBe(String(3 - i))
  }
})

it('供需图按通常斜率示意，交点在两线上，没有数值或伪造弹性', () => {
  const a = original(27, 'scene')
  const point = part(a, 'point')
  for (const id of ['supply', 'demand']) {
    const p = part(a, id)
    const slope = (p.y2! - p.y!) / (p.x2! - p.x!)
    expect(Math.sign(slope)).toBe(id === 'supply' ? -1 : 1)
    expect(p.y! + slope * (point.x! - p.x!)).toBeCloseTo(point.y!)
  }
  expect(texts(a).join('')).not.toMatch(/\d/)
  expect(texts(a)).toContain('通常情形 · 示意')
  expect(sketchVisual('function', ['market'], '画出供给曲线与需求曲线的交点。', ['现在需求曲线已经右移。'], 'fig', true)).toBeUndefined()
})
it.each([
  ['force', '把物块放在30°的粗糙斜面上，看受力图。'],
  ['force', '木块在30°光滑斜面保持静止，画出受力图。'],
  ['force', '木块在光滑斜面上，重力竖直向上，画出受力图。'],
  ['geometry', '画直角三角形 ABC，∠B = 90°，AC = 3，BC = 4。'],
  ['geometry', '画直角三角形 ABC，∠B=90°，AB=3cm，BC=4m。'],
  ['geometry', '画直角三角形 ABC，∠B=90°，AB=3，BC=0。'],
  ['geometry', '画直角三角形 ABC，∠B=90°，AB=3，BC=4，AC=6。'],
  ['geometry', '画直角三角形 ABC，∠B=90°，AB=3，BD=4。'],
  ['geometry', '画等腰直角三角形 ABC，∠B=90°，AB=3，BC=4。'],
  ['geometry', '画三角形 ABC 的外角。'],
  ['micro', '水分子 H₂O 的三根 O-H 键构成一个折角，看空间结构。'],
  ['micro', '看水分子 H₂O 的空间结构，两个氢与氧在一条直线上。'],
  ['micro', '看 CO₂ 分子的空间结构，它是弯曲的。'],
  ['timeline', '把 1765 年、1785 年和 1825 年的发明标在时间线上。'],
  ['timeline', '在时间线标出 1825 年及之前的三个关键年份。'],
  ['timeline', '把 1810 年、1810 年和 1825 年标在时间线上。'],
  ['structure', '画二叉搜索树，依次插入 3、7、3。'],
  ['structure', '画平衡二叉搜索树，依次插入 9、5、3。'],
  ['structure', '在已有二叉搜索树里插入 2、4、7。'],
  ['structure', '沿着单链表 A→B→C 移动指针，A 的后继是 C。'],
  ['structure', '沿着单链表 A→B→C 移动指针，B 的后继是 D。'],
  ['structure', '沿着单链表 A→B→C 移动指针，C 的后继是 B。'],
  ['structure', '画出递归调用栈，从 f(4) 到 f(1)。'],
  ['structure', '画出递归调用栈，从 f(3) 到 g(2)，再到 f(1)。'],
  ['structure', '画出递归调用栈，从 f(3) 到 f(2)，再返回 f(3)。'],
  ['structure', '画出递归调用栈，从 f(3) 到 f(2)，再到 f(1) 后的返回值。'],
  ['structure', 'A、B、C 依次入栈，出栈顺序和入栈相同。'],
  ['structure', 'A、B、C 依次入栈，再弹出两个元素。'],
  ['distribution', '用条形图比较结果，甲 3 次、乙 4 件。'],
  ['distribution', '用条形图比较结果，甲 3 次、乙 2.5 次。'],
  ['distribution', '用条形图比较结果，甲 3 次、乙 2 次、甲 1 次。'],
  ['distribution', '用条形图比较结果，甲 3 次、乙 2 次、总计 5 次。'],
  ['process', '在 I saw a man with a telescope on a hill 里，画介词短语的两种附着。'],
  ['process', '在 I saw a man with a hat 里，画介词短语的两种修饰关系。'],
  ['function', '需求曲线右移后，画出供给曲线和新的需求曲线。'],
  ['function', '画出需求曲线和供给曲线，说明垂直供给曲线。'],
  ['function', '画出需求曲线和供给曲线，已知需求量 Q = 200 - 2P。'],
  ['function', '画出需求曲线和供给曲线，标出生产者剩余。'],
])('不将未确定的条件和矛盾信息当作支持 %s · %s', (kind, line) => {
  expect(sketchVisual(kind, [], line, ['示意图'], 'fig', true)).toBeUndefined()
})
it('清楚回指纯年标或英文水分子时仍能画，不迫使使用固定档案或近义分子', () => {
  const year = checked('timeline', '把这些年份放在时间轴上。', 'scene', ['1765 年、1785 年和 1825 年'])
  expect(texts(year)).toEqual(['1765 年', '1785 年', '1825 年'])
  const model = checked('micro', 'Look at the spatial structure of water.', 'physics', ['Molecules'], ['vsepr'])
  expect(model.params).toEqual(original(11, 'physics').params)
})

it.each([
  ['force', '在不是光滑的斜面上放一个物块，看它的受力。', []],
  ['force', '光滑斜面上的物块受到水平向右的力，画受力图。', []],
  ['force', '斜面上物块受力的方向，支持力垂直于斜面。', ['上题是光滑斜面，这题使用有摩擦的斜面。']],
  ['micro', '看水分子 H₂O 与 NH₃ 空间结构。', []],
  ['micro', '看水分子 H₂O 的空间结构，两个 O-H 键成直角。', []],
  ['micro', '画出水分子 H₂O 的空间结构，三根O−H键。', []],
  ['micro', '看水分子 H₂O 的空间结构，C-H 键构成折角。', []],
  ['structure', '元素 A、B、C 按顺序入栈，出栈的是谁？', []],
  ['structure', '画出有初始值的二叉搜索树，依次插入 4、2、6。', []],
  ['structure', '沿着链表 A → B → C 移动指针，B 的后继是 C，对吗？', []],
  ['structure', '递归调用栈，从 f(8) 到 f(4)，再到 f(1)。', []],
  ['process', '在 I saw a man with a telescope 里，画出介词短语的两种修饰关系，只有一种正确。', []],
  ['distribution', '用条形图比较三组数据，甲 12 次，乙 4 次。', []],
  ['timeline', '把这几件事用时间线列出。', ['1765 年、1785 年和 1825 年']],
  ['function', '需求曲线和供给曲线的例外，画出来。', []],
] as [string, string, string[]][])('不丢弃同题的否定、前提或判断问题 %s · %s', (kind, line, context) => {
  expect(sketchVisual(kind, [], line, context, 'fig', true)).toBeUndefined()
})
