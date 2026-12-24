/** 流程图和函数图像的排版：全部由程序算坐标，模型只给格位和算式。 */
import { compileExpr } from './expr.js'
import type { DiagramAction, DiagramEdge, PlotAction } from './types.js'

export interface Pt { readonly x: number; readonly y: number }
export interface NodeBox {
  readonly id: string; readonly label: string; readonly value: string | undefined
  readonly x: number; readonly y: number; readonly w: number; readonly h: number
  /** 名称折好的行；值最多会占几行（方框按最长的那个值留好位置，换值时不会忽大忽小）。 */
  readonly labelLines: readonly string[]; readonly valueLines: number
}
/** 某一点的斜率，两边各走一小步量出来。 */
export function slopeAt(fn: (x: number) => number, x: number, span: number): number {
  const h = span / 2000
  return (fn(x + h) - fn(x - h)) / (2 * h)
}

/** 所有连线都是二次曲线，直线就是控制点在中点的特例，方块沿线移动时只用一套算法。 */
export interface EdgeCurve { readonly edge: DiagramEdge; readonly a: Pt; readonly c: Pt; readonly b: Pt }
export interface DiagramLayout { readonly width: number; readonly height: number; readonly nodes: readonly NodeBox[]; readonly edges: readonly EdgeCurve[] }

const NODE_H = 58
const ROW_GAP = 60
export const LINE_H = 17
const NODE_PAD = 28
const PAD = 14
const MIN_CELL = 118
const MAX_CELL = 200

const textWidth = (text: string, size: number): number =>
  Array.from(text).reduce((sum, ch) => sum + (/[\u2e80-\uffef]/.test(ch) ? size : size * 0.6), 0)

/** 按宽度折行：先在空格和标点后面断，一个词自己就放不下时才从中间断。 */
export function wrapText(text: string, width: number, size: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.match(/[\u2e80-\uffef][，。；：、！？）]*|[^\s\u2e80-\uffef]+[，。；：、！？）]*\s*|\s+/g) ?? []) {
    if (textWidth((line + word).trimEnd(), size) <= width) { line += word; continue }
    if (line.trim()) lines.push(line.trim())
    line = ''
    for (const ch of word) {
      if (line && textWidth((line + ch).trimEnd(), size) > width) { lines.push(line); line = '' }
      line += ch
    }
  }
  if (line.trim()) lines.push(line.trim())
  return lines
}
export const wrapValue = (box: Pick<NodeBox, 'w'>, value: string): string[] => wrapText(value, box.w - NODE_PAD + 8, 13)

export function curveAt({ a, c, b }: Pick<EdgeCurve, 'a' | 'b' | 'c'>, t: number): Pt {
  const u = 1 - t
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }
}

/** 从方框中心朝目标走，走到边框外 `gap` 像素处。 */
function leave(box: NodeBox, toward: Pt, gap: number): Pt {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const dx = toward.x - cx
  const dy = toward.y - cy
  const length = Math.hypot(dx, dy) || 1
  const scale = Math.min(box.w / 2 / Math.max(Math.abs(dx), 1e-6), box.h / 2 / Math.max(Math.abs(dy), 1e-6))
  return { x: cx + dx * scale + (dx / length) * gap, y: cy + dy * scale + (dy / length) * gap }
}

const center = (box: NodeBox): Pt => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 })

function crosses(a: Pt, b: Pt, box: NodeBox): boolean {
  for (let i = 1; i < 24; i += 1) {
    const x = a.x + ((b.x - a.x) * i) / 24
    const y = a.y + ((b.y - a.y) * i) / 24
    if (x > box.x - 4 && x < box.x + box.w + 4 && y > box.y - 4 && y < box.y + box.h + 4) return true
  }
  return false
}

