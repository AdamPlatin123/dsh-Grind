// @vitest-environment jsdom
/** 主页的找资料入口：没点搜索不联网；用户同意后才搜、再勾选入库。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'

import { MaterialFinder } from '../src/client/book/materials.js'
import type { Book } from '../src/model/book/types.js'
import { setLocale } from '../src/client/text.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const book: Book = {
  v: 1, id: 'b1234567890', name: '热学 2022 期末.pdf', kind: 'pdf', pages: 1, chapters: [], blank: [], tall: 1.414,
  exam: { likely: true, papers: [] }, article: { likely: false, parts: [] }, addedAt: '2026-12-24T00:00:00.000Z',
}
const calls: { readonly url: string; readonly body: unknown }[] = []
let cleanup: (() => void) | undefined
afterEach(async () => { await act(async () => { cleanup?.(); cleanup = undefined }) ; vi.unstubAllGlobals() })

it('先提示缺少的资料；同意前不联网，搜索后列出推荐理由，勾选后才加入资料库', async () => {
  calls.length = 0
  setLocale('zh')
  const send = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const body = init?.body === undefined ? undefined : JSON.parse(String(init.body)) as unknown
    if (init?.method === 'POST') calls.push({ url, body })
    if (url.includes('/web/materials/search')) return { ok: true, status: 200, json: async () => ({
      ok: true, queries: [{ category: 'exam', query: '热学 往年试卷 期末' }],
      suggestions: [
        { url: 'https://school.edu.cn/2022.pdf', title: '热学 2022 期末', host: 'school.edu.cn', category: 'exam', format: 'pdf', authority: 'high', reason: '学校官方往年试卷' },
        { url: 'https://school.edu.cn/notes', title: '热学讲义', host: 'school.edu.cn', category: 'exam', format: 'web', authority: 'medium', reason: '有题目和答案' },
      ],
    }) }
    if (url.includes('/web/materials/add')) return { ok: true, status: 200, json: async () => ({
      ok: true, added: [{ book, url: 'https://school.edu.cn/2022.pdf', category: 'exam' }], failed: [],
    }) }
    if (url.includes('/book/list')) return { ok: true, status: 200, json: async () => ({ ok: true, books: [] }) }
    return { ok: true, status: 200, json: async () => ({ ok: true, view: null }) }
  })
  vi.stubGlobal('fetch', send)
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  cleanup = () => { root.unmount(); host.remove() }
  await act(async () => root.render(<MaterialFinder topic="热学" kind="review" gaps={['exam']} />))
  expect(host.textContent).toContain('缺少')
  expect(host.textContent).toContain('往年试卷')
  expect(send).not.toHaveBeenCalled()
  const open = host.querySelector<HTMLButtonElement>('[data-dt2-action="find-materials"]')!
  await act(async () => open.click())
  expect(host.textContent).toContain('同意并搜索')
  expect(send).not.toHaveBeenCalled()
  const search = host.querySelector<HTMLButtonElement>('[data-dt2-action="search-materials"]')!
  await act(async () => { search.click(); await new Promise((resolve) => setTimeout(resolve, 0)) })
  expect(calls.some((call) => call.url.includes('/web/materials/search') && (call.body as { categories: string[] }).categories.includes('exam'))).toBe(true)
  expect(host.textContent).toContain('学校官方往年试卷')
  const first = host.querySelector<HTMLElement>('[data-material-url="https://school.edu.cn/2022.pdf"]')!
  const check = first.querySelector<HTMLInputElement>('input[type="checkbox"]')!
  await act(async () => check.click())
  const add = host.querySelector<HTMLButtonElement>('[data-dt2-action="add-materials"]')!
  expect(add.disabled).toBe(false)
  await act(async () => { add.click(); await new Promise((resolve) => setTimeout(resolve, 0)) })
  expect(calls.find((call) => call.url.includes('/web/materials/add'))?.body).toMatchObject({
    items: [{ url: 'https://school.edu.cn/2022.pdf', category: 'exam', format: 'pdf' }],
  })
})
