// @vitest-environment jsdom
/** 从工作区选：没有学习会话也能用主区工作区；失败重试会重新取；截断和点选走真实组件。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PaperPicker, WorkspacePicker } from '../../src/client/book/picker.js'
import { resetTrayForTests } from '../../src/client/book/tray.js'
import { bindStudyHost, resetStudyForTests, type StudyHost } from '../../src/client/study/state.js'
import { setLocale } from '../../src/client/text.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let requests: string[]
let posts: { path: string; body: unknown }[]
let replies: Record<string, () => { status: number; body: unknown }>

beforeEach(() => {
  requests = []; posts = []; replies = {}
  setLocale('zh')
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const at = new URL(url, 'http://localhost')
    const path = at.pathname.replace('/diagnostic-tutor/', '')
    requests.push(path + at.search)
    if (init?.method === 'POST') posts.push({ path, body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body })
    const reply = replies[path]?.() ?? { status: 200, body: { ok: true, files: [], truncated: false, limit: 500 } }
    return { ok: reply.status < 400, status: reply.status, json: async () => reply.body }
  })
  resetStudyForTests(); resetTrayForTests()
})

const cleanup: (() => void)[] = []
afterEach(async () => {
  await act(async () => { while (cleanup.length) cleanup.pop()!() })
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function render(element: ReactElement): Promise<HTMLElement> {
  const box = document.body.appendChild(document.createElement('div'))
  const root: Root = createRoot(box)
  cleanup.push(() => root.unmount())
  await act(async () => { root.render(element) })
  return box
}
const press = (el: HTMLElement): Promise<void> => act(async () => { el.click() })
const settled = (): Promise<void> => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
const $ = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T => {
  const el = root.querySelector<T>(selector)
  if (!el) throw new Error(`没有 ${selector}`)
  return el
}
function bind(over: Partial<StudyHost> = {}): void {
  const it: StudyHost = {
    currentSession: () => undefined,
    workspaceId: () => 'w-notes',
    isBlank: () => false,
    canOpen: () => true,
    openSession: () => {},
    ready: async () => {},
    newSession: async () => 'fresh',
    showPanel: () => {},
    ...over,
  }
  cleanup.push(bindStudyHost(it))
}

const NOTE = { path: '/w/notes/线代.md', name: '线代.md', relative: 'notes/线代.md', size: 12 }

describe('从工作区选教材', () => {
  it('教材入口的「从工作区选」按钮会展开选择器', async () => {
    bind()
    replies['book/list'] = () => ({ status: 200, body: { ok: true, books: [] } })
    const box = await render(<PaperPicker textbook />)
    expect(box.querySelector('[data-dt2-workspace]')).toBeNull()
    await press($(box, '[data-dt2-action="put-workspace"]'))
    await settled()
    expect($(box, '[data-dt2-action="put-workspace"]').getAttribute('aria-expanded')).toBe('true')
    expect($(box, '[data-dt2-workspace]').dataset.dt2Workspace).toBe('ready')
  })

  it('刚打开、没有学习或主区会话时，等工作区列表就绪后仍按工作区编号列出文件', async () => {
    let open!: () => void
    const waiting = new Promise<void>((resolve) => { open = resolve })
    const workspaceId = vi.fn(() => 'w-notes')
    bind({ workspaceId, ready: vi.fn(() => waiting) })
    replies['book/workspace-files'] = () => ({ status: 200, body: { ok: true, root: '/w', files: [NOTE], truncated: false, limit: 500 } })
    const box = await render(<WorkspacePicker onClose={() => {}} />)
    expect($(box, '[data-dt2-workspace]').dataset.dt2Workspace).toBe('loading')
    expect(requests).toEqual([])
    await act(async () => { open(); await new Promise((resolve) => setTimeout(resolve, 0)) })
    expect(workspaceId).toHaveBeenCalledTimes(1)
    expect(requests).toEqual(['book/workspace-files?workspaceId=w-notes'])
    expect($(box, '[data-dt2-workspace]').dataset.dt2Workspace).toBe('ready')
    expect($<HTMLButtonElement>(box, '[data-dt2-workspace-file]').textContent).toBe('notes/线代.md')
    expect(box.querySelector('[data-dt2-workspace-truncated]')).toBeNull()
  })

  it('超过上限时显示只列了前 500 份；点一份走现有 /import 并收起', async () => {
    bind()
    replies['book/workspace-files'] = () => ({ status: 200, body: { ok: true, root: '/w', files: [NOTE], truncated: true, limit: 500 } })
    replies['book/import'] = () => ({ status: 422, body: { ok: false, error: { code: 'type' } } })
    const onClose = vi.fn()
    const box = await render(<WorkspacePicker onClose={onClose} />)
    await settled()
    expect($(box, '[data-dt2-workspace-truncated]').textContent).toBe('只列了前 500 份')
    expect($(box, '[data-dt2-workspace-truncated]').getAttribute('role')).toBe('status')
    await press($(box, '[data-dt2-workspace-file]'))
    expect(posts).toEqual([{ path: 'book/import', body: { path: NOTE.path } }])
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('第一次取不到工作区或接口失败后，再试一次会重新取工作区和列表', async () => {
    let workspace: string | undefined
    bind({ workspaceId: () => workspace })
    replies['book/workspace-files'] = () => ({ status: 200, body: { ok: true, root: '/w', files: [NOTE], truncated: false, limit: 500 } })
    const box = await render(<WorkspacePicker onClose={() => {}} />)
    await settled()
    expect($(box, '[data-dt2-workspace]').dataset.dt2Workspace).toBe('failed')
    expect(requests).toEqual([])
    workspace = 'w-later'
    await press($(box, '[data-dt2-action="retry-workspace"]'))
    await settled()
    expect(requests).toEqual(['book/workspace-files?workspaceId=w-later'])
    expect($(box, '[data-dt2-workspace]').dataset.dt2Workspace).toBe('ready')
    expect(box.querySelectorAll('[data-dt2-workspace-file]')).toHaveLength(1)
  })
})
