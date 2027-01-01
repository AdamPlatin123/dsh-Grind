// @vitest-environment jsdom
/** 主页上找考纲和往年卷：别的学法里没有；看过价钱点了才搜；勾了的才放进来，往年卷当卷子用。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { MaterialFinder } from '../src/client/book/materials.js'
import { addWeb, broughtNow, readScan, resetTrayForTests, traysNow } from '../src/client/book/tray.js'
import { setLocale } from '../src/client/text.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const bookOf = (id: string, name: string, kind: string) => ({ v: 1, id, name, kind, pages: 2, chapters: [], blank: [], tall: 1.414, exam: { likely: false, papers: [] }, article: { likely: false, parts: [] }, addedAt: '2027-01-01T00:00:00.000Z' })
const HITS = [
  { id: '1-0', as: 'syllabus', title: '热学 考试大纲', url: 'https://jw.school.edu.cn/outline.html', about: '学校的考试大纲', file: false },
  { id: '2-0', as: 'exam', title: '2023 年期末试卷', url: 'https://jw.school.edu.cn/2023.pdf', about: '教务处放的', date: '2023-07-01', file: true },
  { id: '2-1', as: 'exam', title: '热学历年题网页版', url: 'https://blog.example.com/papers', about: '只有网页', file: false },
]
let sent: { path: string; body: unknown }[]
let reply: { hits: object[]; missed: string[]; picked: boolean }
let fail: string | undefined
let direct: boolean
let root: Root
const taken = vi.fn()
beforeEach(() => {
  sent = []; reply = { hits: HITS, missed: [], picked: true }; fail = undefined; direct = true; taken.mockClear()
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const at = new URL(url, 'http://localhost')
    const path = at.pathname.replace('/diagnostic-tutor/', '')
    const body = init?.body ? JSON.parse(init.body as string) as { hit?: string } : undefined
    if (init?.method === 'POST') sent.push({ path, body })
    if (init?.method === 'POST' && fail) return { ok: false, status: 422, json: async () => ({ ok: false, error: { code: fail } }) }
    const words = at.searchParams.get('words') ?? ''
    const out = path === 'web/add' ? (body?.hit === '3-0' ? { book: { ...bookOf('b3333333333', '扫描的卷子', 'pdf'), blank: [1, 2], scan: { all: [1, 2], todo: [1, 2] } }, role: 'exam' } : body?.hit === '2-0' ? { book: bookOf('b2222222222', '2023 年期末试卷', 'pdf'), role: 'exam' } : { book: bookOf('b1111111111', '热学 考试大纲', 'web') })
      : path === 'book/scan' ? { book: { ...bookOf('b3333333333', '扫描的卷子', 'pdf'), scan: { all: [1, 2], todo: [] } } }
      : path !== 'web/materials' ? { books: [] } : init?.method === 'POST' ? reply
        : { direct, queries: words ? [`${words} 考试大纲`, `${words} 往年试卷`] : [], books: words ? [{ title: '热学', author: '李椿', url: 'https://book.example/', access: 'download' }] : [] }
    return { ok: true, status: 200, json: async () => ({ ok: true, ...out }) }
  })
  resetTrayForTests(); setLocale('zh')
  root = createRoot(document.body.appendChild(document.createElement('div')))
})
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); document.body.innerHTML = '' })
const settle = (ms = 0): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })
const render = async (shown = true, topic = '热学'): Promise<void> => { await act(async () => root.render(<MaterialFinder shown={shown} topic={topic} onTake={taken} />)) }
const $ = <T extends HTMLElement>(selector: string): T => { const el = document.querySelector<T>(selector); if (!el) throw new Error(`没有 ${selector}`); return el }
const press = async (selector: string): Promise<void> => { await act(async () => $(selector).click()); await settle() }
const open = async (): Promise<void> => { await press('[data-dt2-action="find-open"]'); await settle(300) }

it('别的学法里什么都没有；复习备考里只有一个按钮，点开先看到价钱和要搜的两句，没有搜', async () => {
  await render(false)
  expect(document.body.textContent).toBe('')
  await render()
  expect(document.body.textContent).toBe('找考纲和往年卷')
  await open()
  expect($('[data-dt2-cost]').textContent).toBe('搜 2 次约 0.01 元，从你的 DeepSeek 余额扣，金额以账单为准。搜完用你平时的模型挑一遍，另算。 搜的是这两句： 热学 考试大纲 / 热学 往年试卷')
  expect($('.dt2-web-item').textContent).toContain('李椿 · 免费 PDF')
  // 回车不替他花钱
  await act(async () => { $('[data-dt2-input="find"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })) })
  expect(sent).toEqual([])
})

it('没写是什么考试，就没有搜的按钮；连不上 DeepSeek 的，说要怎么办', async () => {
  await render(true, '')
  await open()
  expect(document.querySelector('[data-dt2-action="find-search"]')).toBeNull()
  direct = false
  await render(true, '热学 期末')
  await settle(300)
  expect(document.querySelector('[data-dt2-action="find-search"]')).toBeNull()
  expect(document.body.textContent).toContain('登录 DeepSeek')
})

it('勾了的才放进来：一份一张卡，往年卷当卷子；网页上的卷子只给链接', async () => {
  await render()
  await open()
  await press('[data-dt2-action="find-search"]')
  expect(sent).toEqual([{ path: 'web/materials', body: { words: '热学', locale: 'zh' } }])
  expect([...document.querySelectorAll<HTMLInputElement>('[data-dt2-find]')].map((el) => [el.dataset.dt2Find, el.checked])).toEqual([['1-0', false], ['2-0', false]])
  expect($('[data-dt2-found="exam"]').textContent).toContain('剪不成题')
  expect($<HTMLButtonElement>('[data-dt2-action="find-add"]').disabled).toBe(true)
  await press('[data-dt2-find="1-0"]')
  await press('[data-dt2-find="2-0"]')
  await press('[data-dt2-action="find-add"]')
  expect(sent.slice(1)).toEqual([{ path: 'web/add', body: { hit: '1-0', as: 'syllabus' } }, { path: 'web/add', body: { hit: '2-0', as: 'exam' } }])
  expect(traysNow().papers.map(({ role, link }) => [role, link])).toEqual([['book', HITS[0]!.url], ['exam', HITS[1]!.url]])
  expect(broughtNow()).toMatchObject({ exams: ['b2222222222'], books: [{ id: 'b1111111111' }] })
  expect(taken).toHaveBeenCalledWith('热学')
  // 收起来了；再打开，搜到的还在，放过的写着放好了
  expect(document.querySelector('[data-dt2-find-panel]')).toBeNull()
  await open()
  expect($<HTMLInputElement>('[data-dt2-find="2-0"]').disabled).toBe(true)
  expect($('[data-dt2-found="exam"]').textContent).toContain('放好了')
  expect(sent).toHaveLength(3)
})

it('扫描的往年卷，认完字还是往年卷，不重新猜成教材', async () => {
  addWeb('扫描的卷子', 'https://jw.school.edu.cn/scan.pdf', { hit: '3-0', as: 'exam' })
  await settle()
  readScan(traysNow().papers[0]!.key, { provider: 'p', model: 'm', name: '看图的模型' }, 1, 2)
  await settle()
  expect(traysNow().papers[0]).toMatchObject({ role: 'exam', book: { scan: { todo: [] } } })
  expect(broughtNow()?.exams).toEqual(['b3333333333'])
})

it('换了字，旧结果不冒充；一类没搜成还能再点；模型没挑成说一声', async () => {
  reply = { hits: HITS.slice(0, 1), missed: ['exam'], picked: false }
  await render()
  await open()
  await press('[data-dt2-action="find-search"]')
  expect($('[data-dt2-found="exam"]').textContent).toContain('只补这一类')
  expect(document.body.textContent).toContain('模型没挑成')
  expect($<HTMLButtonElement>('[data-dt2-action="find-search"]').disabled).toBe(false)
  await render(true, '光学')
  await settle(300)
  expect(document.querySelector('[data-dt2-found]')).toBeNull()
})

it.each([['ds-no-balance', '余额不够', 'balance is too low'], ['ds-busy', '正忙', 'busy']])('没搜成说原因，中英文都有：%s', async (code, zh, en) => {
  fail = code
  await render()
  await open()
  await press('[data-dt2-action="find-search"]')
  expect($('[role="alert"]').textContent).toContain(zh)
  await act(async () => setLocale('en'))
  await settle(300)
  expect($('[role="alert"]').textContent).toContain(en)
  expect($('[data-dt2-cost]').textContent).toContain('2 searches, about ¥0.01')
})
