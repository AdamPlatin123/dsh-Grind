/** 把知识点分层，给跨层线留出通道，再按相邻层的连线调整顺序。 */
import { topologicalOrder } from '../../model/graph.js'
import type { GraphEdgeInput, GraphNodeInput } from './layout.js'

interface Concept {
  id: string
  parents: string[]
  depth: number
}

/** 逆拓扑序计算可达集。先处理较近的后续，已可达的后续就不用再连线了。 */
export function reduceGraph(nodes: readonly GraphNodeInput[], edges: readonly GraphEdgeInput[]): Concept[] {
  const ordered = topologicalOrder(nodes.map(({ id, label }) => ({ id, label })), edges)
  const index = new Map(ordered.map(({ id }, i) => [id, i]))
  const outgoing = ordered.map(() => new Set<number>())
  for (const { from, to } of edges) {
    const a = index.get(from)
    const b = index.get(to)
    // 宿主拒绝环。遇到异常数据时只保留排序中朝前走的边，保证后面仍可分层。
    if (a !== undefined && b !== undefined && a < b) outgoing[a]!.add(b)
  }
  const concepts: Concept[] = ordered.map(({ id }) => ({ id, parents: [], depth: 0 }))
  const reachable = ordered.map(() => new Set<number>())
  for (let i = concepts.length - 1; i >= 0; i--) {
    const source = concepts[i]!
    const seen = reachable[i]!
    for (const j of [...outgoing[i]!].sort((a, b) => a - b)) {
      if (seen.has(j)) continue
      const target = concepts[j]!
      target.parents.push(source.id)
      source.depth = Math.max(source.depth, target.depth + 1)
      seen.add(j)
      for (const k of reachable[j]!) seen.add(k)
    }
  }
  // 沿每条边，剩余最长路径都会变短。这样先放长链，短支路可以填空位。
  return concepts.sort((a, b) => b.depth - a.depth)
}

/** id 为空的格子是一条跨层线的中继，只有一个入口和一个出口。 */
export interface Slot {
  id: string | null
  layer: number
  order: number
  prev: Slot[]
  next: Slot[]
}

function makeLayers(concepts: Concept[], capacity: number): Slot[][] {
  const rows: Slot[][] = []
  const placed = new Map<string, Slot>()
  function add(id: string | null, layer: number): Slot {
    const row = rows[layer] ??= []
    const slot: Slot = { id, layer, order: row.length, prev: [], next: [] }
    row.push(slot)
    return slot
  }
  function connect(a: Slot, b: Slot) {
    a.next.push(b)
    b.prev.push(a)
  }
  for (const { id, parents } of concepts) {
    let layer = 0
    for (const parent of parents) layer = Math.max(layer, placed.get(parent)!.layer + 1)
    while (rows[layer] && rows[layer]!.length >= capacity) layer++
    placed.set(id, add(id, layer))
  }
  // 分完层再插入中继，不占知识点名额。
  for (const { id, parents } of concepts) {
    const target = placed.get(id)!
    for (const parent of parents) {
      let source = placed.get(parent)!
      while (source.layer + 1 < target.layer) {
        const via = add(null, source.layer + 1)
        connect(source, via)
        source = via
      }
      connect(source, target)
    }
  }
  return rows
}

// 同一端点的线会按对端顺序分开。其余两条线仅在两层间相对顺序颠倒时交叉。
function crossings(rows: Slot[][]): number {
  let total = 0
  for (const row of rows) {
    const prior: number[] = []
    for (const slot of row) {
      for (const target of slot.next) {
        for (const order of prior) if (order > target.order) total++
      }
      for (const target of slot.next) prior.push(target.order)
    }
  }
  return total
}

function sweep(rows: Slot[][], forward: boolean, flipTies: boolean) {
  for (let i = forward ? 1 : rows.length - 2; i >= 0 && i < rows.length; i += forward ? 1 : -1) {
    const row = rows[i]!
    const adjacent = rows[i + (forward ? -1 : 1)]!
    const centers = row.map(slot => {
      const links = forward ? slot.prev : slot.next
      if (!links.length) return (slot.order + 0.5) / row.length
      const sum = links.reduce((s, neighbor) => s + neighbor.order + 0.5, 0)
      return sum / links.length / adjacent.length
    })
    row.sort((a, b) => centers[a.order]! - centers[b.order]! || (flipTies ? b.order - a.order : 0))
    row.forEach((slot, order) => { slot.order = order })
  }
}

function savedCrossings(left: Slot[], right: Slot[]): number {
  let saved = 0
  for (const a of left) for (const b of right) saved += Math.sign(a.order - b.order)
  return saved
}

export function arrange(concepts: Concept[], capacity: number) {
  const rows = makeLayers(concepts, capacity)
  let best = rows.map(row => row.slice())
  let count = crossings(rows)
  // 交替看前置和后续的重心。后一趟可能把前一趟排好的线打乱，只取交叉最少的一版。
  for (let pass = 0; pass < 8 && count > 0; pass++) {
    // 隔一轮反转同重心的顺序，避免总把同一组兄弟排成同样的次序。
    sweep(rows, pass % 2 === 0, pass % 4 === 2)
    const current = crossings(rows)
    if (current < count) {
      best = rows.map(row => row.slice())
      count = current
    }
  }
  for (const row of best) row.forEach((slot, order) => { slot.order = order })
  // 交换相邻两格只影响它们彼此的连线，同时考虑前后两层再做一次局部调整。
  for (const row of best) {
    for (let i = 1; i < row.length && count > 0; i++) {
      const a = row[i - 1]!
      const b = row[i]!
      const saved = savedCrossings(a.prev, b.prev) + savedCrossings(a.next, b.next)
      if (saved <= 0) continue
      row[i - 1] = b
      row[i] = a
      a.order = i
      b.order = i - 1
      count -= saved
    }
  }
  const layers = best.map(row => row.flatMap(slot => slot.id === null ? [] : [slot.id]))
  return { rows: best, layers, crossings: count }
}
