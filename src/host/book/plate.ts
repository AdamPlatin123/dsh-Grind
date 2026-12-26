/**
 * 扫描的书、手机拍的照片，一页就是贴着的一张图，或者拼起来的几条。直接把图拿出来拼好，不用请别的程序画：
 * 哪种电脑都一样，书再厚也只碰这一页。
 *
 * 这一页上还有别的东西（看得见的字、线、只露一块的图），就说没拼全，先交给 DSH 的文档工具去画。
 */
import type { OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'

import { pngFile } from './png.js'

export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number]
/** pdf.js 解出来的图。`kind`：1 是一个点一位的黑白，2 是红绿蓝，3 多一格透明。 */
export interface Picture { readonly width: number; readonly height: number; readonly kind: number; readonly data: ArrayLike<number> }
/** `at`：图的一整张（一乘一的方块，左下角是原点）落在纸上哪里。有 `ink` 的是蒙版：是 0 的点涂这个颜色，别的透明。 */
export interface Pasted { readonly picture: Picture; readonly at: Matrix; readonly ink?: readonly number[] | undefined }
/** `whole`：这一页就这些，没有漏掉别的。 */
export interface Found { readonly pasted: Pasted[]; readonly whole: boolean }
export interface Drawing { readonly fnArray: readonly number[]; readonly argsArray: readonly unknown[] }
export interface Paper { readonly w: number; readonly h: number; /** 从 PDF 的坐标到纸上的点。 */ readonly at: Matrix }

const times = (m: Matrix, n: Matrix): Matrix => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
const boxOf = (m: Matrix, [x0, y0, x1, y1]: readonly number[]): [number, number, number, number] => {
  const [xs, ys] = [[], []] as [number[], number[]]
  for (const [x, y] of [[x0!, y0!], [x1!, y0!], [x0!, y1!], [x1!, y1!]] as const) { xs.push(m[0] * x + m[2] * y + m[4]); ys.push(m[1] * x + m[3] * y + m[5]) }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}
const SLACK = 2

/** 只改画笔、不落笔的，不影响这一页的样子。 */
const QUIET = ['dependency', 'beginMarkedContent', 'endMarkedContent', 'beginCompat', 'endCompat', 'markPoint', 'markPointProps', 'beginAnnotations', 'endAnnotations',
  'setLineWidth', 'setLineCap', 'setLineJoin', 'setMiterLimit', 'setDash', 'setRenderingIntent', 'setFlatness', 'setStrokeRGBColor', 'setStrokeTransparent',
  'beginText', 'endText', 'setCharSpacing', 'setWordSpacing', 'setHScale', 'setLeading', 'setFont', 'setTextRise', 'moveText', 'setLeadingMoveText', 'setTextMatrix', 'nextLine'] as const
const SHOWS = ['showText', 'showSpacedText', 'nextLineShowText', 'nextLineSetSpacingShowText'] as const
/** 扫描件下面垫着的那层认好的字，是看不见的。 */
const UNSEEN = 3
const plain = ([key, value]: readonly unknown[]): boolean => (key === 'ca' || key === 'CA' ? value === 1 : key === 'SMask' ? !value : key === 'BM' ? value === 'source-over' : ['LW', 'LC', 'LJ', 'ML', 'D', 'RI', 'FL', 'Font'].includes(String(key)))

