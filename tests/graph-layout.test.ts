import { describe, expect, it } from 'vitest'
import { layoutGraph, NODE_METRICS } from '../src/client/board/layout.js'
import type { GraphEdgeInput, GraphLayers, GraphLayout, GraphNodeInput } from '../src/client/board/layout.js'

const examples = [
  ['G1', 'a15 b9 c9 d7 e10 f8 g18 h8 i9 j7', 'ab ac ad bg df dg fg dh gh ce ci bi di gj ej', 1],
  ['G2', 'a5 b6 c6 d5 e5 f5 g4 h2 i2 j5 k7 l17', 'ab bc bd be ef bg cg gh gi hi ij ik el kl', 0],
  ['G3', 'a7 b9 c10 d12 e7 f7 g8 h8 i4 j16', 'ab ac ad ce cf fg ch ci di cj', 0],
  ['G4', 'a8 b12 c24 d9 e19 f23 g14 h9 i11 j13 k9 l17', 'ab ag bd cd be ef df gh eh bh bi dj ij hj jk ik hk al bl dl fl hl il jl lk', 2],
] as const

function names(spec: string): GraphNodeInput[] {
  return spec.split(' ').map(s => {
    const length = Number(s.slice(1))
    const english = length === 24 || length === 23 ? Math.floor(length / 2) : 0
    return { id: s[0]!, label: '图'.repeat(length - english) + 'a'.repeat(english) }
  })
}

function links(spec: string): GraphEdgeInput[] {
  return spec.split(' ').filter(Boolean).map(pair => ({ from: pair[0]!, to: pair[1]! }))
}

function checkLayers(nodes: GraphNodeInput[], edges: GraphEdgeInput[], layers: GraphLayers) {
  expect(layers.flat().sort()).toEqual(nodes.map(n => n.id).sort())
  const ranks = new Map(layers.flatMap((row, i) => row.map(id => [id, i] as const)))
  for (const { from, to } of edges) {
    if (ranks.has(from) && ranks.has(to) && from !== to) expect(ranks.get(from)!).toBeLessThan(ranks.get(to)!)
  }
}

// 从每个起点独立遍历，忽略幽灵节点，检查可达性和每条线的必要性。
function checkReduction(nodes: GraphNodeInput[], edges: GraphEdgeInput[], layout: GraphLayout) {
  const ids = new Set(nodes.map(n => n.id))
  function visit(start: string, graph: readonly GraphEdgeInput[]) {
    const seen = new Set([start])
    for (const id of seen) {
      for (const { from, to } of graph) if (id === from && ids.has(to)) seen.add(to)
    }
    return seen
  }
  for (const id of ids) expect(visit(id, layout.edges)).toEqual(visit(id, edges))
  for (const edge of layout.edges) {
    expect(visit(edge.from, layout.edges.filter(e => e !== edge)).has(edge.to)).toBe(false)
  }
}

function checkBoxes(layout: GraphLayout) {
  const { layers, nodes, direction, width, height } = layout
  const down = direction === 'down'
  const { paddingY, lineHeight, maxLines } = NODE_METRICS
  let previousEnd = 0
  layers.forEach((ids, i) => {
    const row = nodes.filter(n => n.layer === i)
    expect(row.map(n => n.id)).toEqual(ids)
    const first = row[0]!
    const offset = down ? first.y : first.x
    if (i > 0) {
      expect(offset - previousEnd).toBeGreaterThanOrEqual(down ? 28 : 40)
      expect(offset - previousEnd).toBeLessThanOrEqual(down ? 40 : 56)
    }
    previousEnd = offset + (down ? first.height : first.width)
    let end = -12
    for (const n of row) {
      expect(n.x).toBeGreaterThanOrEqual(0)
      expect(n.y).toBeGreaterThanOrEqual(0)
      expect(n.x + n.width).toBeLessThanOrEqual(width)
      expect(n.y + n.height).toBeLessThanOrEqual(height)
      expect(n.width).toBeGreaterThanOrEqual(116)
      expect(n.width).toBeLessThanOrEqual(200)
      expect(n.height).toBeGreaterThanOrEqual(2 * paddingY + lineHeight)
      expect(n.height).toBeLessThanOrEqual(2 * paddingY + maxLines * lineHeight)
      expect(down ? n.y : n.x).toBe(offset)
      expect(down ? n.height : n.width).toBe(down ? first.height : first.width)
      expect((down ? n.x : n.y) - end).toBeGreaterThanOrEqual(12 - 1e-8)
      end = down ? n.x + n.width : n.y + n.height
    }
  })
}

interface Point { x: number; y: number }

