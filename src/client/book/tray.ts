/**
 * 桌上放着的几份资料：正在读的、扫描的等着认字的、读好了等着勾章节的、没读成的。
 *
 * - 主页可能随宿主切换对话重新挂载，所以放在这里，不放在组件里。
 * - 读一本厚书、转一份 Word 都要几秒，所以给够时间，也不挡着学习者先写题目、先挑学法。
 * - 照着图认字要花学习者自己的额度，他点了才开始（`readScan`），随时能停。
 */
import { useSyncExternalStore } from 'react'

import { allLeaves, onlyChapter, picksOf, toggled } from '../../model/book/pick.js'
import { countPages, MAX_BOOKS, shortName, unreadYet } from '../../model/book/types.js'
import type { FoundArticle } from '../../model/book/article.js'
import type { Book, PaperRole, ReadBy, Reading, ReadWays, Span } from '../../model/book/types.js'
import { ApiError, post, request } from '../request.js'
import { asJpeg } from './photo.js'
import { refreshSheets } from './sheets.js'

export interface Paper {
  readonly key: number
  readonly name: string
  readonly book?: Book | undefined
  readonly trouble?: string | undefined
  /** 正在照着图认字，或者认到一半停下了。 */
  readonly now?: Reading | undefined
  /** 几张照片拼成的一份，原来的照片先留着，好再加几张。 */
  readonly photos?: readonly File[] | undefined
  /** 勾了目录里的哪几条。 */
  readonly chosen: readonly number[]
  /** 当教材、当往年卷子，还是当论文。程序先猜，学习者说了算。 */
  readonly role: PaperRole
  /** 没有目录的，学第几张到第几张。 */
  readonly range: Readonly<Span>
}
export type KeptBook = Book & { readonly used: boolean }
interface Tray { readonly papers: readonly Paper[]; /** 以前放过的。null 是还没读到。 */ readonly kept: readonly KeptBook[] | null; /** 能请谁照着图认字。null 是还没问到。 */ readonly ways: ReadWays | null }
interface Found { readonly book: Book; readonly now?: Reading | undefined }

const PATIENCE = 200_000
/** 隔多久问一次认到哪了。 */
const ASK_EVERY = 700
/** 这么薄的，多半整份都要学，先替他全勾上。 */
const THIN = 30
/** 选了这么多页，一门课讲不细，提醒一句。 */
export const MUCH = 120

let tray: Tray = { papers: [], kept: null, ways: null }
let last = 0
const listeners = new Set<() => void>()
const put = (next: Partial<Tray>): void => { tray = { ...tray, ...next }; for (const listener of [...listeners]) listener() }
export const traysNow = (): Tray => tray
export const useTray = (): Tray => useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }, traysNow, traysNow)
const change = (key: number, next: Partial<Paper>): void => put({ papers: tray.papers.map((paper) => (paper.key === key ? { ...paper, ...next } : paper)) })

/** 卷子和论文整份都要，不算在「选了几页」里。 */
export const spansOf = ({ book, chosen, range, role }: Paper): Span[] => (!book || role !== 'book' ? [] : book.chapters.length > 0 ? picksOf(book, chosen) : [[range[0], range[1]]])
export const pagesIn = (paper: Paper): number => countPages(spansOf(paper))

export async function loadKept(): Promise<void> {
  try { put({ kept: (await request<{ books: KeptBook[] }>('/list', undefined, 'book')).books }) } catch { /* 读不到就不列 */ }
}

/** 眼下能请谁认字。学习者可能刚在 DSH 里换了模型，每次要用都重新问。 */
export async function loadWays(): Promise<ReadWays> {
  const ways = await request<{ ways: ReadWays }>('/eyes', { patience: 20_000 }, 'book').then((got) => got.ways, (): ReadWays => ({ others: [], draws: true, mac: false }))
  put({ ways })
  return ways
}

