/** 开一个线程去读 PDF、拿出扫描页上的图（`reader.ts`）。太久、占太多内存就停掉。 */
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'

import type { Mark } from '../../model/book/outline.js'
import type { BookPage } from '../../model/book/types.js'

/** `draw`：不读字，把这几页变成图，长的那边 `long` 个点。 */
export interface ReadTask { readonly data: Uint8Array; readonly cmaps: string; readonly wasm: string; readonly draw?: { readonly pages: readonly number[]; readonly long: number } }
/**
 * `pngs`：拿得全的几页。拿不全的是 `rest`，`pdf` 是只抽出这几页的一份，好交给别的程序画；
 * 那边也画不了的话，扫描的页先用 `rough`：少了后来加上去的字和线，底下那张图是全的。
 */
export interface Drawn { readonly pngs: ReadonlyMap<number, Uint8Array>; readonly rough: ReadonlyMap<number, Uint8Array>; readonly rest: readonly number[]; readonly pdf?: Uint8Array | undefined }
export type BookTrouble =
  /** 打开要密码。 */
  | 'locked'
  | 'broken' | 'too-long'
  /** 太大，读太久或者占太多内存，没读完。 */
  | 'heavy'
  /** 不是文件的错，是这边没读成。 */
  | 'unread'
export type ReadReply = { readonly pages: BookPage[]; readonly marks: Mark[]; readonly labels: string[] | null; readonly trouble?: undefined } | { readonly trouble: BookTrouble }

/** 编译以后这个文件在 `lib/host/book/`，读书的线程、字表和解图用的在 `lib/`。 */
const READER = new URL('../../book-reader.js', import.meta.url)
const CMAPS = new URL('../../cmaps/', import.meta.url)
const TIMEOUT_MS = 180_000
const DRAW_MS = 60_000
const MEMORY_MB = 1024

/** 文件夹的路径，写成 pdf.js 认的样子：它只收用 `/` 结尾的，Windows 给的是 `\`，不换的话每一份都打不开。 */
export function folderFor(url: URL, windows = process.platform === 'win32'): string {
  const path = fileURLToPath(url, { windows })
  return windows ? path.replaceAll('\\', '/') : path
}

function run<T>(reader: URL, task: Omit<ReadTask, 'data' | 'wasm'>, bytes: Uint8Array, most: number, instead: (trouble: BookTrouble) => T): Promise<T> {
  return new Promise((resolve) => {
    const data = new Uint8Array(bytes)
    const worker = new Worker(reader, { workerData: { ...task, data, wasm: folderFor(new URL('./wasm/', reader)) } satisfies ReadTask, transferList: [data.buffer], resourceLimits: { maxOldGenerationSizeMb: MEMORY_MB }, stdout: true, stderr: true })
    const done = (reply: T): void => { clearTimeout(timer); resolve(reply); void worker.terminate() }
    const timer = setTimeout(() => done(instead('heavy')), most)
    worker.once('message', done)
    worker.once('error', (error: NodeJS.ErrnoException) => done(instead(error.code === 'ERR_WORKER_OUT_OF_MEMORY' ? 'heavy' : 'unread')))
    worker.once('exit', () => done(instead('unread')))
  })
}
export const readPdf = (bytes: Uint8Array, reader: URL = READER, cmaps: URL = CMAPS): Promise<ReadReply> => run<ReadReply>(reader, { cmaps: folderFor(cmaps) }, bytes, TIMEOUT_MS, (trouble) => ({ trouble }))
/** 扫描页上的图。整份都打不开就是 undefined。 */
export const drawPdf = (bytes: Uint8Array, pages: readonly number[], long: number, reader: URL = READER, cmaps: URL = CMAPS): Promise<Drawn | undefined> => run<Drawn | undefined>(reader, { cmaps: folderFor(cmaps), draw: { pages, long } }, bytes, DRAW_MS, () => undefined)
