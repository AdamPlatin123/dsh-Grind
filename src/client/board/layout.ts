/** 知识点地图的分层布局（纯函数，不读 DOM）。 */
import { arrange, reduceGraph } from './layers.js'
import type { Slot } from './layers.js'

export interface GraphNodeInput {
  readonly id: string
  readonly label: string
}

/** `from` 是 `to` 的前置。 */
export interface GraphEdgeInput {
  readonly from: string
  readonly to: string
}

/** 左上角坐标和尺寸，单位是 CSS 像素，原点在画布左上角。 */
export interface PlacedNode {
  readonly id: string
  readonly layer: number
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** 只包含要画的线：能由别的线推出来的前置不画。`path` 是 SVG 的 `d`，从前置的边框画到后续的边框。 */
export interface PlacedEdge {
  readonly from: string
  readonly to: string
  readonly path: string
}

/** 前置在前的分层，每层是知识点 id，顺序就是显示顺序。 */
export type GraphLayers = readonly (readonly string[])[]

export interface GraphLayout {
  /** `down`：前置在上；`right`：前置在左。 */
  readonly direction: 'down' | 'right'
  readonly width: number
  readonly height: number
  readonly nodes: readonly PlacedNode[]
  readonly edges: readonly PlacedEdge[]
  readonly layers: GraphLayers
}

/** 画不清楚时返回 `list`，界面按层列出知识点，不画线。 */
export type LayoutResult =
  | { readonly kind: 'graph'; readonly layout: GraphLayout }
  | { readonly kind: 'list'; readonly reason: 'too-narrow' | 'too-tangled'; readonly layers: GraphLayers }

/** 节点的排字尺寸。算法按它估算行数，样式必须用同一组数字。 */
export const NODE_METRICS = {
  fontSize: 12.5,
  lineHeight: 17,
  maxLines: 4,
  paddingX: 8,
  paddingY: 7,
  glyph: 13,
  glyphGap: 6,
} as const

const MIN_WIDTH = 116
const MAX_WIDTH = 200
const GAP = 12
const LANE = 8
const INSET = 2
const ROW_GAP = 36
const COLUMN_GAP = 40
// 每个交叉牵涉两条线。平均每条线遇到超过一次交叉时，沿线追前置已很费力。
const MAX_CROSSINGS_PER_EDGE = 0.5

// 以字号为单位估宽。大写字母和 m、w 比普通小写字母宽，空格、连字符较窄。
function charWidth(char: string): number {
  const { fontSize } = NODE_METRICS
  if (/[\p{Script=Han}\u3000-\u303f\uff01-\uff60\uffe0-\uffe6“”‘’…—MW]/u.test(char)) return fontSize
  if (/[mw]/.test(char)) return fontSize * 0.94
  if (/\p{Lu}/u.test(char)) return fontSize * 0.8
  if (/[-\s.,:;]/.test(char)) return fontSize * 0.4
  return fontSize * 0.6
}

function labelHeight(label: string, width: number): number {
  const { paddingX, paddingY, glyph, glyphGap, maxLines, lineHeight } = NODE_METRICS
  // 左右各留 1px，避免字体度量和取整误差把临界宽度的字挤到下一行。
  const available = width - 2 * paddingX - glyph - glyphGap - 2
  const tokens = label.match(/[\p{Script=Latin}\p{Nd}]+|./gsu) ?? []
  let used = 0
  let lines = 1
  for (let i = 0; i < tokens.length && lines < maxLines; i++) {
    const token = tokens[i]!
    if (token === '\n') {
      lines++
      used = 0
      continue
    }
    if (/\s/.test(token)) {
      if (used) used += charWidth(token)
      continue
    }
    const sizes = Array.from(token, charWidth)
    // 连字符后可以断行。收尾标点跟住前一个字，即使长词拆开也不落在行首。
    while (i + 1 < tokens.length && /[-‐、。，．：；！？…）》」』】〉〕”’.,:;!?)\]}]/.test(tokens[i + 1]!)) {
      const last = sizes.length - 1
      sizes[last] = sizes[last]! + charWidth(tokens[++i]!)
    }
    const total = sizes.reduce((sum, size) => sum + size, 0)
    if (used && used + total > available) {
      lines++
      used = 0
    }
    // 先试整词换行，只有新行也放不下时才拆词。
    for (const size of sizes) {
      if (used && used + size > available) {
        lines++
        used = 0
      }
      used += size
    }
  }
  return Math.min(lines, maxLines) * lineHeight + 2 * paddingY
}

// 先扣掉节点间距，再给中继留空间。拥挤时只压缩线距。
function rowRoom(width: number, count: number): number {
  return width - 2 * INSET - (count - 1) * GAP
}

// 统一用沿箭头方向和垂直于箭头方向的两根轴，最后才转换成画布的 x、y。
interface Frame {
  start: number
  end: number
  center: number
  size: number
}