// 读取实际 SVG 路径。在每一段三次贝塞尔曲线和直线上取样，包含两端和接缝。
function sample(path: string) {
  const tokens = path.split(/[ ,]+/)
  let i = 0
  const point = () => ({ x: Number(tokens[i++]), y: Number(tokens[i++]) })
  expect(tokens[i++]).toBe('M')
  const points = [point()]
  let control: Point | undefined
  while (i < tokens.length) {
    const op = tokens[i++]
    const a = points.at(-1)!
    const b = point()
    if (op !== 'C' && op !== 'L') throw new Error(`不能识别路径指令 ${op}`)
    const c = op === 'C' ? point() : b
    const d = op === 'C' ? point() : b
    control = op === 'C' ? c : a
    for (let j = 1; j <= 48; j++) {
      const t = j / 48
      const u = 1 - t
      const value = (k: keyof Point) => op === 'L' ? u * a[k] + t * b[k] :
        u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]
      points.push({ x: value('x'), y: value('y') })
    }
  }
  return { points, control: control! }
}

function checkPaths({ edges, nodes, width, height, direction }: GraphLayout) {
  const byId = new Map(nodes.map(n => [n.id, n]))
  const ports = new Set<string>()
  const down = direction === 'down'
  return edges.map(({ from, to, path }) => {
    const a = byId.get(from)!
    const b = byId.get(to)!
    const { points, control } = sample(path)
    const start = points[0]!
    const end = points.at(-1)!
    expect(down ? start.y : start.x).toBe(down ? a.y + a.height : a.x + a.width)
    expect(down ? end.y : end.x).toBe(down ? b.y : b.x)
    expect(down ? control.x : control.y).toBe(down ? end.x : end.y)
    expect(down ? control.y : control.x).toBeLessThan(down ? end.y : end.x)
    for (const [p, n] of [[start, a], [end, b]] as const) {
      expect(down ? p.x : p.y).toBeGreaterThan(down ? n.x : n.y)
      expect(down ? p.x : p.y).toBeLessThan(down ? n.x + n.width : n.y + n.height)
      const key = `${p.x},${p.y}`
      expect(ports.has(key)).toBe(false)
      ports.add(key)
    }
    expect(points.every(p => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height)).toBe(true)
    for (const n of nodes) {
      if (n === a || n === b) continue
      const hit = points.find(p => p.x >= n.x && p.x <= n.x + n.width && p.y >= n.y && p.y <= n.y + n.height)
      expect(hit, `${from} → ${to} 穿过了 ${n.id}`).toBeUndefined()
    }
    return points
  })
}

// 在共同的整数行或列上插值，数每对线左右（或上下）顺序翻转的次数。
function countCrossings(paths: Point[][], down: boolean) {
  const traces = paths.map(points => {
    const trace = new Map<number, number>()
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!
      const b = points[i]!
      const start = down ? a.y : a.x
      const end = down ? b.y : b.x
      for (let pos = Math.ceil(start); pos <= end; pos++) {
        const t = (pos - start) / (end - start)
        trace.set(pos, down ? a.x + t * (b.x - a.x) : a.y + t * (b.y - a.y))
      }
    }
    return trace
  })
  let count = 0
  traces.forEach((a, i) => {
    for (const b of traces.slice(i + 1)) {
      let last = 0
      for (const [pos, x] of a) {
        const y = b.get(pos)
        if (y === undefined || Math.abs(x - y) < 1e-8) continue
        if ((x - y) * last < 0) count++
        last = x - y
      }
    }
  })
  return count
}

function checkGraph(nodes: GraphNodeInput[], edges: GraphEdgeInput[], width: number, expected = edges) {
  const result = layoutGraph(nodes, edges, width)
  expect(result).toEqual(layoutGraph(nodes, edges, width))
  if (result.kind !== 'graph') throw new Error(result.reason)
  const { layout } = result
  expect(layout.width).toBe(width)
  expect(layout.nodes).toHaveLength(nodes.length)
  checkLayers(nodes, expected, layout.layers)
  checkBoxes(layout)
  checkReduction(nodes, expected, layout)
  const paths = checkPaths(layout)
  if (nodes.length) {
    const xs = layout.nodes.flatMap(n => [n.x, n.x + n.width])
    for (const points of paths) for (const p of points) xs.push(p.x)
    expect(Math.min(...xs)).toBeCloseTo(width - Math.max(...xs))
  }
  return { layout, paths }
}

// 两列之间留 40px。横排时节点不共享高度，可以单独检查名字占了几行。
function labelLines(width: number, label: string) {
  const result = layoutGraph([{ id: 'a', label }, { id: 'b', label: '后续' }], links('ab'), 2 * width + 40)
  if (result.kind !== 'graph') throw new Error(result.reason)
  const node = result.layout.nodes.find(n => n.id === 'a')!
  expect(result.layout.direction).toBe('right')
  expect(node.width).toBe(width)
  return (node.height - 2 * NODE_METRICS.paddingY) / NODE_METRICS.lineHeight
}

