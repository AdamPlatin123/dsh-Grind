/** 测试用的一页图：照一行行字，画出占着同样地方的墨块，存成 PNG。认字的本事不在这里试，只试量得准不准。 */
import { crc32, deflateSync } from 'node:zlib'

import { wide } from '../../src/model/book/find.js'
import { lineText } from '../../src/model/book/types.js'
import type { BookPage } from '../../src/model/book/types.js'

export interface Row { readonly x: number; readonly y: number; readonly size: number; readonly text: string }
/** 画在多大的纸上，单位是点。 */
export const PAPER = { w: 800, h: 1100 }

/** 每个点一个明暗。每个字是一个带十字的框，标点是一小点，空格什么都没有。 */
export function drawn(rows: readonly Row[], { w, h } = PAPER, paper = 250): Uint8Array {
  const light = new Uint8Array(w * h).fill(paper)
  const box = (x: number, y: number, wide: number, high: number): void => { for (let b = Math.round(y); b < y + high; b += 1) for (let a = Math.round(x); a < x + wide; a += 1) if (a >= 0 && a < w && b >= 0 && b < h) light[b * w + a] = 40 }
  for (const { x, y, size, text } of rows) {
    let at = x
    for (const ch of text) {
      const own = wide(ch) * size
      if (/[，。、．,.：:]/.test(ch)) box(at + size * 0.1, y + size * 0.72, size * 0.16, size * 0.18)
      else if (!/[\s_]/.test(ch)) { const [from, to] = [at + own * 0.08, own * 0.84]; const [top, high] = [y + size * 0.06, size * 0.88]; box(from, top, to, 2); box(from, top + high - 2, to, 2); box(from, top, 2, high); box(from + to - 2, top, 2, high); box(from, top + high / 2, to, 2) }
      at += own
    }
  }
  return light
}
/** 明暗存成 PNG。`step`：1 是灰的，3 是彩色，4 带透明。 */
export function pngOf(light: Uint8Array, { w, h } = PAPER, step: 1 | 3 | 4 = 4): Buffer {
  const raw = Buffer.alloc((w * step + 1) * h)
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) for (let i = 0; i < step; i += 1) raw[y * (w * step + 1) + 1 + x * step + i] = i === 3 ? 255 : light[y * w + x]!
  const chunk = (name: string, body: Buffer): Buffer => { const inside = Buffer.concat([Buffer.from(name, 'latin1'), body]); const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)]; size.writeUInt32BE(body.length); sum.writeUInt32BE(crc32(inside)); return Buffer.concat([size, inside, sum]) }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, { 1: 0, 3: 2, 4: 6 }[step], 0, 0, 0], 8)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
/** 把测试用的一页卷子画出来。 */
export const rowsOf = ({ lines }: BookPage, { w, h } = PAPER): Row[] => lines.map(({ y, h: high, runs }) => ({ x: (runs[0]?.[0] ?? 0) * w, y: y * h, size: high * h, text: lineText({ y, h: high, runs }) }))
