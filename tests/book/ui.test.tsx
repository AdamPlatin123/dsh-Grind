// @vitest-environment jsdom
/** 界面这一半：放资料、勾章节、带着书开课；书页上的字、线和圈；书没跟来时写什么。真的拖进来、真的画圈在 `tools/e2e/book-walk.mjs` 里。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { leaveBooks, provideSheet, resetSheetsForTests } from '../../src/client/book/sheets.js'
import { PaperPicker } from '../../src/client/book/picker.js'
import { borrowTray } from '../../src/client/book/draft.js'
import { addFiles, addFolder, addPath, bookProgress, broughtNow, chooseByPage, clearTray, pagesIn, readScan, resetTrayForTests, setRange, stopScan, takeKept, tick, tickAll, traysNow, trayState } from '../../src/client/book/tray.js'
import { circleZh } from '../../src/client/lecture/circle-text.js'
import { boxesOf, readBoard } from '../../src/client/lecture/circle/read.js'
import { regionOf } from '../../src/client/lecture/circle/shape.js'
import { foldBoard } from '../../src/client/lecture/fold.js'
import type { Item } from '../../src/client/lecture/fold.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { PageCard } from '../../src/client/lecture/views/page.js'
import { Home } from '../../src/client/study/home.js'
import { bindStudyHost, getStudy, resetStudyForTests } from '../../src/client/study/state.js'
import { setLocale } from '../../src/client/text.js'
import { chaptersOf } from '../../src/model/book/outline.js'
import type { Book } from '../../src/model/book/types.js'
import { localDay } from '../../src/model/course/types.js'
import type { Segment } from '../../src/model/lecture/types.js'
import { MARKS, PAGES } from './shelf.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const BOOK: Book = { v: 1, id: 'b0123456789', name: '热学小课本.pdf', kind: 'pdf', pages: 14, shift: 2, chapters: chaptersOf(PAGES, MARKS, 'pdf', 2), blank: [1, 9], tall: 1.4, addedAt: '2026-12-25T00:00:00.000Z' }
const THICK: Book = { ...BOOK, id: 'b9999999999', name: '厚书.pdf', pages: 400 }
const EXAM: Book = { ...BOOK, id: 'b2222222222', name: '期末卷.pdf', exam: { likely: true, papers: [] } }
const BARE: Book = { ...BOOK, id: 'b1111111111', name: '没有目录.pdf', chapters: [], blank: [] }

let posts: { path: string; body: unknown }[]
let replies: Record<string, () => { status: number; body: unknown }>
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  Element.prototype.scrollTo = () => {} // jsdom 没有
  posts = []; replies = {}
  setLocale('zh')
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = new URL(url, 'http://localhost').pathname.replace('/diagnostic-tutor/', '')
    if (init?.method === 'POST') posts.push({ path, body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body })
    const body = path === 'study/recall' ? { today: localDay(), cards: [], coming: [] } : path === 'study/topics' ? { topics: [] } : path === 'book/list' ? { books: [{ ...BOOK, used: true }, { ...THICK, used: false }] } : path === 'book/page' ? { page: PAGES[6], src: null } : { topic: null, view: null }
    const reply = replies[path]?.() ?? { status: 200, body: { ok: true, ...body } }
    return { ok: reply.status < 400, status: reply.status, json: async () => reply.body }
  })
  resetStudyForTests(); resetTrayForTests(); resetSheetsForTests()
})
const cleanup: (() => void)[] = []
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }); vi.unstubAllGlobals(); document.body.innerHTML = '' })
async function render(element: ReactElement): Promise<HTMLElement> {
  const box = document.createElement('div')
  document.body.append(box)
  const root: Root = createRoot(box)
  await act(async () => { root.render(element) })
  cleanup.push(() => root.unmount())
  return box
}
const $ = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T => { const el = root.querySelector<T>(selector); if (!el) throw new Error(`没有 ${selector}`); return el }
const press = (el: HTMLElement): Promise<void> => act(async () => { el.click() })
const settled = (): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
const file = (name: string): File => new File(['x'], name)

describe('桌上的资料', () => {
  it('薄的先替他全勾上，厚的一章都不勾；还在读、还没勾，都开不了课', async () => {
    let done!: () => void
    const wait = new Promise<void>((resolve) => { done = resolve })
    replies['book/add'] = () => ({ status: 200, body: { ok: true, book: BOOK } })
    vi.stubGlobal('fetch', ((before) => async (url: string, init?: RequestInit) => { if (url.includes('/add')) await wait; return before(url, init) })(globalThis.fetch as unknown as (url: string, init?: RequestInit) => Promise<unknown>))
    expect(trayState(traysNow())).toBe('none')
    addFiles([file('热学小课本.pdf')], String)
    expect(trayState(traysNow())).toBe('wait')
    expect(broughtNow()).toBeUndefined()
    done()
    await settled()
    expect(trayState(traysNow())).toBe('ready')
    expect(pagesIn(traysNow().papers[0]!)).toBe(12)
    await act(async () => { takeKept(THICK); await Promise.resolve() })
    await settled()
    expect(trayState(traysNow())).toBe('pick')
    tickAll(traysNow().papers[1]!.key, true)
    expect(broughtNow()).toMatchObject({ books: [{ id: BOOK.id, picks: [[3, 14]] }, { id: THICK.id }], names: ['热学小课本', '厚书'], chapter: undefined })
    // 同一份再放一次，不多出一份
    takeKept(BOOK)
    await settled()
    expect(traysNow().papers).toHaveLength(2)
    clearTray()
    expect(trayState(traysNow())).toBe('none')
  })

  it('选书时勾好了，存完再回主页、再回来，勾的还在', async () => {
    replies['book/one'] = () => ({ status: 200, body: { ok: true, book: BOOK } })
    const leave = borrowTray('a')
    takeKept(BOOK)
    await settled()
    tickAll(traysNow().papers[0]!.key, false)
    tick(traysNow().papers[0]!.key, 0)
    await settled(); await settled()
    const chosen = traysNow().papers[0]!.chosen
    expect(posts.filter(({ path }) => path === 'course/textbooks/draft').length).toBeGreaterThan(0)
    expect(localStorage.length).toBe(0)
    leave()
    expect(traysNow().papers).toHaveLength(0)
    // 界面手里的课程还是旧的，里面没有刚存的草稿
    const again = borrowTray('a', undefined)
    await settled()
    expect(traysNow().papers.map((paper) => [paper.book?.id, paper.chosen])).toEqual([[BOOK.id, chosen]])
    again()
    borrowTray('b')()
  })

  it('主页上还在读的几份，去别的课里选书时读好了、没读成，回来都看得到，不会一直停在「在读」', async () => {
    let done!: () => void
    const wait = new Promise<void>((resolve) => { done = resolve })
    replies['book/add'] = () => (posts.filter(({ path }) => path === 'book/add').length === 1 ? { status: 200, body: { ok: true, book: EXAM } } : { status: 422, body: { ok: false, error: { code: 'broken' } } })
    vi.stubGlobal('fetch', ((before) => async (url: string, init?: RequestInit) => { if (url.includes('/add')) await wait; return before(url, init) })(globalThis.fetch as unknown as (url: string, init?: RequestInit) => Promise<unknown>))
    addFiles([file('期末卷.pdf'), file('坏的.pdf')], String)
    const leave = borrowTray('d')
    expect(traysNow().papers).toHaveLength(0)
    done()
    await settled(); await settled()
    // 读好了也不跑到别的课的桌上
    expect(traysNow().papers).toHaveLength(0)
    leave()
    expect(traysNow().papers.map(({ book, trouble }) => [book?.id, trouble])).toEqual([[EXAM.id, undefined], [undefined, 'broken']])
    // 是什么资料照主页的认法，不当成那门课的教材
    expect(traysNow().papers[0]!.role).toBe('exam')
    expect(trayState(traysNow())).toBe('ready')
  })

  it('主页上正认着字，去别的课里选书再回来，认到哪了接着走，认完就能用', async () => {
    const scan = (todo: number[]): Book => ({ ...BARE, pages: 3, blank: todo, scan: { all: [1, 2, 3], todo } })
    const now = (done: number) => ({ done, of: 3, by: '看图的模型' })
    replies['book/one'] = () => ({ status: 200, body: { ok: true, book: scan([1, 2, 3]) } })
    takeKept(scan([1, 2, 3]))
    await settled()
    const { key } = traysNow().papers[0]!
    replies['book/scan'] = () => ({ status: 200, body: { ok: true, book: scan([2, 3]), now: now(1) } })
    let asked = 0
    replies['book/one'] = () => { asked += 1; return { status: 200, body: { ok: true, book: scan([]) } } }
    readScan(key, { provider: 'p', model: 'm', name: '看图的模型' }, 1, 3)
    await settled()
    expect(trayState(traysNow())).toBe('wait')
    const leave = borrowTray('e')
    // 隔一会儿才问一次认到哪了
    await vi.waitFor(() => { expect(asked).toBeGreaterThan(0) }, { timeout: 3000 })
    await settled()
    leave()
    expect(trayState(traysNow())).toBe('ready')
    expect(traysNow().papers[0]).toMatchObject({ key, now: undefined, book: { scan: { todo: [] } } })
  })

  it('放文件夹的那句话，进到课里就收起来', async () => {
    const file = new File(['x'], '1.pdf')
    addFolder([{ file, path: '教材/1.pdf' }])
    expect(traysNow().folder).toEqual({ added: 1, left: 0, skipped: 0 })
    const leave = borrowTray('c')
    expect(traysNow().folder).toBeUndefined()
    leave()
    expect(traysNow().papers).toHaveLength(1)
    await settled()
  })

  it('没有目录的说第几页到第几页；反着填、填出界都掰回来', async () => {
    takeKept(BARE)
    await settled()
    const { key } = traysNow().papers[0]!
    setRange(key, 99, 5)
    expect(broughtNow()?.books[0]?.picks).toEqual([[5, 14]])
  })

  it('只选第 1 页再扩到第 3 页，起止输入框的身份和数值各自保留', async () => {
    takeKept(BARE)
    await settled()
    const { key } = traysNow().papers[0]!
    const home = await render(<Home />)
    const inputs = () => [...home.querySelectorAll<HTMLInputElement>('.dt2-toc-pages input')]
    expect(inputs().map(input => input.max)).toEqual(['12', '12']) // 初始按印刷页码
    const log = vi.spyOn(console, 'error')
    try {
      act(() => setRange(key, 1, 1))
      expect(log.mock.calls.some(([text]) => String(text).includes('same key'))).toBe(false)
    } finally { log.mockRestore() }
    expect(inputs().map(input => input.max)).toEqual(['14', '14']) // 封面起改用 PDF 页码
    expect(inputs().map(input => input.value)).toEqual(['1', '1'])
    const [first, last] = inputs() as [HTMLInputElement, HTMLInputElement]
    expect(first).not.toBe(last)
    await act(async () => { last.focus(); last.value = '3'; last.blur() })
    expect(inputs()[0]).toBe(first)
    expect(inputs().map(input => input.value)).toEqual(['1', '3'])
    expect(broughtNow()?.books[0]?.picks).toEqual([[1, 3]])
  })

  it('想选 9 到 12，先填起点再填终点就是 9 到 12，不会对调；框里写的永远是记下的数', async () => {
    takeKept({ ...BARE, shift: undefined })
    await settled()
    const { key } = traysNow().papers[0]!
    const home = await render(<PaperPicker />)
    await act(async () => { setRange(key, 1, 5) })
    const fillIn = (at: number, value: string) => act(async () => { const box = home.querySelectorAll<HTMLInputElement>('.dt2-toc-pages input')[at]!; box.focus(); box.value = value; box.blur() })
    const shown = () => [...home.querySelectorAll<HTMLInputElement>('.dt2-toc-pages input')].map(({ value }) => Number(value))
    await fillIn(0, '9'); await fillIn(1, '12')
    expect([broughtNow()?.books[0]?.picks, shown()]).toEqual([[[9, 12]], [9, 12]])
    await fillIn(1, '3')
    expect([broughtNow()?.books[0]?.picks, shown()]).toEqual([[[3, 3]], [3, 3]])
    await fillIn(1, '99'); await fillIn(1, '500')
    expect([broughtNow()?.books[0]?.picks, shown()]).toEqual([[[3, 14]], [3, 14]])
  })

  it('手填页码后才读出目录，原范围不变，还能改用勾选和切回来', async () => {
    const reading = { ...THICK, chapters: [], index: { state: 'reading', done: 12, preview: 12 } }
    replies['book/one'] = () => ({ status: 200, body: { ok: true, book: reading } })
    takeKept({ ...THICK, index: { state: 'reading', done: 12, preview: 12 } })
    await settled()
    const { key } = traysNow().papers[0]!
    setRange(key, 80, 91)
    replies['book/one'] = () => ({ status: 200, body: { ok: true, book: { ...reading, chapters: BOOK.chapters } } })
    await bookProgress(key)
    expect(broughtNow()?.books[0]?.picks).toEqual([[80, 91]])
    chooseByPage(key, false)
    expect(trayState(traysNow())).toBe('pick')
    tickAll(key, true)
    expect(broughtNow()?.books[0]?.picks).toEqual([[3, 14]])
    chooseByPage(key, true)
    expect(broughtNow()?.books[0]?.picks).toEqual([[80, 91]])
  })

  it('不挨着的几段都能选：加一段、改一段、去掉一段，存了再回来还在', async () => {
    replies['book/one'] = () => ({ status: 200, body: { ok: true, book: BARE } })
    const leave = borrowTray('spans')
    takeKept(BARE)
    await settled()
    const home = await render(<PaperPicker />)
    const { key } = traysNow().papers[0]!
    await act(async () => { setRange(key, 3, 5) })
    await press(home.querySelector<HTMLElement>('[data-dt2-action="add-span"]')!)
    expect(broughtNow()?.books[0]?.picks).toEqual([[3, 6]])
    await act(async () => { setRange(key, 9, 11, 1) })
    await press(home.querySelector<HTMLElement>('[data-dt2-action="add-span"]')!)
    expect(broughtNow()?.books[0]?.picks).toEqual([[3, 5], [9, 12]])
    await press(home.querySelectorAll<HTMLElement>('[data-dt2-action="drop-span"]')[1]!)
    expect(broughtNow()?.books[0]?.picks).toEqual([[3, 5], [9, 11]])
    expect(pagesIn(traysNow().papers[0]!)).toBe(6)
    await settled(); await settled()
    leave()
    const again = borrowTray('spans', undefined)
    await settled()
    expect(broughtNow()?.books[0]?.picks).toEqual([[3, 5], [9, 11]])
    again()
  })

  it('好几份里有一份他全去掉了勾：那份不带，别的照样开课；从没勾过的才拦着，还说是哪一份', async () => {
    const other = { ...BOOK, id: 'b00000000aa', name: '第二章' }
    takeKept(BOOK); takeKept(other)
    await settled()
    const home = await render(<Home />)
    await act(async () => { tickAll(traysNow().papers[1]!.key, false) })
    expect(broughtNow()).toMatchObject({ books: [{ id: BOOK.id }], names: ['热学小课本'] })
    expect(broughtNow()?.books).toHaveLength(1)
    expect(home.textContent).toContain('一处也没勾，这次不带')
    // 全都去掉了，就没有东西可学
    await act(async () => { tickAll(traysNow().papers[0]!.key, false) })
    expect(trayState(traysNow())).toBe('pick')
    await act(async () => { tickAll(traysNow().papers[0]!.key, true); takeKept(THICK) })
    await settled()
    expect(trayState(traysNow())).toBe('pick')
    expect(home.querySelector('[data-dt2-unpicked]')?.textContent).toContain('《厚书》还没勾要学哪里')
  })

  it('没读成的说清是为什么，不挡着别的', async () => {
    replies['book/import'] = () => ({ status: 422, body: { ok: false, error: { code: 'locked' } } })
    expect(await addPath('/w/加密.pdf', '加密.pdf')).toBe(false)
    takeKept(BOOK)
    await settled()
    expect(trayState(traysNow())).toBe('ready')
    const home = await render(<Home />)
    expect($(home, '[data-dt2-paper="failed"] [role="alert"]').textContent).toContain('加了密码')
  })
})

describe('认扫描的书', () => {
  const SCAN: Book = { ...BOOK, id: 'b2222222222', name: '扫描的书.pdf', chapters: [], blank: [1, 2, 3], pages: 3, scan: { all: [1, 2, 3], todo: [2, 3] } }
  const ok = (body: object) => () => ({ status: 200, body: { ok: true, ...body } })
  const wait = (): Promise<void> => act(async () => { await vi.advanceTimersByTimeAsync(700) })
  const lost = (): never => { throw new TypeError('Failed to fetch') }
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('问认到哪了，断了一两下不算没认成，接上了接着看；点了先停没送到的，下一次接着送', async () => {
    replies['book/one'] = ok({ book: SCAN, now: { done: 1, of: 3, by: 'Mac' } })
    takeKept(SCAN)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    const now = () => traysNow().papers[0]!.now
    expect(now()).toMatchObject({ done: 1 })
    replies['book/one'] = lost
    await wait(); await wait()
    expect(now()).toMatchObject({ done: 1 })
    expect(now()!.trouble).toBeUndefined()
    replies['book/one'] = ok({ book: SCAN, now: { done: 2, of: 3, by: 'Mac' } })
    await wait()
    expect(now()).toMatchObject({ done: 2 })
    replies['book/halt'] = lost
    stopScan(traysNow().papers[0]!.key)
    await wait()
    replies['book/halt'] = ok({ book: { ...SCAN, scan: { all: [1, 2, 3], todo: [3] } } })
    await wait()
    expect(posts.filter(({ path }) => path === 'book/halt').length).toBeGreaterThan(1)
    expect(now()).toBeUndefined()
    expect(traysNow().papers[0]!.book!.scan!.todo).toEqual([3])
  })

  it('一直问不到，才说没认成', async () => {
    replies['book/one'] = ok({ book: SCAN, now: { done: 1, of: 3, by: 'Mac' } })
    takeKept(SCAN)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    replies['book/one'] = lost
    for (let i = 0; i < 6; i++) await wait()
    expect(traysNow().papers[0]!.now!.trouble).toBe('failed')
  })
})

describe('主页上', () => {
  const host = (): void => { cleanup.push(bindStudyHost({ currentSession: () => undefined, isBlank: () => false, canOpen: () => true, openSession: vi.fn<(id: string) => void>(), ready: async () => {}, newSession: async () => 'fresh', showPanel: vi.fn<() => void>() })) }

  it('勾一章，不写题目也能开课：带上编号和范围，题目用书名和那一章；开课以后桌上清空', async () => {
    host()
    const home = await render(<Home />)
    expect($(home, '[data-dt2-kept]').textContent).toBe('热学小课本')
    await press($(home, '[data-dt2-kept]'))
    await settled()
    const rows = [...home.querySelectorAll<HTMLElement>('.dt2-toc-row')]
    expect(rows[3]!.textContent).toBe('第二章 冷却第 5–8 页')
    await press($(home, '[data-dt2-action="tick-all"]'))
    const go = $<HTMLButtonElement>(home, '[data-dt2-action="start-topic"]')
    // 一章都没勾：点了开不了课，说一声先勾章节
    await press(go)
    await settled()
    expect([$(home, '.dt2-composer-lacks').textContent, posts.some(({ path }) => path === 'course/start')]).toEqual(['先勾上要学的章节', false])
    await press(rows[3]!)
    expect([home.querySelector('.dt2-composer-lacks'), $(home, '[data-dt2-form="new-topic"]').dataset.ready]).toEqual([null, 'true'])
    expect($(home, '.dt2-paper-head').textContent).toContain('选了 4 页')
    // 勾了的这几页里有一页没有字；封面也没有，但没勾，不说
    expect($(home, '.dt2-paper-head').textContent).toContain('有 1 页没有能读的字')
    await press(go)
    await settled()
    expect(posts.find(({ path }) => path === 'course/start')?.body).toMatchObject({ topic: '《热学小课本》 第二章 冷却', books: [{ id: BOOK.id, picks: [[7, 10]] }] })
    expect(traysNow().papers).toEqual([])
    expect(getStudy().draft.topic).toBe('')
  })

  it('以前放过的：有课在用的删不掉，没课用的可以', async () => {
    const home = await render(<Home />)
    const drops = [...home.querySelectorAll<HTMLButtonElement>('.dt2-kept > button:last-child')]
    expect(drops.map(({ disabled }) => disabled)).toEqual([true, false])
    await press(drops[1]!)
    await settled()
    expect(posts).toContainEqual({ path: 'book/forget', body: { id: THICK.id } })
  })

  it('用没人用的那份开了课，再回主页，它当场就删不掉了，不用等宿主回话', async () => {
    await render(<Home />)
    const used = (): (boolean | undefined)[] => (traysNow().kept ?? []).map((one) => one.used)
    expect(used()).toEqual([true, false])
    await act(async () => { takeKept(THICK); await Promise.resolve() })
    act(() => clearTray())
    expect(used()).toEqual([true, true])
  })
})

describe('书页在白板上', () => {
  const segment = (snippets: readonly string[]): Segment => ({ v: 1, id: 's1', sessionId: 'a', seq: 1, kind: 'lesson', title: '冷却', steps: [
    { say: '翻到这一页。', do: { type: 'page', id: 'sheet', book: BOOK.id, page: 7, label: '《热学小课本》第 5 页' } },
    ...snippets.map((snippet) => ({ say: '看这里。', do: { type: 'mark' as const, target: 'sheet', snippet, style: 'highlight' as const } })),
  ], createdAt: '2026-12-25T00:00:00.000Z' }) as unknown as Segment
  const card = async (snippets: readonly string[] = []) => {
    const player = new LecturePlayer()
    player.load([segment(snippets)], { segmentId: 's1', step: snippets.length } as never)
    const [item] = foldBoard(player.getView().beats).flatMap((group) => group.items) as [Extract<Item, { kind: 'page' }>]
    return render(<div data-at="s1:0"><PageCard item={item} player={player} width={500} /></div>)
  }

  it('图还没画好，照字的位置把字摆出来；导师划的地方对着那几个字', async () => {
    provideSheet(BOOK.id, 7, { page: PAGES[6]!, src: null })
    const box = await card(['所以凉得最快'])
    expect($(box, 'figcaption').textContent).toContain('《热学小课本》第 5 页')
    expect($(box, '.dt2-wb-page-paper').textContent).toContain('刚倒出来的咖啡')
    expect(box.querySelectorAll('.dt2-wb-marks .dt2-wb-hl')).toHaveLength(1)
    await press($(box, '[data-dt2-wb-act="whole-page"]'))
    expect($(box, '[data-dt2-wb-act="whole-page"]').getAttribute('aria-expanded')).toBe('true')
  })

  it('正讲着的那一处涂亮，讲到下一处就挪过去；还没划时亮着翻开的那一句；插图按位置标，旁边写字', async () => {
    provideSheet(BOOK.id, 7, { page: PAGES[6]!, src: null })
    const box = await card(['刚倒出来的咖啡', '所以凉得最快'])
    expect(box.querySelectorAll('.dt2-wb-hl')).toHaveLength(2)
    expect(box.querySelectorAll('.dt2-wb-lit')).toHaveLength(1)
    const one = segment([])
    const steps = [{ say: '翻到这一页。', do: { type: 'page', id: 'sheet', book: BOOK.id, page: 7, focus: '所以凉得最快', label: '' } }, { say: '看这里。', do: { type: 'mark', target: 'sheet', snippet: '最陡的一段', style: 'highlight', note: '凉得最快', area: { x: 20, y: 50, w: 90, h: 10 } } }]
    const show = async (step: number) => {
      const player = new LecturePlayer()
      player.load([{ ...one, steps } as unknown as Segment], { segmentId: 's1', step } as never)
      const [item] = foldBoard(player.getView().beats).flatMap((group) => group.items) as [Extract<Item, { kind: 'page' }>]
      return render(<div data-at="s1:0"><PageCard item={item} player={player} width={500} /></div>)
    }
    expect((await show(0)).querySelectorAll('.dt2-wb-lit')).toHaveLength(1)
    const marked = await show(1)
    expect(marked.querySelector('.dt2-wb-page-note')?.textContent).toBe('凉得最快')
    const lit = marked.querySelector('.dt2-wb-lit > rect')!
    expect([Number(lit.getAttribute('x')), Number(lit.getAttribute('width'))]).toEqual([97, 406])
  })

  it('不知道字印在哪的页：摆整页，不划错地方，把那句话写在纸的上面；圈住了也说不出是哪几个字', async () => {
    provideSheet(BOOK.id, 7, { page: { ...PAGES[6]!, lines: PAGES[6]!.lines.map((line) => ({ ...line, loose: true as const })) }, src: null })
    const box = await card(['所以凉得最快', '书上没有的话'])
    expect(box.querySelector('[data-dt2-wb-act="whole-page"]')).toBeNull()
    expect($(box, '.dt2-wb-page-view').style.height).toBe($(box, '.dt2-wb-page-paper').style.height)
    expect(box.querySelectorAll('.dt2-wb-marks .dt2-wb-hl')).toHaveLength(0)
    expect([...box.querySelectorAll('.dt2-wb-page-said q')].map((el) => el.textContent)).toEqual(['所以凉得最快', '书上没有的话'])
  })

  it('存成文件的课里没有书：只写讲的是哪几句，不去要书', async () => {
    leaveBooks()
    const box = await card(['所以凉得最快'])
    expect($(box, '.dt2-wb-page-away').textContent).toContain('书没有跟着课一起存')
    expect($(box, '.dt2-wb-page-away q').textContent).toBe('所以凉得最快')
    expect(box.querySelector('img')).toBeNull()
  })

  it('圈住几个字，认得是哪几个，照编号找得回来；圈住一块空白的图，说得出是图几', async () => {
    provideSheet(BOOK.id, 7, { page: PAGES[6]!, src: null })
    const box = await card()
    const paper = { left: 0, top: 0, width: 500, height: 700 }
    const at = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const own = this.closest('[data-at]') || this.matches('[data-at]') ? paper : { left: 0, top: 0, width: 0, height: 0 }
      return { ...own, x: own.left, y: own.top, right: own.left + own.width, bottom: own.top + own.height, toJSON: () => ({}) } as DOMRect
    })
    const ring = (x: number, y: number, w: number, h: number) => regionOf(Array.from({ length: 30 }, (_, i) => { const turn = -2 + (i / 29) * Math.PI * 1.98; return { x: x + w / 2 + Math.cos(turn) * (w / 2), y: y + h / 2 + Math.sin(turn) * (h / 2) } }))
    // 第 3 行从 x=50 开始，每个字 14 宽：圈「房间差得最多」
    const caught = readBoard(box, ring(50 + 8 * 14 - 6, 134, 6 * 14 + 14, 26), circleZh.spots)!
    expect(caught).toMatchObject({ at: 's1:0', within: '刚倒出来的咖啡和房间差得最多，所以凉得最快。' })
    expect(caught.words).toMatch(/房间差得最多/)
    expect(caught.spots[0]).toMatch(/^p2:\d+-\d+$/)
    const [back] = boxesOf($(box, '[data-at]'), caught.spots)
    expect(back!.y).toBeCloseTo(140, 0)
    const figure = readBoard(box, ring(120, 185, 260, 95), circleZh.spots)!
    expect(figure.words).toBe('书上的「图 2-1 一杯咖啡的温度」')
    expect(figure.spots[0]).toMatch(/^q0\.\d+,/)
    at.mockRestore()
  })
})
