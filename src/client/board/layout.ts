/**
 * 知识点地图的分层布局（纯函数，不读 DOM）。
 *
 * 现在是占位实现：一个知识点占一行，只保证接口可用。真正的算法见任务 t50，接口不变。
 */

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
  maxLines: 3,
  paddingX: 8,
  paddingY: 7,
  glyph: 13,
  glyphGap: 6,
} as const

export function layoutGraph(
  nodes: readonly GraphNodeInput[],
  edges: readonly GraphEdgeInput[],
  width: number,
): LayoutResult {
  const height = NODE_METRICS.lineHeight * NODE_METRICS.maxLines + NODE_METRICS.paddingY * 2
  const step = height + 32
  const placed = nodes.map((node, i) => ({ id: node.id, layer: i, x: 0, y: i * step, width: Math.min(width, 200), height }))
  const byId = new Map(placed.map((node) => [node.id, node]))
  return {
    kind: 'graph',
    layout: {
      direction: 'down',
      width,
      height: Math.max(0, nodes.length * step - 32),
      nodes: placed,
      edges: edges.flatMap(({ from, to }) => {
        const a = byId.get(from)
        const b = byId.get(to)
        return a && b ? [{ from, to, path: `M ${a.x + 20} ${a.y + a.height} L ${b.x + 20} ${b.y}` }] : []
      }),
      layers: nodes.map((node) => [node.id]),
    },
  }
}
