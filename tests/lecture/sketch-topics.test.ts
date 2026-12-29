import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { resolve, tipOf } from '../../src/model/lecture/plane.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Action } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

function draw<T extends Action['type']>(kind: string, line: string, type: T, models: string[] = [], context: string[] = []) {
  const action = sketchVisual(kind, models, line, context, 'demo', /[\u4e00-\u9fff]/.test(line))
  expect(action, line).toMatchObject({ type, id: 'demo' })
  const step = StepSchema.parse({ say: line, do: action })
  expect(checkSteps({ steps: [step], kind: 'answer', onBoard: new Map(), checkTex: () => null })).toEqual([])
  return action as Extract<Action, { type: T }>
}

it('按当步需要追加中线、垂直平分线或向量，拖动两端后仍满足 AB=B−A', () => {
  const t = draw('geometry', '连接三角形的顶点和对边的中点。', 'scene')
  const base = t.parts.find(x => x.id === 'base')!, median = t.parts.find(x => x.id === 'median')!
  expect(median.x2).toBe((base.x! + base.x2!) / 2)
  expect(median.y2).toBe(base.y)
  const p = draw('geometry', 'Draw a perpendicular bisector of this line segment.', 'scene')
  expect(p.parts.find(x => x.id === 'axis')).toMatchObject({ x: 50, x2: 50 })
  const v = draw('geometry', '画出点 A(1,2) 和 B(3,4)，连成向量。', 'plane')
  expect(v.vectors[2]).toMatchObject({ name: 'AB', from: 'A' })
  for (const x of [3, -1, 100]) {
    const values = resolve(v.vectors.map(a => a.name === 'B' ? { ...a, x } : a))
    expect(tipOf(values, values[2]!)).toEqual({ x, y: 4 })
  }
})

it('链表只用指定节点或明确角色。插入先接后继再改前驱，双向链表有四条边', () => {
  const c = draw('structure', '画出单链表 3 → 3 → 5 → NULL。', 'diagram')
  expect(c.nodes.map(n => n.label)).toEqual(['3', '3', '5', 'NULL'])
  expect(c.edges).toHaveLength(3)
  const inserted = draw('structure', '在单链表的 A 和 B 之间插入 X，画出指针关系。', 'diagram')
  const byId = new Map(inserted.nodes.map(node => [node.id, node.label]))
  expect(inserted.edges.map(e => [byId.get(e.from), byId.get(e.to)])).toEqual([['A', 'B'], ['X', 'B'], ['A', 'X']])
  expect(draw('structure', '画出双向链表插入新节点后的指针。', 'diagram').edges.map(e => e.label)).toEqual(['prev', 'next', 'next', 'prev'])
  const rev = draw('structure', 'Draw the pointer changes after reversing a linked list.', 'diagram')
  expect(rev.edges).toMatchObject([{ from: 'r00', to: 'r01' }, { from: 'r11', to: 'r10' }])
})

it('堆栈同端进出、队列异端进出。没有节点值就只画子树角色', () => {
  const s = draw('structure', '在栈上画入栈和出栈操作。', 'scene')
  const a = s.parts.find(x => x.id === 'push')!, b = s.parts.find(x => x.id === 'pop')!
  expect(a.y).toBe(b.y2)
  expect(b.y).toBe(a.y2)
  const u = draw('structure', '画出队列的先进先出规则。', 'scene')
  expect(u.parts.find(x => x.id === 'in')!.x).toBeGreaterThan(u.parts.find(x => x.id === 'out')!.x2!)
  const tree = draw('structure', '画出二叉树中序遍历的访问顺序。', 'diagram')
  expect(tree.nodes.map(x => [x.label, x.value])).toEqual([['根', '2'], ['左子树', '1'], ['右子树', '3']])
})

it('时序的边沿与稳定区共享时轴，不用默认纳秒数', () => {
  const action = draw('timing', '把 D 触发器上升沿采样的建立时间与保持时间画出来。', 'scene')
  const parts = new Map(action.parts.map(p => [p.id, p]))
  expect(parts.get('prior')?.x2).toBe(parts.get('edge')?.x)
  expect(parts.get('post')?.x).toBe(parts.get('edge')?.x)
  expect(parts.get('edge')?.y).toBeGreaterThan(parts.get('edge')!.y2!)
  expect(action.parts.some(x => /\d/.test(x.text ?? ''))).toBe(false)
  const generic = draw('timing', '画出建立时间和保持时间的位置。', 'scene')
  expect(generic.parts.find(p => p.id === 'edge')?.text).toBe('有效时钟沿')
  const both = draw('timing', 'Mark the rising and falling edges of a clock.', 'scene')
  expect(both.parts.filter(p => p.id === 'up' || p.id === 'down')).toHaveLength(2)
  const bits = draw('timing', '画出二进制 101110 的 NRZ 时序图。', 'scene')
  expect(bits.parts.filter(p => p.id.startsWith('value')).map(p => p.text).join('')).toBe('101110')
  expect(bits.parts.filter(p => p.id.startsWith('jump'))).toHaveLength(3)
})