/** `values` 是这张图以后还会换上的值，排版时一起算进去。 */
export function layoutDiagram(action: DiagramAction, available: number, values: readonly { readonly node: string; readonly value: string }[] = []): DiagramLayout {
  const minCol = Math.min(...action.nodes.map((n) => n.col))
  const minRow = Math.min(...action.nodes.map((n) => n.row))
  const cols = Math.max(...action.nodes.map((n) => n.col)) - minCol + 1
  const rows = Math.max(...action.nodes.map((n) => n.row)) - minRow + 1
  // 空着的列只占半格，省下的宽度让给有字的方框
  const shares = Array.from({ length: cols }, (_, i) => (action.nodes.some((n) => n.col === minCol + i) ? 1 : 0.5))
  const total = shares.reduce((sum, share) => sum + share, 0)
  const cell = Math.min(MAX_CELL, Math.max(MIN_CELL, Math.floor((available - PAD * 2) / total)))
  const left = (col: number): number => PAD + shares.slice(0, col).reduce((sum, share) => sum + share, 0) * cell
  const sized = action.nodes.map((node) => {
    const all = [node.value ?? '', ...values.filter((v) => v.node === node.id).map((v) => v.value)]
    const want = Math.max(textWidth(node.label, 14), ...all.map((value) => textWidth(value, 13))) + NODE_PAD
    const w = Math.min(cell - 30, Math.max(76, want))
    const labelLines = wrapText(node.label, w - NODE_PAD + 8, 14)
    const valueLines = Math.max(...all.map((value) => wrapValue({ w }, value).length))
    return { node, w, labelLines, valueLines, h: NODE_H + (labelLines.length - 1 + Math.max(0, valueLines - 1)) * LINE_H }
  })
  const rowH = Array.from({ length: rows }, (_, i) => Math.max(NODE_H, ...sized.filter(({ node }) => node.row === minRow + i).map(({ h }) => h)))
  const topOf = (row: number): number => PAD + rowH.slice(0, row).reduce((sum, h) => sum + h + ROW_GAP, 0)
  const nodes = sized.map(({ node, w, h, labelLines, valueLines }): NodeBox => ({
    id: node.id, label: node.label, value: node.value, w, h, labelLines, valueLines,
    x: left(node.col - minCol) + (cell - w) / 2,
    y: topOf(node.row - minRow) + ((rowH[node.row - minRow] ?? h) - h) / 2,
  }))
  const byId = new Map(nodes.map((node) => [node.id, node]))
  // 绕开中间方框的弧线会鼓到最外排之外，上下留出空间
  let top = 0
  let bottom = topOf(rows) - ROW_GAP + PAD
  const edges = action.edges.flatMap((edge): EdgeCurve[] => {
    const from = byId.get(edge.from)
    const to = byId.get(edge.to)
    if (!from || !to) return []
    const [p, q] = [center(from), center(to)]
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1
    const normal = { x: (q.y - p.y) / length, y: -(q.x - p.x) / length }
    const blocked = nodes.some((box) => box !== from && box !== to && crosses(p, q, box))
    const twoWay = action.edges.some((other) => other.from === edge.to && other.to === edge.from)
    const bend = blocked ? 104 : twoWay ? 34 : 0
    const c = { x: (p.x + q.x) / 2 + normal.x * bend, y: (p.y + q.y) / 2 + normal.y * bend }
    const curve = { edge, a: leave(from, c, 3), c, b: leave(to, c, 9) }
    const peak = curveAt(curve, 0.5).y
    top = Math.min(top, peak - 24)
    bottom = Math.max(bottom, peak + 24)
    return [curve]
  })
  const shift = <T extends Pt>(p: T): T => ({ ...p, y: p.y - top })
  return {
    width: PAD * 2 + total * cell,
    height: bottom - top,
    nodes: nodes.map(shift),
    edges: edges.map(({ edge, a, b, c }) => ({ edge, a: shift(a), b: shift(b), c: shift(c) })),
  }
}

/** 找两点之间的线，反着走也行。 */
export function findRoute(layout: DiagramLayout, from: string, to: string): Pick<EdgeCurve, 'a' | 'b' | 'c'> | undefined {
  const forward = layout.edges.find(({ edge }) => edge.from === from && edge.to === to)
  if (forward) return forward
  const back = layout.edges.find(({ edge }) => edge.from === to && edge.to === from)
  return back && { a: back.b, c: back.c, b: back.a }
}

