/** 界面放资料、看书页用的接口。 */
import { readFile, stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { basename, isAbsolute } from 'node:path'
import { z } from 'zod'

import { BOOK_ID } from '../../model/book/types.js'
import type { WebServerLike } from '../http.js'
import { guarded } from '../trust-fence.js'
import { BookError, MAX_BYTES, MOST_PHOTOS } from './shelf.js'
import type { Books } from './shelf.js'
import type { Book } from '../../model/book/types.js'

export const BOOK_PREFIX = '/diagnostic-tutor/book'
const Forget = z.object({ id: z.string().regex(BOOK_ID) })
const Import = z.object({ path: z.string().min(1).max(1000) })

async function bytesOf(req: IncomingMessage, most: number): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > most) throw new BookError('too-big')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

/** `used`：有没有哪门课还带着这一份。带着的不删。 */
export function createBookHandler(books: Books, used: (id: string) => boolean): ReturnType<typeof guarded> {
  const json = (res: ServerResponse, status: number, body: unknown, cache = 'no-store'): void => { res.statusCode = status; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', cache); res.end(JSON.stringify(body)) }
  const fail = (res: ServerResponse, status: number, code: string): void => json(res, status, { ok: false, error: { code } })
  const plain = async <T>(req: IncomingMessage, schema: z.ZodType<T>): Promise<T | undefined> => { try { return schema.safeParse(JSON.parse((await bytesOf(req, 8192)).toString('utf8'))).data } catch { return undefined } }
  /** 收下以后先把封面画好，学习者马上就看得到。 */
  const added = async (res: ServerResponse, work: Promise<Book>): Promise<void> => {
    const book = await work
    void books.draw(book.id, [1])
    // 有扫描的页就开始认，界面接着用 /one 来问认到哪了
    void books.look(book.id)
    json(res, 200, { ok: true, book })
  }
  return guarded(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const route = `${req.method ?? 'GET'} ${url.pathname.replace(BOOK_PREFIX, '')}`
    const id = url.searchParams.get('id') ?? ''
    try {
      switch (route) {
        case 'POST /add': return await added(res, books.add(await bytesOf(req, MAX_BYTES.pdf), url.searchParams.get('name') ?? ''))
        // 几张照片接在一起送来，`sizes` 写着每张多大
        case 'POST /photos': {
          const sizes = (url.searchParams.get('sizes') ?? '').split(',').map(Number)
          const all = await bytesOf(req, MAX_BYTES.pdf)
          if (sizes.length > MOST_PHOTOS || !sizes.every((size) => Number.isInteger(size) && size > 0) || sizes.reduce((sum, size) => sum + size, 0) !== all.length) return fail(res, 400, 'invalid-input')
          let at = 0
          return await added(res, books.addPhotos(sizes.map((size) => all.subarray(at, at += size)), url.searchParams.get('name') ?? ''))
        }
        // 学习者在 DSH 里正看着这个文件，点了「学这份」
        case 'POST /import': {
          const path = (await plain(req, Import))?.path
          if (path === undefined || !isAbsolute(path)) return fail(res, 400, 'invalid-input')
          const info = await stat(path).catch(() => undefined)
          if (!info?.isFile()) return fail(res, 404, 'not-found')
          if (info.size > MAX_BYTES.pdf) throw new BookError('too-big')
          if (!/\.(pdf|docx?|pptx?)$/i.test(path)) throw new BookError('type')
          return await added(res, books.add(await readFile(path), basename(path)))
        }
        // 以前放过的，换一章接着学时不用再放一次
        case 'GET /list': return json(res, 200, { ok: true, books: (await books.list()).filter(({ scan }) => !scan?.todo.length).slice(0, 12).map((book) => ({ ...book, used: used(book.id) })) })
        case 'GET /one': { const book = await books.look(id); return book ? json(res, 200, { ok: true, book }) : fail(res, 404, 'not-found') }
        case 'GET /page': {
          const no = Number(url.searchParams.get('no'))
          const page = await books.page(id, no)
          if (!page) return fail(res, 404, 'not-found')
          const png = await books.picture(id, no)
          // 编号由内容定，这一页不会变；图没画出来的下次再试
          return json(res, 200, { ok: true, page, src: png ? `data:image/png;base64,${png.toString('base64')}` : null }, png ? 'private, max-age=31536000, immutable' : 'no-store')
        }
        case 'POST /forget': {
          const wanted = await plain(req, Forget)
          if (!wanted) return fail(res, 400, 'invalid-input')
          const kept = used(wanted.id)
          if (!kept) await books.remove(wanted.id)
          return json(res, 200, { ok: true, kept })
        }
        default: return fail(res, 404, 'not-found')
      }
    } catch (error) { fail(res, error instanceof BookError ? 422 : 500, error instanceof BookError ? error.code : 'failed') }
  })
}
export const registerBookHttp = (server: WebServerLike, books: Books, used: (id: string) => boolean): (() => void) =>
  server.register({ kind: 'prefix', path: BOOK_PREFIX, auth: 'required', handler: createBookHandler(books, used) })
