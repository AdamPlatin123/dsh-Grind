/** 图上的东西一样都不许跑到图外面：线弯多少、纸不够大加多少边。 */
import type { Board, Frame, Mark, Pt } from './kit-build.js'
import { shown } from './kit-expr.js'
import type { Box, Panel, Sheet, Written } from './kit-place.js'

/** 四边各多留多少。 */
export interface Pad { readonly l: number; readonly r: number; readonly t: number; readonly b: number }
export const SNUG: Pad = { l: 0, r: 0, t: 0, b: 0 }

/**
 * 线弓多高，按两头距离的几分之几算，0.2 是浅浅一弯。
 * 导师会写成 `bend: 30`，想的是偏 30 度：照倍数画，线就甩出去三十倍远。比 1 大的都当角度换算。
 */
export const bowed = (bend: number): number => (Math.abs(bend) <= 1 ? bend : Math.sign(bend) * Math.max(0.18, Math.tan(Math.min(Math.abs(bend), 50) * Math.PI / 180) / 2))

/** 弯线弓起来的那个点，和两头围成的三角就包得住整条线。 */
export const knee = (a: Pt, b: Pt, bend: number): Pt => ({ x: (a.x + b.x) / 2 + (b.y - a.y) * bend, y: (a.y + b.y) / 2 - (b.x - a.x) * bend })

/** 照原样弯会弯出去，就弯浅一点；再浅也出去，就换一边弯。 */
export function tamed(a: Pt, b: Pt, bend: number, room: Box): number {
  if (!bend) return 0
  const fits = (by: number): boolean => { const k = knee(a, b, by), top = { x: (a.x + b.x) / 4 + k.x / 2, y: (a.y + b.y) / 4 + k.y / 2 }; return top.x >= room.x && top.x <= room.x + room.w && top.y >= room.y && top.y <= room.y + room.h }
  return [1, 0.7, 0.45, -0.7, -0.45, 0.2].map((by) => bend * by).find(fits) ?? 0
}

const overlap = (a: Box, b: Box): Box => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) } }
/** 一块画板上的线最多画到哪。坐标图到边为止；别的可以用四周留的边，不能出纸。 */
export const roomOf = (frame: Frame, { x, y, w, h }: Box, paper: Box): Box => (frame.kind === 'axes' ? { x, y: y - 2, w, h: h + 4 } : overlap({ x: x - 40, y: y - 40, w: w + 80, h: h + 80 }, paper))

export const within = ({ x, y, w, h }: Box, p: Pt, slack = 0): boolean => p.x >= x - slack && p.x <= x + w + slack && p.y >= y - slack && p.y <= y + h + slack

/** 画好以后四边各超出纸多少像素。截断过的线不算。 */
export function spill(items: readonly Sheet[], texts: readonly Written[], w: number, h: number): Pad {
  let [l, t, r, b] = [0, 0, w, h]
  const reach = (x: number, y: number, rx: number, ry = rx): void => { l = Math.min(l, x - rx); r = Math.max(r, x + rx); t = Math.min(t, y - ry); b = Math.max(b, y + ry) }
  for (const item of items) {
    if (item.k === 'line') { if (!item.clip) for (const [, x, y] of item.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) reach(Number(x), Number(y), item.w / 2) }
    else if (item.k === 'rect') reach(item.x + item.w / 2, item.y + item.h / 2, item.w / 2 + 1, item.h / 2 + 1)
    else if (item.k === 'oval') reach(item.x, item.y, item.rx + 1, item.ry + 1)
    else if (item.k === 'dot') reach(item.x, item.y, item.r + 1)
    else if (item.k === 'thing') reach(item.x, item.y, item.size / 2, item.size * 0.36)
  }
  for (const { box } of texts) reach(box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2)
  const over = (by: number): number => (by > 2 ? Math.ceil(by) : 0)
  return { l: over(-l), r: over(r - w), t: over(-t), b: over(b - h) }
}
export const roomier = (a: Pad, b: Pad, w: number): Pad => {
  const side = (one: number): number => Math.min(one, w * 0.22), tall = (one: number): number => Math.min(one, 160)
  return { l: side(a.l + b.l), r: side(a.r + b.r), t: tall(a.t + b.t), b: tall(a.b + b.b) }
}

/** 占着的几个角上的点。`level`：横竖一样长的画板，弯线弓到哪也算得出来。 */
export function spots(mark: Mark, level = false): Pt[] {
  if (mark.k === 'path') return [...mark.pts]
  // 纵轴朝上，弓的那一边跟像素里反着
  if (mark.k === 'link' && level && mark.bend) { const k = knee(mark.a, mark.b, -mark.bend); return [mark.a, mark.b, { x: (mark.a.x + mark.b.x) / 4 + k.x / 2, y: (mark.a.y + mark.b.y) / 4 + k.y / 2 }] }
  if (mark.k === 'link' || mark.k === 'dim') return [mark.a, mark.b]
  if (mark.k === 'oval') return [{ x: mark.a.x - mark.rx, y: mark.a.y - mark.ry }, { x: mark.a.x + mark.rx, y: mark.a.y + mark.ry }]
  if (mark.k === 'box') { const [w, h] = [(mark.w ?? 0) / 2, (mark.h ?? 0) / 2]; return [{ x: mark.a.x - w, y: mark.a.y - h }, { x: mark.a.x + w, y: mark.a.y + h }] }
  if (mark.k === 'force') { const r = 2.6, way = mark.angle * Math.PI / 180; return [mark.a, { x: mark.a.x + r * Math.cos(way), y: mark.a.y + r * Math.sin(way) }] }
  if (mark.k === 'thing') return [{ x: mark.a.x - mark.size / 2, y: mark.a.y - mark.size / 2 }, { x: mark.a.x + mark.size / 2, y: mark.a.y + mark.size / 2 }]
  return [mark.a]
}

/** 导师把东西写到了画板外面很远，放大也装不下，图上画不全。只在交图时问：讲过的课照样画，只是那一样露不全。 */
export function astray({ frames, marks }: Board): string | undefined {
  for (const mark of marks) {
    const frame = frames.find(({ id }) => id === mark.frame)
    if (!frame?.x || !frame.y || mark.id.includes('/') || mark.k === 'force' || (frame.kind === 'axes' && mark.k === 'path')) continue
    if (frame.kind === 'lanes') {
      const far = spots(mark).find(({ x }) => x < -0.6 || x > frame.names.length - 0.4)
      if (far) return `${mark.owner} is at lane ${shown(far.x)}, but ${frame.id} has lanes 0 to ${frame.names.length - 1}`
      continue
    }
    for (const axis of ['x', 'y'] as const) {
      const [low, high] = frame[axis]!, far = spots(mark).find((p) => p[axis] < low - (high - low) * 0.3 || p[axis] > high + (high - low) * 0.3)
      if (far) return `${mark.owner} runs outside the panel: ${axis} = ${shown(far[axis])}, but ${frame.id} shows ${shown(low)} to ${shown(high)}. Give the panel a range that holds it, or leave the range out`
    }
  }
  return undefined
}
