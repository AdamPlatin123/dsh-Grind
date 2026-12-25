/**
 * 从卷子上剪下来的一道题：照程序记下的那几块，从整页的图上露出这一块。
 *
 * - 字到哪为止程序知道；字下面还有没有图，要看画出来的那一页，所以图到了再量一次，把下面的空白剪掉。
 * - 卷子存在这台电脑上，存成文件的课里没有。
 */
import type { ReactNode, SyntheticEvent } from 'react'
import { useEffect, useState } from 'react'

import type { Cut } from '../../model/book/exam.js'
import type { BookPage } from '../../model/book/types.js'
import { useSheet } from './sheets.js'
import type { Sheet } from './sheets.js'

/** 没画成图的一页，照字的位置摆出来。 */
export const Letters = ({ page, wide, high }: { readonly page: BookPage; readonly wide: number; readonly high: number }): ReactNode => (
  <svg viewBox={`0 0 ${wide} ${high}`} width={wide} height={high} aria-hidden="true">
    {page.lines.flatMap(({ y, h, runs }, i) => runs.map(([x, w, text], n) => <text key={`${i}-${n}`} x={x * wide} y={(y + h * 0.77) * high} fontSize={h * high * 0.83} textLength={Math.max(1, w * wide)} lengthAdjust="spacingAndGlyphs">{text}</text>))}
  </svg>
)
/** 扫描的卷子纸是灰的，贴在白纸条上像一块补丁：量一下纸有多亮，灰的提到白。白纸、深色的底都不动。 */
function lighten({ currentTarget: image }: SyntheticEvent<HTMLImageElement>): void {
  const pen = Object.assign(document.createElement('canvas'), { width: 40, height: 40 }).getContext('2d', { willReadFrequently: true })
  if (!pen) return
  pen.drawImage(image, 0, 0, 40, 40)
  const { data } = pen.getImageData(0, 0, 40, 40)
  const light = Array.from({ length: 1600 }, (_, i) => (data[i * 4]! + data[i * 4 + 1]! + data[i * 4 + 2]!) / 765).sort((a, b) => b - a)[160]!
  if (light > 0.7 && light < 0.985) image.style.filter = `brightness(${(1 / light).toFixed(3)})`
}
/** `cut`：是剪下来的一块，要贴在白纸条上。 */
export const Face = ({ sheet, wide, high, cut = false }: { readonly sheet: Sheet; readonly wide: number; readonly high: number; readonly cut?: boolean }): ReactNode =>
  (sheet.src ? <img src={sheet.src} alt="" draggable={false} {...(cut ? { onLoad: lighten } : {})} /> : <Letters page={sheet.page} wide={wide} high={high} />)

/** 量过的不再量。 */
const measured = new Map<string, number>()
/** 从下往上找第一行有墨的，就是这一块真正到哪为止。 */
async function inkEnd(src: string, { x, y, w, h, low = 0 }: Cut): Promise<number> {
  const image = new Image()
  image.src = src
  await image.decode()
  const [wide, high] = [image.naturalWidth, image.naturalHeight]
  const [left, top, width] = [Math.round(x * wide), Math.round((y + h) * high), Math.round(w * wide)]
  const height = Math.round(low * high) - top
  const pen = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true })
  if (!pen || width < 4 || height < 4) return y + h
  pen.drawImage(image, left, top, width, height, 0, 0, width, height)
  const { data } = pen.getImageData(0, 0, width, height)
  // 扫描的纸不是纯白：先看纸有多亮，比纸暗一截的才算墨
  const light: number[] = []
  for (let at = 0; at < data.length; at += 4 * 97) light.push(data[at]! + data[at + 1]! + data[at + 2]!)
  const ink = Math.min(560, (light.sort((a, b) => b - a)[Math.floor(light.length / 4)] ?? 765) - 130)
  for (let row = height - 1; row >= 0; row -= 1) {
    let dark = 0
    for (let at = row * width * 4; at < (row + 1) * width * 4; at += 4) if (data[at]! + data[at + 1]! + data[at + 2]! < ink && (dark += 1) > 2) return (top + row) / high + 0.006
  }
  return y + h
}
export function useEnd(book: string, cut: Cut, src: string | null | undefined): number {
  const { page, y, h, low } = cut
  const key = `${book}:${page}:${y}`
  const [end, setEnd] = useState(measured.get(key) ?? y + h)
  useEffect(() => {
    if (!src || low === undefined || measured.has(key)) return undefined
    let gone = false
    inkEnd(src, cut).then((found) => { measured.set(key, found); if (!gone) setEnd(found) }, () => undefined)
    return () => { gone = true }
  }, [key, src])
  return Math.max(end, y + h)
}

/** 剪下来的一块有多大：`wide` 是摆出来多宽。 */
export function clipSize({ x, y, w }: Cut, end: number, tall: number, wide: number): { readonly paper: { readonly w: number; readonly h: number }; readonly left: number; readonly top: number; readonly high: number } {
  const paper = { w: wide / w, h: (wide / w) * tall }
  return { paper, left: x * paper.w, top: y * paper.h, high: Math.max(24, (end - y) * paper.h) }
}

/** 照原样缩放：外框多宽，这一块就多宽。 */
function Piece({ book, cut }: { readonly book: string; readonly cut: Cut }): ReactNode {
  const sheet = useSheet(book, cut.page)
  const end = useEnd(book, cut, sheet?.src)
  const tall = sheet ? sheet.page.h / sheet.page.w : 1.414
  const { x, y, w } = cut
  const high = Math.max(0.01, end - y)
  return (
    <span className="dt2-clip-piece" data-state={sheet ? 'ready' : sheet === null ? 'lost' : 'loading'} style={{ aspectRatio: `${w} / ${high * tall}` }}>
      {sheet && <span style={{ width: `${100 / w}%`, height: `${100 / high}%`, left: `${(-100 * x) / w}%`, top: `${(-100 * y) / high}%` }}><Face sheet={sheet} wide={1000} high={1000 * tall} cut /></span>}
    </span>
  )
}
/**
 * 一道题，跨了栏、跨了页的就有好几块，一块接一块。`say` 给看不见图的人听；`peek`：只露一小条，看第一块就够。
 * 量不准印在哪的题，剪不下来，是整张：把题的开头几个字写在旁边，不然几道题看着都一样。
 */
export const Clip = ({ book, cuts, start, say = start, peek = false }: { readonly book: string; readonly cuts: readonly Cut[]; readonly start: string; readonly say?: string; readonly peek?: boolean }): ReactNode => {
  const whole = cuts.length > 0 && cuts.every(({ w, h }) => w === 1 && h === 1)
  return (
    <span className="dt2-clip" role="img" aria-label={say} data-whole={whole ? (peek ? 'peek' : 'all') : undefined}>
      {cuts.slice(0, peek ? 1 : cuts.length).map((cut) => <Piece key={`${cut.page}:${cut.x}:${cut.y}`} book={book} cut={cut} />)}
      {whole && <span className="dt2-clip-words">{start}</span>}
    </span>
  )
}
