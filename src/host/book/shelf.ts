/**
 * 学习者放进来的教材和资料，都存在本机：DSH 数据目录下的 `diagnostic-tutor/books`，一份一个文件夹。
 *
 * - 里面有原文的 PDF、认出来的字和目录、画好的页。Word 和 PPT 先变成 PDF，后面都一样。
 * - 编号由内容算，同一个文件放两次还是同一份。
 * - 不联网。只有讲到的那几页的字，会跟着对话发给模型。
 */
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

import { blankOf, chaptersOf, shiftOf } from '../../model/book/outline.js'
import { splitExam } from '../../model/book/split.js'
import { BOOK_ID } from '../../model/book/types.js'
import type { FoundExam } from '../../model/book/exam.js'
import type { Book, BookKind, BookPage } from '../../model/book/types.js'
import type { Office, OfficeKind } from './office.js'
import { readPdf } from './read.js'
import type { BookTrouble, ReadReply } from './read.js'

export type AddTrouble = BookTrouble
  /** 不是 PDF、Word、PPT。 */
  | 'type' | 'too-big'
  /** 整本都是图片，没有能读的字。 */
  | 'scanned'
  /** 这个 DSH 没带转换 Word、PPT 的工具，或者转不出来。 */
  | 'no-office' | 'not-converted'
  /** 硬盘满了，存不下。 */
  | 'no-room'
export class BookError extends Error { constructor(readonly code: AddTrouble) { super(code) } }

export const MAX_BYTES = { pdf: 120 * 1024 * 1024, office: 50 * 1024 * 1024 } as const
/** 一页画多宽，够放大看清小字。 */
const WIDTH = 1240
/** 大多数页都没有字，就算扫描的。 */
const SCANNED = 0.8
const KEEP_OPEN = 4

const hex = (bytes: Uint8Array, count: number): string => Buffer.from(bytes.subarray(0, count)).toString('hex')
/** 看文件开头认格式，后缀只用来分清是哪种 Office 文件。 */
export function typeOf(bytes: Uint8Array, name: string): 'pdf' | OfficeKind | null {
  const ending = /\.(docx?|pptx?)$/i.exec(name)?.[1]?.toLowerCase() as OfficeKind | undefined
  const head = hex(bytes, 4)
  if (head === '504b0304' || head === 'd0cf11e0') return ending && head === (ending.endsWith('x') ? '504b0304' : 'd0cf11e0') ? ending : null
  return Buffer.from(bytes.subarray(0, 1024)).includes('%PDF-') ? 'pdf' : null
}
const KINDS: Readonly<Record<'pdf' | OfficeKind, BookKind>> = { pdf: 'pdf', doc: 'word', docx: 'word', ppt: 'slides', pptx: 'slides' }
const home = (): string => join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'diagnostic-tutor', 'books')

export class Books {
  readonly #adding = new Map<string, Promise<Book>>()
  /** 最近翻开的几本，字留在手边。 */
  readonly #open = new Map<string, Promise<{ readonly book: Book; readonly pages: readonly BookPage[] } | undefined>>()
  readonly #drawing = new Map<string, Promise<void>>()

  constructor(private readonly office: Office, private readonly dir = home(), private readonly read: (bytes: Uint8Array) => Promise<ReadReply> = readPdf) {}

  add(bytes: Uint8Array, name: string): Promise<Book> {
    const id = `b${createHash('sha256').update(bytes).digest('hex').slice(0, 10)}`
    const busy = this.#adding.get(id)
    if (busy) return busy
    const work = this.#add(id, bytes, name).finally(() => this.#adding.delete(id))
    this.#adding.set(id, work)
    return work
  }

