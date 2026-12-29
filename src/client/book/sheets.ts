/** 书的一页：图和字都存在本机，照编号去要，要过一次就留着。存成文件的课里没有书。 */
import { useEffect, useSyncExternalStore } from 'react'

import type { BookPage } from '../../model/book/types.js'
import { request } from '../request.js'

/** `src` 是 null：这一页没画成图，就照字的位置把字摆出来。 */
export interface Sheet { readonly page: BookPage; readonly src: string | null }
/** 读到的页；null 是翻不出来。 */
const known = new Map<string, Sheet | null>()
const asking = new Set<string>()
let away = false
let spread = false
const listeners = new Set<() => void>()
const tell = (): void => { for (const listener of [...listeners]) listener() }
const subscribe = (listener: () => void): (() => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
/** 一页图要几百 KB，翻过太多页就把最早的放掉。正摆在屏幕上的不动。 */
const KEEP = 24
const shown = new Map<string, number>()

/** 存成文件的课：书没有跟着来，不去要。 */
export const leaveBooks = (): void => { away = true }
export const booksAway = (): boolean => away
/** 存下来的笔记：书页整页摊开，不开小窗。打印出来的窗口没法滑。 */
export const spreadBooks = (): void => { spread = true }
export const booksSpread = (): boolean => spread
export function provideSheet(book: string, no: number, sheet: Sheet): void { known.set(`${book}:${no}`, sheet); tell() }

async function load(key: string, book: string, no: number, again = false): Promise<void> {
  if (away || (known.get(key) && !again) || asking.has(key)) return
  asking.add(key)
  try { known.set(key, await request<Sheet>(`/page?id=${book}&no=${no}`, { patience: 60_000 }, 'book')) } catch { if (!again) known.set(key, null) }
  asking.delete(key)
  for (const old of [...known.keys()].slice(0, -KEEP)) if (!shown.get(old)) known.delete(old)
  tell()
}
/** 扫描的页认好字了，横着的也转正了：手边留着的是旧的，重新要。新的到了再换，不闪。 */
export function refreshSheets(book: string): void {
  for (const key of [...known.keys()]) if (key.startsWith(`${book}:`)) { if (shown.get(key)) void load(key, book, Number(key.split(':')[1]), true); else known.delete(key) }
}
export const sheetOf = (book: string, no: number): Sheet | null | undefined => known.get(`${book}:${no}`)
/** undefined 是还在翻，null 是翻不出来。 */
export function useSheet(book: string, no: number): Sheet | null | undefined {
  useEffect(() => {
    const key = `${book}:${no}`
    shown.set(key, (shown.get(key) ?? 0) + 1)
    void load(key, book, no)
    return () => { shown.set(key, (shown.get(key) ?? 1) - 1) }
  }, [book, no])
  return useSyncExternalStore(subscribe, () => (away ? null : sheetOf(book, no)), () => undefined)
}
export function resetSheetsForTests(): void { known.clear(); asking.clear(); away = false; spread = false }
