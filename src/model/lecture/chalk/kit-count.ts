/** 离散数学第二批：度、欧拉路和哈密顿路，平面图的欧拉公式，生成函数凑数，递推展开成树。 */
import { badLink, linksOf, node, ring, web, type Link } from './kit-links.js'
import { line, neat, num, p, range } from './kit-parts.js'
import { material, type Material } from './kit-types.js'

/** 每条边走一遍（Hierholzer）；走不成就是 undefined。 */
export function eulerWalk(names: readonly string[], links: readonly Link[]): string[] | undefined {
  const odd = names.filter((n) => links.filter(({ a, b }) => a === n || b === n).length % 2); if (odd.length > 2) return undefined
  const used = links.map(() => false), stack = [odd[0] ?? names[0]!], out: string[] = []
  while (stack.length) { const at = stack.at(-1)!, i = links.findIndex(({ a, b }, q) => !used[q] && (a === at || b === at)); if (i < 0) out.push(stack.pop()!); else { used[i] = true; stack.push(links[i]!.a === at ? links[i]!.b : links[i]!.a) } }
  return out.length === links.length + 1 ? out : undefined
}
/** 每个点走一遍；先找能绕回来的，再找走得通的。 */
export function hamiltonWalk(names: readonly string[], links: readonly Link[]): string[] | undefined {
  const near = new Map(names.map((n) => [n, links.flatMap(({ a, b }) => (a === n ? [b] : b === n ? [a] : []))]))
  const go = (path: string[], loop: boolean): string[] | undefined => { if (path.length === names.length) return !loop ? path : near.get(path.at(-1)!)!.includes(path[0]!) ? [...path, path[0]!] : undefined; for (const next of near.get(path.at(-1)!)!) if (!path.includes(next)) { const found = go([...path, next], loop); if (found) return found } return undefined }
  const from = (loop: boolean): string[] | undefined => { for (const n of names) { const found = go([n], loop); if (found) return found } return undefined }
  return (names.length > 2 ? from(true) : undefined) ?? from(false)
}
type At = readonly [number, number]
const FLAT: Record<string, { spots: Record<string, At>; links: string[] }> = {
  tetrahedron: { spots: { A: [0, 3.2], B: [-3.2, -2], C: [3.2, -2], D: [0, -0.3] }, links: ['A-B', 'A-C', 'A-D', 'B-C', 'C-D', 'B-D'] },
  cube: { spots: { A: [-3.2, 3.2], B: [3.2, 3.2], C: [3.2, -3.2], D: [-3.2, -3.2], E: [-1.3, 1.3], F: [1.3, 1.3], G: [1.3, -1.3], H: [-1.3, -1.3] }, links: ['A-B', 'B-C', 'C-D', 'A-E', 'B-F', 'C-G', 'D-H', 'D-A', 'E-F', 'F-G', 'G-H', 'H-E'] },
  octahedron: { spots: { A: [0, 3.9], B: [3.9, -2.9], C: [-3.9, -2.9], D: [0, -1.05], E: [-0.85, 0.45], F: [0.85, 0.45] }, links: ['A-B', 'B-C', 'A-E', 'A-F', 'B-D', 'C-A', 'F-B', 'D-C', 'C-E', 'D-E', 'E-F', 'F-D'] },
  'triangular prism': { spots: { A: [0, 3.6], B: [3.5, -2.4], C: [-3.5, -2.4], D: [0, 1.25], E: [1.25, -0.9], F: [-1.25, -0.9] }, links: ['A-B', 'B-C', 'A-D', 'B-E', 'C-F', 'C-A', 'D-E', 'E-F', 'F-D'] },
}
/** 平面图的面：沿着边走，每次都往最左拐。最外面那一圈也算。 */
export function facesOf(spots: ReadonlyMap<string, { x: number; y: number }>, links: readonly Link[]): string[][] {
  const turn = (a: string, b: string): number => Math.atan2(spots.get(b)!.y - spots.get(a)!.y, spots.get(b)!.x - spots.get(a)!.x), near = new Map([...spots.keys()].map((n) => [n, links.flatMap(({ a, b }) => (a === n ? [b] : b === n ? [a] : [])).sort((u, v) => turn(n, u) - turn(n, v))])), seen = new Set<string>(), out: string[][] = []
  for (const { a, b } of links) for (const [s, t] of [[a, b], [b, a]] as const) { if (seen.has(`${s}>${t}`)) continue; const face: string[] = []; let [u, v] = [s, t]; while (!seen.has(`${u}>${v}`)) { seen.add(`${u}>${v}`); face.push(u); const around = near.get(v)!, i = around.indexOf(u); [u, v] = [v, around[(i - 1 + around.length) % around.length]!] } out.push(face) }
  return out
}
const areaOf = (q: readonly { x: number; y: number }[]): number => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]!; return s + a.x * b.y - b.x * a.y }, 0) / 2
const heart = (q: readonly { x: number; y: number }[]): { x: number; y: number } => { const A = areaOf(q); let [x, y] = [0, 0]; q.forEach((a, i) => { const b = q[(i + 1) % q.length]!, k = a.x * b.y - b.x * a.y; x += (a.x + b.x) * k; y += (a.y + b.y) * k }); return { x: neat(x / (6 * A)), y: neat(y / (6 * A)) } }
/** 先连成一棵树，再一条条加。 */
function treeFirst(names: readonly string[], links: readonly Link[]): { tree: Link[]; rest: Link[] } | undefined {
  const group = new Map(names.map((n) => [n, n])), top = (n: string): string => (group.get(n) === n ? n : top(group.get(n)!)), tree: Link[] = [], rest: Link[] = []
  for (const one of links) { const [a, b] = [top(one.a), top(one.b)]; if (a === b) rest.push(one); else { group.set(a, b); tree.push(one) } }
  return tree.length === names.length - 1 ? { tree, rest } : undefined
}
/** 凑数的表：每一行多许用一种，格子里是凑法数。 */
export function coinRows(coins: readonly number[], n: number, once: boolean): number[][] {
  let row: number[] = range(n + 1).map((i) => (i ? 0 : 1)); const out = [row]
  for (const c of coins) { const last = row; row = once ? last.map((v, i) => v + (i >= c ? last[i - c]! : 0)) : last.reduce<number[]>((all, v, i) => [...all, v + (i >= c ? all[i - c]! : 0)], []); out.push(row) }
  return out
}
interface Call { readonly n: number; readonly kids: Call[]; x: number; readonly y: number; readonly id: string }

