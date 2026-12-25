/**
 * 桌上放着的几份资料：正在读的、读好了等着勾章节的、没读成的。
 *
 * - 主页可能随宿主切换对话重新挂载，所以放在这里，不放在组件里。
 * - 读一本厚书、转一份 Word 都要几秒，所以给够时间，也不挡着学习者先写题目、先挑学法。
 */
import { useSyncExternalStore } from 'react'

import { allLeaves, onlyChapter, picksOf, toggled } from '../../model/book/pick.js'
import { countPages, MAX_BOOKS, shortName } from '../../model/book/types.js'
import type { Book, Span } from '../../model/book/types.js'
import { ApiError, post, request } from '../request.js'

export interface Paper {
  readonly key: number
  readonly name: string
  readonly book?: Book | undefined
  readonly trouble?: string | undefined
  /** 扫描的页正在照着图认字：一共几页，认了几页。 */
  readonly scan?: { readonly done: number; readonly of: number } | undefined
  /** 几张照片拼成的一份，原来的照片先留着，好再加几张。 */
  readonly photos?: readonly File[] | undefined
  /** 勾了目录里的哪几条。 */
  readonly chosen: readonly number[]
  /** 当往年卷子用，不当教材。程序先猜，学习者说了算。 */
  readonly exam: boolean
  /** 没有目录的，学第几张到第几张。 */
  readonly range: Readonly<Span>
}
export type KeptBook = Book & { readonly used: boolean }
interface Tray { readonly papers: readonly Paper[]; /** 以前放过的。null 是还没读到。 */ readonly kept: readonly KeptBook[] | null }

const PATIENCE = 200_000
/** 隔多久问一次认到哪了。 */
const ASK_EVERY = 500
/** 这么薄的，多半整份都要学，先替他全勾上。 */
const THIN = 30
/** 选了这么多页，一门课讲不细，提醒一句。 */
export const MUCH = 120

let tray: Tray = { papers: [], kept: null }
let last = 0
const listeners = new Set<() => void>()
const put = (next: Partial<Tray>): void => { tray = { ...tray, ...next }; for (const listener of [...listeners]) listener() }
export const traysNow = (): Tray => tray
export const useTray = (): Tray => useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }, traysNow, traysNow)
const change = (key: number, next: Partial<Paper>): void => put({ papers: tray.papers.map((paper) => (paper.key === key ? { ...paper, ...next } : paper)) })

/** 卷子整份都要，不算在「选了几页」里。 */
export const spansOf = ({ book, chosen, range, exam }: Paper): Span[] => (!book || exam ? [] : book.chapters.length > 0 ? picksOf(book, chosen) : [[range[0], range[1]]])
export const pagesIn = (paper: Paper): number => countPages(spansOf(paper))

export async function loadKept(): Promise<void> {
  try { put({ kept: (await request<{ books: KeptBook[] }>('/list', undefined, 'book')).books }) } catch { /* 读不到就不列 */ }
}

