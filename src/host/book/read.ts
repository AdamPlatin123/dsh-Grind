/** 开一个线程去读 PDF（`reader.ts`）。读太久、占太多内存就停掉。 */
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'

import type { Mark } from '../../model/book/outline.js'
import type { BookPage } from '../../model/book/types.js'

export interface ReadTask { readonly data: Uint8Array; readonly cmaps: string }
export type BookTrouble =
  /** 打开要密码。 */
  | 'locked'
  | 'broken' | 'too-long'
export type ReadReply = { readonly pages: BookPage[]; readonly marks: Mark[]; readonly labels: string[] | null; readonly trouble?: undefined } | { readonly trouble: BookTrouble }

/** 编译以后这个文件在 `lib/host/book/`，读书的线程和字表在 `lib/`。 */
const READER = new URL('../../book-reader.js', import.meta.url)
const CMAPS = new URL('../../cmaps/', import.meta.url)
const TIMEOUT_MS = 180_000
const MEMORY_MB = 1024

export function readPdf(bytes: Uint8Array, reader: URL = READER, cmaps: URL = CMAPS): Promise<ReadReply> {
  return new Promise((resolve) => {
    const data = new Uint8Array(bytes)
    const worker = new Worker(reader, { workerData: { data, cmaps: fileURLToPath(cmaps) } satisfies ReadTask, transferList: [data.buffer], resourceLimits: { maxOldGenerationSizeMb: MEMORY_MB }, stdout: true, stderr: true })
    const done = (reply: ReadReply): void => { clearTimeout(timer); resolve(reply); void worker.terminate() }
    const timer = setTimeout(() => done({ trouble: 'broken' }), TIMEOUT_MS)
    worker.once('message', done)
    worker.once('error', () => done({ trouble: 'broken' }))
    worker.once('exit', () => done({ trouble: 'broken' }))
  })
}