it('时间线保留题目给出的精度，按日期排序，史料只选可用档案', () => {
  const t = draw('timeline', '时间轴：公元前206年秦朝灭亡，公元前221年统一六国。', 'timeline')
  expect(t.events.map(x => x.when)).toEqual(['公元前221年', '公元前206年'])
  const en = draw('timeline', 'Draw a timeline: 1945-09-02: Signing; 1945-08-15: Broadcast.', 'timeline')
  expect(en.events.map(x => x.what)).toEqual(['Broadcast', 'Signing'])
  const pp = draw('timeline', '画一条过去进行时的时间线。', 'scene')
  expect(pp.parts.find(x => x.id === 'ongoing')).toBeTruthy()
  expect(draw('map', '在地图上标出麦哲伦船队的航线。', 'physics', ['voyage']).params).toEqual([{ key: 'follow', value: 0 }])
  expect(draw('timeline', 'Draw a timeline of the surrender dates in 1945.', 'physics', ['surrender']).params).toEqual([{ key: 'from', value: 0 }])
})

it('语法按原文标成分，未指定时不虚构例句', () => {
  const simple = draw('process', '用结构图标出“She reads books.”的主谓宾。', 'diagram')
  expect(simple.nodes.map(n => n.value).filter(Boolean)).toEqual(['She', 'reads', 'books'])
  const roles = draw('process', '画一下主谓宾结构。', 'diagram')
  expect(roles.nodes.every(n => !n.value)).toBe(true)
  const pp = draw('process', '介词短语修饰的是动词还是名词？', 'diagram')
  expect(pp.nodes.map(n => n.id)).toEqual(['pp', 'vp', 'np'])
  const word = draw('process', '把 unlockable 的构词顺序画出来，先组成 lockable。', 'physics')
  expect(word.params).toEqual([{ key: 'first', value: 1 }])
  const req = draw('process', '客户端先发送请求，再由服务器返回数据。', 'scene')
  const sent = req.parts.find(p => p.id === 'request')!, reply = req.parts.find(p => p.id === 'response')!
  expect(sent.x2).toBe(reply.x)
  expect(sent.x).toBe(reply.x2)
  expect(reply.y).toBeGreaterThan(sent.y2!)
})
it('传递明确的原题项和单位，记录带有改画要求的当前对象', () => {
  expect(draw('distribution', '画出柱状图：农业占30%，工业占20%，服务业占50%。', 'bars')).toMatchObject({
    items: [{ label: '农业', value: 30 }, { label: '工业', value: 20 }, { label: '服务业', value: 50 }], unit: '%',
  })
  expect(draw('micro', '画出水分子中两个氢原子的连接方式。', 'molecule').formula).toBe('H2O')
  draw('geometry', '不画链表，而是画三角形 ABC。', 'scene')
  draw('geometry', 'Draw it.', 'scene', [], ['三角形 ABC', '线段树'])
})

it.each([
  ['structure', '把线段树第 5 个叶子更新为 7。'], ['structure', '画出链表头插法。'],
  ['structure', '画出循环链表 A→B→A。'], ['structure', '画出二叉树的层序遍历。'],
  ['structure', '请画出栈依次压入 2、5、7 再弹出后的状态。'], ['structure', '画出优先队列入队的过程。'],
  ['timing', '画出毛刺的时序图。'], ['timing', '在上升沿前 2 ns 和后 1 ns 标出保持时间与建立时间。'],
  ['timing', '画出 JK 触发器的上升沿波形。'], ['timing', '画出 NRZ-I 的输入 1001。'],
  ['timing', '画出 D 触发器的完整输出波形。'], ['timing', '画出 1001 的曼彻斯特码波形。'],
  ['timeline', '把这三次改革按先后顺序排在时间轴上。'], ['timeline', '画时间线：1945年投降。'],
  ['timeline', '时间线：2025年2月29日开幕，2025年3月1日闭幕。'], ['timeline', '画时间轴：1990年甲，1990年乙。'],
  ['timeline', '画出时间轴：1945年8月15日，1945年9月2日。'],
  ['process', '用语法图分析“He gave her a book.”的主谓宾。'], ['process', '画出 TCP 客户端与服务器发送请求及返回响应的三次握手。'],
  ['map', 'Trace the migration route across the river.'], ['map', '画出麦哲伦船队的精确航迹和距离。'],
  ['distribution', '用直方图比较甲乙两班的分数分布。'], ['distribution', '画柱状图：甲:10人，乙:20%。'],
  ['distribution', '柱状图：甲占50%，乙占90%。'], ['distribution', '画柱状图：甲:4，乙:-1。'],
])('现有模型不构成缺失数据 %s %s', (kind, line) => {
  expect(sketchVisual(kind, ['voyage', 'surrender', 'latchclock', 'linked', 'attachment'], line, [], 'check', true)).toBeUndefined()
})
