/** 扫描的、拍照的资料：照着图认字、一批一批存、半路停了接着认、认不出来怎么说。眼睛是假的；真的用 Mac 认，在 `tools/e2e/scan-walk.mjs` 里。 */
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Eyes } from '../../src/host/book/eyes.js'
import { BOOK_PREFIX, createBookHandler } from '../../src/host/book/http.js'
import { photoType, scannedLines } from '../../src/host/book/scan.js'
import { Books } from '../../src/host/book/shelf.js'
import { lineText } from '../../src/model/book/types.js'
import type { Book, BookPage, PageLine } from '../../src/model/book/types.js'
import { P2022, P2023 } from './papers.js'
import { fakeOffice, readsAs, sheet } from './shelf.js'

const JPG = Buffer.from('ffd8ffe000104a464946', 'hex')
const seen = (x: number, y: number, w: number, text: string): PageLine => ({ y, h: 0.02, runs: [[x, w, text]] })
/** 看得见 `pages` 上的字的眼睛。`asked` 记下每次要它认哪几页。 */
function eyesFor(pages: readonly BookPage[], ready = true): Eyes & { asked: number[][] } {
  const asked: number[][] = []
  return { asked, ready: () => ready, read: async (_, wanted) => { asked.push([...wanted]); return new Map(wanted.map((no) => [no, (pages[no - 1] ?? sheet()).lines])) }, photos: async () => {} }
}
const blankPages = (count: number): BookPage[] => Array.from({ length: count }, () => sheet())

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'dtutor-scan-')) })
afterEach(async () => { vi.useRealTimers(); await rm(dir, { recursive: true, force: true }) })
const shelf = (eyes: Eyes, count: number): Books => new Books(fakeOffice().office, dir, readsAs({ pages: blankPages(count), marks: [] }), eyes)
const PDF = Buffer.from('%PDF-1.7 扫描')
/** 像界面那样，隔一会儿问一次，问到认完为止。 */
async function untilRead(books: Books, id: string): Promise<Book | undefined> {
  for (let i = 0; i < 200; i += 1) { const book = await books.look(id); if (!book?.scan?.todo.length) return book; await new Promise((resolve) => { setTimeout(resolve, 5) }) }
  throw new Error('一直没认完')
}