/** 刚读好的一份，先替他勾上什么。只认了一部分的，就从认好的那几页里挑。 */
function fresh(book: Book): Partial<Paper> {
  const todo = new Set(book.scan?.todo)
  const read = Array.from({ length: book.pages }, (_, i) => i + 1).filter((no) => !todo.has(no))
  const from = Math.max(1 + (book.shift ?? 0), read[0] ?? 1)
  return { book, name: book.name, role: book.article?.likely ? 'article' : book.exam?.likely ? 'exam' : 'book', chosen: book.pages <= THIN ? allLeaves(book.chapters) : [], range: [from, Math.max(from, Math.min(read.at(-1) ?? book.pages, from + THIN - 1))] }
}
/** 读好了，摆上桌。同一份放了两次，只留一份。 */
async function fetchInto(key: number, ask: () => Promise<Found>): Promise<boolean> {
  try {
    const { book, now } = await ask()
    if (!paperOf(key)) return false
    if (tray.papers.some((paper) => paper.key !== key && paper.book?.id === book.id)) { dropPaper(key); return true }
    change(key, { ...fresh(book), now })
    void loadKept()
    if (book.scan?.todo.length) void loadWays()
    // 上次点了头、还没认完的，接着看它认
    if (now && now.trouble === undefined) void follow(key, book, () => Promise.resolve({ book, now }))
    return true
  } catch (error) { change(key, { trouble: (error instanceof ApiError && error.code) || 'failed' }); return false }
}
/** 点了「先停在这」的，和正隔着一会儿才再问的。 */
const halting = new Set<number>()
const waking = new Map<number, () => void>()
/** 看着它一页一页地认，到认完、停下、出岔子，或者学习者不带这一份了。`before`：开始认之前的样子。 */
async function follow(key: number, before: Book, first: () => Promise<Found>): Promise<void> {
  for (let ask = first; ;) {
    let found: Found
    try { found = await ask() } catch (error) {
      const paper = paperOf(key)
      if (!paper?.now) return
      // 整份认过了，一个字都没有，宿主就不留着了
      if (error instanceof ApiError && error.code === 'not-found') change(key, { trouble: 'faint', book: undefined, now: undefined })
      else change(key, { now: { ...paper.now, trouble: 'failed' } })
      return
    }
    if (!paperOf(key)) return
    if (!found.now || found.now.trouble !== undefined) { readUp(key, before, found); return }
    change(key, { book: found.book, now: found.now })
    if (!halting.has(key)) await new Promise<void>((resolve) => { waking.set(key, resolve); setTimeout(resolve, ASK_EVERY) })
    ask = () => (halting.delete(key) ? post<Found>('/halt', { id: before.id }, 'book') : request<Found>(`/one?id=${before.id}`, undefined, 'book'))
  }
}
/** 认完了，或者先停在这。原来就能用的那一份，他勾好的不动。 */
function readUp(key: number, before: Book, { book, now }: Found): void {
  const paper = paperOf(key)
  halting.delete(key)
  waking.delete(key)
  if (!paper) return
  refreshSheets(book.id)
  change(key, { ...(unreadYet(before) && !unreadYet(book) ? fresh(book) : { book, name: book.name, chosen: book.chapters.length === before.chapters.length ? paper.chosen : [] }), now })
  void loadKept()
  if (now) void loadWays()
}
/** 学习者点了头：请 `by` 认第 `from` 张到第 `to` 张里还没认的。 */
export function readScan(key: number, by: ReadBy, from: number, to: number): void {
  const book = paperOf(key)?.book
  if (!book?.scan) return
  change(key, { now: { done: 0, of: book.scan.todo.filter((no) => no >= from && no <= to).length, by: by === 'mac' ? 'Mac' : by.name } })
  void follow(key, book, () => post<Found>('/scan', { id: book.id, from, to, by }, 'book'))
}
/** 先停在这：认好的几页留着用。 */
export function stopScan(key: number): void { halting.add(key); waking.get(key)?.() }
async function read(name: string, ask: () => Promise<Found>, photos?: readonly File[]): Promise<boolean> {
  if (tray.papers.filter(({ trouble }) => trouble === undefined).length >= MAX_BOOKS) { put({ papers: [...tray.papers, { key: (last += 1), name, trouble: 'full', role: 'book', chosen: [], range: [1, 1] }] }); return false }
  const key = (last += 1)
  put({ papers: [...tray.papers, { key, name, photos, role: 'book', chosen: [], range: [1, 1] }] })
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
const sendPhotos = (photos: readonly File[], name: string) => async (): Promise<Found> => {
  const list: Blob[] = []
  // 一张一张来，几十张一起转太占地方
  if ((await loadWays()).mac) list.push(...photos); else for (const photo of photos) list.push(await asJpeg(photo))
  return send(`/photos?name=${encodeURIComponent(name)}&sizes=${list.map(({ size }) => size).join()}`, new Blob(list))
}
/** 一起放进来的几张照片算一份：一张卷子常常要拍好几张。`photoName`：几张照片的一份叫什么。 */
export function addFiles(files: readonly File[], photoName: (count: number) => string): void {
  for (const file of files) if (!isPhoto(file)) void read(file.name, () => send(`/add?name=${encodeURIComponent(file.name)}`, file))
  const photos = inOrder(files.filter(isPhoto))
  if (photos.length > 0) void read(photoName(photos.length), sendPhotos(photos, photoName(photos.length)), photos)
}
/** 还有几张没拍上，接在这一份后面。认过的几张宿主会接过来，只要再认新加的。 */
export async function morePhotos(key: number, files: readonly File[], photoName: (count: number) => string): Promise<void> {
  const paper = paperOf(key)
  const photos = [...(paper?.photos ?? []), ...inOrder(files.filter(isPhoto))]
  if (!paper?.photos || photos.length === paper.photos.length) return
  change(key, { name: photoName(photos.length), photos, book: undefined, trouble: undefined, now: undefined })
  // 新的一份放好了，原来那一份才没用了，不留在电脑里
  if (await fetchInto(key, sendPhotos(photos, photoName(photos.length))) && paper.book) { await post('/forget', { id: paper.book.id }, 'book').catch(() => undefined); void loadKept() }
}
/** 学习者在 DSH 里正看着这个文件。 */
export const addPath = (path: string, name: string): Promise<boolean> =>
  read(name, () => request('/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path }), patience: PATIENCE }, 'book'))
export const readable = (name: string): boolean => /\.(pdf|docx?|pptx?)$/i.test(name)
/** 以前放过的。还有页没认的，可能正认着，去问一声。 */
export const takeKept = (book: Book): void => { void read(book.name, () => (book.scan?.todo.length ? request<Found>(`/one?id=${book.id}`, undefined, 'book') : Promise.resolve({ book }))) }

/** 不带这一份了。正在认的，马上停，不再花他的额度。 */
export function dropPaper(key: number): void {
  const { book, now } = paperOf(key) ?? {}
  if (book && now && now.trouble === undefined) void post('/halt', { id: book.id }, 'book').catch(() => undefined)
  put({ papers: tray.papers.filter((paper) => paper.key !== key) })
}
/** 从电脑上删掉存着的一份。有课在用的删不掉。 */
export async function forget(id: string): Promise<void> {
  try { await post('/forget', { id }, 'book') } catch { /* 重新读一遍就知道还在不在 */ }
  put({ papers: tray.papers.filter(({ book }) => book?.id !== id) })
  await loadKept()
}

/** 学习者说了这一份是什么。程序原来没看出是论文的，现在才去找里面的图、表、公式。 */
export function readAs(key: number, role: PaperRole): void {
  change(key, { role })
  const book = paperOf(key)?.book
  if (role !== 'article' || !book || book.article?.likely || (book.article?.parts.length ?? 0) > 0) return
  void request<{ article: FoundArticle }>(`/article?id=${book.id}`, undefined, 'book').then(({ article }) => { const now = paperOf(key)?.book; if (now?.id === book.id) change(key, { book: { ...now, article } }) }, () => undefined)
}
const paperOf = (key: number): Paper | undefined => tray.papers.find((paper) => paper.key === key)
export function tick(key: number, at: number): void { const paper = paperOf(key); if (paper?.book) change(key, { chosen: toggled(paper.book.chapters, paper.chosen, at) }) }
export function tickAll(key: number, on: boolean): void { const paper = paperOf(key); if (paper?.book) change(key, { chosen: on ? allLeaves(paper.book.chapters) : [] }) }
export function setRange(key: number, from: number, to: number): void {
  const paper = paperOf(key)
  if (!paper?.book) return
  const fit = (value: number): number => Math.min(paper.book!.pages, Math.max(1, Math.round(value) || 1))
  change(key, { range: [Math.min(fit(from), fit(to)), Math.max(fit(from), fit(to))] })
}

type Ready = Paper & { readonly book: Book }
const inRole = (want: PaperRole) => ({ papers }: Pick<Tray, 'papers'>): Ready[] => papers.filter((paper): paper is Ready => paper.role === want && paper.book !== undefined && paper.trouble === undefined)
export const examsIn = inRole('exam')
export const articlesIn = inRole('article')
export const booksIn = inRole('book')
/** 论文印在上面的名字：文件名常常是一串数字。 */
export const nameOfPaper = ({ role, book, name }: Pick<Paper, 'role' | 'book' | 'name'>): string => (role === 'article' ? book?.article?.title : undefined) ?? name
/** 能不能开课：`none` 是没带资料，`wait` 是还在读，`scan` 是有一份扫描的还没认字，`pick` 是有一份还没勾。带了卷子或者论文，教材不勾也行：用到哪，翻到哪。 */
export function trayState({ papers }: Pick<Tray, 'papers'>): 'none' | 'wait' | 'scan' | 'pick' | 'ready' {
  const good = papers.filter(({ trouble }) => trouble === undefined)
  return good.length === 0 ? 'none' : good.some(({ book, now }) => !book || (now && now.trouble === undefined)) ? 'wait' : good.some(({ book }) => unreadYet(book!)) ? 'scan' : good.some((paper) => paper.role === 'book' && pagesIn(paper) === 0) && examsIn({ papers }).length + articlesIn({ papers }).length === 0 ? 'pick' : 'ready'
}
/** 开课时交上去的。 */
export function broughtNow(): { readonly books: { id: string; picks: Span[]; article?: true }[]; /** 论文叫什么。 */ readonly articles: string[]; readonly exams: string[]; /** 一共几张卷子。 */ readonly papers: number; readonly names: string[]; readonly chapter: string | undefined } | undefined {
  if (trayState(tray) !== 'ready') return undefined
  const [good, exams, articles] = [booksIn(tray), examsIn(tray), articlesIn(tray)]
  return {
    books: [...articles.map(({ book }) => ({ id: book.id, picks: [[1, book.pages] as Span], article: true as const })), ...good.map((paper) => ({ id: paper.book.id, picks: pagesIn(paper) === 0 ? [[1, paper.book.pages] as Span] : spansOf(paper) }))],
    articles: articles.map((paper) => shortName(nameOfPaper(paper), 120)),
    exams: exams.map(({ book }) => book.id), papers: exams.reduce((sum, { book }) => sum + Math.max(1, book.exam?.papers.length ?? 1), 0),
    names: (good.length > 0 ? good : exams).map(({ book }) => shortName(book.name)), chapter: good.length === 1 && exams.length === 0 ? onlyChapter(good[0]!.book, good[0]!.chosen) : undefined,
  }
}
/** 开课了，桌上收干净。这几份从现在起有课在用，不等下次去问宿主，免得回主页时删除按钮亮一下。 */
export function clearTray(): void {
  const gone = new Set(tray.papers.flatMap(({ book }) => book?.id ?? []))
  put({ papers: [], kept: tray.kept?.map((one) => (gone.has(one.id) ? { ...one, used: true } : one)) ?? null })
}
export function resetTrayForTests(): void { tray = { papers: [], kept: null, ways: null }; queue = Promise.resolve() }
