/** 数据结构里的图和几种拆开来做的办法：存法、最短路、关键路径、强连通、区间、分治、多路归并。 */
import { badLink, edge, linksOf, node, ring, web, type Link, type Spot } from './kit-links.js'
import { line, neat, num, p, range, rowOf } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const
const FAR = Number.POSITIVE_INFINITY, show = (v: number): string => (v === FAR ? '∞' : String(v).replace('-', '−'))

/** 一张表一轮轮允许多经过一个点。第 0 张只有直接的边。 */
export function floyd(names: readonly string[], links: readonly Link[]): number[][][] {
  const n = names.length, first = names.map((a, i) => names.map((b, j) => (i === j ? 0 : Math.min(FAR, ...links.flatMap((l) => ((l.a === a && l.b === b) || (!l.oneWay && l.a === b && l.b === a) ? [l.w] : []))))))
  return range(n).reduce<number[][][]>((all, k) => { const d = all.at(-1)!; return [...all, d.map((row, i) => row.map((v, j) => Math.min(v, d[i]![k]! + d[k]![j]!)))] }, [first])
}

/** 关键路径：每个事件最早、最晚什么时候。有圈就没有答案。 */
export function critical(names: readonly string[], links: readonly Link[]): { early: Map<string, number>; late: Map<string, number>; tight: boolean[]; order: string[] } | undefined {
  const order: string[] = [], need = new Map(names.map((name) => [name, links.filter(({ b }) => b === name).length]))
  while (order.length < names.length) { const next = names.find((name) => need.get(name) === 0 && !order.includes(name)); if (next === undefined) return undefined; order.push(next); for (const { a, b } of links) if (a === next) need.set(b, need.get(b)! - 1) }
  const early = new Map<string, number>(), late = new Map<string, number>()
  for (const name of order) early.set(name, Math.max(0, ...links.filter(({ b }) => b === name).map(({ a, w }) => early.get(a)! + w)))
  const all = Math.max(...early.values())
  for (const name of [...order].reverse()) late.set(name, Math.min(all, ...links.filter(({ a }) => a === name).map(({ b, w }) => late.get(b)! - w)))
  return { early, late, order, tight: links.map(({ a, b, w }) => early.get(a)! === late.get(b)! - w) }
}

/** 强连通分量：互相走得到的算一伙。点不多，直接看谁到得了谁。 */
export function strongParts(names: readonly string[], links: readonly Link[]): string[][] {
  const reach = (from: string): Set<string> => { const seen = new Set([from]), wait = [from]; while (wait.length) { const at = wait.pop()!; for (const { a, b, oneWay } of links) for (const to of a === at ? [b] : !oneWay && b === at ? [a] : []) if (!seen.has(to)) { seen.add(to); wait.push(to) } } return seen }
  const far = new Map(names.map((name) => [name, reach(name)])), done = new Set<string>()
  return names.flatMap((name) => { if (done.has(name)) return []; const one = names.filter((other) => far.get(name)!.has(other) && far.get(other)!.has(name)); one.forEach((x) => done.add(x)); return [one] })
}

/** 矩阵连乘：每一段最少乘几次，从哪里断开。 */
export function chain(sizes: readonly number[]): { cost: number[][]; cut: number[][] } {
  const n = sizes.length - 1, cost = range(n).map(() => range(n).map(() => 0)), cut = range(n).map(() => range(n).map(() => 0))
  for (let long = 2; long <= n; long += 1) for (let i = 0; i + long <= n; i += 1) { const j = i + long - 1; let best = FAR; for (let k = i; k < j; k += 1) { const v = cost[i]![k]! + cost[k + 1]![j]! + sizes[i]! * sizes[k + 1]! * sizes[j + 1]!; if (v < best) { best = v; cut[i]![j] = k } } cost[i]![j] = best }
  return { cost, cut }
}
const wrap = (cut: readonly number[][], i: number, j: number): string => (i === j ? `A${i + 1}` : `(${wrap(cut, i, cut[i]![j]!)}${wrap(cut, cut[i]![j]! + 1, j)})`)

