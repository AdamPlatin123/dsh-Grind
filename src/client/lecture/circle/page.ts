/** 圈住了书页上的哪几个字，或者哪一块图。字在哪，读书的时候就记下了，不用认图。 */
import { boxesFrom, captionOf, charsOf, pageText, spotsFrom } from '../../../model/book/find.js'
import type { PageChar, Spot } from '../../../model/book/find.js'
import type { BookPage } from '../../../model/book/types.js'
import { sheetOf } from '../../book/sheets.js'
import { inBox, middle, takenOf } from './shape.js'
import type { Box, Region } from './shape.js'
import { cut, LONG, MOST, rectOf } from './spots.js'
import type { Caught, Names } from './spots.js'

const LATIN = /[A-Za-z0-9]/
const EDGE = /^[\s，。、；：！？,.;:!?（）()「」『』“”"'‘’《》…—•·]$/
/** 圈了一大块，里面只有零星几个字：圈的是图，不是字。 */
const SPARSE = 0.16

interface Open { readonly paper: Box; readonly view: Box; readonly page: BookPage; /** 剪下来的题分了好几块时，这是第几块，写在编号的后面。 */ readonly tail: string; readonly asked: 'question' | 'clip' | undefined; /** 剪下来的是论文里的哪一样：「图 1」。 */ readonly name: string }
/** 摆在板上的那几块纸。整页的书只有一块。 */
function openPages(root: Element): Open[] {
  return [...root.querySelectorAll<HTMLElement>('.dt2-wb-page-paper')].flatMap((el) => {
    const sheet = sheetOf(el.dataset.book ?? '', Number(el.dataset.no))
    const piece = Number(el.dataset.piece ?? 0)
    return sheet ? [{ paper: rectOf(el), view: rectOf(el.parentElement!), page: sheet.page, tail: piece > 0 ? `@${piece}` : '', asked: el.closest('.dt2-wb-exam') ? 'question' : el.closest('.dt2-wb-clip') ? 'clip' : undefined, name: el.closest('.dt2-wb-clip')?.querySelector('figcaption')?.textContent?.split(' · ')[0] ?? '' }] : []
  })
}
const placed = ({ paper }: Open, { x, y, w, h }: Spot): Box => ({ x: paper.x + x * paper.w, y: paper.y + y * paper.h, w: w * paper.w, h: h * paper.h })
/** 滑到窗口外面去的，看不见，不算。 */
const seen = ({ view }: Open, box: Box): boolean => inBox(view, middle(box))

export function readPage(root: Element, region: Region, names: Names): Caught | null {
  const own = openPages(root).find(({ view }) => inBox(view, middle(region.box), 6))
  if (!own) return null
  // 不知道印在哪的字，圈不着
  const chars = own.page.lines.flatMap((line, i) => (line.loose ? [] : charsOf(line, i))).map((char) => ({ char, box: placed(own, char) })).filter(({ box }) => seen(own, box))
  const rows = (lines: ReadonlySet<number>): string => cut(pageText({ lines: own.page.lines.filter((_, i) => lines.has(i)) }).replace(/\s*\n\s*/g, ' '), LONG)
  const near = region.kind === 'tap' ? chars.find(({ box }) => inBox(box, middle(region.box), 3)) : undefined
  const taken = region.kind === 'tap' ? chars.map(({ char }) => near !== undefined && char.line === near.char.line) : takenOf(chars.map(({ box }) => box), region)
  const inside = chars.filter((_, i) => taken[i])
  const inked = inside.reduce((sum, { box }) => sum + box.w * box.h, 0)
  const spread = new Set(inside.map(({ char }) => char.line)).size
  if (region.kind !== 'tap' && (inside.length === 0 || (region.box.h > 70 && inked < region.box.w * region.box.h * SPARSE && inside.length < spread * 14))) {
    // 一块图、一张表、一个式子：记它在这一页的哪里，里面有字就一起告诉导师
    const { paper } = own
    const [x, y] = [(region.box.x - paper.x) / paper.w, (region.box.y - paper.y) / paper.h]
    const [w, h] = [region.box.w / paper.w, region.box.h / paper.h]
    // 剪下来的只是一小块，上下左右照剪下来的说
    const all = own.asked ? own.view : paper
    const third = (from: number, size: number): number => Math.min(2, Math.max(0, Math.floor((from / size) * 3)))
    const where = names.where[third(region.box.y + region.box.h / 2 - all.y, all.h)]![third(region.box.x + region.box.w / 2 - all.x, all.w)]!
    const title = own.asked ? undefined : captionOf(own.page, { x, y, w, h })
    return { spots: [`q${[x, y, w, h].map((value) => Math.min(1, Math.max(0, value)).toFixed(3)).join(',')}${own.tail}`], words: own.asked === 'question' ? names.onQuestion(where) : own.asked ? names.onClip(own.name, where, cut(textOf(whole(chars.map(({ char }) => char), inside.map(({ char }) => char))), 40)) : title !== undefined ? names.onFigure(cut(title, 40)) : names.onPage(where), ...(inside.length > 0 ? { within: rows(new Set(inside.map(({ char }) => char.line))) } : {}) }
  }
  if (inside.length === 0) return null
  const list = whole(chars.map(({ char }) => char), inside.map(({ char }) => char))
  const lines = new Set(list.map(({ line }) => line))
  const all = own.page.lines.reduce((sum, line, i) => sum + (lines.has(i) ? charsOf(line, i).length : 0), 0)
  return { spots: spotsFrom(list).slice(0, MOST).map((key) => key + own.tail), words: names.quote(cut(textOf(list), 240)), ...(all > list.length ? { within: rows(lines) } : {}) }
}
/** 一行行连成一句。 */
const textOf = (list: readonly PageChar[]): string => [...new Set(list.map(({ line }) => line))].map((line) => list.filter((char) => char.line === line).map(({ ch }) => ch).join('')).join(' ').replace(/\s+/g, ' ').trim()
/** 英文单词和数字不切开，两头的标点不要。 */
function whole(chars: readonly PageChar[], inside: readonly PageChar[]): PageChar[] {
  const at = new Map(chars.map((char, i) => [`${char.line}:${char.at}`, i]))
  const taken = new Set(inside.map(({ line, at: no }) => at.get(`${line}:${no}`)!))
  const letter = (i: number): boolean => chars[i] !== undefined && LATIN.test(chars[i].ch)
  for (const i of [...taken]) for (const way of [-1, 1]) for (let now = i; letter(now) && letter(now + way) && chars[now]!.line === chars[now + way]!.line && Math.abs(chars[now]!.at - chars[now + way]!.at) === 1; now += way) taken.add(now + way)
  const list = [...taken].sort((a, b) => a - b)
  while (list.length > 1 && EDGE.test(chars[list[0]!]!.ch)) list.shift()
  while (list.length > 1 && EDGE.test(chars[list.at(-1)!]!.ch)) list.pop()
  return list.map((i) => chars[i]!)
}

/** 编号换回这一页上的位置。`p3:0-5` 是第 3 行的第 0 到第 5 个字，`q…` 是一块地方。 */
export function spotsOn(page: Pick<BookPage, 'lines'>, keys: readonly string[]): Spot[] {
  return keys.flatMap((full) => {
    const key = full.split('@')[0]!
    if (key[0] === 'q') { const [x = 0, y = 0, w = 0, h = 0] = key.slice(1).split(',').map(Number); return [{ x, y, w, h }] }
    const [, line, from, to] = /^p(\d+):(\d+)-(\d+)$/.exec(key) ?? []
    const own = page.lines[Number(line)]
    return line !== undefined && own ? boxesFrom(charsOf(own, Number(line)).filter(({ at }) => at >= Number(from) && at <= Number(to))) : []
  })
}
export function findOnSheet(root: Element, key: string): Box[] {
  const own = openPages(root).find(({ tail }) => tail === (/@\d+$/.exec(key)?.[0] ?? ''))
  return own ? spotsOn(own.page, [key]).map((spot) => placed(own, spot)).filter((box) => seen(own, box)) : []
}