  async #add(id: string, bytes: Uint8Array, name: string): Promise<Book> {
    const had = await this.get(id)
    if (had) return had
    const type = typeOf(bytes, name)
    if (type === null) throw new BookError('type')
    if (bytes.length > (type === 'pdf' ? MAX_BYTES.pdf : MAX_BYTES.office)) throw new BookError('too-big')
    let pdf = bytes
    if (type !== 'pdf') {
      if (!this.office.ready()) throw new BookError('no-office')
      try { pdf = await this.office.toPdf(bytes, id, type) } catch { throw new BookError('not-converted') }
    }
    const got = await this.read(pdf)
    if (got.trouble !== undefined) throw new BookError(got.trouble)
    const { pages, marks, labels } = got
    const blank = blankOf(pages)
    if (pages.length === 0 || blank.length >= pages.length * SCANNED) throw new BookError('scanned')
    const kind = KINDS[type]
    const shift = kind === 'slides' ? undefined : shiftOf(pages, labels)
    const book: Book = {
      v: 1, id, name: name.replace(/[\p{Cc}]/gu, '').trim().slice(0, 200) || id, kind, pages: pages.length, ...(shift === undefined ? {} : { shift }),
      chapters: chaptersOf(pages, marks, kind, shift), blank, tall: Math.round((pages[0]!.h / pages[0]!.w) * 1000) / 1000, exam: splitExam(pages, name), addedAt: new Date().toISOString(),
    }
    // 先写在旁边，写完再换过去，中途断了不会留下半本
    const draft = join(this.dir, `.${id}-${process.pid}-${Date.now()}`)
    try {
      await mkdir(draft, { recursive: true })
      const written = await Promise.allSettled([writeFile(join(draft, 'file.pdf'), pdf), writeFile(join(draft, 'text.json'), JSON.stringify(pages)), writeFile(join(draft, 'book.json'), JSON.stringify(book))])
      for (const one of written) if (one.status === 'rejected') throw one.reason
      await rm(join(this.dir, id), { recursive: true, force: true })
      await rename(draft, join(this.dir, id))
    } catch (error) {
      await rm(draft, { recursive: true, force: true }).catch(() => undefined)
      throw (error as NodeJS.ErrnoException).code === 'ENOSPC' ? new BookError('no-room') : error
    }
    this.#open.delete(id)
    return book
  }

  /** 存着的几份，最近放的在前面。 */
  async list(): Promise<Book[]> {
    const ids = (await readdir(this.dir).catch(() => [])).filter((name) => BOOK_ID.test(name))
    const all = await Promise.all(ids.map(async (id) => { try { return JSON.parse(await readFile(join(this.dir, id, 'book.json'), 'utf8')) as Book } catch { return undefined } }))
    return all.filter((book) => book !== undefined).sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  }

  async get(id: string): Promise<Book | undefined> { return (await this.#pages(id))?.book }
  async page(id: string, no: number): Promise<BookPage | undefined> { return (await this.#pages(id))?.pages[no - 1] }
  /** 这一份里的题。`extra`：导师指出来的、程序没认出来的几题从哪张哪行开始。 */
  async exam(id: string, extra: readonly (readonly [page: number, line: number])[] = []): Promise<FoundExam | undefined> {
    const own = await this.#pages(id)
    return own && splitExam(own.pages, own.book.name, extra)
  }

  #pages(id: string): Promise<{ readonly book: Book; readonly pages: readonly BookPage[] } | undefined> {
    if (!BOOK_ID.test(id)) return Promise.resolve(undefined)
    const known = this.#open.get(id)
    this.#open.delete(id)
    const work = known ?? Promise.all(['book.json', 'text.json'].map((name) => readFile(join(this.dir, id, name), 'utf8')))
      .then(([book = '', pages = '']) => ({ book: JSON.parse(book) as Book, pages: JSON.parse(pages) as BookPage[] })).catch(() => { this.#open.delete(id); return undefined })
    this.#open.set(id, work)
    for (const old of [...this.#open.keys()].slice(0, -KEEP_OPEN)) this.#open.delete(old)
    return work
  }

  /** 一页的图。画不出来就没有，界面改用那一页的字。 */
  async picture(id: string, no: number): Promise<Buffer | undefined> {
    if (!await this.page(id, no)) return undefined
    const file = join(this.dir, id, `p${no}.png`)
    const ready = await readFile(file).catch(() => undefined)
    if (ready) return ready
    await this.draw(id, [no])
    return readFile(file).catch(() => undefined)
  }

  /** 先画好这几页，用到时不用等。已经画好的、正在画的不重复画。 */
  async draw(id: string, wanted: readonly number[]): Promise<void> {
    const own = await this.#pages(id)
    if (!own) return
    const folder = join(this.dir, id)
    const missing: number[] = []
    const waits: Promise<void>[] = []
    for (const no of new Set(wanted)) {
      if (!own.pages[no - 1]) continue
      const busy = this.#drawing.get(`${id}:${no}`)
      if (busy) waits.push(busy)
      else missing.push(no)
    }
    if (missing.length > 0) {
      const work = (async () => {
        const todo = (await Promise.all(missing.map(async (no) => (await readFile(join(folder, `p${no}.png`)).then(() => true, () => false) ? [] : [no])))).flat()
        if (todo.length === 0) return
        const dpi = Math.round(Math.min(300, Math.max(60, (WIDTH / own.pages[todo[0]! - 1]!.w) * 72)))
        const images = await this.office.draw(() => readFile(join(folder, 'file.pdf')), id, todo, dpi)
        await Promise.all([...images].map(async ([no, png]) => {
          const draft = join(folder, `.p${no}-${process.pid}`)
          await writeFile(draft, png)
          await rename(draft, join(folder, `p${no}.png`))
        }))
      })().catch(() => undefined).finally(() => { for (const no of missing) this.#drawing.delete(`${id}:${no}`) })
      for (const no of missing) this.#drawing.set(`${id}:${no}`, work)
      waits.push(work)
    }
    await Promise.all(waits)
  }

  /** 从本机删掉我们存的这一份。学习者自己的原文件不动。 */
  async remove(id: string): Promise<void> {
    if (!BOOK_ID.test(id)) return
    this.#open.delete(id)
    await rm(join(this.dir, id), { recursive: true, force: true })
  }
}
