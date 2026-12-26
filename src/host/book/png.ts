/**
 * 读 DSH 画出来的一页 PNG：变成明暗，好在上面量字的位置；横着、倒着的转正，再存回 PNG。
 * 只认那边画得出来的那几种：每格 8 位、不隔行。别的就是 undefined。
 */
import { crc32, deflateSync, inflateSync } from 'node:zlib'

import type { Gray } from '../../model/book/ink.js'

const CHANNELS: Readonly<Record<number, number>> = { 0: 1, 2: 3, 4: 2, 6: 4 }
const KINDS: Readonly<Record<number, number>> = { 1: 0, 2: 4, 3: 2, 4: 6 }
/** 再大的就不是一页纸了。 */
const MOST_PIXELS = 24_000_000
interface Pixels { readonly w: number; readonly h: number; /** 一个点占几格。 */ readonly step: number; readonly data: Uint8Array }

function pixelsOf(png: Uint8Array): Pixels | undefined {
  const file = Buffer.from(png.buffer, png.byteOffset, png.byteLength)
  if (file.length < 33 || file.toString('latin1', 1, 4) !== 'PNG' || file.toString('latin1', 12, 16) !== 'IHDR') return undefined
  const [w, h, depth, kind, laced] = [file.readUInt32BE(16), file.readUInt32BE(20), file[24]!, file[25]!, file[28]!]
  const step = CHANNELS[kind]
  if (depth !== 8 || laced !== 0 || step === undefined || w < 1 || h < 1 || w * h > MOST_PIXELS) return undefined
  const packed: Buffer[] = []
  for (let at = 8; at + 12 <= file.length;) {
    const size = file.readUInt32BE(at)
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') packed.push(file.subarray(at + 8, at + 8 + size))
    at += size + 12
  }
  const wide = w * step
  let raw: Buffer
  try { raw = inflateSync(Buffer.concat(packed), { maxOutputLength: (wide + 1) * h }) } catch { return undefined }
  if (raw.length !== (wide + 1) * h) return undefined
  const data = new Uint8Array(wide * h)
  for (let y = 0; y < h; y += 1) {
    const [from, to] = [y * (wide + 1) + 1, y * wide]
    const way = raw[from - 1]
    for (let i = 0; i < wide; i += 1) {
      const left = i >= step ? data[to + i - step]! : 0
      const up = y > 0 ? data[to + i - wide]! : 0
      let guess = 0
      if (way === 1) guess = left
      else if (way === 2) guess = up
      else if (way === 3) guess = (left + up) >> 1
      else if (way === 4) { const corner = i >= step && y > 0 ? data[to + i - wide - step]! : 0; const [a, b, c] = [Math.abs(up - corner), Math.abs(left - corner), Math.abs(left + up - 2 * corner)]; guess = a <= b && a <= c ? left : b <= c ? up : corner }
      data[to + i] = raw[from + i]! + guess
    }
  }
  return { w, h, step, data }
}

export function grayOf(png: Uint8Array): Gray | undefined {
  const own = pixelsOf(png)
  if (!own) return undefined
  const { w, h, step, data } = own
  const light = new Uint8Array(w * h)
  for (let at = 0, i = 0; at < light.length; at += 1, i += step) {
    const tone = step >= 3 ? (data[i]! * 77 + data[i + 1]! * 150 + data[i + 2]! * 29) >> 8 : data[i]!
    // 透明的地方底下是白纸
    const solid = step === 4 ? data[i + 3]! : step === 2 ? data[i + 1]! : 255
    light[at] = solid === 255 ? tone : 255 - ((255 - tone) * solid) / 255
  }
  return { w, h, light }
}

const chunk = (name: string, body: Uint8Array): Buffer => {
  const out = Buffer.alloc(body.length + 12)
  out.writeUInt32BE(body.length, 0)
  out.write(name, 4, 'latin1')
  out.set(body, 8)
  out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8)
  return out
}
/** 一个点占 `step` 格的一张图，写成 PNG。 */
export function pngFile(w: number, h: number, step: number, data: Uint8Array): Buffer {
  const wide = w * step
  const raw = Buffer.alloc((wide + 1) * h)
  for (let y = 0; y < h; y += 1) {
    const [row, from] = [y * (wide + 1), y * wide]
    // 每格记和左边那格的差，纸面大片一个颜色，压得小
    raw[row] = 1
    for (let i = 0; i < wide; i += 1) raw[row + 1 + i] = data[from + i]! - (i >= step ? data[from + i - step]! : 0)
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, KINDS[step]!, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 5 })), chunk('IEND', new Uint8Array())])
}
/** 顺时针转这么多度，字就正了。 */
export type Turn = 90 | 180 | 270
export function turnedPng(png: Uint8Array, turn: Turn): Buffer | undefined {
  const own = pixelsOf(png)
  if (!own) return undefined
  const { w, h, step, data } = own
  const [wide, high] = turn === 180 ? [w, h] : [h, w]
  const out = new Uint8Array(wide * high * step)
  for (let y = 0; y < high; y += 1) {
    for (let x = 0; x < wide; x += 1) {
      const [fromX, fromY] = turn === 90 ? [y, h - 1 - x] : turn === 180 ? [w - 1 - x, h - 1 - y] : [w - 1 - y, x]
      const from = (fromY * w + fromX) * step
      for (let i = 0; i < step; i += 1) out[(y * wide + x) * step + i] = data[from + i]!
    }
  }
  return pngFile(wide, high, step, out)
}