/** 方块沿线走的起止位置：停在方框外面，不盖住框里的字。两框离得太近时只好全程走。 */
export function tokenSpan(layout: DiagramLayout, route: Pick<EdgeCurve, 'a' | 'b' | 'c'>, from: string, to: string, width: number): readonly [number, number] {
  const clear = (id: string, t: number): boolean => {
    const box = layout.nodes.find((node) => node.id === id)
    const p = curveAt(route, t)
    return !box || p.x + width / 2 < box.x || p.x - width / 2 > box.x + box.w || p.y + 13 < box.y || p.y - 13 > box.y + box.h
  }
  let start = 0
  let end = 1
  while (start < 1 && !clear(from, start)) start += 0.02
  while (end > 0 && !clear(to, end)) end -= 0.02
  return end - start < 0.2 ? [0, 1] : [start, end]
}

export interface PlotLayout {
  readonly width: number; readonly height: number
  readonly points: readonly (Pt | null)[]
  readonly xTicks: readonly number[]; readonly yTicks: readonly number[]
  readonly toX: (x: number) => number; readonly toY: (y: number) => number
  readonly fn: (x: number) => number
  /** 同一张图上别的曲线，按给的顺序。 */
  readonly extra: readonly { readonly fn: (x: number) => number; readonly points: readonly (Pt | null)[] }[]
  readonly frame: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
}

function ticks(min: number, max: number): number[] {
  const raw = (max - min) / 5
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 5, 10].find((k) => k * base >= raw) ?? 10) * base
  const out: number[] = []
  for (let k = Math.ceil(min / step - 1e-9); k * step <= max + step * 1e-9; k += 1) out.push(Number((k * step).toPrecision(12)))
  return out
}

const SAMPLES = 180

/** 去掉算不出来的点；再去掉两头 2% 的极端值，像 1/x 这样冲到天上的曲线也能看清主体。 */
export function plotRange(action: PlotAction): { min: number; max: number; valid: number } {
  const fn = compileExpr(action.fn)
  const ys: number[] = []
  for (let i = 0; i <= SAMPLES; i += 1) {
    const y = fn(action.xMin + ((action.xMax - action.xMin) * i) / SAMPLES)
    if (Number.isFinite(y)) ys.push(y)
  }
  ys.sort((a, b) => a - b)
  let min = ys[0] ?? 0
  let max = ys.at(-1) ?? 1
  const low = ys[Math.floor(ys.length * 0.02)] ?? min
  const high = ys[Math.ceil(ys.length * 0.98) - 1] ?? max
  if (max - min > (high - low) * 4 && high > low) [min, max] = [low, high]
  if (max - min < 1e-9) [min, max] = [min - 1, max + 1]
  const pad = (max - min) * 0.1
  return { min: min - pad, max: max + pad, valid: ys.length / (SAMPLES + 1) }
}

/** `others` 是这张图上早晚会画的别的曲线，一开始就把高低留够，免得加一条线整张图跳一下。 */
export function layoutPlot(action: PlotAction, available: number, others: readonly string[] = []): PlotLayout {
  const width = Math.min(620, Math.max(280, available))
  const height = Math.max(250, Math.round(width * 0.52))
  const frame = { left: 46, right: width - 18, top: 16, bottom: height - 30 }
  const ranges = [action.fn, ...others].map((fn) => plotRange({ ...action, fn }))
  const min = Math.min(...ranges.map((range) => range.min))
  const max = Math.max(...ranges.map((range) => range.max))
  const fn = compileExpr(action.fn)
  const toX = (x: number): number => frame.left + ((x - action.xMin) / (action.xMax - action.xMin)) * (frame.right - frame.left)
  const toY = (y: number): number => frame.bottom - ((y - min) / (max - min)) * (frame.bottom - frame.top)
  const trace = (curve: (x: number) => number): (Pt | null)[] => Array.from({ length: SAMPLES + 1 }, (_, i): Pt | null => {
    const x = action.xMin + ((action.xMax - action.xMin) * i) / SAMPLES
    const y = curve(x)
    return Number.isFinite(y) && y >= min && y <= max ? { x: toX(x), y: toY(y) } : null
  })
  const extra = others.map((source) => { const curve = compileExpr(source); return { fn: curve, points: trace(curve) } })
  return { width, height, points: trace(fn), extra, frame, toX, toY, fn, xTicks: ticks(action.xMin, action.xMax), yTicks: ticks(min, max) }
}
