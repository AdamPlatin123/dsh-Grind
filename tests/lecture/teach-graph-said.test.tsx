import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { View } from '../../src/client/lecture/chalk/graph.js'
import { network } from '../../src/model/lecture/chalk/graph-data.js'
import { alignGraphStart } from '../../src/model/lecture/chalk/graph-said.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Revise } from '../../src/model/lecture/chalk/types.js'

const route: Chalk = { type: 'chalk', id: 'campus', domain: 'graph', parts: [
  { kind: 'vertex', id: 'dock', label: '栈桥' },
  { kind: 'vertex', id: 'hut', label: '雨亭' },
  { kind: 'vertex', id: 'hall', label: '书院' },
  { kind: 'edge', id: 'span', from: 'dock', to: 'hut', weight: 2.75 },
  { kind: 'edge', id: 'lane', from: 'dock', to: 'hall', weight: 4.5 },
  { kind: 'walk', id: 'tour', start: 'dock', algorithm: 'none', view: 'graph', directed: true },
] }
const point: Revise = { type: 'revise', target: route.id, focus: ['hut', 'span', 'dock'] }
const line = '现在从雨亭出发，沿着箭头就能到栈桥。'
const learner = '把栈桥指向雨亭的边反过来，其他连线保持不变。'

it('问往返时，把当前出发地与讲解对上，不拿问题里的地名一律当指定起点', () => {
  const ask = '为什么从栈桥能到雨亭，反向就不行？'
  const opposite = '反过来，从雨亭出发。路是单向的。'
  expect(alignGraphStart(point, opposite, route, ask).set).toEqual([{id:'tour',start:'hut'}])
  const both = '把路改成只从雨亭去栈桥，从栈桥还能到雨亭吗？从雨亭出发能走多远？'
  expect(alignGraphStart(point,'从雨亭走：只到栈桥。',route,both).set).toEqual([{id:'tour',start:'hut'}])
  expect(alignGraphStart(point,'从雨亭走到书院的路。',route,both)).toBe(point)
  expect(alignGraphStart(point, opposite, route, '固定起点为栈桥。'+both)).toBe(point)
  expect(alignGraphStart(point, opposite, route, ask.replace('雨亭','书院'))).toBe(point)
})

it('举手问两边，老师在同一张静态图逐步解释相反方向', async () => {
  const { resolveEdits } = await import('../../src/host/lecture/board-references.js')
  const turns = resolveEdits([
    { say: '这三个站点由单行道连接。', do: route },
    { say: '现在把这条路倒过来。', do: { type:'revise', target: route.id, set:[{id:'span', from:'hut', to:'dock'}] } },
    { say: '从栈桥出发，去不了雨亭。', do:{ ...point, focus:['dock','hall'] } },
    { say: '从雨亭出发则相反，走到栈桥还能继续去书院。', do:point },
  ], new Map(), new Set(), new Map(), '让这条路反过来。从栈桥还能去雨亭吗？从雨亭出发呢？')
  expect(turns.steps[3]!.do).toMatchObject({ target: route.id, set: [{ id:'tour', start:'hut' }] })
})

function apply(scene: Chalk, delta: Revise) {
  const result = revise(scene, delta)
  if (!result.ok) throw Error(result.issues.join())
  return result.scene
}
const draw = (scene: Chalk) => renderToStaticMarkup(<View scene={scene} zh narrow hidden={false} />)

