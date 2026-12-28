/**
 * 只有字的一份资料：网页和 Obsidian 笔记都是。每页装大约两千二百字，按小标题分章；勾章节、排课、导师翻看都和课本走同一条路。
 *
 * - 切长段：网页按长度硬切（一直如此）；笔记在公式外面找句末断开，`$$` 里面不断。
 * - 网页每章最多列 40 个小标题；笔记是一整本书时小标题几百个，上限放宽。
 */
import type { Book, BookPage, Chapter, Origin, Source } from './types.js'

export interface TextRow { readonly text: string; /** 小标题，1 最大。 */ readonly level?: 1 | 2 | 3 | undefined }
export interface TextPart { readonly title: string; readonly rows: readonly TextRow[] }

/** 一段大约这么多字，导师一次翻 6 段刚好。 */
export const FULL = 2200
/** 到了小标题，前面攒够这么多就另起一段。 */
const ENOUGH = 500
const LONGEST = 60

const namesOf = (names: readonly string[]): string => {
  const joined = names.join(' / ')
  return names.length < 2 || joined.length <= LONGEST ? joined : `${joined.slice(0, LONGEST).trimEnd()}…`
}
const lineAt = ({ text }: TextRow, i: number, of: number): BookPage['lines'][number] => ({ y: Math.round((i / of) * 1000) / 1000, h: Math.round(900 / of) / 1000, runs: [[0.05, 0.9, text]], loose: true })
const pageFrom = (rows: readonly TextRow[]): BookPage => ({ w: 595, h: 842, lines: rows.map((row, i) => lineAt(row, i, rows.length)) })

/** 网页的：整段几千字的按长度硬切。 */
export const hardCut = (row: TextRow): readonly TextRow[] => (row.text.length <= FULL ? [row] : Array.from({ length: Math.ceil(row.text.length / FULL) }, (_, i) => ({ text: row.text.slice(i * FULL, (i + 1) * FULL) })))

const BREAKS = new Set([10, 12290, 65311, 33, 65281, 59, 65307])
/** 笔记的：从前半段往后找一个公式外面的句末（换行、。？！；），在那里断开；找不到就硬切。 */
export const softCut = (row: TextRow): readonly TextRow[] => {
  const { text } = row
  if (text.length <= FULL) return [row]
  // 每个位置上，前面出现过单数个 `$` 就是正在公式里
  const inside = new Uint8Array(text.length)
  for (let i = 0, odd = 0; i < text.length; i++) { if (text.charCodeAt(i) === 36) odd ^= 1; inside[i] = odd }
  const out: string[] = []
  let from = 0
  while (text.length - from > FULL) {
    let at = -1
    for (let i = from + FULL; i > from + FULL / 2; i--) {
      if (inside[i] || !BREAKS.has(text.charCodeAt(i))) continue
      // 英文的句点要后面跟着空格才算句末，3.14 不算
      if (text.charCodeAt(i) === 46 && !/\s/.test(text[i + 1] ?? ' ')) continue
      at = i + 1
      break
    }
    if (at <= from) at = from + FULL
    out.push(text.slice(from, at))
    from = at
  }
  if (from < text.length) out.push(text.slice(from))
  return out.map((piece) => ({ text: piece }))
}

export interface TextBookInput {
  readonly id: string
  readonly kind: 'web' | 'notes'
  readonly name: string
  readonly parts: readonly TextPart[]
  readonly now: Date
  readonly source?: Source | undefined
  readonly origin?: Origin | undefined
  /** 一章里最多列几个小标题。 */
  readonly mostSubs?: number | undefined
  readonly split?: ((row: TextRow) => readonly TextRow[]) | undefined
}

export function textBook({ id, kind, name, parts, now, source, origin, mostSubs = 40, split = softCut }: TextBookInput): { readonly book: Book; readonly pages: BookPage[] } {
  const pages: BookPage[] = []
  const chapters: Chapter[] = []
  for (const part of parts) {
    const from = pages.length + 1
    const subs: { title: string; from: number }[] = []
    let rows: TextRow[] = []
    let size = 0
    const close = (): void => { if (rows.length > 0) pages.push(pageFrom(rows)); rows = []; size = 0 }
    for (const row of part.rows.flatMap(split)) {
      if (size > 0 && (size + row.text.length > FULL || (row.level !== undefined && size >= ENOUGH))) close()
      if (row.level !== undefined && row.level < 3 && row.text !== part.title && row.text.length <= 80) subs.push({ title: row.text, from: pages.length + 1 })
      rows.push(row)
      size += row.text.length
    }
    close()
    const to = pages.length
    if (to < from) continue
    chapters.push({ title: part.title.slice(0, 120), level: 1, from, to })
    // 几个小标题挤在同一段里，合成一条，名字都写上
    const own = subs.filter((sub, i) => sub.from <= to && subs[i - 1]?.from !== sub.from).map(({ from: at }) => ({ from: at, title: namesOf(subs.filter((sub) => sub.from === at).map(({ title }) => title)) }))
    if (own.length > 1 && own.length <= mostSubs) for (const [i, sub] of own.entries()) chapters.push({ title: sub.title, level: 2, from: i === 0 ? from : sub.from, to: Math.max(sub.from, (own[i + 1]?.from ?? to + 1) - 1) })
  }
  return {
    pages,
    book: {
      v: 1, id, name, kind, pages: pages.length, chapters, blank: [], tall: 1.414,
      exam: { likely: false, papers: [] }, article: { likely: false, parts: [] }, ...(source ? { source } : {}), ...(origin ? { origin } : {}), addedAt: now.toISOString(),
    },
  }
}
