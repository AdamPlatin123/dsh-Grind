/**
 * Obsidian 的笔记变成一份资料：一篇笔记是一章，笔记里的小标题是二级章。和课本一样勾章节、排课，导师用 `book_read` 翻。
 */
import { softCut, textBook } from './text-book.js'
import type { TextPart } from './text-book.js'
import type { Book, BookPage, Origin } from './types.js'

/** 一本书的小标题有几百个，都列上。 */
const MOST_SUBS = 800

export interface NotesInput {
  /** 按内容算的编号。 */
  readonly id: string
  readonly title: string
  readonly vault: string
  /** 库里的路径，从库根起。 */
  readonly path: string
  readonly parts: readonly TextPart[]
  readonly now?: Date | undefined
}

export function notesBook({ id, title, vault, path, parts, now = new Date() }: NotesInput): { readonly book: Book; readonly pages: BookPage[] } {
  const origin: Origin = { vault, path, files: parts.length }
  return textBook({ id, kind: 'notes', name: title.replace(/[\p{Cc}]/gu, '').trim().slice(0, 120) || path, parts, now, origin, mostSubs: MOST_SUBS, split: softCut })
}