const BLACK = '#000000'
const WHITE = '#ffffff'
const inkOf = (color: string): readonly number[] | undefined => (/^#[\da-f]{6}$/i.test(color) ? [1, 3, 5].map((from) => Number.parseInt(color.slice(from, from + 2), 16)) : undefined)

/** 这一页上贴着哪些图、各在哪。 */
export async function pastedOn({ fnArray, argsArray }: Drawing, { w, h, at: base }: Paper, ops: typeof OPS, pictureOf: (id: string) => Promise<Picture | null>): Promise<Found> {
  const names = ops as unknown as Readonly<Record<string, number>>
  const quiet = new Set<number | undefined>(QUIET.map((name) => names[name]))
  const shows = new Set<number | undefined>(SHOWS.map((name) => names[name]))
  const covers = (at: Matrix, box: readonly number[] | null | undefined): boolean => {
    if (!box) return false
    const [x0, y0, x1, y1] = boxOf(at, box)
    return x0 <= SLACK && y0 <= SLACK && x1 >= w - SLACK && y1 >= h - SLACK
  }
  const kept: { at: Matrix; mode: number; color: string }[] = []
  const pasted: Pasted[] = []
  let [at, mode, color, cuts, whole] = [base, 0, BLACK, false, true]
  for (const [i, fn] of fnArray.entries()) {
    const args = (argsArray[i] ?? []) as readonly unknown[]
    if (quiet.has(fn)) continue
    if (fn === ops.save) kept.push({ at, mode, color })
    else if (fn === ops.restore || fn === ops.paintFormXObjectEnd) ({ at, mode, color } = kept.pop() ?? { at, mode, color })
    else if (fn === ops.transform) at = times(at, args as unknown as Matrix)
    else if (fn === ops.setTextRenderingMode) mode = Number(args[0])
    else if (fn === ops.setFillRGBColor) color = String(args[0])
    else if (fn === ops.setFillTransparent) color = ''
    else if (fn === ops.setGState) whole &&= (args[0] as readonly (readonly unknown[])[]).every(plain)
    // 可以关掉的图层，关没关这里不知道
    else if (fn === ops.beginMarkedContentProps) whole &&= args[0] !== 'OC'
    else if (fn === ops.clip || fn === ops.eoClip) cuts = true
    else if (fn === ops.constructPath) {
      // 圈出整张纸再贴图、先铺一层白底，都很常见，和没有一样
      whole &&= args[0] === ops.endPath ? !cuts || covers(at, args[2] as readonly number[] | null) : (args[0] === ops.fill || args[0] === ops.eoFill) && color === WHITE && pasted.length === 0
      cuts = false
    } else if (fn === ops.endPath) cuts = false
    else if (fn === ops.paintFormXObjectBegin) {
      kept.push({ at, mode, color })
      if (args[0]) at = times(at, args[0] as Matrix)
      whole &&= !args[1] || covers(at, args[1] as readonly number[])
    } else if (fn === ops.paintImageXObject || fn === ops.paintInlineImageXObject) {
      const picture = typeof args[0] === 'string' ? await pictureOf(args[0]) : args[0] as Picture | null
      if (picture?.data && [1, 2, 3].includes(picture.kind)) pasted.push({ picture, at })
      else whole = false
    } else if (fn === ops.paintImageMaskXObject) {
      const { data } = args[0] as { readonly data: unknown }
      const picture = typeof data === 'string' ? await pictureOf(data) : args[0] as Picture
      const ink = inkOf(color)
      if (picture?.data && ink) pasted.push({ picture, at, ink })
      else whole = false
    } else whole &&= shows.has(fn) && mode === UNSEEN
  }
  return { pasted, whole }
}

/** 有一张图差不多占满了这一页：那就是扫描的，别的都是后来加上去的。 */
export const scanned = (pasted: readonly Pasted[], { w, h }: Pick<Paper, 'w' | 'h'>): boolean => pasted.some(({ at }) => {
  const [x0, y0, x1, y1] = boxOf(at, [0, 0, 1, 1])
  return (Math.min(w, x1) - Math.max(0, x0)) * (Math.min(h, y1) - Math.max(0, y0)) >= w * h * 0.8 && x1 > x0 && y1 > y0
})

/** 照位置贴到白纸上，存成 PNG。图比纸上的点密，就取几个点的平均，小字不断笔画。 */
export function plateOf(pasted: readonly Pasted[], { w, h }: Pick<Paper, 'w' | 'h'>): Buffer {
  const out = new Uint8Array(w * h * 3).fill(255)
  for (const { picture: { width, height, kind, data }, at, ink } of pasted) {
    const [a, b, c, d, e, f] = at
    const size = a * d - b * c
    if (size === 0) continue
    // 纸上往右、往下走一点，在图上走多少
    const [colX, colY, rowX, rowY] = [(d / size) * width, (-c / size) * width, (b / size) * height, (-a / size) * height]
    const dense = Math.max(Math.abs(colX) + Math.abs(colY), Math.abs(rowX) + Math.abs(rowY))
    const n = Math.abs(dense - 1) < 0.01 ? 1 : Math.min(4, Math.max(2, Math.ceil(dense)))
    const [x0, y0, x1, y1] = boxOf(at, [0, 0, 1, 1])
    const [left, right, top, bottom] = [Math.max(0, Math.floor(x0)), Math.min(w, Math.ceil(x1)), Math.max(0, Math.floor(y0)), Math.min(h, Math.ceil(y1))]
    const line = (width + 7) >> 3
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        let [red, green, blue, cover] = [0, 0, 0, 0]
        for (let j = 0; j < n; j += 1) {
          const dy = y + (j + 0.5) / n - f
          for (let i = 0; i < n; i += 1) {
            const dx = x + (i + 0.5) / n - e
            const col = Math.floor(colX * dx + colY * dy)
            const row = Math.floor(height + rowX * dx + rowY * dy)
            if (col < 0 || row < 0 || col >= width || row >= height) continue
            if (ink || kind === 1) {
              const on = (data[row * line + (col >> 3)]! >> (7 - (col & 7))) & 1
              if (ink) { if (!on) { red += ink[0]!; green += ink[1]!; blue += ink[2]!; cover += 1 } continue }
              const tone = on ? 255 : 0
              red += tone; green += tone; blue += tone; cover += 1
              continue
            }
            const from = (row * width + col) * (kind === 3 ? 4 : 3)
            const solid = kind === 3 ? data[from + 3]! / 255 : 1
            red += data[from]! * solid; green += data[from + 1]! * solid; blue += data[from + 2]! * solid; cover += solid
          }
        }
        if (cover === 0) continue
        const to = (y * w + x) * 3
        const [all, rest] = [n * n, 1 - cover / (n * n)]
        out[to] = Math.round(red / all + out[to]! * rest); out[to + 1] = Math.round(green / all + out[to + 1]! * rest); out[to + 2] = Math.round(blue / all + out[to + 2]! * rest)
      }
    }
  }
  // 整张都是灰的，存成灰的，小很多
  let gray = true
  for (let i = 0; gray && i < out.length; i += 3) gray = out[i] === out[i + 1] && out[i] === out[i + 2]
  return gray ? pngFile(w, h, 1, out.filter((_, i) => i % 3 === 0)) : pngFile(w, h, 3, out)
}
