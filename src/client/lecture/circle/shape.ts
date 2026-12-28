/** 圈的形状：一笔围住了哪块地方，和认出来以后重新描的那个圈。只算坐标，不碰页面。 */
export interface Dot { readonly x: number; readonly y: number }
export interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
/** `tap`：只点了一下；`line`：横着划了一道，算作圈住线上面那一行；`text`：直接选中的几行字。 */
export interface Region { readonly kind: 'loop' | 'line' | 'tap' | 'text'; readonly box: Box; readonly has: (at: Dot) => boolean }

export function boundsOf(dots: readonly Dot[]): Box {
  const [xs, ys] = [dots.map(({ x }) => x), dots.map(({ y }) => y)]
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}
export const union = (boxes: readonly Box[]): Box => boundsOf(boxes.flatMap(({ x, y, w, h }) => [{ x, y }, { x: x + w, y: y + h }]))
export const inBox = (box: Box, { x, y }: Dot, room = 0): boolean => x >= box.x - room && x <= box.x + box.w + room && y >= box.y - room && y <= box.y + box.h + room
export const middle = ({ x, y, w, h }: Box): Dot => ({ x: x + w / 2, y: y + h / 2 })

/** 手没画到头也算：首尾自己连上。多绕了一点、绕了两圈，叠着的地方一样算在圈里。 */
function inLoop(dots: readonly Dot[], { x, y }: Dot): boolean {
  let turns = 0
  for (let i = 0, j = dots.length - 1; i < dots.length; j = i, i += 1) {
    const [a, b] = [dots[i]!, dots[j]!]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) turns += a.y > y ? 1 : -1
  }
  return turns !== 0
}

const TAP = 9
/** 划线时手会抖，也常常斜一点。 */
const FLAT = 14
const LINE_ABOVE = 26
export function regionOf(dots: readonly Dot[]): Region {
  const box = boundsOf(dots)
  if (Math.max(box.w, box.h) < TAP) return { kind: 'tap', box, has: (at) => inBox(box, at, 1) }
  if (box.h < FLAT && box.w > box.h * 3) {
    const band = { x: box.x, y: box.y - LINE_ABOVE, w: box.w, h: box.h + LINE_ABOVE + 2 }
    return { kind: 'line', box: band, has: (at) => inBox(band, at) }
  }
  return { kind: 'loop', box, has: (at) => inBox(box, at) && inLoop(dots, at) }
}

/** 选中的字占着的那几块地方。 */
export const regionOfText = (boxes: readonly Box[]): Region => ({ kind: 'text', box: union(boxes), has: (at) => boxes.some((box) => inBox(box, at, 1)) })

/** 一块方的地方里均匀撒几个点。 */
export const grid = ({ x, y, w, h }: Box, n = 6): Dot[] => Array.from({ length: n * n }, (_, i) => ({ x: x + (w * ((i % n) + 0.5)) / n, y: y + (h * (Math.floor(i / n) + 0.5)) / n }))
export const shareOf = (dots: readonly Dot[], has: (at: Dot) => boolean): number => (dots.length === 0 ? 0 : dots.filter(has).length / dots.length)

/**
 * 一排小字里圈住了哪几个。手画的圈总会蹭到旁边的字：有整个圈进去的字，旁边那些就得圈住大半才算。
 */
export function takenOf(boxes: readonly Box[], region: Region): boolean[] {
  const shares = boxes.map((box) => shareOf(grid(box, 5), region.has))
  const least = shares.some((share) => share > 0.95) ? 0.76 : 0.5
  const taken = boxes.flatMap((box, i) => (shares[i]! >= least ? [{ box, i }] : []))
  const kept = new Set((region.kind === 'loop' ? centred(taken, region.box) : taken).map(({ i }) => i))
  return boxes.map((_, i) => kept.has(i))
}

interface Placed { readonly box: Box; readonly i: number }
/**
 * 圈画得松，会把旁边窄窄的字也整个带进来：想圈「70」，圈里还有个 e。人画圈两头留的空差不多宽，
 * 所以一头贴着圈边、另一头空着的时候，去掉贴边的那个字看看，更匀就去掉。
 */
function centred(taken: readonly Placed[], ring: Box): readonly Placed[] {
  let row = [...taken].sort((a, b) => a.box.x - b.box.x)
  if (row.length < 2 || byLine(row.map(({ box }) => box)).length !== 1) return taken
  const room = (list: readonly Placed[]): [number, number] => [list[0]!.box.x - ring.x, ring.x + ring.w - list.at(-1)!.box.x - list.at(-1)!.box.w]
  while (row.length > 1) {
    const [left, right] = room(row)
    const less = right < left ? row.slice(0, -1) : row.slice(1)
    const [a, b] = room(less)
    if (Math.min(left, right) > 3 || Math.abs(a - b) + 3 > Math.abs(left - right)) break
    row = less
  }
  // 两头的字都被圈切到了：要的是中间的
  return row.length > 2 && Math.max(...room(row)) < 0 ? row.slice(1, -1) : row
}