const grid = (id: string, x0: number, y0: number, s: number, h: number, rows: readonly (readonly string[])[], look: (i: number, j: number) => Record<string, string | number | boolean | undefined>): Part[] => rows.flatMap((row, i) => row.map((text, j) => p('box', `${id}${i}_${j}`, { x: neat(x0 + j * s), y: neat(y0 - i * h), w: neat(s * 0.95), h: neat(h * 0.95), square: true, text, tone: 'muted', ...look(i, j) })))

export const GRAPHS: readonly Material[] = [
  material<{ links: string[]; node: string }>({
    name: 'graph-store', title: ['图怎么存：矩阵和邻接表', 'Storing a graph: matrix and lists'], course: 'data structures',
    cue: /邻接(?:矩阵|表)|(?:图|网)的(?:存储|表示)|十字链表|adjacency (?:matrix|list)|(?:stor|represent)\w* (?:a |the )?graph/i,
    shows: 'the same small graph three ways: drawn, as a matrix of 0 and 1 (or lengths), and as a list of neighbours for each node; one node lights up in all three',
    inputs: { links: { value: ['A-B', 'A-C', 'B-C', 'C-D'], most: 9, is: 'links: "A-B" both ways, "A>B" one way, "A>B 5" with a length' }, node: { value: 'C', is: 'the node to light up' } },
    check: ({ links, node: name }) => { const g = linksOf(links); return g.bad !== undefined ? badLink(g.bad) : g.names.length > 6 ? 'six nodes at most' : !g.names.includes(name) ? 'that node is in no link' : undefined },
    parts: ({ links: list, node: name }, z) => {
      const { names, links } = linksOf(list), n = names.length, weighed = links.some(({ w }) => w !== 1), next = (a: string): Link[] => links.flatMap((l) => (l.a === a ? [l] : !l.oneWay && l.b === a ? [{ ...l, a, b: l.a }] : [])), at = names.indexOf(name), spots = ring(names, 1.5, -2.5, 0.4), s = Math.min(0.72, 3.4 / n), x0 = 1.15, top = 1.55, low = -2.1, most = Math.max(...names.map((a) => next(a).length)), q = Math.min(1.05, 7.4 / (most + 1)), out = links.every(({ oneWay }) => oneWay)
      return [
        p('space', 'sheet', { x: [-4.6, 4.8], y: [low - n * 0.72 - 0.25, 2.55] }), ...web(spots, links, weighed, { node: (one) => (one === name ? { tone: 'hot' } : {}), edge: ({ a, b, oneWay }) => (a === name || (!oneWay && b === name) ? { tone: 'hot', thick: true } : {}) }),
        ...names.flatMap((a, i) => [p('text', `r${i}`, { x: x0 - s * 0.85, y: neat(top - i * s), text: a, tone: i === at ? 'hot' : 'ink' }), p('text', `c${i}`, { x: neat(x0 + i * s), y: neat(top + s * 0.9), text: a, tone: 'ink' })]), ...grid('m', x0, top, s, s, names.map((a) => names.map((b) => { const hit = next(a).find((l) => l.b === b); return hit ? String(hit.w) : weighed && a !== b ? '∞' : '0' })), (i, j) => { const on = next(names[i]!).some(({ b }) => b === names[j]); return { tone: i === at && on ? 'hot' : on ? 'blue' : 'muted', fill: on } }),
        ...names.flatMap((a, i) => { const y = neat(low - i * 0.72); return [p('box', `h${i}`, { x: -3.6, y, w: 0.72, h: 0.6, square: true, text: a, tone: i === at ? 'hot' : 'ink', fill: i === at }), ...next(a).flatMap(({ b, w }, k) => { const x = neat(-3.6 + (k + 1) * (q + 0.45)); return [p('arrow', `a${i}_${k}`, { x: k ? neat(x - q / 2 - 0.45) : -3.24, y, x2: neat(x - q / 2), y2: y, tone: 'muted' }), p('box', `b${i}_${k}`, { x, y, w: neat(q * 0.98), h: 0.6, square: true, text: weighed ? `${b} ${w}` : b, tone: i === at ? 'hot' : 'blue', fill: true })] })] }),
        p('read', 'degree', { is: next(name).length, text: out ? z(`${name} 指出去几条`, `links out of ${name}`) : z(`${name} 连着几个`, `neighbours of ${name}`), ask: true }), p('read', 'cells', { is: n * n, text: z('矩阵占几格', 'cells in the matrix') }), p('read', 'items', { is: names.reduce((sum, a) => sum + next(a).length, 0), text: z('邻接表几个结点', 'nodes in the lists') }),
      ]
    },
  }),
  material<{ links: string[] }>({
    name: 'all-pairs', title: ['Floyd：允许多绕一个点，能不能更短', 'Floyd: let the route pass one more node'], course: 'data structures',
    cue: /弗洛伊德|多源最短路|任意两点.{0,6}最短|每对(?:顶点|结点).{0,6}最短|floyd|all[- ]pairs shortest/i,
    shows: 'the graph beside a table of shortest lengths; each step allows one more node to be passed through, and the entries that get shorter light up',
    inputs: { links: { value: ['A>B 4', 'A>C 11', 'B>A 6', 'B>C 2', 'C>A 3'], most: 9, is: 'links with lengths: "A>B 4" one way, "A-B 4" both ways' } }, end: ({ links }) => linksOf(links).names.length,
    check: ({ links }) => { const g = linksOf(links); return g.bad !== undefined ? badLink(g.bad) : g.names.length > 5 || g.names.length < 3 ? 'three to five nodes' : floyd(g.names, g.links).at(-1)!.some((row, i) => row[i]! < 0) ? 'there is a loop of negative length, so nothing is shortest' : undefined },
    parts: ({ links: list }, z) => {
      const { names, links } = linksOf(list), runs = floyd(names, links), n = names.length, s = Math.min(1, 4 / n), x0 = 1, top = 1.35, spots = ring(names, n === 3 ? 1.75 : 1.5, -2.8, n === 3 ? -0.1 : 0.2), low = -2.15
      return [
        p('space', 'sheet', { x: [-4.8, 4.8], y: [low - 0.6, 2.35] }), ...web(spots, links, true), ...range(n).map((k) => p('circle', `on${k}`, { ...spots.get(names[k]!)!, r: 0.46, thick: true, tone: 'hot', show: k + 1, ...(k + 1 === n ? {} : { hide: k + 2 }) })),
        ...names.flatMap((a, i) => [p('text', `r${i}`, { x: x0 - s * 0.85, y: neat(top - i * s * 0.8), text: a, tone: 'ink' }), p('text', `c${i}`, { x: neat(x0 + i * s), y: neat(top + s * 0.72), text: a, tone: 'ink' })]),
        ...runs.flatMap((d, k) => names.flatMap((_, i) => names.flatMap((_x, j) => { const now = d[i]![j]!, fresh = k > 0 && runs[k - 1]![i]![j]! !== now, until = range(n + 1).find((t) => t > k && (runs[t]![i]![j]! !== now || (t === k + 1 && fresh))); return k > 0 && !fresh && !(k > 1 && runs[k - 1]![i]![j]! === now && runs[k - 2]![i]![j]! !== now) ? [] : [p('box', `v${k}_${i}_${j}`, { x: neat(x0 + j * s), y: neat(top - i * s * 0.8), w: neat(s * 0.95), h: neat(s * 0.76), square: true, text: show(now), tone: fresh ? 'hot' : i === j ? 'muted' : 'blue', fill: fresh, show: k, ...(until === undefined ? {} : { hide: until }) })] }))),
        line(0, 0, low, z('先只写直接有路的', 'only the direct links to start with')), ...names.map((name, k) => { const better = runs[k + 1]!.flatMap((row, i) => row.flatMap((v, j) => (v !== runs[k]![i]![j] ? [`${names[i]}→${names[j]}`] : []))); return line(k + 1, 0, low, better.length ? z(`允许经过 ${name}：${better.slice(0, 3).join('、')}${better.length > 3 ? ' 等' : ''}变短`, `through ${name}: ${better.slice(0, 3).join(', ')} get shorter`) : z(`允许经过 ${name}：没有更短的`, `through ${name}: nothing gets shorter`), k + 1 === n) }),
        p('read', 'changes', { is: range(n).reduce((sum, k) => sum + runs[k + 1]!.flat().filter((v, t) => v !== runs[k]!.flat()[t]).length, 0), text: z('一共改了几格', 'entries changed'), show: n, ask: true }),
      ]
    },
  }),
  material<{ links: string[] }>({
    name: 'critical-path', title: ['关键路径：哪几件事一拖，全都跟着拖', 'The critical path of a project'], course: 'data structures',
    cue: /关键(?:路径|活动)|\bAOE\b|最早(?:开始|发生)|最晚(?:开始|发生)|critical path|activity on edge|earliest (?:start|time)|latest (?:start|time)/i,
    shows: 'events as circles from left to right with activities as arrows and their days; first the earliest times, then the latest ones, then the path with no slack lights up',
    inputs: { links: { value: ['1>2 3', '1>3 2', '2>4 2', '3>4 4', '2>5 3', '4>6 2', '5>6 1'], most: 11, is: 'activities "1>2 3": from event, to event, days' } }, end: 3,
    check: ({ links }) => { const g = linksOf(links); return g.bad !== undefined ? badLink(g.bad) : g.links.some(({ oneWay, w }) => !oneWay || w < 0) ? 'activities are one way, such as "1>2 3"' : g.names.length > 9 ? 'nine events at most' : !critical(g.names, g.links) ? 'the activities go round in a circle, so nothing can start' : undefined },
    parts: ({ links: list }, z) => {
      const { names, links } = linksOf(list), { early, late, tight, order } = critical(names, links)!, rank = new Map<string, number>()
      for (const name of order) rank.set(name, Math.max(0, ...links.filter(({ b }) => b === name).map(({ a }) => rank.get(a)! + 1)))
      const cols = Math.max(...rank.values()), spots = new Map<string, Spot>(), gap = 8.2 / Math.max(1, cols); let most = 1
      for (const c of range(cols + 1)) { const here = names.filter((name) => rank.get(name) === c); most = Math.max(most, here.length); here.forEach((name, i) => spots.set(name, { x: neat(-4.1 + c * gap), y: neat(((here.length - 1) / 2 - i) * 2.1 + (here.length === 1 && c > 0 && c < cols ? 0.001 : 0)) })) }
      const top = (most - 1) * 1.05 + 1.2, low = -top, all = Math.max(...early.values()), path = order.filter((name) => early.get(name) === late.get(name))
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [low - 0.85, top] }), ...links.flatMap((one, i) => [edge(`e${i}`, spots, one, { text: String(one.w), tone: 'muted', ...(tight[i] ? { hide: 3 } : {}) }), ...(tight[i] ? [edge(`k${i}`, spots, one, { text: String(one.w), tone: 'hot', thick: true, show: 3 })] : [])]),
        ...names.flatMap((name) => { const at = spots.get(name)!, on = early.get(name) === late.get(name); return [...node(`n${name}`, at, name, { ...(on ? { hide: 3 } : {}) }), ...(on ? node(`m${name}`, at, name, { tone: 'hot', show: 3 }) : []), p('text', `a${name}`, { x: at.x, y: neat(at.y + 0.68), text: z(`早 ${early.get(name)}`, `E ${early.get(name)}`), tone: 'blue', show: 1 }), p('text', `z${name}`, { x: at.x, y: neat(at.y - 0.68), text: z(`晚 ${late.get(name)}`, `L ${late.get(name)}`), tone: 'violet', show: 2 })] }),
        line(0, 0, low - 0.45, z('圈是时间点，箭头是要做的事，数字是几天', 'circles: events; arrows: activities with their days')), line(1, 0, low - 0.45, z('从左往右，几条进来的取最大：最早', 'left to right, take the largest: earliest')), line(2, 0, low - 0.45, z('从右往左，几条出去的取最小：最晚', 'right to left, take the smallest: latest')), line(3, 0, low - 0.45, z('早和晚相等，一天都拖不得', 'earliest equals latest: not a day to spare'), true),
        p('read', 'all', { is: all, text: z('最短几天做完', 'shortest time in all'), show: 3, ask: true }), p('read', 'loose', { is: names.length - path.length, text: z('有几个点可以拖一拖', 'events with time to spare'), show: 3 }),
      ]
    },
  }),
  material<{ links: string[] }>({
    name: 'strong-parts', title: ['强连通分量：互相走得到的一伙', 'Strongly connected components'], course: 'data structures',
    cue: /强连通|缩点|互相(?:可达|到达)|tarjan|kosaraju|strongly connected/i,
    shows: 'a one-way graph where nodes that can reach each other both ways share a colour; then every group shrinks to one point and what is left has no loop',
    inputs: { links: { value: ['A>B', 'B>C', 'C>A', 'C>D', 'D>E', 'E>F', 'F>D', 'E>G'], most: 12, is: 'one-way links such as "A>B"' } }, end: 2,
    check: ({ links }) => { const g = linksOf(links); return g.bad !== undefined ? badLink(g.bad) : g.names.length > 8 ? 'eight nodes at most' : undefined },
    parts: ({ links: list }, z) => {
      const { names, links } = linksOf(list), parts = strongParts(names, links), home = new Map(parts.flatMap((one, k) => one.map((name) => [name, k] as const))), tones = ['hot', 'green', 'violet', 'blue', 'ink'] as const, spots = ring(names, 2.1), low = -2.9
      const label = (one: readonly string[]): string => one.join(''), heads = ring(parts.map((_, k) => String(k)), parts.length === 1 ? 0 : 1.7), between = [...new Set(links.flatMap(({ a, b }) => (home.get(a) === home.get(b) ? [] : [`${home.get(a)}>${home.get(b)}`])))].map((one) => one.split('>') as [string, string])
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [low - 0.5, 2.7] }), ...links.map((one, i) => edge(`e${i}`, spots, one, { tone: 'ink', hide: 2 }, one.oneWay && links.some(({ a, b }) => a === one.b && b === one.a))), ...names.flatMap((name) => [...node(`n${name}`, spots.get(name)!, name, { tone: 'muted', hide: 1 }), ...node(`c${name}`, spots.get(name)!, name, { tone: tones[home.get(name)! % 5]!, show: 1, hide: 2 })]),
        ...between.map(([a, b], i) => { const from = heads.get(a)!, to = heads.get(b)!, far = Math.hypot(to.x - from.x, to.y - from.y), ux = (to.x - from.x) / far, uy = (to.y - from.y) / far; return p('arrow', `b${i}`, { x: neat(from.x + ux * 0.72), y: neat(from.y + uy * 0.72), x2: neat(to.x - ux * 0.76), y2: neat(to.y - uy * 0.76), tone: 'ink', show: 2 }) }), ...parts.flatMap((one, k) => [p('circle', `g${k}`, { ...heads.get(String(k))!, r: 0.68, fill: true, tone: tones[k % 5]!, show: 2 }), p('text', `h${k}`, { ...heads.get(String(k))!, text: label(one), tone: 'ink', show: 2 })]),
        line(0, 0, low, z('箭头只能顺着走', 'the arrows only go one way')), line(1, 0, low, z('同一种颜色：去得了，也回得来', 'one colour: you can go there and come back')), line(2, 0, low, z('每一伙缩成一个点，就没有圈了', 'shrink each group to a point: no loop is left'), true), p('read', 'count', { is: parts.length, text: z('一共几伙', 'components'), show: 1, ask: true }),
      ]
    },
  }),
  material<{ sizes: number[] }>({
    name: 'range-table', title: ['区间动态规划：短的算好了，再拼长的', 'Interval DP: short stretches first'], course: 'data structures',
    cue: /区间(?:动态规划|\s*DP)|矩阵连乘|矩阵链|(?:interval|range) (?:DP|dynamic programming)|matrix[- ]chain/i,
    shows: 'the triangular table for multiplying a chain of matrices: entry i, j is the fewest multiplications for that stretch, filled one diagonal per step, ending in the corner with the best brackets',
    inputs: { sizes: { value: [10, 100, 5, 50], most: 7, is: 'the sizes p0, p1, … : matrix i is p(i−1) by p(i)' } }, end: ({ sizes }) => sizes.length - 2,
    check: ({ sizes }) => (sizes.length < 4 ? 'at least three matrices, so four sizes' : sizes.some((v) => !Number.isInteger(v) || v < 1 || v > 200) ? 'sizes are whole numbers from 1 to 200' : undefined),
    parts: ({ sizes }, z) => {
      const { cost, cut } = chain(sizes), n = sizes.length - 1, s = Math.min(1.9, 8.4 / n), h = 0.78, x0 = -(n - 1) * s / 2, low = -n * h - 0.55, last = n - 1
      return [
        p('space', 'sheet', { x: [Math.min(-4.3, x0 - s), Math.max(4.3, -x0 + s * 0.6)], y: [low - 0.5, 1.75] }), p('text', 'chain', { x: 0, y: 1.35, text: range(n).map((i) => `A${i + 1}: ${sizes[i]}×${sizes[i + 1]}`).slice(0, 4).join('   ') + (n > 4 ? ' …' : ''), tone: 'muted' }),
        ...range(n).flatMap((i) => [p('text', `c${i}`, { x: neat(x0 + i * s), y: 0.66, text: z(`到 A${i + 1}`, `to A${i + 1}`), tone: 'ink' }), p('text', `r${i}`, { x: neat(x0 + i * s - s / 2 - 0.08), y: neat(-i * h), side: 'left', text: `A${i + 1}`, tone: 'ink' })]),
        ...range(n).flatMap((i) => range(n - i).map((d) => p('box', `v${i}_${i + d}`, { x: neat(x0 + (i + d) * s), y: neat(-i * h), w: neat(s * 0.95), h: neat(h * 0.95), square: true, text: String(cost[i]![i + d]), tone: d === 0 ? 'muted' : d === last ? 'hot' : 'blue', fill: d > 0, show: d, ...(d === last ? { secret: true } : {}) }))),
        line(0, 0, low, z('一个矩阵不用乘，都是 0', 'a single matrix costs nothing')), ...range(last, 1).map((d) => line(d, 0, low, d === last ? z(`从 A${cut[0]![n - 1]! + 1} 后面断开最省：${wrap(cut, 0, n - 1)}`, `cut after A${cut[0]![n - 1]! + 1}: ${wrap(cut, 0, n - 1)}`) : z(`长 ${d + 1} 的段：每个断开的地方都试，取最小`, `stretches of ${d + 1}: try every cut, keep the least`), d === last)),
        p('read', 'least', { is: cost[0]![n - 1]!, text: z('最少乘几次', 'fewest multiplications'), show: last, ask: true }),
      ]
    },
  }),
  material<{ list: number[] }>({
    name: 'split-merge', title: ['分治：拆到最小，再两两合起来', 'Divide and conquer: split, then merge'], course: 'data structures',
    cue: /分治|归并排序|分而治之|merge ?sort|divide[- ]and[- ]conquer/i,
    shows: 'a list halved again and again until single numbers are left, then merged pair by pair in order, one level per step',
    inputs: { list: { value: [8, 3, 5, 1, 7, 2, 6, 4], most: 8, is: 'the numbers' } }, end: ({ list }) => 2 * Math.ceil(Math.log2(list.length)),
    check: ({ list }) => (list.length < 3 ? 'at least three numbers' : undefined),
    parts: ({ list }, z) => {
      const levels: number[][][] = [[list.map((_, i) => i)]]
      while (levels.at(-1)!.some(({ length }) => length > 1)) levels.push(levels.at(-1)!.flatMap((one) => (one.length < 2 ? [one] : [one.slice(0, Math.ceil(one.length / 2)), one.slice(Math.ceil(one.length / 2))])))
      const deep = levels.length - 1, n = list.length, w = Math.min(0.95, 7.6 / n), gap = 0.24, h = 0.98, sorted = (one: readonly number[]): number[] => one.map((i) => list[i]!).sort((a, b) => a - b), starts = (groups: readonly (readonly number[])[]): number => -(n * w + (groups.length - 1) * gap) / 2
      const row = (id: string, groups: readonly (readonly number[])[], y: number, values: (one: readonly number[]) => number[], more: object): Part[] => { let x = starts(groups); return groups.flatMap((one, g) => { const from = x; x += one.length * w + gap; return values(one).map((v, k) => p('box', `${id}${g}_${k}`, { x: neat(from + (k + 0.5) * w), y, w: neat(w * 0.96), h: 0.72, square: true, text: String(v), ...more })) }) }
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-(2 * deep) * h - 1.35, 0.6] }), ...levels.flatMap((groups, d) => row(`d${d}_`, groups, neat(-d * h), (one) => one.map((i) => list[i]!), { tone: d === deep ? 'violet' : 'blue', show: d })), ...range(deep).flatMap((k) => row(`u${k}_`, levels[deep - 1 - k]!, neat(-(deep + k + 1) * h), sorted, { tone: k + 1 === deep ? 'hot' : 'green', fill: true, show: deep + k + 1 })),
        ...range(2 * deep + 1).map((s) => line(s, 0, -(2 * deep) * h - 0.95, s === 0 ? z('一整串不好排，先拆', 'hard to sort at once: split first') : s < deep ? z('从中间拆成两半', 'split in the middle') : s === deep ? z('只剩一个数，本来就是排好的', 'single numbers are already sorted') : s === 2 * deep ? z('最后两半合起来，排完了', 'merge the last two halves: sorted') : z('两串都排好了，谁小先拿谁', 'two sorted runs: take the smaller first'), s === 2 * deep)),
        p('read', 'levels', { is: deep, text: z('拆了几层', 'levels of splitting'), show: 2 * deep, ask: true }),
      ]
    },
  }),
  material<{ runs: string[] }>({
    name: 'merge-runs', title: ['外部排序：几段排好的，每次只比最前面', 'External sort: compare only the fronts'], course: 'data structures',
    cue: /外部排序|多路归并|败者树|置换.{0,2}选择|external sort|k[- ]way merge|loser tree/i,
    shows: 'several sorted runs that do not fit in memory together; each step compares the front of each run, and the smallest goes out to the result',
    inputs: { runs: { value: ['5 12 30', '8 9 41', '3 20 22'], most: 5, is: 'sorted runs, one string each' } }, end: ({ runs }) => runs.reduce((sum, one) => sum + rowOf(one).length, 0),
    check: ({ runs }) => { const all = runs.map(rowOf); return all.some((one) => !one.length || one.some((v, i) => !Number.isFinite(v) || (i > 0 && v < one[i - 1]!))) ? 'every run is a few numbers, already sorted' : all.flat().length > 12 ? 'twelve numbers at most' : all.length < 2 ? 'at least two runs' : undefined },
    parts: ({ runs }, z) => {
      const all = runs.map(rowOf), heads = all.map(() => 0), total = all.flat().length, out: { run: number; at: number; value: number }[] = []
      while (out.length < total) { const run = range(all.length).filter((r) => heads[r]! < all[r]!.length).sort((a, b) => all[a]![heads[a]!]! - all[b]![heads[b]!]!)[0]!; out.push({ run, at: heads[run]!, value: all[run]![heads[run]!]! }); heads[run]! += 1 }
      const most = Math.max(...all.map(({ length }) => length)), w = Math.min(1, 7 / most), q = Math.min(0.95, 9 / total), h = 0.95, y = (r: number): number => neat(-r * h), low = y(all.length) - 0.3
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [low - 1.55, 0.65] }), ...all.flatMap((one, r) => [p('text', `n${r}`, { x: -3, y: y(r), side: 'left', text: z(`第 ${r + 1} 段`, `run ${r + 1}`), tone: 'ink' }), ...one.flatMap((v, k) => { const gone = out.findIndex((o) => o.run === r && o.at === k) + 1, front = k === 0 ? 0 : out.findIndex((o) => o.run === r && o.at === k - 1) + 1, at = { x: neat(-1.9 + k * w), y: y(r), w: neat(w * 0.93), h: 0.76, square: true, text: String(v) }; return [...(front > 0 ? [p('box', `w${r}_${k}`, { ...at, tone: 'muted', hide: front })] : []), p('box', `f${r}_${k}`, { ...at, tone: 'hot', fill: true, show: front, hide: gone })] })]),
        ...out.map(({ value }, k) => p('box', `o${k}`, { x: neat((k - (total - 1) / 2) * q), y: low - 0.1, w: neat(q * 0.95), h: 0.76, square: true, text: String(value), tone: 'green', fill: true, show: k + 1 })),
        line(0, 0, low - 1.1, z('橙色是每段最前面的，只比这几个', 'orange: the fronts, only these are compared')), ...out.map(({ run, value }, k) => line(k + 1, 0, low - 1.1, k + 1 === total ? z('全部排好了', 'everything is in order') : z(`${value} 最小，从第 ${run + 1} 段拿走`, `${value} is the smallest: taken from run ${run + 1}`), k + 1 === total)),
        p('read', 'ways', { is: all.length, text: z('每次最多比几个', 'fronts compared at most'), show: total, ask: true }),
      ]
    },
  }),
]
