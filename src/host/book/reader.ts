/**
 * 读一份 PDF：每页有哪些字、写在哪，书签和页码。
 *
 * 单独打成 `lib/book-reader.js`，在自己的线程里跑（`read.ts` 开它）：书再厚也不卡住 DSH；
 * 文件是别处来的，读坏了只坏这一个线程。PDF 里带的程序一概不跑。
 */
import { parentPort, workerData } from 'node:worker_threads'

import './bare-dom.js'
import { getDocument, Util, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import 'pdfjs-dist/legacy/build/pdf.worker.mjs'

import { linesOf } from '../../model/book/lines.js'
import type { Mark } from '../../model/book/outline.js'
import { MAX_PAGES } from '../../model/book/types.js'
import type { BookPage } from '../../model/book/types.js'
import type { BookTrouble, ReadReply, ReadTask } from './read.js'

type Outline = Awaited<ReturnType<PDFDocumentProxy['getOutline']>>

async function pageOf(doc: PDFDocumentProxy, no: number): Promise<BookPage> {
  const page = await doc.getPage(no)
  const view = page.getViewport({ scale: 1 })
  const { items } = await page.getTextContent()
  const pieces = items.flatMap((item) => {
    if (!('str' in item) || item.str === '') return []
    const [a = 0, b = 0, , d = 0, x = 0, base = 0] = Util.transform(view.transform, item.transform) as number[]
    // 斜着的多半是水印，竖着的认不了
    if (Math.abs(b) > Math.abs(a) * 0.05 || a <= 0) return []
    return [{ text: item.str, x, base, w: item.width, size: Math.abs(d) || item.height }]
  })
  page.cleanup()
  return { w: Math.round(view.width), h: Math.round(view.height), lines: linesOf(pieces, view.width, view.height) }
}

async function marksOf(doc: PDFDocumentProxy, items: Outline, level = 1): Promise<Mark[]> {
  const out: Mark[] = []
  for (const { title, dest, items: inner } of items ?? []) {
    try {
      const to = typeof dest === 'string' ? await doc.getDestination(dest) : dest
      const first: unknown = to?.[0]
      const page = typeof first === 'number' ? first + 1 : first ? (await doc.getPageIndex(first as Parameters<PDFDocumentProxy['getPageIndex']>[0])) + 1 : undefined
      if (page !== undefined) out.push({ title, page, level })
    } catch { /* 这一条书签指的地方不在了，跳过 */ }
    if (level < 4) out.push(...await marksOf(doc, inner as Outline, level + 1))
  }
  return out
}

/** pdf.js 说得准的只有这两种，别的都不能怪文件。 */
const TROUBLES: Readonly<Record<string, BookTrouble>> = { PasswordException: 'locked', InvalidPDFException: 'broken' }

async function read({ data, cmaps }: ReadTask): Promise<ReadReply> {
  let doc: PDFDocumentProxy
  try {
    doc = await getDocument({ data, cMapUrl: cmaps, cMapPacked: true, disableFontFace: true, useSystemFonts: false, verbosity: VerbosityLevel.ERRORS }).promise
  } catch (error) { return { trouble: TROUBLES[(error as Error | null)?.name ?? ''] ?? 'unread' } }
  if (doc.numPages > MAX_PAGES) return { trouble: 'too-long' }
  const pages: BookPage[] = []
  for (let no = 1; no <= doc.numPages; no += 1) {
    try { pages.push(await pageOf(doc, no)) } catch { pages.push({ w: 595, h: 842, lines: [] }) }
  }
  const marks = await doc.getOutline().then((outline) => marksOf(doc, outline)).catch(() => [])
  const labels = await doc.getPageLabels().catch(() => null)
  return { pages, marks, labels }
}

void read(workerData as ReadTask).then((reply) => { parentPort?.postMessage(reply) })
