// @vitest-environment jsdom
/** 「从 Obsidian 选」：列库、列文件夹，勾几篇或者整个文件夹交给桌上去读；列不出来时在这里说原因。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ObsidianPicker, lastOf, sizeOf } from '../../src/client/book/obsidian.js'
import { PaperPicker } from '../../src/client/book/picker.js'
import { addObsidian, addWeb, resetTrayForTests, traysNow } from '../../src/client/book/tray.js'
import { FindBooks } from '../../src/client/course/find-books.js'
import { setLocale } from '../../src/client/text.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const NOTES = { v: 1, id: 'b0123456789', name: '数值计算', kind: 'text', pages: 12, chapters: [{ title: '数值计算', level: 1, from: 1, to: 12 }, { title: '雅可比迭代', level: 2, from: 3, to: 9 }], blank: [], tall: 1, exam: { likely: false, papers: [] }, article: { likely: false, parts: [] }, addedAt: '2026-12-29T00:00:00.000Z' }
const VAULTS = [{ id: 'a', name: 'Vault', path: '/users/me/Vault', open: true }, { id: 'b', name: 'Notes', path: '/users/me/Notes', open: false }]
const ENTRIES = [
  { name: '数学教材', path: '/users/me/Vault/数学教材', kind: 'folder' },
  { name: '线性代数.md', path: '/users/me/Vault/线性代数.md', kind: 'note', bytes: 2048 },
  { name: '微积分.md', path: '/users/me/Vault/微积分.md', kind: 'note', bytes: 3_500_000 },
]
/** 宿主列文件夹的样子：`parent` 是上一层，根目录没有。根目录什么都没有。 */
const listed = (path: string): object => (path === '/' ? { vault: '', path: '/', entries: [] } : { vault: 'Vault', path, parent: path.split('/').slice(0, -1).join('/') || '/', entries: ENTRIES })
let asked: { path: string; body?: unknown }[]
let patience: number | undefined
let fail: string | undefined
let vaults: object[]
beforeEach(() => {
  asked = []; patience = undefined; fail = undefined; vaults = VAULTS
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit & { patience?: number }) => {
    const at = new URL(url, 'http://localhost')
    const path = at.pathname.replace('/diagnostic-tutor/', '')
    const body = init?.body ? (JSON.parse(init.body as string) as { path?: string }) : undefined
    if (path.startsWith('obsidian/')) asked.push({ path, ...(body ? { body } : {}) })
    if (path === 'obsidian/import') patience = init?.patience
    if (fail && path !== 'obsidian/vaults') return { ok: false, status: 422, json: async () => ({ ok: false, error: { code: fail } }) }
    const reply = path === 'obsidian/vaults' ? { vaults } : path === 'obsidian/list' ? listed(body?.path ?? '') : path === 'obsidian/import' ? { book: NOTES } : { books: [] }
    return { ok: true, status: 200, json: async () => ({ ok: true, ...reply }) }
  })
  resetTrayForTests(); setLocale('zh')
})
const cleanup: (() => void)[] = []
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }); vi.unstubAllGlobals(); document.body.innerHTML = '' })
async function render(element: ReactElement): Promise<{ box: HTMLElement; root: Root }> {
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  await act(async () => { root.render(element) })
  cleanup.push(() => root.unmount())
  return { box, root }
}
const settle = (ms = 0): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })
const $ = (selector: string): HTMLElement => { const el = document.querySelector<HTMLElement>(selector); if (!el) throw new Error(`没有 ${selector}`); return el }
const press = async (selector: string): Promise<void> => { await act(async () => { $(selector).click() }); await settle() }
const tick = async (selector: string): Promise<void> => press(selector)
const text = (selector: string): string => $(selector).textContent ?? ''
const where = (): string | null => document.querySelector('[data-dt2-where]')?.getAttribute('data-dt2-where') ?? null
const write = async (input: HTMLElement, value: string, event = 'input'): Promise<void> => {
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value); input.dispatchEvent(new Event(event, { bubbles: true })) })
  await settle()
}
const choose = async (value: string): Promise<void> => {
  const select = $('[data-dt2-obsidian] select') as HTMLSelectElement
  await act(async () => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })) })
  await settle()
}
const sent = (path: string) => asked.filter((one) => one.path === path)

