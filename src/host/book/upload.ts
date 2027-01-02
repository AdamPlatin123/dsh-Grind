/** 文件先放到书架旁的临时目录。只保留前 1 KiB 认格式，编号仍取原文件 SHA-256 的前 10 位。 */
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, open, rm, statfs, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BookTrouble } from './read.js'
import { bareName, isEpub, isText, officeOf } from '../../model/book/formats.js'
import type { OfficeKind } from '../../model/book/formats.js'

/** 后缀还要用来选解析器，只截短文件名。 */
export function cleanedName(name: string): string {
  const text = name.replace(/[\p{Cc}]/gu, '').trim()
  if (text.length <= 200) return text
  const suffix = text.slice(bareName(text).length)
  return text.slice(0, 200 - suffix.length) + suffix
}

export type AddTrouble = BookTrouble | 'type' | 'too-big' | 'office-size' | 'bad-photo' | 'no-office' | 'not-converted' | 'no-room' | 'incomplete' | 'empty'
export class BookError extends Error { constructor(readonly code: AddTrouble) { super(code) } }
export const MAX_BYTES = { pdf: 5 * 1024 ** 3, office: 50 * 1024 ** 2, text: 20 * 1024 ** 2, photos: 120 * 1024 ** 2 } as const

/** 0.4 的聊天导入服务有公开的 limits()。旧宿主或服务不可用时用同一默认值。 */
export function hostUploadBytes(ctx: { get: (name: string) => unknown }): number {
  try {
    const api = ctx.get('deepseekChatImport') as { limits(signal: AbortSignal): { maxUploadBytes: number } } | undefined
    const cap = api?.limits(new AbortController().signal).maxUploadBytes
    if (cap && Number.isSafeInteger(cap) && cap > 0) return cap
  } catch { /* 服务未挂载或当前身份读不到配置 */ }
  return MAX_BYTES.pdf
}

export type FileType = 'pdf' | 'text' | OfficeKind
export function typeOf(bytes: Uint8Array, name: string): FileType | null {
  const office = officeOf(name)
  const head = Buffer.from(bytes.subarray(0, 4)).toString('hex')
  if (isEpub(name)) return head === '504b0304' ? 'text' : null
  if (head === '504b0304' || head === 'd0cf11e0') return office && head === (office === 'doc' || office === 'ppt' ? 'd0cf11e0' : '504b0304') ? office : null
  const start = Buffer.from(bytes.subarray(0, 1024))
  // 讲 PDF 格式的笔记里也会写着「%PDF-」，写在最前面的才是 PDF
  if (isText(name) && !start.subarray(0, 5).equals(Buffer.from('%PDF-'))) return /^(fffe|feff)/.test(head) || !start.includes(0) ? 'text' : null
  return start.includes('%PDF-') ? 'pdf' : null
}

export function diskError(error: unknown): unknown {
  return ['ENOSPC', 'EDQUOT'].includes((error as NodeJS.ErrnoException)?.code ?? '') ? new BookError('no-room') : error
}
type Space = (dir: string) => Promise<{ bavail: number; bsize: number }>
export async function checkRoom(dir: string, size: number, space: Space = statfs): Promise<void> {
  await mkdir(dir, { recursive: true })
  const { bavail, bsize } = await space(dir)
  if (bavail * bsize < size) throw new BookError('no-room')
}

export async function preflight(dir: string, expected: number | undefined, cap: number, name: string): Promise<void> {
  if (expected !== undefined) {
    if (!Number.isSafeInteger(expected) || expected < 0) throw new BookError('incomplete')
    if (expected > MAX_BYTES.office && officeOf(name)) throw new BookError('office-size')
    if (expected > MAX_BYTES.text && isText(name)) throw new BookError('heavy')
    if (expected > cap) throw new BookError('too-big')
  }
  await checkRoom(dir, expected ?? 1)
}

// Office 和照片生成的 PDF 也交路径给读书的进程。书架编号仍取转换前的原文件。
export async function keepConverted<T>(dir: string, data: Uint8Array, keep: (file: string) => Promise<T>): Promise<T> {
  let folder: string | undefined
  try {
    await checkRoom(dir, data.length)
    folder = await mkdtemp(join(dir, '.converted-'))
    const file = join(folder, 'file.pdf')
    await writeFile(file, data, { mode: 0o600 })
    return await keep(file)
  } catch (error) { throw diskError(error) } finally {
    if (folder) await rm(folder, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined)
  }
}

export interface Staged { file: string; id: string; type: FileType }
export async function stage<T>(dir: string, input: AsyncIterable<Uint8Array>, name: string, expected: number | undefined, cap: number, keep: (file: Staged) => Promise<T>): Promise<T> {
  let folder: string | undefined
  try {
    await preflight(dir, expected, cap, name)
    folder = await mkdtemp(join(dir, '.incoming-'))
    const file = join(folder, 'upload')
    const hash = createHash('sha256')
    const head = Buffer.alloc(1024)
    let size = 0
    const out = await open(file, 'wx', 0o600)
    try {
      for await (const chunk of input) {
        if (size < head.length) head.set(chunk.subarray(0, head.length - size), size)
        size += chunk.length
        if (size > cap) throw new BookError('too-big')
        // 浏览器和本机文件都有总长度。分块传输未给长度时，每次写前再查这一块。
        if (expected === undefined) await checkRoom(dir, chunk.length)
        else if (size > expected) throw new BookError('incomplete')
        if (size > MAX_BYTES.text && typeOf(head, name) === 'text') throw new BookError('heavy')
        if (size > MAX_BYTES.office && typeOf(head, name) !== 'pdf') throw new BookError('office-size')
        if (size >= head.length && size - chunk.length < head.length && !typeOf(head, name)) throw new BookError('type')
        hash.update(chunk)
        await out.writeFile(chunk)
      }
    } finally { await out.close() }
    if (expected !== undefined && size !== expected) throw new BookError('incomplete')
    const type = typeOf(head.subarray(0, size), name)
    if (!type) throw new BookError('type')
    return await keep({ file, type, id: 'b' + hash.digest('hex').slice(0, 10) })
  } catch (error) { throw diskError(error) } finally {
    if (folder) await rm(folder, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined)
  }
}
