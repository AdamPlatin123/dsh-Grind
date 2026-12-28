/** 网上的一门课变成一份资料：每个网页是一章，按小标题分成一段一段，勾选、翻看、排课都和课本走同一条路。 */
import { createHash } from 'node:crypto'

import { hardCut, textBook } from '../../model/book/text-book.js'
import type { Book, BookPage, Chapter } from '../../model/book/types.js'
import type { Row } from '../web/page.js'
import type { Site } from '../web/site.js'

const MOST_SUBS = 40

export function webBook({ title, url, by, parts }: Site, now = new Date()): { readonly book: Book; readonly pages: BookPage[] } {
  const id = `b${createHash('sha256').update(url).update(JSON.stringify(parts.map(({ rows }) => rows))).digest('hex').slice(0, 10)}`
  return textBook({ id, kind: 'web', name: title.replace(/[\p{Cc}]/gu, '').trim().slice(0, 120) || url, parts, now, source: { url, by, from: parts.length }, mostSubs: MOST_SUBS, split: hardCut })
}

export type { Book, BookPage, Chapter }
