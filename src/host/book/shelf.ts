/**
 * 学习者放进来的教材和资料，都存在本机：DSH 数据目录下的 `diagnostic-tutor/books`，一份一个文件夹。
 *
 * - 里面有原文的 PDF、认出来的字和目录、画好的页。Word、PPT 和照片先变成 PDF，后面都一样。
 * - 扫描的页没有字，照着图认（`eyes.ts`）：一次几页，认完一批存一批，半路停了下回接着认。
 * - 编号由内容算，同一个文件放两次还是同一份。
 * - 不联网。只有讲到的那几页的字，会跟着对话发给模型。
 */
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

import { blankOf, chaptersOf, shiftOf } from '../../model/book/outline.js'
import { splitExam } from '../../model/book/split.js'
import { BOOK_ID } from '../../model/book/types.js'
import type { FoundExam } from '../../model/book/exam.js'
import type { Book, BookKind, BookPage } from '../../model/book/types.js'
import { noEyes } from './eyes.js'
import type { Eyes } from './eyes.js'
import type { Office, OfficeKind } from './office.js'
import { readPdf } from './read.js'
import type { BookTrouble, ReadReply } from './read.js'
import { photoType, scannedLines } from './scan.js'

export type AddTrouble = BookTrouble
  /** 不是 PDF、Word、PPT。 */
  | 'type' | 'too-big'
  /** 整本都是图片，没有能读的字，这台电脑又不会照着图认。 */
  | 'scanned'
  /** 照片，这台电脑不会认；有一张打不开。 */
  | 'no-eyes' | 'bad-photo'
  /** 这个 DSH 没带转换 Word、PPT 的工具，或者转不出来。 */
  | 'no-office' | 'not-converted'
  /** 硬盘满了，存不下。 */
  | 'no-room'
export class BookError extends Error { constructor(readonly code: AddTrouble) { super(code) } }

export const MAX_BYTES = { pdf: 120 * 1024 * 1024, office: 50 * 1024 * 1024 } as const
export const MOST_PHOTOS = 40
/** 扫描的页一次认几页。 */
const BATCH = 6
/** 界面这么久没来问，就当学习者走开了，先不认。 */
const WAITED_MS = 15_000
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
const idOf = (bytes: readonly Uint8Array[]): string => { const hash = createHash('sha256'); for (const one of bytes) hash.update(one); return `b${hash.digest('hex').slice(0, 10)}` }
/** 书签和页码，认完扫描的页还要用。 */
type Extra = Pick<Extract<ReadReply, { pages: unknown }>, 'marks' | 'labels'>
/** 从字里认出来的：目录、印的页码、哪几页没有字、有哪些题。 */
function knownOf(pages: readonly BookPage[], { marks, labels }: Extra, kind: BookKind, name: string): Pick<Book, 'chapters' | 'shift' | 'blank' | 'exam'> {
  const shift = kind === 'slides' || kind === 'photos' ? undefined : shiftOf(pages, labels)
  return { ...(shift === undefined ? {} : { shift }), chapters: chaptersOf(pages, marks, kind, shift), blank: blankOf(pages), exam: splitExam(pages, name) }
}
const home = (): string => join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'diagnostic-tutor', 'books')

export class Books {
  readonly #adding = new Map<string, Promise<Book>>()
  /** 最近翻开的几本，字留在手边。 */
  readonly #open = new Map<string, Promise<{ readonly book: Book; readonly pages: readonly BookPage[] } | undefined>>()
  readonly #drawing = new Map<string, Promise<void>>()
  readonly #scanning = new Map<string, Promise<void>>()
  readonly #asked = new Map<string, number>()
  /** 几份一起来，也只一批一批地认，不把电脑拖住。 */
  #eyesFree: Promise<unknown> = Promise.resolve()

  constructor(private readonly office: Office, private readonly dir = home(), private readonly read: (bytes: Uint8Array) => Promise<ReadReply> = readPdf, private readonly eyes: Eyes = noEyes) {}