/** 同一行里挨着的字合成一个框，换行就另起一个。 */
export function byLine(boxes: readonly Box[]): Box[] {
  const lines: Box[] = []
  for (const box of [...boxes].sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) {
    const last = lines.at(-1)
    if (last && middle(box).y < last.y + last.h && middle(last).y < box.y + box.h) lines[lines.length - 1] = union([last, box])
    else lines.push(box)
  }
  return lines
}
/** 几个框要画几个圈：上下两行错开得多，合起来会圈进别的字，就一行一个圈。 */
export function loopsAround(boxes: readonly Box[]): Box[] {
  const lines = byLine(boxes)
  if (lines.length !== 2) return lines.length === 0 ? [] : [union(lines)]
  const [a, b] = [lines[0]!, lines[1]!]
  const shared = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  return shared > Math.min(a.w, b.w) * 0.5 ? [union(lines)] : lines
}

export const STEPS = 64
/** 描圈：比椭圆方一点，四个角的字也圈得住，圈得越大越方；绕一圈多一点，首尾不完全接上。 */
export function loopAround({ x, y, w, h }: Box): Dot[] {
  const [cx, cy] = [x + w / 2, y + h / 2]
  // 小字挨得紧，圈要贴着；大的东西留宽一点
  const [rx, ry] = [w / 2 + 2 + Math.min(14, h * 0.08), h / 2 + 3 + Math.min(11, w * 0.03)]
  const square = 0.72 - 0.34 * Math.min(1, Math.min(w, h) / 260)
  const soft = (value: number): number => Math.sign(value) * Math.abs(value) ** square
  return Array.from({ length: STEPS }, (_, i) => {
    const angle = -2.2 + (i / (STEPS - 1)) * Math.PI * 2.09
    const drift = 1 + 0.018 * Math.sin(i * 0.41 + w) + (i / STEPS) * 0.03
    return { x: cx + soft(Math.cos(angle)) * rx * drift, y: cy + soft(Math.sin(angle)) * ry * drift }
  })
}
/** 手画的那一笔重新取点，和描好的圈一一对上，收紧的时候不会打转。 */
export function matched(raw: readonly Dot[], loop: readonly Dot[]): Dot[] {
  const at: number[] = [0]
  for (let i = 1; i < raw.length; i += 1) at.push(at[i - 1]! + Math.hypot(raw[i]!.x - raw[i - 1]!.x, raw[i]!.y - raw[i - 1]!.y))
  const all = at.at(-1)! || 1
  let from = 0
  const even = loop.map((_, i) => {
    const want = (all * i) / (loop.length - 1)
    while (from < raw.length - 2 && at[from + 1]! < want) from += 1
    const [a, b] = [raw[from]!, raw[from + 1] ?? raw[from]!]
    const part = Math.min(1, Math.max(0, (want - at[from]!) / ((at[from + 1] ?? all) - at[from]! || 1)))
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }
  })
  let best = even
  let least = Infinity
  for (const way of [even, [...even].reverse()]) {
    for (let turn = 0; turn < way.length; turn += 4) {
      const next = [...way.slice(turn), ...way.slice(0, turn)]
      const far = next.reduce((sum, dot, i) => sum + (dot.x - loop[i]!.x) ** 2 + (dot.y - loop[i]!.y) ** 2, 0)
      if (far < least) { least = far; best = next }
    }
  }
  return best
}
export const between = (from: readonly Dot[], to: readonly Dot[], part: number): Dot[] => from.map(({ x, y }, i) => ({ x: x + (to[i]!.x - x) * part, y: y + (to[i]!.y - y) * part }))

const n1 = (value: number): string => String(Math.round(value * 10) / 10)
/** 点和点之间走中点，线条是圆的。 */
export function inkPath(dots: readonly Dot[]): string {
  const [first, ...rest] = dots
  if (!first) return ''
  if (rest.length === 0) return `M${n1(first.x)} ${n1(first.y)}h0.1`
  const curves = rest.slice(0, -1).map((dot, i) => `Q${n1(dot.x)} ${n1(dot.y)} ${n1((dot.x + rest[i + 1]!.x) / 2)} ${n1((dot.y + rest[i + 1]!.y) / 2)}`)
  const last = rest.at(-1)!
  return `M${n1(first.x)} ${n1(first.y)}${curves.join('')}L${n1(last.x)} ${n1(last.y)}`
}