export const COUNT: readonly Material[] = [
  material<{ links: string[]; how: string }>({
    name: 'graph-walks', title: ['度、欧拉路和哈密顿路', 'Degrees, Euler walks and Hamilton paths'], course: 'discrete math',
    cue: /(?:顶点|结点|节点)(?:的)?度(?:数)?|图.{0,6}(?:的)?度(?:数|和|之和)|图的(?:度|术语|基本概念)|握手(?:定理|引理)|欧拉(?:路|图|回路|通路)|哈密(?:顿|尔顿)(?:路|图|回路|圈)|七桥|一笔画|degree of (?:a|the|each) (?:vertex|node)|handshak(?:e|ing) lemma|euler(?:ian)? (?:path|walk|circuit|trail|tour|graph)|hamilton(?:ian)? (?:path|cycle|circuit|graph)|(?:königsberg|konigsberg) bridges/i,
    shows: 'how many lines meet at every point, then one walk drawn step by step: over every line once, or through every point once',
    inputs: { links: { value: ['A-B', 'A-C', 'B-C', 'B-D', 'C-D', 'B-E', 'C-E', 'D-E'], most: 14, is: 'lines, such as "A-B"' }, how: { value: 'every line once', pick: ['degrees only', 'every line once', 'every point once'] } }, end: ({ links, how }) => { const { names, links: all } = linksOf(links), walk = how === 'every line once' ? eulerWalk(names, all) : how === 'every point once' ? hamiltonWalk(names, all) : undefined; return Math.min(14, walk ? walk.length - 1 : 0) },
    check: ({ links }) => { const { names, links: all, bad } = linksOf(links); return bad ? badLink(bad) : names.length > 9 ? 'nine points at most' : all.some((one) => one.oneWay) ? 'these lines go both ways: write them with "-"' : treeFirst(names, all) ? undefined : 'the picture is in two separate pieces' },
    parts: ({ links, how }, z) => {
      const { names, links: all } = linksOf(links), spots = ring(names, 2.9), deg = new Map(names.map((n) => [n, all.filter(({ a, b }) => a === n || b === n).length])), odd = names.filter((n) => deg.get(n)! % 2), lines = how === 'every line once', only = how === 'degrees only', walk = only ? undefined : lines ? eulerWalk(names, all) : hamiltonWalk(names, all), round = walk && walk[0] === walk.at(-1), used = new Set<number>()
      const steps = (walk ?? []).slice(1).map((to, i) => { const from = walk![i]!, k = all.findIndex(({ a, b }, q) => !used.has(q) && ((a === from && b === to) || (a === to && b === from))); used.add(k); return { from, to, k } })
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [-4.6, 3.95] }), ...web(spots, all, false, { node: (n) => ({ tone: deg.get(n)! % 2 && !only ? 'hot' : 'blue' }) }), ...names.map((n) => { const s = spots.get(n)!; return p('text', `d${n}`, { x: neat(s.x * 1.24), y: neat(s.y * 1.24), text: String(deg.get(n)!), tone: deg.get(n)! % 2 ? 'hot' : 'green' }) }),
        ...steps.map(({ from, to }, i) => { const [s, t] = [spots.get(from)!, spots.get(to)!], far = Math.hypot(t.x - s.x, t.y - s.y), [ux, uy] = [(t.x - s.x) / far, (t.y - s.y) / far]; return p('arrow', `w${i}`, { x: neat(s.x + ux * 0.38), y: neat(s.y + uy * 0.38), x2: neat(t.x - ux * 0.42), y2: neat(t.y - uy * 0.42), tone: 'violet', thick: true, show: i + 1 }) }),
        line(0, 0, -4.2, z('圈外的数是度：连着几条线', 'the number outside: lines meeting there'), !steps.length), ...steps.map((_, i) => p('text', `say${i + 1}`, { x: 0, y: -4.2, text: walk!.slice(0, i + 2).join(' → '), tone: 'ink', show: i + 1, ...(i < steps.length - 1 ? { hide: i + 2 } : {}) })),
        p('read', 'sum', { is: all.length * 2, text: z(`度加起来（2 × ${all.length} 条）`, `degrees add up to (2 × ${all.length})`) }), p('read', 'odd', { is: odd.length, text: z('度是单数的点', 'points with odd degree') }), ...(only ? [] : [p('read', 'so', { is: walk ? (round ? 0 : 1) : 2, text: lines ? z('每条线走一遍', 'every line once') : z('每个点走一遍', 'every point once'), options: z('走得通，还能回到起点|走得通，回不到起点|走不通', 'yes, and back to the start|yes, ending elsewhere|impossible').split('|'), ask: true })]),
      ]
    },
  }),
  material<{ shape: string; points: string[]; links: string[] }>({
    name: 'euler-faces', title: ['平面图：点数 − 边数 + 面数 = 2', 'Planar graphs: V − E + F = 2'], course: 'discrete math',
    cue: /平面图(?!形|案|像|纸)|欧拉(?:公式|定理).{0,10}(?:面|多面体|平面)|多面体.{0,8}欧拉|V\s*[-−]\s*E\s*\+\s*F|planar graph|euler'?s (?:polyhedron )?formula.{0,20}(?:planar|polyhed|faces)|polyhedron formula/i,
    shows: 'first a tree, which has no enclosed part at all, then the other lines put back one by one: each new line cuts off exactly one more face',
    inputs: { shape: { value: 'cube', pick: ['cube', 'tetrahedron', 'octahedron', 'triangular prism', 'my own'] }, points: { value: ['A 0 0', 'B 4 0', 'C 4 3', 'D 0 3', 'E 6 1.5'], most: 10, opt: true, unsaid: [], need: ({ shape }) => shape === 'my own', is: 'points with their places, "A 0 0", for my own' }, links: { value: ['A-B', 'B-C', 'C-D', 'D-A', 'A-C', 'B-E', 'C-E'], most: 20, opt: true, unsaid: [], need: ({ shape }) => shape === 'my own', is: 'lines "A-B" that do not cross, for my own' } },
    end: ({ shape, links, points }) => (shape === 'my own' ? Math.max(1, links.length - points.length + 1) : { cube: 5, tetrahedron: 3, octahedron: 7, 'triangular prism': 4 }[shape]!),
    check: ({ shape, points, links }) => {
      if (shape !== 'my own') return undefined
      const at = new Map(points.map((one) => { const [n, x, y] = one.trim().split(/[\s,，]+/); return [n!, { x: Number(x), y: Number(y) }] as const })), { names, links: all, bad } = linksOf(links); if (bad) return badLink(bad); if ([...at.values()].some((s) => !Number.isFinite(s.x) || !Number.isFinite(s.y))) return 'write each point as "A 0 0"'
      const lost = names.find((n) => !at.has(n)), idle = [...at.keys()].find((n) => !names.includes(n)); if (lost) return `where is ${lost}? Give it a place`; if (idle) return `${idle} has no line`; if (!treeFirst(names, all)) return 'the picture is in two separate pieces'; if (all.length < names.length) return 'there is no enclosed part: add a line that closes a loop'
      const side = (a: string, b: string, c: string): number => { const [u, v, w] = [at.get(a)!, at.get(b)!, at.get(c)!]; return Math.sign((v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x)) }, cross = all.flatMap((s, i) => all.slice(i + 1).map((t) => [s, t] as const)).find(([s, t]) => new Set([s.a, s.b, t.a, t.b]).size === 4 && side(s.a, s.b, t.a) * side(s.a, s.b, t.b) < 0 && side(t.a, t.b, s.a) * side(t.a, t.b, s.b) < 0); return cross ? `${cross[0].a}-${cross[0].b} crosses ${cross[1].a}-${cross[1].b}: draw it without crossings first` : undefined
    },
    parts: ({ shape, points, links }, z) => {
      const own = shape === 'my own', raw = own ? points.map((one) => { const [n, x, y] = one.trim().split(/[\s,，]+/); return [n!, [Number(x), Number(y)]] as const }) : Object.entries(FLAT[shape]!.spots), xs = raw.map(([, q]) => q[0]), ys = raw.map(([, q]) => q[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] as const, k = own ? 7 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6) : 1, spots = new Map(raw.map(([n, q]) => [n, { x: neat((q[0] - mid[0]) * k), y: neat((q[1] - mid[1]) * k) }])), { names, links: all } = linksOf(own ? links : FLAT[shape]!.links), { tree, rest } = treeFirst(names, all)!, faces = facesOf(spots, all).filter((f) => areaOf(f.map((n) => spots.get(n)!)) > 1e-9), V = names.length, low = Math.min(...[...spots.values()].map((s) => s.y)), high = Math.max(...[...spots.values()].map((s) => s.y))
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [neat(low - 1.5), neat(high + 1.2)] }), ...faces.map((f, i) => p('poly', `f${i}`, { points: f.map((n) => `${spots.get(n)!.x},${spots.get(n)!.y}`), fill: true, tone: (['green', 'hot', 'violet', 'blue'] as const)[i % 4]!, show: rest.length })), ...web(spots, [...tree, ...rest], false, { edge: (_, i) => (i < tree.length ? { tone: 'ink', thick: true } : { tone: 'hot', thick: true, show: i - tree.length + 1 }) }), ...faces.map((f, i) => p('text', `n${i}`, { ...heart(f.map((n) => spots.get(n)!)), text: String(i + 1), tone: 'ink', show: rest.length, big: true })),
        p('text', 'out', { x: -4.3, y: neat(high + 0.8), text: z(`外面也算一面：${faces.length + 1}`, `outside is face ${faces.length + 1}`), tone: 'muted', side: 'right', show: rest.length }), ...range(rest.length + 1).map((i) => line(i, 0, neat(low - 0.95), i ? `${V} − ${tree.length + i} + ${i + 1} = 2` : z(`先连成树：${V} − ${tree.length} + 1 = 2`, `a tree first: ${V} − ${tree.length} + 1 = 2`), i === rest.length)),
        p('read', 'V', { is: V, text: z('点', 'points') }), p('read', 'E', { is: all.length, text: z('边', 'lines'), show: rest.length }), p('read', 'F', { is: faces.length + 1, text: z('面（连外面）', 'faces (with the outside)'), show: rest.length, ask: true }),
      ]
    },
  }),
  material<{ coins: number[]; n: number; how: string }>({
    name: 'coin-product', title: ['生成函数：凑出 n 有几种办法', 'Generating functions: ways to make n'], course: 'discrete math',
    cue: /(?:生成|母)函数|(?:整数|自然数)(?:的)?(?:拆分|分拆|划分)|(?:硬币|零钱|砝码).{0,8}(?:凑|几种|多少种|称)|generating function|integer partition|(?:coin|change)[- ]making|ways to make change/i,
    shows: 'one row for every factor of the product: a cell is the cell above plus the one so many places to the left, and the last row holds the coefficients',
    inputs: { coins: { value: [1, 2, 5], most: 4, is: 'the sizes' }, n: num(8, 1, 12, ['凑成 n', 'make n'], { step: 1 }), how: { value: 'any number', pick: ['any number', 'once each'], is: 'how often a size may be used', opt: true } }, end: ({ coins }) => coins.length,
    check: ({ coins }) => (coins.some((c) => !Number.isInteger(c) || c < 1 || c > 50) ? 'the sizes are whole numbers from 1 to 50' : new Set(coins).size !== coins.length ? 'give every size once' : undefined),
    parts: ({ coins, n, how }, z) => {
      const once = how === 'once each', rows = coinRows(coins, n, once), m = coins.length, w = Math.min(0.95, 6.9 / (n + 1)), x = (j: number): number => neat(2.6 + w * (j + 0.5)), y = (i: number): number => neat(-i * 0.92), c = coins[m - 1]!, up = (v: number): string => [...String(v)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!).join('')
      const factor = (v: number): string => (once ? `1+x${v > 1 ? up(v) : ''}` : `1/(1−x${v > 1 ? up(v) : ''})`)
      return [
        p('space', 'sheet', { x: [-0.1, neat(2.7 + w * (n + 1))], y: [neat(-m * 0.92 - 1.4), 1.15] }), ...range(n + 1).map((j) => p('text', `h${j}`, { x: x(j), y: 0.78, text: String(j), tone: 'muted' })), p('text', 'hx', { x: 1.25, y: 0.78, text: z('凑成', 'total'), tone: 'muted' }), p('text', 'r0', { x: 1.25, y: 0, text: z('什么也不用', 'nothing'), tone: 'muted' }),
        ...rows.flatMap((row, i) => [...(i ? [p('text', `r${i}`, { x: 1.25, y: y(i), text: `× ${factor(coins[i - 1]!)}`, tone: 'blue', show: i })] : []), ...row.map((v, j) => p('box', `c${i}_${j}`, { x: x(j), y: y(i), w: neat(w * 0.97), h: 0.86, square: true, text: v || !i ? String(v) : '0', tone: i === m && j === n ? 'hot' : v ? 'blue' : 'muted', ...(i === m && j === n ? { fill: true } : {}), ...(i ? { show: i } : {}) }))]),
        line(0, neat(1.3 + w * (n + 1) / 2), neat(-m * 0.92 - 0.95), z('什么都不用，只凑得出 0', 'with nothing you only make 0')), ...coins.map((v, i) => line(i + 1, neat(1.3 + w * (n + 1) / 2), neat(-m * 0.92 - 0.95), once ? z(`上面那格 ＋ 上一行左边第 ${v} 格`, `cell above + ${v} left in the row above`) : z(`上面那格 ＋ 这一行左边第 ${v} 格`, `cell above + ${v} left in this row`), i === m - 1)),
        p('read', 'ways', { is: rows[m]![n]!, text: z(`凑成 ${n} 的办法（xⁿ 的系数）`, `ways to make ${n} (coefficient)`), show: m, ask: true }), ...(n >= c ? [p('read', 'why', { is: 0, text: z('最后一格', 'last cell'), options: [`${rows[m - 1]![n]} + ${(once ? rows[m - 1]! : rows[m]!)[n - c]}`], show: m })] : []),
      ]
    },
  }),
  material<{ n: number; back: number[]; start: number[] }>({
    name: 'call-tree', title: ['递推展开成一棵树', 'A recurrence unfolded as a tree'], course: 'discrete math',
    cue: /递推(?:关系|式|公式|数列).{0,10}(?:树|展开|重复|递归)|递推关系|斐波那契|兔子(?:数列|问题)|爬楼梯|(?:重复|重叠)(?:的)?子问题|recurrence (?:relation|tree)|fibonacci|climbing stairs|overlapping subproblems/i,
    shows: 'f(n) opened up into the smaller ones it asks for, down to the values that are given: the same small ones come back again and again, and their values travel back up',
    inputs: { n: num(5, 2, 12, ['n', 'n'], { step: 1 }), back: { value: [1, 2], most: 3, is: 'f(n) = f(n−1) + f(n−2): how far back it reaches', opt: true, unsaid: [1, 2] }, start: { value: [0, 1], most: 3, is: 'f(0), f(1), … that are given', opt: true, unsaid: [0, 1] } }, end: 2,
    check: ({ n, back, start }) => { if (back.some((b) => !Number.isInteger(b) || b < 1) || new Set(back).size !== back.length) return 'how far back: different whole numbers from 1'; if (Math.max(...back) > start.length) return `it reaches ${Math.max(...back)} back, so that many starting values are needed`; const leaves = (k: number): number => (k < start.length ? 1 : back.reduce((s, b) => s + leaves(k - b), 0)); return n < start.length ? 'n is already one of the given values' : leaves(n) > 8 ? 'too many branches to draw: take a smaller n' : undefined },
    parts: ({ n, back, start }, z) => {
      let edge = 0, made = 0; const all: Call[] = [], grow = (k: number, depth: number): Call => { const id = `c${made}`; made += 1; const me: Call = { n: k, kids: [], x: 0, y: -depth * 1.35, id }; all.push(me); if (k >= start.length) for (const b of back) me.kids.push(grow(k - b, depth + 1)); me.x = me.kids.length ? (me.kids[0]!.x + me.kids.at(-1)!.x) / 2 : edge++; return me }
      const top = grow(n, 0), wide = Math.max(1, edge - 1), gap = Math.min(1.35, 7.6 / wide), val: number[] = [...start]; for (let k = start.length; k <= n; k += 1) val[k] = back.reduce((s, b) => s + val[k - b]!, 0)
      const seen = new Set<number>(), twice = new Set(all.filter((one) => one.n >= start.length && (seen.has(one.n) || !seen.add(one.n))).map((one) => one.id)), deep = Math.min(...all.map((one) => one.y)), X = (one: Call): number => neat((one.x - wide / 2) * gap), half = Math.max(2.9, wide * gap / 2 + 0.6)
      return [
        p('space', 'sheet', { x: [neat(-half), neat(half)], y: [neat(deep - 1.35), 0.85] }), ...all.flatMap((one) => one.kids.map((kid) => p('line', `e${kid.id}`, { x: X(one), y: neat(one.y - 0.4), x2: X(kid), y2: neat(kid.y + 0.4), tone: 'muted' }))), ...all.flatMap((one) => { const tone = twice.has(one.id) ? 'hot' : one.n < start.length ? 'green' : 'blue', at = { x: X(one), y: neat(one.y) }; return [...node(one.id, at, String(one.n), { tone: one.n < start.length ? 'green' : 'blue', hide: twice.has(one.id) ? 1 : 2 }), ...(twice.has(one.id) ? node(`h${one.id}`, at, String(one.n), { tone, show: 1, hide: 2 }) : []), p('circle', `v${one.id}`, { ...at, r: 0.36, fill: true, tone, show: 2 }), p('text', `w${one.id}`, { ...at, text: String(val[one.n]), tone: 'ink', show: 2 })] }),
        line(0, 0, neat(deep - 0.95), z(`圈里是 n：f(n) 要先问 ${back.map((b) => `f(n−${b})`).join('、')}`, `inside is n: f(n) asks ${back.map((b) => `f(n−${b})`).join(', ')}`)), line(1, 0, neat(deep - 0.95), z('橙的是又算了一遍的', 'orange: worked out all over again')), line(2, 0, neat(deep - 0.95), z('换成值：绿的是给定的，往上加', 'now values: green is given, add upward'), true),
        p('read', 'calls', { is: all.length, text: z('一共问了几次', 'calls in all') }), p('read', 'kinds', { is: new Set(all.map((one) => one.n)).size, text: z('其实只有几个不同的', 'different ones'), show: 1 }), p('read', 'f', { is: val[top.n]!, text: `f(${n})`, show: 2, ask: true }),
      ]
    },
  }),
]
