/**
 * 学习者放进来的教材和资料，都存在本机：DSH 数据目录下的 `diagnostic-tutor/books`，一份一个文件夹。
 *
 * - 里面有原文的 PDF、认出来的字和目录、画好的页。Word、PPT 和照片先变成 PDF，后面都一样。
 * - 扫描的页没有字，先收下，记着是哪几页。认字要学习者点了头才开始，在 `scans.ts`；认出来的交回这里存。
 * - 编号由内容算，同一个文件放两次还是同一份。
 * - 这里不联网。发给模型的，只有讲到的那几页的字，和学习者点了头请它认的那几页的图。
 */
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

import type { FoundArticle } from '../../model/book/article.js'
import { dissect, sectionsOf } from '../../model/book/dissect.js'
import { blankOf, chaptersOf, shiftOf } from '../../model/book/outline.js'
import { splitExam } from '../../model/book/split.js'
import { BOOK_ID, SCANNED } from '../../model/book/types.js'
import type { FoundExam } from '../../model/book/exam.js'
import type { Book, BookKind, BookPage, Chapter, PageLine } from '../../model/book/types.js'
import { noEyes } from './eyes.js'
import { move } from './move.js'
import type { Eyes } from './eyes.js'
import type { Office, OfficeKind } from './office.js'
import { jpegSize, photosToPdf } from './photo-pdf.js'
import { turnedPng } from './png.js'
import { drawPdf, readPdf } from './read.js'
import type { BookTrouble, ReadReply } from './read.js'
import { photoType } from './scan.js'

export type AddTrouble = BookTrouble
  /** 不是 PDF、Word、PPT。 */
  | 'type' | 'too-big'
  /** 有一张照片打不开。 */
  | 'bad-photo'
  /** 这个 DSH 没带转换 Word、PPT 的工具，或者转不出来。 */
  | 'no-office' | 'not-converted'
  /** 硬盘满了，存不下。 */
  | 'no-room'
export class BookError extends Error { constructor(readonly code: AddTrouble) { super(code) } }

export const MAX_BYTES = { pdf: 120 * 1024 * 1024, office: 50 * 1024 * 1024 } as const
export const MOST_PHOTOS = 40
/** 一页长的那边画多少个点：A4 够放大看清小字。横着的卷子、横着存的照片也一样清楚，不然缩小了发给模型，小字就认不出来。 */
const LONG = 1754
/** 论文的图和公式会剪下来放大了看，画得更细。 */
const SHARP = 2400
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
/** 少放最后几张时，这一份的编号会是什么。张数多的在前。 */
function idsBefore(photos: readonly Uint8Array[]): string[] { const hash = createHash('sha256'); return photos.slice(0, -1).map((one) => `b${hash.update(one).copy().digest('hex').slice(0, 10)}`).reverse() }
/** 书签和页码，认完扫描的页还要用。 */
type Extra = Pick<Extract<ReadReply, { pages: unknown }>, 'marks' | 'labels'>
/** 论文多半没有书签，也没有目录页：照「1 Introduction」「二、方法」这样的小标题找。认出来不到三节才用。 */
const sectioned = (pages: readonly BookPage[], had: Chapter[], shift: number | undefined): Chapter[] => { const own = had.length < 3 ? chaptersOf(pages, sectionsOf(pages), 'pdf', shift) : had; return own.length > had.length ? own : had }
/** 从字里认出来的：目录、印的页码、哪几页没有字、有哪些题；像论文的，还有图、表、公式。 */
function knownOf(pages: readonly BookPage[], { marks, labels }: Extra, kind: BookKind, name: string): Pick<Book, 'chapters' | 'shift' | 'blank' | 'exam' | 'article'> {
  const shift = kind === 'slides' || kind === 'photos' ? undefined : shiftOf(pages, labels)
  const article: FoundArticle = kind === 'slides' ? { likely: false, parts: [] } : dissect(pages)
  const chapters = chaptersOf(pages, marks, kind, shift)
  return { ...(shift === undefined ? {} : { shift }), chapters: article.likely ? sectioned(pages, chapters, shift) : chapters, blank: blankOf(pages), exam: splitExam(pages, name), article }
}
/** 照片没有名字，卷子、论文上印着的标题就是它的名字。 */
const titled = (book: Book): Book => { const title = book.article?.likely ? book.article.title : book.exam?.papers[0]?.name; return book.kind === 'photos' && title !== undefined ? { ...book, name: title } : book }
interface Own { readonly book: Book; readonly pages: readonly BookPage[] }
/** 认出来的一页。`turn`：图转了多少才正，`png` 是转正了的。 */
export interface ReadPage { readonly lines: PageLine[]; readonly turn?: BookPage['turn']; readonly png?: Uint8Array | undefined }
const tallOf = ([first]: readonly BookPage[]): number => Math.round((first!.h / first!.w) * 1000) / 1000
const home = (): string => join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'diagnostic-tutor', 'books')

