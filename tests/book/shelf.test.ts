/** 书架：放进来、认格式、画页，和界面用的接口。Word、PPT 的转换和画图由假的 Office 顶着；真的那套在 `tools/e2e/book-walk.mjs` 里走。 */
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BOOK_PREFIX, createBookHandler } from '../../src/host/book/http.js'
import { noEyes } from '../../src/host/book/eyes.js'
import { move } from '../../src/host/book/move.js'
import { folderFor, readPdf } from '../../src/host/book/read.js'
import { Scans } from '../../src/host/book/scans.js'
import { noSeer } from '../../src/host/book/seer.js'
import { Books, MAX_BYTES, typeOf } from '../../src/host/book/shelf.js'
import type { Book } from '../../src/model/book/types.js'
import { fakeOffice, line, MARKS, PAGES, PDF, readsAs, sheet } from './shelf.js'

/** 装作硬盘满了：打开以后，写什么都写不进去。 */
const disk = vi.hoisted(() => ({ full: false }))
vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>()
  return { ...real, writeFile: async (...args: Parameters<typeof real.writeFile>) => { if (disk.full && !String(args[0]).endsWith('book.json')) throw Object.assign(new Error('no space left on device'), { code: 'ENOSPC' }); return real.writeFile(...args) } }
})

/** 每个测试自己的临时文件夹，用完只清它。 */
let own: string
let dir: string
beforeEach(async () => { own = await mkdtemp(join(tmpdir(), 'dtbook-')); dir = join(own, 'books') })
afterEach(() => rm(own, { recursive: true, force: true }))
const DOCX = Buffer.concat([Buffer.from('504b0304', 'hex'), Buffer.from('word')])

describe('放进来', () => {
  it('认文件开头，不信后缀；改了名字的别的东西收不进来', () => {
    expect([typeOf(PDF, '随便.txt'), typeOf(DOCX, 'a.docx'), typeOf(DOCX, 'a.PPTX'), typeOf(DOCX, 'a.zip'), typeOf(Buffer.from('hello'), 'a.pdf'), typeOf(DOCX, 'a.doc')]).toEqual(['pdf', 'docx', 'pptx', null, null, null])
  })

  it('读一次就存好：目录、页码、名字都在；同一个文件再放一次还是那一份，不再读', async () => {
    const read = vi.fn(readsAs())
    const books = new Books(fakeOffice().office, dir, read)
    const [one, two] = await Promise.all([books.add(PDF, ' 热学小课本.pdf '), books.add(PDF, '别的名字.pdf')])
    expect(one).toMatchObject({ name: '热学小课本.pdf', kind: 'pdf', pages: 14, shift: 2, blank: [] })
    expect(one.chapters).toHaveLength(MARKS.length)
    expect(two).toEqual(one)
    expect(read).toHaveBeenCalledTimes(1)
    // 重开以后还在，没有留下半本
    const again = new Books(fakeOffice().office, dir, read)
    expect(await again.list()).toEqual([one])
    expect((await again.page(one.id, 7))?.lines).toHaveLength(PAGES[6]!.lines.length)
    expect(await again.page(one.id, 99)).toBeUndefined()
    expect((await readdir(dir)).filter((name) => name.startsWith('.'))).toEqual([])
  })

  it('Word 和 PPT 先变成 PDF；没有工具、转不出来，都说清楚是哪一种', async () => {
    const fake = fakeOffice()
    const books = new Books(fake.office, dir, readsAs({ marks: [] }))
    expect(await books.add(DOCX, '笔记.docx')).toMatchObject({ kind: 'word' })
    expect(await books.add(Buffer.concat([DOCX, DOCX]), '课件.pptx')).toMatchObject({ kind: 'slides' })
    expect(fake.converted).toEqual(['docx', 'pptx'])
    fake.ready = false
    await expect(books.add(Buffer.concat([DOCX, PDF]), '新的.docx')).rejects.toMatchObject({ code: 'no-office' })
    const bad = new Books({ ...fakeOffice().office, toPdf: () => Promise.reject(new Error('x')) }, dir, readsAs())
    await expect(bad.add(Buffer.concat([DOCX, PDF]), '新的.docx')).rejects.toMatchObject({ code: 'not-converted' })
  })

  it('只有几页是图片的、整本扫描的都收，记下是哪几页；带密码的、太大的不收，也不留东西', async () => {
    const office = fakeOffice().office
    expect(await new Books(office, join(own, 'some'), readsAs({ pages: [sheet(), sheet(), sheet(line(0.1, '只有这一页有几个字能读'))] })).add(PDF, 'a.pdf')).toMatchObject({ blank: [1, 2], scan: { all: [1, 2], todo: [1, 2] } })
    expect(await new Books(office, join(own, 'scan'), readsAs({ pages: [sheet(), sheet()] })).add(PDF, 'a.pdf')).toMatchObject({ scan: { todo: [1, 2] } })
    await expect(new Books(office, dir, readsAs({ pages: [] })).add(PDF, 'a.pdf')).rejects.toMatchObject({ code: 'broken' })
    await expect(new Books(office, dir, async () => ({ trouble: 'locked' })).add(PDF, 'a.pdf')).rejects.toMatchObject({ code: 'locked' })
    await expect(new Books(office, dir, readsAs()).add(Buffer.from('hello'), 'a.pdf')).rejects.toMatchObject({ code: 'type' })
    await expect(new Books(office, dir, readsAs()).add(Buffer.concat([DOCX, Buffer.alloc(MAX_BYTES.office)]), 'a.docx')).rejects.toMatchObject({ code: 'too-big' })
    expect(existsSync(dir)).toBe(false)
  })

  it('硬盘满了：说清楚，不留下写了一半的；腾出地方以后照样放得进来', async () => {
    const books = new Books(fakeOffice().office, dir, readsAs())
    disk.full = true
    await expect(books.add(PDF, 'a.pdf').finally(() => { disk.full = false })).rejects.toMatchObject({ code: 'no-room' })
    expect(await readdir(dir)).toEqual([])
    expect((await books.add(PDF, 'a.pdf')).pages).toBe(14)
  })

  it('一页只画一次，几处一起要也不重复', async () => {
    const fake = fakeOffice()
    const books = new Books(fake.office, dir, readsAs())
    const { id } = await books.add(PDF, 'a.pdf')
    await Promise.all([books.picture(id, 7), books.picture(id, 7), books.draw(id, [7, 8, 99])])
    expect(fake.drawn.flat().sort()).toEqual([7, 8])
    await books.picture(id, 8)
    expect(fake.drawn.flat()).toHaveLength(2)
  })

  it('横着的页照长的那边画，和竖着的一样清楚', async () => {
    const dpis: number[] = []
    const { office } = fakeOffice()
    const wide = { ...sheet(line(0.1, '横着的卷子，一行很长')), w: 842, h: 595 }
    const books = new Books({ ...office, draw: (pdf, id, pages, dpi) => { dpis.push(dpi); return office.draw(pdf, id, pages, dpi) } }, dir, async (bytes) => ({ pages: [bytes.at(-1) === 49 ? wide : { ...wide, w: 595, h: 842 }], marks: [], labels: null }))
    for (const no of [1, 2]) await books.picture((await books.add(Buffer.from(`%PDF-${no}`), 'a.pdf')).id, 1)
    expect(dpis).toEqual([150, 150])
  })
})