describe('认出来的字怎么排', () => {
  it('两栏的先读完左边再读右边；一行里从左到右；「°C」换成书上的写法', () => {
    const left = Array.from({ length: 6 }, (_, i) => seen(0.05, 0.1 + i * 0.1, 0.35, `${i + 1}．左边第 ${i + 1} 题说的是什么？`))
    const right = Array.from({ length: 6 }, (_, i) => seen(0.55, 0.1 + i * 0.1, 0.35, `${i + 7}．右边第 ${i + 7} 题说的是什么？`))
    const mixed = left.flatMap((one, i) => [right[i]!, one])
    expect(scannedLines(mixed).map((line) => Number.parseInt(lineText(line), 10))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(scannedLines([seen(0.5, 0.1, 0.1, 'B. 变多'), seen(0.1, 0.101, 0.1, 'A. 90° C'), seen(0.1, 0.05, 0.3, '  '), seen(0.1, 0.2, 0, '没有宽')]).map(lineText)).toEqual(['A. 90℃', 'B. 变多'])
  })

  it('照片看开头几个字节认格式，不看名字', () => {
    expect(photoType(JPG)).toBe('jpg')
    expect(photoType(Buffer.from('89504e470d0a1a0a', 'hex'))).toBe('png')
    expect(photoType(Buffer.from('\0\0\0\x18ftypheic\0\0\0\0', 'latin1'))).toBe('heic')
    expect(photoType(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'))).toBe('webp')
    expect(photoType(Buffer.from('%PDF-1.7'))).toBeNull()
  })
})

describe('扫描的 PDF', () => {
  it('先收下，边认边存；认完了题也剪好了', async () => {
    const eyes = eyesFor(P2022)
    const books = shelf(eyes, 2)
    const first = await books.add(PDF, '热学 2022 期末.pdf')
    expect(first).toMatchObject({ scan: { all: [1, 2], todo: [1, 2] }, blank: [1, 2] })
    const book = await untilRead(books, first.id)
    expect(book).toMatchObject({ scan: { all: [1, 2], todo: [] }, blank: [] })
    expect(book!.exam!.papers[0]!.questions.map(({ no }) => no)).toEqual(['1', '2', '3', '4', '5'])
    // 重开以后还在，不用再认
    const again = shelf(eyes, 2)
    expect((await again.look(first.id))!.exam!.papers[0]!.questions).toHaveLength(5)
    expect(lineText((await again.page(first.id, 1))!.lines[3]!)).toContain('一杯咖啡')
    expect(eyes.asked).toEqual([[1, 2]])
  })

  it('厚的一批一批认；没人来问就停下，下回从停的地方接着认', async () => {
    const eyes = eyesFor(Array.from({ length: 20 }, () => P2023[0]!))
    const now = vi.spyOn(Date, 'now')
    const books = shelf(eyes, 20)
    const { id } = await books.add(PDF, '厚.pdf')
    await books.look(id)
    now.mockReturnValue(9e15) // 学习者走开了很久
    await vi.waitFor(async () => { const { scan } = JSON.parse(JSON.stringify(await books.get(id))) as Book; expect(scan!.todo.length).toBeLessThan(20) })
    await new Promise((resolve) => { setTimeout(resolve, 30) })
    const stopped = eyes.asked.length
    expect(stopped).toBeLessThan(4)
    now.mockRestore()
    const book = await untilRead(shelf(eyes, 20), id)
    expect(book!.scan!.todo).toEqual([])
    expect(eyes.asked.flat()).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
  })

  it('课本里夹着几页图：那几页也认，别的不动', async () => {
    const pages = [P2023[0]!, sheet(), P2023[0]!]
    const eyes = eyesFor([sheet(), P2022[1]!, sheet()])
    const books = new Books(fakeOffice().office, dir, readsAs({ pages, marks: [] }), eyes)
    const { id } = await books.add(PDF, '混着的.pdf')
    expect((await untilRead(books, id))!.blank).toEqual([])
    expect(eyes.asked).toEqual([[2]])
    expect(lineText((await books.page(id, 2))!.lines[0]!)).toContain('简答题')
  })

  it('一个字都没认出来：不留着；这台电脑不会认：当场说是扫描的', async () => {
    const books = shelf(eyesFor([]), 2)
    const { id } = await books.add(PDF, '糊的.pdf')
    expect(await untilRead(books, id)).toBeUndefined()
    expect(await readdir(dir)).toEqual([])
    await expect(shelf(eyesFor([], false), 2).add(PDF, '扫描.pdf')).rejects.toMatchObject({ code: 'scanned' })
  })

  it('认到一半被删掉：不写回去', async () => {
    let go!: () => void
    const held = new Promise<void>((resolve) => { go = resolve })
    const eyes = eyesFor(P2022)
    const books = shelf({ ...eyes, read: async (pdf, pages) => { await held; return eyes.read(pdf, pages) } }, 2)
    const { id } = await books.add(PDF, '删掉.pdf')
    await books.look(id)
    await books.remove(id)
    go()
    await new Promise((resolve) => { setTimeout(resolve, 30) })
    expect(await readdir(dir)).toEqual([])
  })
})

describe('照片', () => {
  const photos = [JPG, Buffer.concat([JPG, Buffer.from('2')])]
  const snapping = (pages: readonly BookPage[]): Eyes & { files: string[] } => {
    const files: string[] = []
    return { ...eyesFor(pages), files, photos: async (list, pdf) => { files.push(...list); await (await import('node:fs/promises')).writeFile(pdf, PDF) } }
  }

  it('几张算一份，按顺序一张一页；认完用卷子上印的标题当名字；临时文件不留', async () => {
    const eyes = snapping(P2022)
    const books = shelf(eyes, 2)
    const first = await books.addPhotos(photos, '照片（2 张）')
    expect(first).toMatchObject({ kind: 'photos', name: '照片（2 张）', pages: 2 })
    expect(eyes.files.map((file) => file.split('/').at(-1))).toEqual(['1.jpg', '2.jpg'])
    expect((await untilRead(books, first.id))!.name).toBe('2022年《热学》期末考试试卷')
    expect(await readdir(dir)).toEqual([first.id])
    expect((await books.addPhotos(photos, '再放一次')).id).toBe(first.id)
    expect((await books.addPhotos([...photos].reverse(), '换个顺序')).id).not.toBe(first.id)
  })

  it('不是照片、有一张打不开、这台电脑不会认，各说各的', async () => {
    await expect(shelf(snapping([]), 2).addPhotos([Buffer.from('hello')], 'a')).rejects.toMatchObject({ code: 'type' })
    await expect(shelf({ ...snapping([]), photos: async () => { throw new Error('坏的') } }, 2).addPhotos(photos, 'a')).rejects.toMatchObject({ code: 'bad-photo' })
    await expect(shelf(eyesFor([], false), 2).addPhotos(photos, 'a')).rejects.toMatchObject({ code: 'no-eyes' })
    expect(await readdir(dir)).toEqual([])
  })

  it('接口：大小对不上的不收；认着的时候 /one 说还剩几页，没认完的不列进「以前放过的」', async () => {
    const books = shelf({ ...snapping(P2022), read: () => new Promise(() => {}) }, 2)
    const handler = createBookHandler(books, () => false)
    const call = async (path: string, body?: Buffer) => {
      const req = Object.assign(Readable.from(body ? [body] : []), { method: body ? 'POST' : 'GET', url: `${BOOK_PREFIX}${path}`, headers: {} })
      const res = { statusCode: 200, text: '', setHeader() {}, end(text: string) { this.text = text } }
      await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
      return { status: res.statusCode, body: JSON.parse(res.text) as { book: Book; books: Book[] } }
    }
    const all = Buffer.concat(photos)
    expect((await call('/photos?name=a&sizes=3,4', all)).status).toBe(400)
    expect((await call('/photos?name=a&sizes=x', all)).status).toBe(400)
    const { body: { book } } = await call(`/photos?name=a&sizes=${photos.map(({ length }) => length).join()}`, all)
    expect((await call(`/one?id=${book.id}`)).body.book.scan).toEqual({ all: [1, 2], todo: [1, 2] })
    expect((await call('/list')).body.books).toEqual([])
    await books.draw(book.id, [1]) // 封面还在画，画完再收拾
  })
})