  #once(id: string, work: () => Promise<Book>): Promise<Book> {
    const busy = this.#adding.get(id)
    if (busy) return busy
    const own = work().finally(() => this.#adding.delete(id))
    this.#adding.set(id, own)
    return own
  }
  add(bytes: Uint8Array, name: string): Promise<Book> { const id = idOf([bytes]); return this.#once(id, () => this.#add(id, bytes, name)) }
  /** 几张照片算一份，按给的顺序一张一页。 */
  addPhotos(photos: readonly Uint8Array[], name: string): Promise<Book> { const id = idOf(photos); return this.#once(id, () => this.#addPhotos(id, photos, name)) }

  async #addPhotos(id: string, photos: readonly Uint8Array[], name: string): Promise<Book> {
    const had = await this.get(id)
    if (had) return had
    if (!this.eyes.ready()) throw new BookError('no-eyes')
    const types = photos.map(photoType)
    if (types.length === 0 || types.length > MOST_PHOTOS || types.includes(null)) throw new BookError('type')
    const folder = join(this.dir, `.photos-${id}-${process.pid}`)
    try {
      await mkdir(folder, { recursive: true })
      const files = photos.map((_, i) => join(folder, `${i + 1}.${types[i]}`))
      await Promise.all(files.map((file, i) => writeFile(file, photos[i]!)))
      await this.eyes.photos(files, join(folder, 'all.pdf')).catch(() => { throw new BookError('bad-photo') })
      return await this.#keep(id, await readFile(join(folder, 'all.pdf')), name, 'photos')
    } finally { await rm(folder, { recursive: true, force: true }).catch(() => undefined) }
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
    return this.#keep(id, pdf, name, KINDS[type])
  }

  async #keep(id: string, pdf: Uint8Array, given: string, kind: BookKind): Promise<Book> {
    const got = await this.read(pdf)
    if (got.trouble !== undefined) throw new BookError(got.trouble)
    const { pages, marks, labels } = got
    const name = given.replace(/[\p{Cc}]/gu, '').trim().slice(0, 200) || id
    const known = knownOf(pages, { marks, labels }, kind, name)
    const { blank } = known
    if (pages.length === 0 || (blank.length >= pages.length * SCANNED && !this.eyes.ready())) throw new BookError('scanned')
    const book: Book = {
      v: 1, id, name, kind, pages: pages.length, ...known, tall: Math.round((pages[0]!.h / pages[0]!.w) * 1000) / 1000, addedAt: new Date().toISOString(),
      ...(blank.length > 0 && this.eyes.ready() ? { scan: { all: blank, todo: blank } } : {}),
    }
    // 先写在旁边，写完再换过去，中途断了不会留下半本
    const draft = join(this.dir, `.${id}-${process.pid}-${Date.now()}`)
    try {
      await mkdir(draft, { recursive: true })
      const written = await Promise.allSettled([writeFile(join(draft, 'file.pdf'), pdf), writeFile(join(draft, 'text.json'), JSON.stringify(pages)), writeFile(join(draft, 'book.json'), JSON.stringify(book)), ...(book.scan ? [writeFile(join(draft, 'marks.json'), JSON.stringify({ marks, labels } satisfies Extra))] : [])])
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

  /** 界面来问这一份读得怎样了。还有扫描的页没认，又没人在认，就接着认。 */
  async look(id: string): Promise<Book | undefined> {
    const book = await this.get(id)
    if (!book || !book.scan?.todo.length || !this.eyes.ready()) return book
    this.#asked.set(id, Date.now())
    if (!this.#scanning.has(id)) this.#scanning.set(id, this.#scan(id).catch(() => undefined).finally(() => { this.#scanning.delete(id) }))
    return book
  }
  async #scan(id: string): Promise<void> {
    const folder = join(this.dir, id)
    for (;;) {
      const own = await this.#pages(id)
      const now = own?.book.scan?.todo.slice(0, BATCH) ?? []
      if (!own?.book.scan || now.length === 0 || Date.now() - (this.#asked.get(id) ?? 0) > WAITED_MS) return
      const turn = this.#eyesFree.then(() => this.eyes.read(join(folder, 'file.pdf'), now))
      this.#eyesFree = turn.catch(() => undefined)
      // 这一批认不了，就当这几页没有字，不来回重试
      const seen = await turn.catch(() => new Map() as Awaited<ReturnType<Eyes['read']>>)
      const pages = own.pages.map((page, i) => (now.includes(i + 1) ? { ...page, lines: scannedLines(seen.get(i + 1) ?? []) } : page))
      const todo = own.book.scan.todo.slice(now.length)
      let book: Book = { ...own.book, blank: blankOf(pages), scan: { ...own.book.scan, todo } }
      if (todo.length === 0) {
        // 整份都没认出字来，留着也没用。再放一次会重新认
        if (book.blank.length >= pages.length * SCANNED) return await this.remove(id)
        const extra = await readFile(join(folder, 'marks.json'), 'utf8').then((text) => JSON.parse(text) as Extra, (): Extra => ({ marks: [], labels: null }))
        book = { ...book, ...knownOf(pages, extra, book.kind, book.name) }
        // 照片没有名字，卷子上印着的标题就是它的名字
        const title = book.exam?.papers[0]?.name
        if (book.kind === 'photos' && title !== undefined) book = { ...book, name: title }
      }
      // 认的时候学习者可能把它删了，删了就不再写回去
      if (!await stat(folder).then(() => true, () => false)) return
      for (const [name, value] of [['text.json', pages], ['book.json', book]] as const) {
        await writeFile(join(folder, `.${name}`), JSON.stringify(value))
        await rename(join(folder, `.${name}`), join(folder, name))
      }
      this.#open.set(id, Promise.resolve({ book, pages }))
    }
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
    // 正好有一页在往里写，就再删一次
    await rm(join(this.dir, id), { recursive: true, force: true, maxRetries: 3 })
  }
}