describe('接口', () => {
  const setup = (used = false) => {
    const books = new Books(fakeOffice().office, dir, readsAs())
    const handler = createBookHandler({ books, scans: new Scans(books, noSeer, noEyes, () => true), used: () => used })
    return async (path: string, body?: Buffer | object) => {
      const bytes = body === undefined ? [] : [Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body))]
      const req = Object.assign(Readable.from(bytes), { method: body === undefined ? 'GET' : 'POST', url: `${BOOK_PREFIX}${path}`, headers: {} })
      const res = { statusCode: 200, text: '', headers: {} as Record<string, string>, setHeader(name: string, value: string) { this.headers[name] = value }, end(text: string) { this.text = text } }
      await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
      return { status: res.statusCode, cache: res.headers['cache-control'], body: JSON.parse(res.text) as { book: Book; books: (Book & { used: boolean })[]; error: { code: string }; src: string | null; kept: boolean } }
    }
  }

  it('放进来、列出来、翻一页；不要了，存着的那份就不再列出来', async () => {
    const call = setup()
    const { body: { book } } = await call(`/add?name=${encodeURIComponent('热学小课本.pdf')}`, PDF)
    expect(book.name).toBe('热学小课本.pdf')
    expect((await call('/list')).body.books).toMatchObject([{ id: book.id, used: false }])
    const page = await call(`/page?id=${book.id}&no=7`)
    expect(page.body.src).toMatch(/^data:image\/png;base64,/)
    expect(page.cache).toContain('immutable')
    expect((await call(`/page?id=${book.id}&no=70`)).status).toBe(404)
    expect((await call('/forget', { id: book.id })).body.kept).toBe(false)
    expect((await call('/list')).body.books).toEqual([])
  })

  it('有课在用的留着；收不进来的说是为什么；从电脑里拿文件只认这几种', async () => {
    const call = setup(true)
    const { body: { book } } = await call('/add?name=a.pdf', PDF)
    expect((await call('/forget', { id: book.id })).body.kept).toBe(true)
    expect((await call('/list')).body.books).toMatchObject([{ used: true }])
    expect(await call('/add?name=a.txt', Buffer.from('hello'))).toMatchObject({ status: 422, body: { error: { code: 'type' } } })
    const file = join(own, '讲义.pdf')
    await writeFile(file, PDF)
    expect((await call('/import', { path: file })).body.book.id).toBe(book.id)
    await writeFile(join(own, 'other.json'), '{}')
    expect(await call('/import', { path: join(own, 'other.json') })).toMatchObject({ status: 422, body: { error: { code: 'type' } } })
    expect((await call('/import', { path: '讲义.pdf' })).status).toBe(400)
    expect((await call('/import', { path: join(own, '没有.pdf') })).status).toBe(404)
  })
})

