/**
 * 知识点有向图算法：环检测与稳定拓扑排序（纯函数，无副作用）。
 */
import type { Concept, Edge } from './schema.js'

/** 检测有向图（from -> to）是否存在环；用于 tutor_map 写入校验。 */
export function hasCycle(concepts: readonly Concept[], edges: readonly Edge[]): boolean {
  const ids = new Set(concepts.map((c) => c.id))
  const inDegree = new Map<string, number>()
  const outgoing = new Map<string, string[]>()
  for (const id of ids) {
    inDegree.set(id, 0)
    outgoing.set(id, [])
  }
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) continue
    if (edge.from === edge.to) return true
    outgoing.get(edge.from)!.push(edge.to)
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1)
  }
  const queue: string[] = []
  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id)
  }
  let visited = 0
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head]!
    visited += 1
    for (const next of outgoing.get(current) ?? []) {
      const remaining = (inDegree.get(next) ?? 0) - 1
      inDegree.set(next, remaining)
      if (remaining === 0) queue.push(next)
    }
  }
  return visited !== ids.size
}

/** 对未归档知识点做稳定的拓扑排序（Kahn，按原顺序打破平局）。 */
export function topologicalOrder<T extends Concept>(concepts: readonly T[], edges: readonly Edge[]): T[] {
  const active = concepts.filter((c) => !c.archived)
  const byId = new Map(active.map((c) => [c.id, c]))
  const inDegree = new Map<string, number>()
  const outgoing = new Map<string, string[]>()
  for (const concept of active) {
    inDegree.set(concept.id, 0)
    outgoing.set(concept.id, [])
  }
  for (const edge of edges) {
    if (!byId.has(edge.from) || !byId.has(edge.to) || edge.from === edge.to) continue
    outgoing.get(edge.from)!.push(edge.to)
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1)
  }
  const queue = active.filter((c) => (inDegree.get(c.id) ?? 0) === 0).map((c) => c.id)
  const ordered: T[] = []
  const seen = new Set<string>()
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head]!
    if (seen.has(id)) continue
    seen.add(id)
    const concept = byId.get(id)
    if (concept !== undefined) ordered.push(concept)
    for (const next of outgoing.get(id) ?? []) {
      const remaining = (inDegree.get(next) ?? 0) - 1
      inDegree.set(next, remaining)
      if (remaining === 0) queue.push(next)
    }
  }
  for (const concept of active) {
    if (!seen.has(concept.id)) ordered.push(concept)
  }
  return ordered
}

/** 这些知识点直接或间接需要先会的全部前置，不含它们自己。 */
export function prerequisiteClosure(targets: Iterable<string>, edges: readonly Edge[]): Set<string> {
  const own = new Set(targets)
  const found = new Set<string>()
  const stack = [...own]
  for (let current = stack.pop(); current !== undefined; current = stack.pop()) {
    for (const { from, to } of edges) {
      if (to !== current || own.has(from) || found.has(from)) continue
      found.add(from)
      stack.push(from)
    }
  }
  return found
}