export class Books {
  readonly #adding = new Map<string, Promise<Book>>()
  /** 最近翻开的几本，字留在手边。 */
  readonly #open = new Map<string, Promise<Own | undefined>>()
  readonly #drawing = new Map<string, Promise<void>>()
  /** 同一份的几次改动排着队写，后写的不会盖掉先写的。 */
  readonly #changing = new Map<string, Promise<unknown>>()

  constructor(private readonly office: Office, private readonly dir = home(), private readonly read: (bytes: Uint8Array) => Promise<ReadReply> = readPdf, private readonly eyes: Eyes = noEyes, private readonly pictures: typeof drawPdf = drawPdf) {}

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
    const types = photos.map(photoType)
    if (types.length === 0 || types.length > MOST_PHOTOS || types.includes(null)) throw new BookError('type')
    // 别的系统上，界面先把照片转正、存成 JPEG 才送来
    if (!this.eyes.ready()) {
      if (photos.some((one) => jpegSize(one) === undefined)) throw new BookError('bad-photo')
      return this.#keep(id, photosToPdf(photos), name, 'photos', await this.#before(photos))
    }
    const folder = join(this.dir, `.photos-${id}-${process.pid}`)
    try {
      await mkdir(folder, { recursive: true })
      const files = photos.map((_, i) => join(folder, `${i + 1}.${types[i]}`))
      await Promise.all(files.map((file, i) => writeFile(file, photos[i]!)))
      await this.eyes.photos(files, join(folder, 'all.pdf')).catch(() => { throw new BookError('bad-photo') })
      return await this.#keep(id, await readFile(join(folder, 'all.pdf')), name, 'photos', await this.#before(photos))
    } finally { await rm(folder, { recursive: true, force: true }).catch(() => undefined) }
  }

  /** 是在以前的一份后面又加了几张：认过的几张不用再认，不多花他的额度。 */
  async #before(photos: readonly Uint8Array[]): Promise<Own | undefined> {
    for (const id of idsBefore(photos)) { const own = await this.#pages(id); if (own?.book.scan?.by !== undefined) return own }
    return undefined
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

  async #keep(id: string, pdf: Uint8Array, given: string, kind: BookKind, before?: Own): Promise<Book> {
    const got = await this.read(pdf)
    if (got.trouble !== undefined) throw new BookError(got.trouble)
    const { marks, labels } = got
    const had = new Set(before ? before.pages.map((_, i) => i + 1).filter((no) => !before.book.scan!.todo.includes(no)) : [])
    const pages = got.pages.map((page, i) => (had.has(i + 1) ? before!.pages[i]! : page))
    const name = given.replace(/[\p{Cc}]/gu, '').trim().slice(0, 200) || id
    const known = knownOf(pages, { marks, labels }, kind, name)
    if (pages.length === 0) throw new BookError('broken')
    const all = blankOf(got.pages)
    const book = titled({
      v: 1, id, name, kind, pages: pages.length, ...known, tall: tallOf(pages), addedAt: new Date().toISOString(),
      ...(all.length > 0 ? { scan: { all, todo: all.filter((no) => !had.has(no)), ...(had.size > 0 ? { by: before!.book.scan!.by } : {}) } } : {}),
    })
    // 先写在旁边，写完再换过去，中途断了不会留下半本
    const draft = join(this.dir, `.${id}-${process.pid}-${Date.now()}`)
    try {
      await mkdir(draft, { recursive: true })
      const written = await Promise.allSettled([writeFile(join(draft, 'file.pdf'), pdf), writeFile(join(draft, 'text.json'), JSON.stringify(pages)), writeFile(join(draft, 'book.json'), JSON.stringify(book)), ...(book.scan ? [writeFile(join(draft, 'marks.json'), JSON.stringify({ marks, labels } satisfies Extra))] : [])])
      for (const one of written) if (one.status === 'rejected') throw one.reason
      await Promise.all([...had].map((no) => copyFile(join(this.dir, before!.book.id, `p${no}.png`), join(draft, `p${no}.png`)).catch(() => undefined)))
      await rm(join(this.dir, id), { recursive: true, force: true })
      await move(draft, join(this.dir, id))
    } catch (error) {
      await rm(draft, { recursive: true, force: true }).catch(() => undefined)
      throw (error as NodeJS.ErrnoException).code === 'ENOSPC' ? new BookError('no-room') : error
    }
    this.#open.delete(id)
    return book
  }

  /** 改一份存着的。删掉了就不再写回去。 */
  #change(id: string, next: (own: Own) => Promise<Own | undefined> | Own | undefined): Promise<Own | undefined> {
    const work = (this.#changing.get(id) ?? Promise.resolve()).then(async () => {
      const own = await this.#pages(id)
      const made = own && await next(own)
      const folder = join(this.dir, id)
      if (!made || !await stat(folder).then(() => true, () => false)) return undefined
      await this.#put(join(folder, 'text.json'), JSON.stringify(made.pages))
      await this.#put(join(folder, 'book.json'), JSON.stringify(made.book))
      this.#open.set(id, Promise.resolve(made))
      return made
    })
    const settled = work.catch(() => undefined).finally(() => { if (this.#changing.get(id) === settled) this.#changing.delete(id) })
    this.#changing.set(id, settled)
    return work
  }
  /** 照着图认出来的几页，存回去。`by`：谁认的。 */
  async learn(id: string, seen: ReadonlyMap<number, ReadPage>, by: string): Promise<void> {
    await this.#change(id, async ({ book, pages }) => {
      if (!book.scan) return undefined
      await Promise.all([...seen].map(async ([no, { png }]) => { if (png) await this.#put(join(this.dir, id, `p${no}.png`), png) }))
      const next = pages.map((page, i): BookPage => {
        const own = seen.get(i + 1)
        if (!own) return page
        const side = own.turn === 90 || own.turn === 270
        const turn = (((page.turn ?? 0) + (own.turn ?? 0)) % 360) as 0 | NonNullable<BookPage['turn']>
        return { w: side ? page.h : page.w, h: side ? page.w : page.h, lines: own.lines, ...(turn === 0 ? {} : { turn }) }
      })
      return { pages: next, book: { ...book, tall: tallOf(next), blank: blankOf(next), scan: { all: book.scan.all, todo: book.scan.todo.filter((no) => !seen.has(no)), by } } }
    })
  }
  /** 认完了，或者先停下了：照现在有的字重新找目录、剪题。一个字都没认出来就说一声，整份认过的不留着。 */
  async settle(id: string): Promise<'faint' | undefined> {
    let faint = false
    let empty = false
    await this.#change(id, async ({ book, pages }) => {
      const { scan } = book
      if (!scan || scan.todo.length === scan.all.length) return undefined
      faint = book.blank.length >= pages.length * SCANNED && scan.all.every((no) => scan.todo.includes(no) || book.blank.includes(no))
      empty = faint && scan.todo.length === 0
      if (empty) return undefined
      if (faint) return { pages, book: { ...book, scan: { all: scan.all, todo: scan.all } } }
      const extra = await readFile(join(this.dir, id, 'marks.json'), 'utf8').then((text) => JSON.parse(text) as Extra, (): Extra => ({ marks: [], labels: null }))
      return { pages, book: titled({ ...book, ...knownOf(pages, extra, book.kind, book.name) }) }
    })
    if (empty) await this.remove(id)
    return faint ? 'faint' : undefined
  }

  /** 存着的几份，最近放的在前面。 */
  async list(): Promise<Book[]> {
    const ids = (await readdir(this.dir).catch(() => [])).filter((name) => BOOK_ID.test(name))
    const all = await Promise.all(ids.map(async (id) => { try { return JSON.parse(await readFile(join(this.dir, id, 'book.json'), 'utf8')) as Book } catch { return undefined } }))
    return all.filter((book) => book !== undefined).sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  }

  /** 原文的 PDF 放在哪。 */
  fileOf(id: string): string { return join(this.dir, id, 'file.pdf') }
  async get(id: string): Promise<Book | undefined> { return (await this.#pages(id))?.book }
  async page(id: string, no: number): Promise<BookPage | undefined> { return (await this.#pages(id))?.pages[no - 1] }
  /** 这一份里的题。`extra`：导师指出来的、程序没认出来的几题从哪张哪行开始。 */
  async exam(id: string, extra: readonly (readonly [page: number, line: number])[] = []): Promise<FoundExam | undefined> {
    const own = await this.#pages(id)
    return own && splitExam(own.pages, own.book.name, extra)
  }

  /** 学习者说了这一份是论文：看着像不像都照论文拆开，图、表、公式各在哪，有哪几节。 */
  async article(id: string): Promise<{ readonly found: FoundArticle; readonly chapters: Chapter[] } | undefined> {
    const own = await this.#pages(id)
    if (!own) return undefined
    const { pages, book: { article, chapters, shift } } = own
    return { found: article?.likely ? article : dissect(pages, true), chapters: sectioned(pages, chapters, shift) }
  }

  #pages(id: string): Promise<Own | undefined> {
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
        const { w, h } = own.pages[todo[0]! - 1]!
        const long = own.book.article?.likely ? SHARP : LONG
        const dpi = Math.round(Math.min(300, Math.max(60, (long / Math.max(w, h)) * 72)))
        const file = await readFile(this.fileOf(id))
        // 扫描的页自己拿图。别的请 DSH 画，只给它抽出来的这几页：它不收 50 MB 以上的，书厚了也画得慢
        const { pngs, rough, rest, pdf } = await this.pictures(file, todo, long) ?? { pngs: new Map<number, Uint8Array>(), rough: new Map<number, Uint8Array>(), rest: todo, pdf: undefined }
        const asked = rest.length === 0 ? undefined : pdf ? this.office.draw(async () => pdf, `${id}-${rest.join('-')}`, rest.map((_, i) => i + 1), dpi) : this.office.draw(async () => file, id, rest, dpi)
        const drawn = [...await asked?.catch(() => undefined) ?? []].map(([at, png]) => [pdf ? rest[at - 1]! : at, png] as const)
        await Promise.all([...new Map([...rough, ...pngs, ...drawn])].map(async ([no, png]) => {
          const { turn } = own.pages[no - 1] ?? {}
          await this.#put(join(folder, `p${no}.png`), (turn && turnedPng(png, turn)) || png)
        }))
      })().catch(() => undefined).finally(() => { for (const no of missing) this.#drawing.delete(`${id}:${no}`) })
      for (const no of missing) this.#drawing.set(`${id}:${no}`, work)
      waits.push(work)
    }
    await Promise.all(waits)
  }

  /** 先写在旁边，写完再换过去。 */
  async #put(file: string, data: Uint8Array | string): Promise<void> {
    const draft = `${file}.${process.pid}.new`
    await writeFile(draft, data)
    await move(draft, file)
  }
  /** 从本机删掉我们存的这一份。学习者自己的原文件不动。 */
  async remove(id: string): Promise<void> {
    if (!BOOK_ID.test(id)) return
    this.#open.delete(id)
    // 正好有一页在往里写，就再删一次
    await rm(join(this.dir, id), { recursive: true, force: true, maxRetries: 3 })
    // 删的时候正好有人来翻，又记在手边了
    this.#open.delete(id)
  }
}