describe('从 Obsidian 选', () => {
  it('库列进下拉框，一上来就列最近开着的那个库：文件夹在前，笔记写着大小，上一级在，隐私的一句话也在', async () => {
    await render(<ObsidianPicker />)
    await settle()
    const options = [...document.querySelectorAll<HTMLOptionElement>('[data-dt2-obsidian] select option')]
    expect(options.map((el) => [el.value, el.textContent])).toEqual([['a', 'Vault'], ['b', 'Notes'], ['other', '其他文件夹…']])
    expect(($('[data-dt2-obsidian] select') as HTMLSelectElement).value).toBe('a')
    expect(sent('obsidian/list')).toEqual([{ path: 'obsidian/list', body: { path: '/users/me/Vault' } }])
    expect(document.querySelector('[data-dt2-input="obsidian-path"]')).toBeNull()
    expect([...document.querySelectorAll('[data-dt2-action="obsidian-folder"]')].map((el) => el.textContent)).toEqual(['数学教材'])
    expect([...document.querySelectorAll('[data-dt2-note]')].map((el) => el.textContent)).toEqual(['线性代数.md2 KB', '微积分.md3.3 MB'])
    expect(where()).toBe('/users/me/Vault')
    expect(text('[data-dt2-obsidian]')).toContain('只读库里的文件，不改也不写')
    expect(text('[data-dt2-obsidian]')).toContain('MinerU 等工具从 PDF 转出来的书')
    expect(document.querySelector('[data-dt2-action="obsidian-up"]')).not.toBeNull()
    expect(($('[data-dt2-action="obsidian-import-picked"]') as HTMLButtonElement).disabled).toBe(true)
    expect(text('[data-dt2-action="obsidian-import-picked"]')).toBe('放进选中的 0 篇')
    expect([sizeOf(2048), sizeOf(3_500_000), sizeOf(512), lastOf('/users/me/Vault'), lastOf('C:\\Users\\me\\Notes'), lastOf('/')]).toEqual(['2 KB', '3.3 MB', '512 B', 'Vault', 'Notes', '/'])
  })
  it('点文件夹进去，按 parent 回上一级；到了根就没有上一级，空文件夹说没有笔记', async () => {
    await render(<ObsidianPicker />)
    await settle()
    await press('[data-dt2-action="obsidian-folder"]')
    expect(sent('obsidian/list').at(-1)?.body).toEqual({ path: '/users/me/Vault/数学教材' })
    expect(where()).toBe('/users/me/Vault/数学教材')
    await press('[data-dt2-action="obsidian-up"]')
    expect(sent('obsidian/list').at(-1)?.body).toEqual({ path: '/users/me/Vault' })
    for (const up of ['/users/me', '/users', '/']) {
      await press('[data-dt2-action="obsidian-up"]')
      expect(sent('obsidian/list').at(-1)?.body).toEqual({ path: up })
    }
    expect(where()).toBe('/')
    expect(document.querySelector('[data-dt2-action="obsidian-up"]')).toBeNull()
    expect(text('[data-dt2-obsidian]')).toContain('这个文件夹里没有笔记')
  })
  it('选「其他文件夹」：写一个路径打开；找不到时说原因，上一个列表还留着；换个路径就没事了', async () => {
    await render(<ObsidianPicker />)
    await settle()
    await choose('other')
    expect(document.querySelector('[data-dt2-input="obsidian-path"]')).not.toBeNull()
    expect(($('[data-dt2-action="obsidian-open"]') as HTMLButtonElement).disabled).toBe(true)
    await write($('[data-dt2-input="obsidian-path"]'), '/nope/notes')
    fail = 'not-found'
    await press('[data-dt2-action="obsidian-open"]')
    expect(sent('obsidian/list').at(-1)?.body).toEqual({ path: '/nope/notes' })
    expect(text('[role="alert"]')).toBe('找不到这个路径。看看是不是写错了，或者文件夹挪走了。')
    expect(where()).toBe('/users/me/Vault')
    fail = undefined
    await press('[data-dt2-action="obsidian-open"]')
    expect(where()).toBe('/nope/notes')
    expect(document.querySelector('[role="alert"]')).toBeNull()
  })
  it('回车也能打开；写了个相对路径，宿主说 invalid-input，这里照着说', async () => {
    await render(<ObsidianPicker />)
    await settle()
    await choose('other')
    await write($('[data-dt2-input="obsidian-path"]'), 'Documents/Notes')
    fail = 'invalid-input'
    await act(async () => { $('[data-dt2-input="obsidian-path"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
    await settle()
    expect(sent('obsidian/list').at(-1)?.body).toEqual({ path: 'Documents/Notes' })
    expect(text('[role="alert"]')).toBe('要写从根目录起的完整路径，比如 /Users/me/Notes。')
  })
  it('没装 Obsidian：一个库都没有，就直接写路径，说一声', async () => {
    vaults = []
    await render(<ObsidianPicker />)
    await settle()
    expect(sent('obsidian/vaults')).toHaveLength(1)
    expect(text('[data-dt2-obsidian]')).toContain('没找到 Obsidian 的库')
    expect(document.querySelector('[data-dt2-input="obsidian-path"]')).not.toBeNull()
    expect(sent('obsidian/list')).toHaveLength(0)
  })
  it('导入整个文件夹：交给桌上去读，框就收起；读完那一份在桌上，是 text，全勾上', async () => {
    const onDone = vi.fn()
    await render(<ObsidianPicker onDone={onDone} />)
    await settle()
    await press('[data-dt2-action="obsidian-import-folder"]')
    expect(sent('obsidian/import')).toEqual([{ path: 'obsidian/import', body: { path: '/users/me/Vault' } }])
    expect(patience).toBeGreaterThanOrEqual(120_000)
    expect(onDone).toHaveBeenCalledTimes(1)
    await settle()
    const [paper] = traysNow().papers
    expect([paper?.name, paper?.book?.id, paper?.book?.kind, paper?.chosen]).toEqual(['数值计算', NOTES.id, 'text', [1]])
    expect(sent('obsidian/import')).toHaveLength(1)
  })
  it('勾了两篇放进选中的：picks 是相对当前文件夹的名字；去掉开头几行也一起带上', async () => {
    await render(<ObsidianPicker />)
    await settle()
    await press('[data-dt2-action="obsidian-folder"]')
    await tick('[data-dt2-note="线性代数.md"] input')
    await tick('[data-dt2-note="微积分.md"] input')
    expect(text('[data-dt2-action="obsidian-import-picked"]')).toBe('放进选中的 2 篇')
    expect(($('[data-dt2-action="obsidian-import-picked"]') as HTMLButtonElement).disabled).toBe(false)
    await write($('[data-dt2-obsidian] input[type="number"]'), '3')
    await press('[data-dt2-action="obsidian-import-picked"]')
    expect(sent('obsidian/import')).toEqual([{ path: 'obsidian/import', body: { path: '/users/me/Vault/数学教材', picks: ['线性代数.md', '微积分.md'], drop: 3 } }])
  })
  it('换一个文件夹，勾的就清掉；去掉的行数负数当 0，超过上限按上限', async () => {
    await render(<ObsidianPicker />)
    await settle()
    await tick('[data-dt2-note="线性代数.md"] input')
    await press('[data-dt2-action="obsidian-folder"]')
    expect(text('[data-dt2-action="obsidian-import-picked"]')).toBe('放进选中的 0 篇')
    expect(($('[data-dt2-action="obsidian-import-picked"]') as HTMLButtonElement).disabled).toBe(true)
    await write($('[data-dt2-obsidian] input[type="number"]'), '-5')
    await press('[data-dt2-action="obsidian-import-folder"]')
    expect(sent('obsidian/import')[0]?.body).toEqual({ path: '/users/me/Vault/数学教材' })
    await write($('[data-dt2-obsidian] input[type="number"]'), '99999')
    await press('[data-dt2-action="obsidian-import-folder"]')
    expect(sent('obsidian/import')[1]?.body).toEqual({ path: '/users/me/Vault/数学教材', drop: 5000 })
  })
  it('读岔了：Obsidian 的那份照 Obsidian 的话说，网上的课还说原来那句，不串', async () => {
    fail = 'invalid-input'
    await render(<PaperPicker want topic="" />)
    await act(async () => { addObsidian('Vault', { path: 'Notes' }); addWeb('某门课', 'https://example.com', { url: 'https://example.com' }) })
    await settle()
    const said = [...document.querySelectorAll('.dt2-paper-head [role="alert"]')].map((el) => el.textContent)
    expect(said).toEqual(['要写从根目录起的完整路径，比如 /Users/me/Notes。', '没读成，再放一次试试。'])
  })
  it('英文界面也齐全', async () => {
    setLocale('en')
    await render(<ObsidianPicker />)
    await settle()
    const all = text('[data-dt2-obsidian]')
    for (const words of ['Pick notes from a vault', 'Files are only read, never changed.', 'Files converted from a PDF often start with garbled cover pages.', 'Import 0 selected', 'Import this folder', 'Another folder…', 'Skip the first', 'lines']) expect(all).toContain(words)
  })
})

describe('选教材那一步', () => {
  it('五个选项：「从 Obsidian 选」排在「照网上的课学」前面，「不用书」还在最后，编号没变', async () => {
    const course = { sessionId: 'a', locale: 'zh', topic: '操作系统' }
    const { root } = await render(<FindBooks course={course as never} selection={{ step: 'ask' } as never} />)
    const options = [...document.querySelectorAll<HTMLElement>('[data-dt2-book-choice]')]
    expect(options.map((el) => [el.dataset.dt2BookChoice, el.textContent])).toEqual([['0', 'A我有书，放进来'], ['1', 'B帮我找一本'], ['4', 'C从 Obsidian 选'], ['3', 'D照网上的一门课学'], ['2', 'E不用书，直接讲']])
    expect(document.querySelector('[data-dt2-obsidian]')).toBeNull()
    await press('[data-dt2-book-choice="4"]')
    // 选了它就当「我有书」：到了自己放书那一步，框已经开着
    await act(async () => { root.render(<FindBooks course={course as never} selection={{ step: 'own' } as never} />) })
    await settle()
    expect(document.querySelector('[data-dt2-obsidian]')).not.toBeNull()
    expect($('[data-dt2-action="obsidian-toggle"]').getAttribute('aria-expanded')).toBe('true')
    expect(sent('obsidian/list')).toHaveLength(1)
    await press('[data-dt2-action="obsidian-toggle"]')
    expect(document.querySelector('[data-dt2-obsidian]')).toBeNull()
    expect($('[data-dt2-action="obsidian-toggle"]').getAttribute('aria-expanded')).toBe('false')
    // 不在自己放书那一步，框关着就不露这个按钮；开着才露
    await act(async () => { root.render(<FindBooks course={course as never} selection={{ step: 'find' } as never} />) })
    expect(document.querySelector('[data-dt2-action="obsidian-toggle"]')).toBeNull()
    await act(async () => { root.render(<FindBooks course={course as never} selection={{ step: 'own' } as never} />) })
    expect($('[data-dt2-action="obsidian-toggle"]').textContent).toBe('从 Obsidian 选')
  })
})
describe('主页的开始表单上也有入口', () => {
  it('点了「从 Obsidian 选」才摊开选择器，库先替他列好；选教材那一页自己有入口，这里不再放一个', async () => {
    await render(<PaperPicker want topic="" />)
    expect(document.querySelector('[data-dt2-obsidian]')).toBeNull()
    await press('[data-dt2-action="obsidian-open-home"]')
    expect($('[data-dt2-obsidian]')).toBeTruthy()
    expect(text('[data-dt2-obsidian]')).toContain('Vault')
    expect(asked.map((one) => one.path)).toEqual(['obsidian/vaults', 'obsidian/list'])
    await render(<PaperPicker textbook topic="" />)
    expect(document.querySelectorAll('[data-dt2-action="obsidian-open-home"]').length).toBe(1)
  })
})