function place({ rows, layers, crossings }: ReturnType<typeof arrange>, labels: Map<string, string>, width: number, right: boolean) {
  const gap = right ? COLUMN_GAP : ROW_GAP
  const nodeWidth = right
    ? Math.min(MAX_WIDTH, Math.floor((width - (rows.length - 1) * gap) / rows.length))
    : Math.min(MAX_WIDTH, ...layers.map(({ length: count }, i) => {
      const lanes = rows[i]!.length - count
      return Math.max(MIN_WIDTH, Math.floor((rowRoom(width, count) - lanes * LANE) / count))
    }))
  const bands = rows.map((row, i) => {
    const count = layers[i]!.length
    const lanes = row.length - count
    const lane = right || !lanes ? GAP : Math.min(LANE, (rowRoom(width, count) - count * nodeWidth) / lanes)
    const heights = row.map(({ id }) => id === null ? 0 : labelHeight(labels.get(id)!, nodeWidth))
    const length = right ? nodeWidth : Math.max(...heights)
    const sizes = heights.map(h => h === 0 ? 0 : right ? h : nodeWidth)
    const span = sizes.reduce((sum, size) => sum + size, 0) + (count - 1) * GAP + lanes * lane
    return { length, sizes, lane, span }
  })
  const extent = bands.reduce((sum, band) => sum + band.length, 0) + gap * (rows.length - 1)
  const height = right ? Math.max(...bands.map(b => b.span)) + 2 * INSET : extent
  const frames = new Map<Slot, Frame>()
  const nodes: PlacedNode[] = []
  let start = right ? (width - extent) / 2 : 0
  rows.forEach((row, layer) => {
    const { span, length, sizes, lane } = bands[layer]!
    let cursor = ((right ? height : width) - span) / 2
    const first = row.findIndex(slot => slot.id !== null)
    const last = row.findLastIndex(slot => slot.id !== null)
    row.forEach((slot, i) => {
      const size = sizes[i]!
      // 外侧的线本身就是可见边界。内侧的线走通道中央，左右各有半个节点间距。
      if (slot.id === null) {
        const center = cursor + (i < first ? 0 : i > last ? lane : lane / 2)
        frames.set(slot, { start, end: start + length, center, size })
        cursor += lane
        return
      }
      if (i > first) cursor += GAP / 2
      frames.set(slot, { start, end: start + length, center: cursor + size / 2, size })
      nodes.push({
        id: slot.id, layer, width: nodeWidth, height: right ? size : length,
        x: right ? start : cursor, y: right ? cursor : start,
      })
      cursor += size + (i < last ? GAP / 2 : 0)
    })
    start += length + gap
  })
  return { right, height, layers, rows, nodes, frames, crossings }
}

function port(frame: Frame, links: Slot[], neighbor: Slot): number {
  if (links.length === 1) return frame.center
  // 端口顺序跟对面一致，给圆角各留 8px。
  const index = links.filter(other => other.order < neighbor.order).length
  const step = Math.min(18, (frame.size - 16) / (links.length - 1))
  return frame.center + (index - (links.length - 1) / 2) * step
}

function drawEdges({ right, rows, frames }: ReturnType<typeof place>): PlacedEdge[] {
  const point = (main: number, cross: number) => right ? `${main} ${cross}` : `${cross} ${main}`
  const edges: PlacedEdge[] = []
  for (const row of rows) {
    for (const source of row) {
      if (source.id === null) continue
      for (const first of source.next) {
        let a = source
        let b = first
        let path = ''
        // 曲线只在层间转向。穿越中间层时直走中继，两处切线都垂直于层边界。
        while (true) {
          const from = frames.get(a)!
          const to = frames.get(b)!
          const mid = (from.end + to.start) / 2
          const out = port(from, a.next, b)
          const into = port(to, b.prev, a)
          path += (path ? ' L ' : 'M ') + point(from.end, out)
          path += ` C ${point(mid, out)} ${point(mid, into)} ${point(to.start, into)}`
          if (b.id !== null) {
            edges.push({ from: source.id, to: b.id, path })
            break
          }
          a = b
          b = a.next[0]!
        }
      }
    }
  }
  return edges
}

export function layoutGraph(
  nodes: readonly GraphNodeInput[],
  edges: readonly GraphEdgeInput[],
  width: number,
): LayoutResult {
  if (!nodes.length) {
    return { kind: 'graph', layout: { direction: 'down', width, height: 0, nodes: [], edges: [], layers: [] } }
  }
  const concepts = reduceGraph(nodes, edges)
  const labels = new Map(nodes.map(({ id, label }) => [id, label]))
  // 列表不画线，分层不用迁就宽度：互不依赖的知识点都在同一层。
  const list = (reason: 'too-narrow' | 'too-tangled'): LayoutResult =>
    ({ kind: 'list', reason, layers: arrange(concepts, nodes.length).layers })
  if (width < 260) return list('too-narrow')

  // 最窄的两列也要给穿过这一层的线留空间。
  const capacity = Math.max(1, Math.floor((width - 2 * INSET) / (MIN_WIDTH + GAP)))
  const limit = MAX_CROSSINGS_PER_EDGE * concepts.reduce((sum, c) => sum + c.parents.length, 0)
  let chosen = place(arrange(concepts, capacity), labels, width, false)
  const columns = concepts[0]!.depth + 1
  if (columns * MIN_WIDTH + (columns - 1) * COLUMN_GAP <= width) {
    const horizontal = place(arrange(concepts, nodes.length), labels, width, true)
    if (horizontal.crossings <= limit && (horizontal.height <= chosen.height || chosen.crossings > limit)) {
      chosen = horizontal
    }
  }
  const { height, layers, nodes: placed, right } = chosen
  if (chosen.crossings > limit) return list('too-tangled')
  return {
    kind: 'graph',
    layout: { direction: right ? 'right' : 'down', width, height, nodes: placed, edges: drawEdges(chosen), layers },
  }
}