/** 读好了，摆上桌。同一份放了两次，只留一份。 */
function settle(key: number, book: Book): void {
  if (tray.papers.some((paper) => paper.key !== key && paper.book?.id === book.id)) return dropPaper(key)
  change(key, { book, scan: undefined, name: book.name, exam: book.exam?.likely === true, chosen: book.pages <= THIN ? allLeaves(book.chapters) : [], range: [1 + (book.shift ?? 0), Math.min(book.pages, THIN + (book.shift ?? 0))] })
}
/** 有扫描的页，要等宿主照着图认完。学习者不带这一份了，就不再问。 */
async function scanned(key: number, first: Book): Promise<Book | undefined> {
  let book = first
  while (book.scan && book.scan.todo.length > 0) {
    change(key, { scan: { done: book.scan.all.length - book.scan.todo.length, of: book.scan.all.length } })
    await new Promise((resolve) => { setTimeout(resolve, ASK_EVERY) })
    if (!paperOf(key)) return undefined
    try { book = (await request<{ book: Book }>(`/one?id=${first.id}`, undefined, 'book')).book } catch (error) { throw error instanceof ApiError && error.code === 'not-found' ? new ApiError('nothing readable', 'faint', []) : error }
  }
  return book
}
async function fetchInto(key: number, ask: () => Promise<{ readonly book: Book }>): Promise<boolean> {
  try {
    const book = await scanned(key, (await ask()).book)
    if (book) { settle(key, book); void loadKept() }
    return book !== undefined
  } catch (error) { change(key, { trouble: (error instanceof ApiError && error.code) || 'failed', scan: undefined }); return false }
}
async function read(name: string, ask: () => Promise<{ readonly book: Book }>, photos?: readonly File[]): Promise<boolean> {
  if (tray.papers.filter(({ trouble }) => trouble === undefined).length >= MAX_BOOKS) { put({ papers: [...tray.papers, { key: (last += 1), name, trouble: 'full', exam: false, chosen: [], range: [1, 1] }] }); return false }
  const key = (last += 1)
  put({ papers: [...tray.papers, { key, name, photos, exam: false, chosen: [], range: [1, 1] }] })
  return fetchInto(key, ask)
}
/** 一份一份地读，几本厚书一起来也不会把电脑拖住。 */
let queue: Promise<unknown> = Promise.resolve()
const send = (path: string, body: Blob): Promise<{ book: Book }> => {
  const turn = queue.then(() => request<{ book: Book }>(path, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body, patience: PATIENCE }, 'book'))
  queue = turn.catch(() => undefined)
  return turn
}
const isPhoto = ({ name, type }: File): boolean => /\.(jpe?g|png|heic|heif|webp)$/i.test(name) || type.startsWith('image/')
/** 照片按名字里的数排：手机拍的是接着编的。 */
const inOrder = (photos: readonly File[]): File[] => [...photos].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
const sendPhotos = (photos: readonly File[], name: string) => (): Promise<{ book: Book }> => send(`/photos?name=${encodeURIComponent(name)}&sizes=${photos.map(({ size }) => size).join()}`, new Blob([...photos]))
/** 一起放进来的几张照片算一份：一张卷子常常要拍好几张。`photoName`：几张照片的一份叫什么。 */
export function addFiles(files: readonly File[], photoName: (count: number) => string): void {
  for (const file of files) if (!isPhoto(file)) void read(file.name, () => send(`/add?name=${encodeURIComponent(file.name)}`, file))
  const photos = inOrder(files.filter(isPhoto))
  if (photos.length > 0) void read(photoName(photos.length), sendPhotos(photos, photoName(photos.length)), photos)
}
/** 还有几张没拍上，加进这一份，整份重新认。 */
export function morePhotos(key: number, files: readonly File[], photoName: (count: number) => string): void {
  const paper = paperOf(key)
  const photos = [...(paper?.photos ?? []), ...inOrder(files.filter(isPhoto))]
  if (!paper?.photos || photos.length === paper.photos.length) return
  // 原来那一份没用了，不留在电脑里
  if (paper.book) void post('/forget', { id: paper.book.id }, 'book').catch(() => undefined)
  change(key, { name: photoName(photos.length), photos, book: undefined, trouble: undefined, scan: undefined })
  void fetchInto(key, sendPhotos(photos, photoName(photos.length)))
}
/** 学习者在 DSH 里正看着这个文件。 */
export const addPath = (path: string, name: string): Promise<boolean> =>
  read(name, () => request('/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path }), patience: PATIENCE }, 'book'))
export const readable = (name: string): boolean => /\.(pdf|docx?|pptx?)$/i.test(name)
export const takeKept = (book: Book): void => { void read(book.name, () => Promise.resolve({ book })) }

export function dropPaper(key: number): void { put({ papers: tray.papers.filter((paper) => paper.key !== key) }) }
/** 从电脑上删掉存着的一份。有课在用的删不掉。 */
export async function forget(id: string): Promise<void> {
  try { await post('/forget', { id }, 'book') } catch { /* 重新读一遍就知道还在不在 */ }
  put({ papers: tray.papers.filter(({ book }) => book?.id !== id) })
  await loadKept()
}

export const readAs = (key: number, exam: boolean): void => change(key, { exam })
const paperOf = (key: number): Paper | undefined => tray.papers.find((paper) => paper.key === key)
export function tick(key: number, at: number): void { const paper = paperOf(key); if (paper?.book) change(key, { chosen: toggled(paper.book.chapters, paper.chosen, at) }) }
export function tickAll(key: number, on: boolean): void { const paper = paperOf(key); if (paper?.book) change(key, { chosen: on ? allLeaves(paper.book.chapters) : [] }) }
export function setRange(key: number, from: number, to: number): void {
  const paper = paperOf(key)
  if (!paper?.book) return
  const fit = (value: number): number => Math.min(paper.book!.pages, Math.max(1, Math.round(value) || 1))
  change(key, { range: [Math.min(fit(from), fit(to)), Math.max(fit(from), fit(to))] })
}

export const examsIn = ({ papers }: Tray): (Paper & { book: Book })[] => papers.filter((paper): paper is Paper & { book: Book } => paper.exam && paper.book !== undefined && paper.trouble === undefined)
/** 能不能开课：`none` 是没带资料，`wait` 是还在读，`pick` 是有一份还没勾。带了卷子，教材不勾也行：考到哪，翻到哪。 */
export function trayState({ papers }: Tray): 'none' | 'wait' | 'pick' | 'ready' {
  const good = papers.filter(({ trouble }) => trouble === undefined)
  return good.length === 0 ? 'none' : good.some(({ book }) => !book) ? 'wait' : good.some((paper) => !paper.exam && pagesIn(paper) === 0) && examsIn({ papers, kept: null }).length === 0 ? 'pick' : 'ready'
}
/** 开课时交上去的。 */
export function broughtNow(): { readonly books: { id: string; picks: Span[] }[]; readonly exams: string[]; /** 一共几张卷子。 */ readonly papers: number; readonly names: string[]; readonly chapter: string | undefined } | undefined {
  if (trayState(tray) !== 'ready') return undefined
  const good = tray.papers.filter((paper): paper is Paper & { book: Book } => !paper.exam && paper.book !== undefined && paper.trouble === undefined)
  const exams = examsIn(tray)
  return {
    books: good.map((paper) => ({ id: paper.book.id, picks: pagesIn(paper) === 0 ? [[1, paper.book.pages]] : spansOf(paper) })),
    exams: exams.map(({ book }) => book.id), papers: exams.reduce((sum, { book }) => sum + Math.max(1, book.exam?.papers.length ?? 1), 0),
    names: (good.length > 0 ? good : exams).map(({ book }) => shortName(book.name)), chapter: good.length === 1 && exams.length === 0 ? onlyChapter(good[0]!.book, good[0]!.chosen) : undefined,
  }
}
/** 开课了，桌上收干净。这几份从现在起有课在用，不等下次去问宿主，免得回主页时删除按钮亮一下。 */
export function clearTray(): void {
  const gone = new Set(tray.papers.flatMap(({ book }) => book?.id ?? []))
  put({ papers: [], kept: tray.kept?.map((one) => (gone.has(one.id) ? { ...one, used: true } : one)) ?? null })
}
export function resetTrayForTests(): void { tray = { papers: [], kept: null }; queue = Promise.resolve() }