const READER = new URL('../../lib/book-reader.js', import.meta.url)
/** 要先编译过才有读书的线程。自动检查里一定编译过，没有就该报错，不能悄悄跳过。 */
describe.skipIf(!process.env.CI && !existsSync(fileURLToPath(READER)))('真的读一份 PDF', () => {
  /** 手写一份三页的 PDF，带书签。 */
  const tiny = (): Buffer => {
    const words = ['Chapter 1 Heat', 'Chapter 2 Cooling', 'It cools fast at first.']
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R /Outlines 9 0 R >>', '<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>',
      ...[6, 7, 8].map((at) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 700] /Contents ${at} 0 R /Resources << /Font << /F1 12 0 R >> >> >>`),
      ...words.map((text) => { const body = `BT /F1 20 Tf 50 600 Td (${text}) Tj ET`; return `<< /Length ${body.length} >>\nstream\n${body}\nendstream` }),
      '<< /Type /Outlines /First 10 0 R /Last 11 0 R /Count 2 >>', '<< /Title (Chapter 1 Heat) /Parent 9 0 R /Next 11 0 R /Dest [3 0 R /Fit] >>', '<< /Title (Chapter 2 Cooling) /Parent 9 0 R /Prev 10 0 R /Dest [4 0 R /Fit] >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ]
    let out = '%PDF-1.4\n'
    const at = objects.map((text, i) => { const from = out.length; out += `${i + 1} 0 obj\n${text}\nendobj\n`; return from })
    const xref = out.length
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((from) => `${String(from).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
    return Buffer.from(out, 'latin1')
  }
  const read = (bytes: Uint8Array) => readPdf(bytes, READER, new URL('../../lib/cmaps/', import.meta.url))

  it('字、位置和书签都对；坏文件只说打不开，不会拖垮别的', async () => {
    const books = new Books(fakeOffice().office, dir, read)
    const book = await books.add(tiny(), 'heat.pdf')
    expect(book).toMatchObject({ pages: 3, blank: [], chapters: [{ title: 'Chapter 1 Heat', from: 1, to: 1 }, { title: 'Chapter 2 Cooling', from: 2, to: 3 }] })
    const page = await books.page(book.id, 3)
    expect(page?.lines[0]?.runs[0]?.[2]).toBe('It cools fast at first.')
    expect(page!.lines[0]!.runs[0]![0]).toBeCloseTo(0.1, 2)
    await expect(books.add(Buffer.from('%PDF-1.7 不是真的'), 'bad.pdf')).rejects.toMatchObject({ code: 'broken' })
  }, 30_000)

  it('我们自己没弄对的，不说是文件坏了', async () => {
    // 字表的路径少了结尾的 `/`，pdf.js 不肯收：以前 Windows 上每一份都卡在这里
    expect(await readPdf(tiny(), READER, new URL('../../lib/cmaps', import.meta.url))).toEqual({ trouble: 'unread' })
    expect(await readPdf(tiny(), new URL('../../lib/no-such-reader.js', import.meta.url))).toEqual({ trouble: 'unread' })
  }, 30_000)
})

describe('Windows', () => {
  it('字表的文件夹写成 pdf.js 认的样子；别的系统原样不动', () => {
    expect(folderFor(new URL('file:///C:/Users/%E5%B0%8F%E6%98%8E/lib/cmaps/'), true)).toBe('C:/Users/小明/lib/cmaps/')
    expect(folderFor(new URL('file:///Users/me/a%5Cb/cmaps/'), false)).toBe('/Users/me/a\\b/cmaps/')
  })

  it('刚写好的文件被占住一会儿，等一等就换过去了；别的错马上报，一直占着也报', async () => {
    const fails = (code: string, times: number) => { let tried = 0; return Object.assign(async () => { tried += 1; if (tried <= times) throw Object.assign(new Error(code), { code }) }, { tried: () => tried }) }
    const held = fails('EPERM', 2)
    await move('a', 'b', [1, 1, 1], held)
    expect(held.tried()).toBe(3)
    const gone = fails('ENOENT', 9)
    await expect(move('a', 'b', [1, 1, 1], gone)).rejects.toMatchObject({ code: 'ENOENT' })
    expect(gone.tried()).toBe(1)
    await expect(move('a', 'b', [1, 1], fails('EBUSY', 9))).rejects.toMatchObject({ code: 'EBUSY' })
  })
})
