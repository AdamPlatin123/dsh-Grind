// @vitest-environment jsdom
/** 界面这一半：卷子和照片摆上桌、考点那一页、真题在白板上、小测答完看原题。真的剪下来的图在 `tools/e2e/exam-walk.mjs` 里。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { provideSheet, resetSheetsForTests } from '../../src/client/book/sheets.js'
import { Clip } from '../../src/client/book/clip.js'
import { addFiles, broughtNow, loadWays, morePhotos, readAs, resetTrayForTests, takeKept, tickAll, traysNow, trayState } from '../../src/client/book/tray.js'
import { AskedBefore, LikeThis } from '../../src/client/course/from-exam.js'
import { Piles } from '../../src/client/course/piles.js'
import { getCourse, loadCourse, resetCourseForTests } from '../../src/client/course/state.js'
import { circleZh } from '../../src/client/lecture/circle-text.js'
import { readBoard } from '../../src/client/lecture/circle/read.js'
import { regionOf } from '../../src/client/lecture/circle/shape.js'
import { foldBoard } from '../../src/client/lecture/fold.js'
import type { Item } from '../../src/client/lecture/fold.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { Board } from '../../src/client/lecture/views/board.js'
import { CutCard } from '../../src/client/lecture/views/exam.js'
import { Home } from '../../src/client/study/home.js'
import { bindStudyHost, resetStudyForTests } from '../../src/client/study/state.js'
import { setLocale } from '../../src/client/text.js'
import type { CourseExam } from '../../src/model/book/exam.js'
import { moved, sorted } from '../../src/model/book/sort.js'
import { splitExam } from '../../src/model/book/split.js'
import type { Book } from '../../src/model/book/types.js'
import { courseView } from '../../src/model/course/guide.js'
import type { Course, LessonView } from '../../src/model/course/types.js'
import { localDay } from '../../src/model/course/types.js'
import type { Segment } from '../../src/model/lecture/types.js'
import { P2022, P2023, TOPICS } from './papers.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const AT = '2026-12-25T00:00:00.000Z'
const paper = (id: string, name: string, pages: typeof P2022): Book => ({ v: 1, id, name, kind: 'pdf', pages: pages.length, chapters: [], blank: [], tall: 1.4, exam: splitExam(pages, name), addedAt: AT })
const [ONE, TWO] = [paper('b0000000001', '热学 2022 期末.pdf', P2022), paper('b0000000002', '热学 2023 期末.pdf', P2023)]
const TEXT: Book = { ...ONE, id: 'b0000000003', name: '热学小课本.pdf', pages: 60, exam: undefined, chapters: [{ title: '第一章 冷却', level: 1, from: 1, to: 20 }, { title: '第二章 渗透', level: 1, from: 21, to: 60 }] }
const EXAM: CourseExam = sorted({
  files: [ONE, TWO].map(({ id, name, kind, pages }) => ({ id, name, kind, pages })),
  papers: [ONE, TWO].map((book, i) => ({ key: 'ab'[i]!, book: book.id, name: `热学 202${i + 2} 期末`, from: 1, to: book.pages, questions: book.exam!.papers[0]!.questions.map((question, n) => ({ id: `${'ab'[i]}${n + 1}`, ...question })) })),
}, { topics: TOPICS })
let course: Course

let posts: { path: string; body: unknown }[]
let replies: Record<string, () => { status: number; body: unknown }>
const cleanup: (() => void)[] = []
beforeEach(() => {
  course = { v: 1, sessionId: 'a', kind: 'review', topic: '热学期末', locale: 'zh', createdAt: AT, basics: [], rounds: [], lastLesson: 0, exam: EXAM } as unknown as Course
  posts = []; replies = {}
  setLocale('zh')
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  Element.prototype.scrollTo = () => {}
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const { pathname, search } = new URL(url, 'http://localhost')
    const path = pathname.replace('/diagnostic-tutor/', '')
    const sent = typeof init?.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : {}
    if (init?.method === 'POST') posts.push({ path: path + (path === 'book/photos' ? decodeURIComponent(search) : ''), body: sent })
    if (path === 'course/exam/move') course = { ...course, exam: moved(course.exam!, sent.question as string, sent.from as string, sent.to as string | undefined)! }
    if (path === 'course/exam/pick') course = { ...course, exam: { ...course.exam!, picked: sent.topics as string[] } }
    const body = path === 'study/recall' ? { today: localDay(), cards: [], coming: [] } : path === 'study/topics' ? { topics: [] } : path === 'book/list' ? { books: [] }
      : path.startsWith('course/') ? { view: courseView({ course, quizzes: [], lectureOf: () => undefined }), tutorRunning: false } : path === 'book/page' ? { page: P2022[0], src: null } : {}
    const reply = replies[path]?.() ?? { status: 200, body: { ok: true, ...body } }
    return { ok: reply.status < 400, status: reply.status, json: async () => reply.body }
  })
  resetStudyForTests(); resetTrayForTests(); resetSheetsForTests(); resetCourseForTests()
})
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }); vi.useRealTimers(); vi.unstubAllGlobals(); document.body.innerHTML = '' })
async function render(element: ReactElement): Promise<HTMLElement> {
  const box = document.createElement('div')
  document.body.append(box)
  const root = createRoot(box)
  await act(async () => { root.render(element) })
  cleanup.push(() => root.unmount())
  return box
}
const $ = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T => { const el = root.querySelector<T>(selector); if (!el) throw new Error(`没有 ${selector}`); return el }
const press = (el: HTMLElement): Promise<void> => act(async () => { el.click() })
const settled = (ms = 0): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })
const take = async (...books: Book[]): Promise<void> => { await act(async () => { for (const book of books) takeKept(book); await Promise.resolve() }); await settled() }
const choose = (el: HTMLSelectElement, value: string): Promise<void> => act(async () => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('change', { bubbles: true })) })

describe('卷子摆上桌', () => {
  it('像卷子的先归到卷子里，剪出几道写得清楚；学习者一点就能改成教材', async () => {
    await take(ONE, TWO)
    const home = await render(<Home />)
    expect($(home, '[data-dt2-snips]').textContent).toContain('剪出 5 道题')
    expect(home.querySelectorAll('.dt2-snips .dt2-clip')).toHaveLength(6)
    // 接下来会怎样，只说一遍
    expect(home.textContent!.match(/你来挑复习哪几摞/g)).toHaveLength(1)
    await press($(home, '[data-dt2-role="book"]'))
    expect(traysNow().papers.map(({ role }) => role)).toEqual(['book', 'exam'])
    expect(home.querySelectorAll('[data-dt2-snips]')).toHaveLength(1)
  })

  it('带着卷子开课：先选好「复习备考」，送上卷子的编号；课本一章没勾，就整本都带上', async () => {
    cleanup.push(bindStudyHost({ currentSession: () => undefined, isBlank: () => false, canOpen: () => true, openSession: () => {}, ready: async () => {}, newSession: async () => 'fresh', showPanel: () => {} }))
    await take(ONE, TWO, TEXT)
    const home = await render(<Home />)
    expect($<HTMLInputElement>(home, '.dt2-kind input:checked').value).toBe('review')
    act(() => tickAll(traysNow().papers[2]!.key, false))
    expect(trayState(traysNow())).toBe('ready')
    expect(broughtNow()).toMatchObject({ exams: [ONE.id, TWO.id], papers: 2, books: [{ id: TEXT.id, picks: [[1, 60]] }] })
    await press($(home, '[data-dt2-action="start-topic"]'))
    await settled()
    expect(posts.find(({ path }) => path === 'course/start')?.body).toMatchObject({ kind: 'review', exams: [ONE.id, TWO.id], topic: '《热学小课本》和 2 张往年卷子' })
  })

  it('只剩课本、一章没勾，还是开不了课', async () => {
    await take(ONE, TEXT)
    tickAll(traysNow().papers[1]!.key, false)
    readAs(traysNow().papers[0]!.key, 'book')
    expect(trayState(traysNow())).toBe('pick')
  })
})

describe('照片和扫描的', () => {
  const photo = (name: string): File => new File(['x'.repeat(name.length)], name, { type: 'image/jpeg' })
  const FLASH = { provider: 'deepseek', model: 'deepseek-flash', name: 'DeepSeek-V4.1-Flash' }
  const PRO = { provider: 'deepseek', model: 'deepseek-v4-pro', name: 'DeepSeek-V4-Pro' }
  const waiting = (todo: number[], all = [1, 2]): Book => ({ ...ONE, id: 'b0000000009', kind: 'photos', name: '照片（2 张）', exam: undefined, pages: all.length, blank: todo, scan: { all, todo, ...(todo.length < all.length ? { by: FLASH.name } : {}) } })
  const naming = (count: number): string => `照片（${count} 张）`
  const ok = (body: object) => () => ({ status: 200, body: { ok: true, ...body } })
  const eyes = (ways: object): void => { replies['book/eyes'] = ok({ ways: { others: [], draws: true, mac: true, ...ways } }) }
  const press = async (el: Element): Promise<void> => { await act(async () => { (el as HTMLElement).click(); await Promise.resolve() }); await settled() }
  const put = async (book: Book, ...names: string[]): Promise<HTMLElement> => {
    replies['book/photos'] = ok({ book })
    const home = await render(<Home />)
    await act(async () => { addFiles(names.map(photo), naming); await Promise.resolve() })
    await settled()
    return home
  }

  it('一起放的几张算一份，按名字里的数排；先说清几张、请谁、用谁的额度，点了才认；认完换成卷子的名字', async () => {
    eyes({ chosen: { ...FLASH, sees: true } })
    const home = await put(waiting([1, 2]), 'IMG_10.jpg', 'IMG_9.jpg')
    expect(traysNow().papers).toHaveLength(1)
    expect(posts.map(({ path }) => path)).toEqual(['book/photos?name=照片（2 张）&sizes=9,10'])
    const ask = $(home, '[data-dt2-scan-ask]')
    expect(ask.textContent).toContain('2 张照片收好了')
    expect(ask.textContent).toContain('用的是你自己的额度')
    expect(trayState(traysNow())).toBe('scan')
    // 还没认，不问他这是课本还是卷子；Mac 自带的是备用的，这时不摆出来
    expect(home.querySelector('[data-dt2-role]')).toBeNull()
    expect(home.querySelector('[data-dt2-scan-by="mac"]')).toBeNull()
    expect([...home.querySelectorAll('.dt2-btn-accent')].map((el) => el.textContent)).toEqual(['请 DeepSeek-V4.1-Flash 认这 2 张'])
    let left = [1, 2]
    replies['book/scan'] = ok({ book: waiting([1, 2]), now: { done: 0, of: 2, by: FLASH.name } })
    replies['book/one'] = () => ({ status: 200, body: { ok: true, ...(left.length > 0 ? { book: waiting(left), now: { done: 2 - left.length, of: 2, by: FLASH.name } } : { book: { ...waiting([]), name: '2022年《热学》期末考试试卷', exam: ONE.exam } }) } })
    await press($(home, '[data-dt2-scan-by]'))
    expect(posts.at(-1)).toEqual({ path: 'book/scan', body: { id: 'b0000000009', from: 1, to: 2, by: FLASH } })
    expect($(home, '[data-dt2-scan]').textContent).toContain('DeepSeek-V4.1-Flash 正在看图认字：2 张，认好了 0 张')
    expect(trayState(traysNow())).toBe('wait')
    left = [2]
    await settled(750)
    expect($(home, '[data-dt2-scan]').getAttribute('data-dt2-scan')).toBe('1')
    left = []
    await settled(750)
    expect(trayState(traysNow())).toBe('ready')
    expect($(home, '.dt2-paper-head').textContent).toContain('2022年《热学》期末考试试卷')
    expect($(home, '.dt2-paper-head').textContent).toContain('可能认错')
    // 漏拍的一张加进来，还是一份；原来那份不留在电脑里
    replies['book/photos'] = ok({ book: { ...waiting([], [1, 2, 3]), id: 'b0000000010', exam: ONE.exam } })
    await act(async () => { await morePhotos(traysNow().papers[0]!.key, [photo('IMG_11.jpg')], naming) })
    await settled()
    expect(traysNow().papers).toHaveLength(1)
    expect(posts.slice(-2).map(({ path }) => path)).toEqual(['book/photos?name=照片（3 张）&sizes=9,10,10', 'book/forget'])
  })

  it('选的模型看不了图：说清楚，摆出看得了的，只换这一次；Mac 上还有备用的', async () => {
    eyes({ chosen: { ...PRO, sees: false }, others: [FLASH] })
    const home = await put(waiting([1, 2]), 'a.jpg', 'b.jpg')
    const ask = $(home, '[data-dt2-scan-ask]')
    expect(ask.textContent).toContain('DeepSeek-V4-Pro 看不了图')
    expect(ask.textContent).toContain('平时用的不变')
    expect([...ask.querySelectorAll('[data-dt2-scan-by]')].map((el) => el.getAttribute('data-dt2-scan-by'))).toEqual(['deepseek-flash', 'mac'])
    replies['book/scan'] = ok({ book: waiting([]) })
    await press($(ask, '[data-dt2-scan-by="mac"]'))
    expect(posts.at(-1)!.body).toMatchObject({ by: 'mac' })
    expect($(home, '.dt2-paper-head').textContent).toContain('可能认错')
  })

  it('一个看得了图的都没有：告诉他去哪选，选好回来再看一眼；旧的 DSH 说要更新', async () => {
    eyes({ chosen: { ...PRO, sees: false }, mac: false })
    replies['book/photos'] = ok({ book: waiting([1, 2]) })
    // 不是 Mac，照片先在界面里转成 JPEG
    vi.stubGlobal('createImageBitmap', async () => ({ width: 3000, height: 4000, close() {} }))
    vi.stubGlobal('ImageData', class { constructor(readonly data: Uint8ClampedArray, readonly width: number, readonly height: number) {} })
    HTMLCanvasElement.prototype.getContext = (function (this: HTMLCanvasElement) { return { canvas: this, fillRect() {}, drawImage() {}, putImageData() {}, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4).fill(240) }) } }) as never
    HTMLCanvasElement.prototype.toBlob = function (this: HTMLCanvasElement, done: BlobCallback) { done(new Blob([`${this.width}x${this.height}`])) }
    const home = await put(waiting([1, 2]), 'a.png')
    expect(posts[0]!.path).toBe('book/photos?name=照片（1 张）&sizes=9')
    expect($(home, '[data-dt2-scan-ask]').textContent).toContain('到 DSH 里选一个看得了图的')
    eyes({ chosen: { ...FLASH, sees: true }, mac: false })
    await press($(home, '[data-dt2-action="scan-ways"]'))
    expect($(home, '[data-dt2-scan-by]').textContent).toContain('请 DeepSeek-V4.1-Flash 认这 2 张')
    eyes({ draws: false, mac: false })
    await act(async () => { await loadWays() })
    expect($(home, '[data-dt2-scan-ask]').textContent).toContain('更新 DSH')
    expect(home.querySelector('[data-dt2-scan-by]')).toBeNull()
  })

  it('不是 Mac，又是打不开的 HEIC：说存成 JPG 再放', async () => {
    eyes({ chosen: { ...FLASH, sees: true }, mac: false })
    vi.stubGlobal('createImageBitmap', async () => { throw new Error('x') })
    const home = await put(waiting([1]), 'IMG_1.HEIC')
    expect($(home, '[data-dt2-paper="failed"] [role="alert"]').textContent).toContain('先存成 JPG')
    expect(posts).toEqual([])
  })

  it('厚的先认前面一段，从哪到哪能改；认到一半没额度了，说认好的都在，这几页就能用', async () => {
    eyes({ chosen: { ...FLASH, sees: true } })
    const all = Array.from({ length: 90 }, (_, i) => i + 1)
    const book: Book = { ...waiting(all, all), kind: 'pdf', name: '扫描的课本.pdf' }
    replies['book/one'] = ok({ book })
    const home = await render(<Home />)
    await act(async () => { takeKept(book); await Promise.resolve() })
    await settled()
    expect($(home, '[data-dt2-scan-by]').textContent).toContain('认这 30 页')
    const to = $(home, '[data-dt2-scan-ask] input[aria-label="到第几页"]') as HTMLInputElement
    await act(async () => { to.value = '12'; to.focus(); to.blur(); await Promise.resolve() })
    expect($(home, '[data-dt2-scan-by]').textContent).toContain('认这 12 页')
    const part = { ...book, blank: all.slice(5), scan: { all, todo: all.slice(5), by: FLASH.name } }
    replies['book/scan'] = ok({ book: part, now: { done: 5, of: 12, by: FLASH.name, trouble: 'no-balance' } })
    await press($(home, '[data-dt2-scan-by]'))
    expect(posts.at(-1)!.body).toMatchObject({ from: 1, to: 12 })
    expect($(home, '[role="alert"]').textContent).toContain('认好的都存着')
    expect(home.querySelector('[data-dt2-scan-by="mac"]')).not.toBeNull()
    expect(traysNow().papers[0]!.range).toEqual([1, 5])
    expect(trayState(traysNow())).toBe('ready')
  })

  it('点「先停在这」：告诉宿主停；正认着就不带这一份了，也停', async () => {
    eyes({ chosen: { ...FLASH, sees: true } })
    const home = await put(waiting([1, 2]), 'a.jpg', 'b.jpg')
    const going = ok({ book: waiting([1, 2]), now: { done: 0, of: 2, by: FLASH.name } })
    replies['book/scan'] = going
    replies['book/one'] = going
    replies['book/halt'] = ok({ book: waiting([2]) })
    await press($(home, '[data-dt2-scan-by]'))
    await press($(home, '[data-dt2-action="stop-scan"]'))
    expect(posts.at(-1)!.path).toBe('book/halt')
    expect($(home, '[data-dt2-scan-ask]').textContent).toContain('还有 1 张没认')
    replies['book/scan'] = ok({ book: waiting([2]), now: { done: 0, of: 1, by: FLASH.name } })
    replies['book/one'] = replies['book/scan']
    await press($(home, '[data-dt2-scan-by]'))
    posts = []
    await press($(home, '[data-dt2-action="drop-paper"]'))
    await settled(750)
    expect(posts.map(({ path }) => path)).toEqual(['book/halt'])
    expect(traysNow().papers).toEqual([])
  })

  it('认了半天一个字都没有：说可能太糊了，换一张', async () => {
    eyes({ chosen: { ...FLASH, sees: true } })
    const home = await put(waiting([1], [1]), 'a.jpg')
    replies['book/scan'] = ok({ book: waiting([1], [1]), now: { done: 0, of: 1, by: FLASH.name } })
    replies['book/one'] = () => ({ status: 404, body: { ok: false, error: { code: 'not-found' } } })
    await press($(home, '[data-dt2-scan-by]'))
    await settled(750)
    expect($(home, '[role="alert"]').textContent).toContain('没认出字来')
    // 糊的那张留着没用，不叫他接着加
    expect(home.querySelector('[data-dt2-action="more-photos"]')).toBeNull()
  })
})

describe('考点那一页', () => {
  const open = async (): Promise<HTMLElement> => {
    await act(async () => { await loadCourse('a') })
    const Page = (): ReactElement => <Piles view={getCourse().reply!.view!} />
    return render(<Page />)
  }
  const again = async (box: HTMLElement): Promise<HTMLElement> => { box.remove(); return open() }

  it('几摞、几次，和题数对得上；考得多的在前；老实说次数是数出来的', async () => {
    const box = await open()
    expect([...box.querySelectorAll<HTMLElement>('[data-dt2-pile]')].map(({ dataset }) => [dataset.dt2Pile, dataset.times])).toEqual([['t1', '3'], ['t2', '3'], ['t3', '2']])
    expect(box.querySelectorAll('[data-dt2-pile="t1"] .dt2-heap > i')).toHaveLength(2)
    expect($(box, '.dt2-route-foot').textContent).toContain('下次考什么，没人知道')
    expect(box.textContent).not.toMatch(/一定会考|必考|概率|%/)
    expect($(box, '[data-dt2-action="pick-piles"]').textContent).toContain('3 摞')
  })

  it('挑：点掉一摞，交上去的就是剩下的；一摞都不要，按钮点不动', async () => {
    let box = await open()
    await press($(box, '[data-dt2-pile="t3"] input'))
    box = await again(box)
    await press($(box, '[data-dt2-action="pick-piles"]'))
    expect(posts.at(-1)).toEqual({ path: 'course/exam/pick', body: { sessionId: 'a', topics: ['t1', 't2'] } })
    for (const id of ['t1', 't2']) { box = await again(box); const tick = $<HTMLInputElement>(box, `[data-dt2-pile="${id}"] input`); if (tick.checked) await press(tick) }
    box = await again(box)
    expect(box.querySelector<HTMLButtonElement>('[data-dt2-action="pick-piles"]')?.disabled).toBe(true)
  })

  it('摊开一摞，写着是哪张卷子第几题；放错了换一摞，次数跟着变；说不是题的单独放', async () => {
    let box = await open()
    await press($(box, '[data-dt2-pile="t2"] .dt2-pile-open'))
    box = await again(box)
    expect([...box.querySelectorAll('[data-dt2-clip] b')].map((el) => el.textContent)).toEqual(['2022 年第 2 题', '2022 年第 5 题', '2023 年第 2 题'])
    await choose($(box, '[data-dt2-clip="a5"] select'), 't1')
    await settled()
    box = await again(box)
    expect([...box.querySelectorAll<HTMLElement>('[data-dt2-pile]')].map(({ dataset }) => dataset.times)).toEqual(['4', '2', '2'])
    await choose($(box, '[data-dt2-clip="a2"] select'), 'none')
    await settled()
    box = await again(box)
    expect($(box, '[data-dt2-rest="aside"]').textContent).toContain('1')
  })

  it('课里说这个考点考过几次；小测答完能看原题', async () => {
    const asked = await render(<AskedBefore lesson={{ exam: ['t1'] } as unknown as LessonView} exam={EXAM} />)
    expect(asked.textContent).toContain('这 2 张卷子里考过 3 次')
    expect((await render(<LikeThis like={undefined} exam={EXAM} />)).innerHTML).toBe('')
    const like = await render(<LikeThis like="b1" exam={EXAM} />)
    expect(like.textContent).toContain('2023 年第 1 题')
    expect(like.querySelector('.dt2-clip')).toBeNull()
    await press($(like, '[data-dt2-action="see-original"]'))
    expect($(like, '.dt2-clip').getAttribute('aria-label')).toContain('急着喝咖啡')
  })
})

describe('真题在白板上', () => {
  const [HALF, REST] = [{ page: 1, x: 0.08, y: 0.24, w: 0.85, h: 0.05 }, { page: 2, x: 0.08, y: 0.09, w: 0.85, h: 0.03 }]
  const playing = (snippets: readonly string[]): LecturePlayer => {
    provideSheet(ONE.id, 1, { page: P2022[0]!, src: null })
    provideSheet(ONE.id, 2, { page: P2022[1]!, src: null })
    const player = new LecturePlayer()
    const segment = { v: 1, id: 's1', sessionId: 'a', seq: 1, kind: 'lesson', title: '真题', createdAt: AT, steps: [
      { say: '看这道题。', do: { type: 'exam', id: 'real', q: 'a4', book: ONE.id, cuts: [HALF, REST], label: '2022 年第 4 题' } },
      ...snippets.map((snippet) => ({ say: '看这里。', do: { type: 'mark', target: 'real', snippet, style: 'highlight' } })),
    ] } as unknown as Segment
    player.load([segment], { segmentId: 's1', step: snippets.length } as never)
    return player
  }
  const card = async (snippets: readonly string[]): Promise<HTMLElement> => {
    const player = playing(snippets)
    const [item] = foldBoard(player.getView().beats).flatMap((group) => group.items) as [Extract<Item, { kind: 'exam' }>]
    return render(<div data-at="s1:0"><CutCard item={item} player={player} width={500} /></div>)
  }

  it('跨了两页的两块都在；导师圈的字只划在写着它的那一块上，剪掉的别的题不会划到', async () => {
    const box = await card(['为什么曲线前面陡', '铁勺放进热汤里'])
    expect($(box, 'figcaption').textContent).toBe('2022 年第 4 题')
    const pieces = [...box.querySelectorAll('.dt2-wb-page-paper')]
    expect(pieces).toHaveLength(2)
    expect(pieces.map((el) => el.querySelectorAll('.dt2-wb-hl').length)).toEqual([0, 1])
  })

  it('不知道印在哪的题：小图是整张，旁边写着题的开头，几道题才分得清', async () => {
    provideSheet(ONE.id, 2, { page: P2022[1]!, src: null })
    const whole = [{ page: 2, x: 0, y: 0, w: 1, h: 1 }]
    const box = await render(<><Clip book={ONE.id} cuts={whole} start="4．一杯咖啡变凉" peek /><Clip book={ONE.id} cuts={whole} start="5．铁栏杆" say="第 5 题" /><Clip book={ONE.id} cuts={[REST]} start="6．水" /></>)
    expect([...box.querySelectorAll('.dt2-clip')].map((el) => [el.getAttribute('data-whole'), el.getAttribute('aria-label'), el.querySelector('.dt2-clip-words')?.textContent])).toEqual([['peek', '4．一杯咖啡变凉', '4．一杯咖啡变凉'], ['all', '第 5 题', '5．铁栏杆'], [null, '6．水', undefined]])
  })

  it('板书的图缩小了，真题还是照留给它的宽度摆，右边不会露不全', async () => {
    const player = playing([])
    const box = await render(<Board player={player} view={player.getView()} onReply={async () => {}} />)
    // 还没量到真的宽度时，白板当自己 560 宽
    expect([...box.querySelectorAll<HTMLElement>('.dt2-wb-page-view')].map(({ style }) => style.width)).toEqual(['560px', '560px'])
  })

  it('学习者圈第二块上的字，编号带着是第几块；圈空的地方，说是这道题里的哪一块', async () => {
    const box = await card([])
    const [one, two] = [...box.querySelectorAll<HTMLElement>('.dt2-wb-page-view')]
    const place = (el: Element): { left: number; top: number; width: number; height: number } => {
      const own = one!.contains(el) ? { left: 0, top: 0 } : { left: 0, top: 200 }
      return el.matches('.dt2-wb-page-paper') ? { ...own, width: 500, height: 700 } : el === one || el === two ? { ...own, width: 500, height: el === one ? 190 : 500 } : el.matches('[data-at]') || el.closest('[data-at]') ? { left: 0, top: 0, width: 500, height: 900 } : { left: 0, top: 0, width: 0, height: 0 }
    }
    const at = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { const own = place(this); return { ...own, x: own.left, y: own.top, right: own.left + own.width, bottom: own.top + own.height, toJSON: () => ({}) } as DOMRect })
    const ring = (x: number, y: number, w: number, h: number) => regionOf(Array.from({ length: 30 }, (_, i) => { const turn = -2 + (i / 29) * Math.PI * 1.98; return { x: x + w / 2 + Math.cos(turn) * (w / 2), y: y + h / 2 + Math.sin(turn) * (h / 2) } }))
    const line = P2022[1]!.lines[1]!
    const caught = readBoard(box, ring(120, 200 + line.y * 700 - 6, 160, line.h * 700 + 14), circleZh.spots)!
    expect(caught.spots.every((key) => key.endsWith('@1'))).toBe(true)
    const empty = readBoard(box, ring(120, 200 + 360, 260, 110), circleZh.spots)!
    expect(empty.words).toMatch(/^这道题里，.+的那一块$/)
    at.mockRestore()
  })
})