it('先反转边，下一步改从另一站出发，起点文字跟着走而边保持反转', () => {
  const after = apply(route, { type: 'revise', target: route.id, set: [{ id: 'span', from: 'hut', to: 'dock' }] })
  expect(draw(after)).toContain('aria-label="栈桥，起点"')
  const saved = structuredClone({ after, point })
  const corrected = alignGraphStart(point, line, after, learner)
  expect(corrected).toEqual({ ...point, set: [{ id: 'tour', start: 'hut' }] })
  expect({ after, point }).toEqual(saved)
  const next = apply(after, corrected)
  expect(draw(next).match(/aria-label="[^"]+，起点"/g)).toEqual(['aria-label="雨亭，起点"'])
  expect(network(next).edges).toEqual(network(after).edges)
  expect(network(next).algorithm).toBe('none')
  expect(alignGraphStart(point, line, next)).toBe(point)
  expect(draw(after)).toContain('aria-label="栈桥，起点"')
})

const label = (name: string): Chalk => ({ ...route, parts: route.parts.map(p => p.id === 'hut' ? { ...p, label: name } : p) })
const walk = (fields: Record<string, string | undefined>): Chalk => ({
  ...route, parts: route.parts.map(p => p.kind === 'walk' ? { ...p, ...fields } : p),
})

it.each([
  ['松林', '这次改从松林出发，走不到书院。'],
  ['北湾', '那么，现在从北湾出发，再看箭头的方向。'],
  ['南湾', '我们从南湾出发仍然能到栈桥。'],
  ['松林', '方向反过来后，我们从“松林”出发。'],
  ['雪廊', '现在以雪廊为起点。'],
  ['R51', '起点是 R51。'],
  ['R51', '我们现在从 R51 出发，直到下一个站点。'],
  ['东坡', '换个方向后，起点改为东坡。'],
  ['灯塔', '从顶点灯塔出发，只能沿箭头走。'],
  ['Rain Court', 'Now we start at Rain Court.'],
  ['东廊(南)', '从“东廊(南)”出发。'],
  ['G_7', 'Starting from G_7, follow the remaining arrow.'],
])('按显示名 %s 校准“%s”，保留聚焦和原有静态设置', (name, say) => {
  const step: Revise = { ...point, at: 0, set: [{ id: 'tour', view: 'graph' }] }
  expect(alignGraphStart(step, say, label(name))).toEqual({ ...step, set: [{ id: 'tour', view: 'graph', start: 'hut' }] })
})

it.each([
  '看看雨亭，接着再看栈桥。', '从雨亭到栈桥的箭头已经反向。', '从雨亭出发的边只有一条。', '从雨亭站出发。', '从书院出发。',
  '如果反向，从雨亭出发。', '从雨亭出发？', '从雨亭出发，难道能到栈桥', '别从雨亭出发。', '刚才从雨亭出发。',
  '从雨亭出发，和先前的走法作比较。', '从雨亭出发，再从栈桥出发。', '从雨亭或书院出发。', '起点是雨亭、书院。',
  '从雨亭出发，和栈桥相比怎样', '从雨亭出发，岂不正好', '从雨亭出发，哪条路更近',
  '从雨亭出发，能不能到栈桥', '从雨亭出发，对不对', '从雨亭出发，比另一种走法更近。', '起点是雨亭，书院。',
  '从雨亭出发，不就能回去么', 'Start at 雨亭 and 书院.', '从雨亭出发，接着改以书院为源点。',
  '先从雨亭出发，接着做 BFS。', '从雨亭出发，猜猜下一站。', 'Start at 雨亭 or 书院.', 'We could start at 雨亭.',
])('没有唯一明确的当前出发陈述就不动原图 %s', say => {
  expect(alignGraphStart(point, say, route)).toBe(point)
})

it.each(['从栈桥出发还能到书院吗？', '请以书院为起点。', '起点不变，只反转一条边。', '初始顶点固定为书院。', 'Start at the original station.', 'BFS(dock)'])(
  '尊重学生给定的起点 %s', original => {
    expect(alignGraphStart(point, line, route, original)).toBe(point)
  },
)

it('学生只指明反向的边，没有给整个图指定出发站', () => {
  const step = alignGraphStart(point, line, route, '请把从栈桥到雨亭的那条边反转。')
  expect(step.set).toEqual([{ id: 'tour', start: 'hut' }])
  expect(alignGraphStart(point, line, route, 'Reverse the edge from 栈桥 to 雨亭.')).toEqual(step)
  expect(alignGraphStart(point, line, route, 'Reverse the edge from 栈桥 to 雨亭. Start at 栈桥.')).toBe(point)
  expect(alignGraphStart(point, line, route, '请把从栈桥到雨亭的那条边反转。仍然从栈桥出发。')).toBe(point)
})

it('不猜图、起点或名字，不给非静态图或已有预测改标', () => {
  const skip: Chalk[] = [
    { ...route, guess: '先去哪里？' }, { ...route, domain: 'motion' }, { ...route, id: 'another' },
    { ...route, parts: route.parts.filter(p => p.kind !== 'walk') },
    walk({ start: undefined }), walk({ start: 'gone' }), walk({ view: 'matrix' }), walk({ algorithm: 'bfs' }),
    walk({ algorithm: 'dfs' }), walk({ algorithm: 'dijkstra' }), label('栈桥'),
  ]
  for (const scene of skip) expect(alignGraphStart(point, line, scene)).toBe(point)
  expect(alignGraphStart(point, '从雨出发。', route)).toBe(point)
  expect(alignGraphStart(point, '从hut出发。', route)).toBe(point)
  expect(alignGraphStart(point, '从R51出发。', label('R5'))).toBe(point)
  const collision = label('HALL')
  expect(alignGraphStart(point, '从HALL出发。', collision)).toBe(point)
})

it('不借用上一步高亮，不覆盖已有起点、比较、算法或拓扑修改', () => {
  const prior = { ...route, focus: point.focus }
  const patches: Partial<Revise>[] = [
    { focus: undefined }, { focus: [] }, { focus: ['hut', 'missing'] }, { title: '栈桥是起点' }, { focus: ['span', 'hut'] }, { focus: ['hall', 'hut'] },
    { compare: true }, { title: '对比两条走法' }, { set: [{ id: 'tour', start: 'hall' }] }, { set: [{ id: 'tour', algorithm: 'bfs' }] },
    { set: [{ id: 'span', from: 'hut', to: 'dock' }] }, { drop: ['span'] }, { add: [{ id: 'x', kind: 'vertex' }] },
  ]
  for (const patch of patches) {
    const step = { ...point, ...patch }
    expect(alignGraphStart(step, line, prior)).toBe(step)
  }
})