describe('知识点地图布局', () => {
  for (const [name, labels, edges, limit] of examples) {
    it.each([260, 320, 500, 760])(`${name} 在 %ipx 保留可达关系、避开节点并控制交叉数`, width => {
      const { layout, paths } = checkGraph(names(labels), links(edges), width)
      const down = layout.direction === 'down'
      expect(down).toBe(width !== 760 || name === 'G2' || name === 'G4')
      expect(countCrossings(paths, down)).toBeLessThanOrEqual(limit)
    })
  }

  it.each([
    ['单个知识点', 'a15', ''],
    ['没有边', 'a3 b6 c12 d18 e3 f15 g4', ''],
    ['互不连通的几块', 'a4 b5 c6 d7 e8 f9 g10 h2', 'ab bc de df gh'],
    ['重复边、自环、传递边和悬空边', 'd9 b2 c5 a12', 'ab ac ab aa bc cd ad bd dd ax xd xy'],
  ])('%s', (_, labels, edges) => {
    for (const width of [260, 320, 500, 760]) checkGraph(names(labels), links(edges), width)
  })

  it('异常环无法同时满足所有前置，按稳定顺序略去回边，保留其余可达关系', () => {
    checkGraph(names('a7 b7 c7 d7'), links('ab bc ca ac cd'), 320, links('ab bc cd'))
  })

  it('40 个知识点、100 条边，多段分支与合流', () => {
    const nodes = Array.from({ length: 40 }, (_, i) => ({ id: String(i), label: '知识点'.repeat(1 + i % 7) }))
    const edges: GraphEdgeInput[] = []
    for (let i = 0; i < 39; i += 3) {
      for (const branch of [i + 1, i + 2]) {
        edges.push({ from: String(i), to: String(branch) }, { from: String(branch), to: String(i + 3) })
      }
    }
    for (const step of [4, 7]) {
      for (let i = 0; i + step < nodes.length && edges.length < 100; i++) {
        edges.push({ from: String(i), to: String(i + step) })
      }
    }
    expect(edges).toHaveLength(100)
    checkGraph(nodes, edges, 500)
  })

  // Chrome 实测，500 12.5px/17px -apple-system, "PingFang SC"，overflow-wrap: anywhere。
  it.each([
    [116, 'Freshness and max-age', 3],
    [116, 'Validators: ETag and Last-Modified', 4],
    [116, 'Cache-Control scope', 3],
    [136, 'Content negotiation and Vary', 3],
    [150, 'Content negotiation and Vary', 3],
    [150, 'stale-while-revalidate behavior', 3],
    [136, 'Modifying elements in place', 3],
    [116, 'Accumulating and counting in loops', 4],
    [116, 'Singular value decomposition', 4],
    [116, 'Responsibilities of intermediaries', 4],
    [124, 'HTTP 请求、响应与中间环节', 3],
    [200, 'HTTP 请求、响应与中间环节', 2],
    [124, 'Cache-Control 与缓存范围', 3],
    [116, '用 enumerate 同时取下标和元素', 4],
    [124, 'setState 的异步更新与批处理', 3],
    [136, 'for-loop 与 while-loop 的区别', 3],
  ] as const)('%ipx 的「%s」至少容纳实测的 %i 行', (width, label, measured) => {
    expect(labelLines(width, label)).toBeGreaterThanOrEqual(Math.min(measured, 4))
  })

  it.each([
    [154, '列表索引与长度', 1],
    [116, '列表索引与长度', 2],
    [154, 'HTTP 缓存', 1],
    [136, 'for 循环', 1],
    [116, 'max-age', 1],
    [154, 'Cache-Control', 1],
    [116, 'Cache-Control', 2],
    [116, '开头 abcd-efgh 123', 2],
    [116, '缓存键 TLS13 协议栈', 3],
    [200, '字'.repeat(13), 1],
    [200, '字'.repeat(12) + '，。', 2],
    [200, 'a'.repeat(24), 2],
    [200, '字'.repeat(80), 4],
  ] as const)('%ipx 的「%s」占 %i 行', (width, label, expected) => {
    expect(labelLines(width, label)).toBe(expected)
  })

  it.each(['、', '，', '。', '）'])('「%s」不能单独落在行首', mark => {
    // 一行能放六个汉字。第七个字符是收尾标点时，第六个字跟着换行，末字另占一行。
    expect(labelLines(116, '一二三四五六' + mark + '七八九十百')).toBe(3)
  })

  it('空图即使画布很窄也返回零高度', () => {
    expect(checkGraph([], [], 0).layout.height).toBe(0)
  })

  it('画布太窄或交叉太多时按前置顺序退回列表', () => {
    const nodes = names('a1 b2 c3 d4 e5 f6 g7 h8 i9 j10')
    const dense = [...'abcde'].flatMap(from => [...'fghij'].map(to => ({ from, to })))
    for (const [width, edges, reason] of [
      [259, links('ca ab bd'), 'too-narrow'],
      [760, dense, 'too-tangled'],
    ] as const) {
      const result = layoutGraph(nodes, edges, width)
      expect(result).toEqual(layoutGraph(nodes, edges, width))
      if (result.kind !== 'list') throw new Error('应降级成分层列表')
      expect(result.reason).toBe(reason)
      checkLayers(nodes, edges, result.layers)
    }
  })

  it('keeps independent concepts on one level in the fallback list, however narrow', () => {
    const result = layoutGraph(names('a1 b2 c3 d4 e5'), links('ab ac ad de'), 100)
    if (result.kind !== 'list') throw new Error('应降级成分层列表')
    expect(result.layers.map(ids => [...ids].sort())).toEqual([['a'], ['b', 'c', 'd'], ['e']])
  })
})
