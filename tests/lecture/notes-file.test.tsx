// @vitest-environment jsdom
/** 存下我的笔记：自己写的、答的、问的和书页都在，编号和开课时写的情况不带；打开就是讲完的整块白板。真的打印在 `tools/e2e/jot-walk.mjs` 里。 */
import { Readable } from 'node:stream'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createShareHandler, SHARE_PREFIX } from '../../src/host/lecture/share.js'
import { notesOf } from '../../src/host/lecture/share-notes.js'
import { provideSheet, resetSheetsForTests, spreadBooks } from '../../src/client/book/sheets.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import { NotesPage } from '../../src/client/share/notes.js'
import { setLocale } from '../../src/client/text.js'
import type { BookPage } from '../../src/model/book/types.js'
import type { Jot } from '../../src/model/lecture/jots.js'
import type { BoardLook, LectureView, Segment } from '../../src/model/lecture/types.js'

const at = '2026-12-29T08:00:00.000Z'
const BOOK = 'b0123456789abcdef'
const paper = { w: 600, h: 850, lines: [] } as unknown as BookPage
const segment = (seq: number, part: Partial<Segment>): Segment => ({ v: 1, id: `seg-${seq}`, sessionId: 'sess-secret', seq, kind: 'lesson', title: `第 ${seq} 段`, steps: [{ say: '讲一句。' }], createdAt: at, ...part })
const view: LectureView = {
  lecture: { v: 1, sessionId: 'sess-secret', topic: '梯度下降', locale: 'zh', createdAt: at, background: '我是初中生', cursor: { segmentId: 'seg-1', step: 0 } },
  segments: [
    segment(1, { steps: [{ say: '写。', do: { type: 'write', id: 'w1', text: '顺着坡往下走' } }, { say: '看书。', do: { type: 'page', id: 'p1', book: BOOK, page: 12, label: '第 12 页' } }, { say: '答。', do: { type: 'ask', question: '往哪走？', options: ['上坡', '下坡'], answer: '下坡' } }], reply: '上坡' }),
    segment(2, { kind: 'answer', title: '为什么不能往上', steps: [{ say: '写。', do: { type: 'write', id: 'w2', text: '往上走，误差变大' } }], anchor: 'seg-1:2', question: '为什么不能往上' }),
    segment(3, { title: '写坏的一段', dropped: true }),
    segment(4, { title: '收尾', steps: [{ say: '写。', do: { type: 'write', id: 'w3', text: '走到谷底就停' } }], sheet: { words: [{ word: '梯度下降', en: 'gradient descent', def: '一步一步往下走' }], learned: ['会算一步'] } }),
  ],
}
const jots: Jot[] = [{ kind: 'text', id: 'j1', color: 'blue', at: 'seg-1:0', unit: 16, x: 10, y: 30, text: '步子太大会冲过头' }]
const look: BoardLook = { width: 900, font: 'dt2-cmu', size: 'medium' }
const pages = { page: async (_: string, no: number) => (no === 12 ? paper : undefined), picture: async () => Buffer.from('png') }
const save = () => notesOf(view, { jots, look, pictures: { read: async () => undefined }, pages })

let root: Root
beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never
  Element.prototype.scrollTo = (() => {}) as never
  setLocale('zh')
  document.body.innerHTML = '<div id="app"></div>'
  root = createRoot(document.getElementById('app')!)
})
afterEach(() => { act(() => root.unmount()); resetSheetsForTests(); vi.unstubAllGlobals() })
const settle = async (ms = 20): Promise<void> => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) }) }

it('自己的都带上，书页也在；编号、开课时写的情况和写坏的一段不带', async () => {
  const notes = await save()
  const text = JSON.stringify(notes)
  for (const own of ['步子太大会冲过头', '上坡', '为什么不能往上', '会算一步']) expect(text).toContain(own)
  for (const other of ['sess-secret', '初中生', '写坏的一段']) expect(text).not.toContain(other)
  expect(notes.sheets).toEqual({ [`${BOOK}:12`]: { page: paper, src: 'data:image/png;base64,cG5n' } })
  // 书删掉了也存得下来
  expect((await notesOf(view, { jots, look, pictures: { read: async () => undefined }, pages: { page: async () => { throw new Error('没有这本') }, picture: async () => undefined } })).sheets).toEqual({})
})

it('接口：多宽、多大不对就不收，没有的课说没有', async () => {
  const handler = createShareHandler({ view: (id: string) => (id === 'sess-1' ? view : undefined), jots: () => jots } as never, { read: async () => undefined }, async () => 'play()', pages)
  const call = async (body: unknown) => {
    const out = { statusCode: 0, body: '', setHeader() {}, end(text: string) { this.body = text } }
    await handler(Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { method: 'POST', url: `${SHARE_PREFIX}/notes` }) as never, out as never, {} as never)
    return out
  }
  expect((await call({ key: 'sess-1', look: { ...look, width: 9 } })).statusCode).toBe(400)
  expect((await call({ key: 'nobody', look })).statusCode).toBe(404)
  const done = await call({ key: 'sess-1', look, points: ['会算一步'] })
  expect(done.statusCode).toBe(200)
  expect(done.body).toContain('步子太大会冲过头')
})

it('打开就是讲完的整块白板：笔记、答案、书页整页和课后笔记都在，没有要点的东西，不联网', async () => {
  const send = vi.fn(async () => { throw new Error('不该联网') })
  vi.stubGlobal('fetch', send)
  const notes = JSON.parse(JSON.stringify(await save())) as Awaited<ReturnType<typeof save>>
  spreadBooks()
  for (const [key, sheet] of Object.entries(notes.sheets)) provideSheet(key.split(':')[0]!, Number(key.split(':')[1]), sheet)
  await act(async () => { root.render(<NotesPage notes={notes} />) })
  await settle()
  const text = document.body.textContent!
  for (const words of ['梯度下降', '顺着坡往下走', '往上走，误差变大', '走到谷底就停', '步子太大会冲过头', '一步一步往下走']) expect(text).toContain(words)
  expect(document.querySelector('.dt2-wb-ask')!.getAttribute('data-dt2-wb-ask')).toBe('closed')
  const page = document.querySelector<HTMLElement>('.dt2-wb-page-view')!
  expect(page.style.height).toBe(document.querySelector<HTMLElement>('.dt2-wb-page-paper')!.style.height)
  expect(document.querySelector('[data-dt2-wb-end]')).toBeNull()
  expect(document.querySelector('[data-dt2-wb-act="replay"], [data-dt2-wb-hear], [data-dt2-wb-act="jot"]')).toBeNull()
  expect(send).not.toHaveBeenCalled()
})

it('讲完时，写过笔记才有「存下我的笔记」', async () => {
  const done: LectureView = { lecture: { ...view.lecture, cursor: { segmentId: 'seg-4', step: 0 } }, segments: view.segments.map((one) => (one.seq === 4 ? { ...one, last: true } : one)) }
  const now = async () => ({ view: done, tutorRunning: false })
  const show = async (own: Jot[]) => {
    const api = { state: now, start: now, more: now, anchor: now, question: now, guess: now, cursor: now, reply: now, jots: { load: async () => own, save: async () => {} } }
    await act(async () => { root.render(<Stage key={own.length} api={api as never} shareKey="sess-1" />) })
    await settle()
    return [...document.querySelectorAll('[data-dt2-wb-end] .dt2-wb-share button')].map((el) => el.textContent)
  }
  expect(await show([])).toEqual(['存成文件，发给别人'])
  expect(await show(jots)).toEqual(['存下我的笔记', '存成文件，发给别人'])
})
