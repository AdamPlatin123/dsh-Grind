// @vitest-environment jsdom
/**
 * 大纲区和「结束诊断」的交互：把整块白板（`BoardView`）挂到 jsdom 里，真的点击、输入、按回车。
 *
 * 宿主用假的 `fetch` 代替：`GET /goal` 立刻返回 `server.view` 和 `server.tutorRunning`（不设就不给这个字段，
 * 界面按导师在跑处理）；其他请求先挂起，由测试决定什么时候、怎么回，
 * 这样才能摆出「请求还没回来时又发生了别的事」。试算结果用宿主同一个 `applyLearnerOps` 算，不是编的。
 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { refreshGoal, resetClientStoreForTests } from '../src/client/goal-store.js'
import { fill, getLocale, getText, setLocale } from '../src/client/text.js'
import { BoardView } from '../src/client/views/board.js'
import { applyLearnerOps, blueprintStats } from '../src/model/blueprint.js'
import type { GoalView } from '../src/model/derive.js'
import type { Blueprint, LearnerOp } from '../src/model/schema.js'
import { goalView, record, TUTOR_MODULES, V1, V2 } from './outline-fixtures.js'

const SESSION = 'sess-1'
const copy = getText('zh')
/** 导师在后台写入的第 2、3 版：第一课换了课名，表格里一眼能认出是哪一版。 */
const tutorRev = (rev: number): Blueprint => record(rev, 'tutor', applyLearnerOps(TUTOR_MODULES, [
  { op: 'rename-lesson', lessonId: 'l-index', title: `导师第 ${rev} 版的下标课` },
]), `第 ${rev} 版`)
const T2 = tutorRev(2)
const T3 = tutorRev(3)

const rename = (lessonId: string, title: string): LearnerOp => ({ op: 'rename-lesson', lessonId, title })
const minutes = (lessonId: string, n: number): LearnerOp => ({ op: 'set-minutes', lessonId, minutes: n })

/* ------------------------------------------------------------- 假宿主 */

interface Sent {
  readonly path: string
  readonly body: Record<string, unknown>
  readonly reply: (status: number, body: unknown) => void
}

const server: { view: GoalView; tutorRunning: boolean | undefined; sent: Sent[]; waiting: Sent[] } = {
  view: goalView([V1]), tutorRunning: undefined, sent: [], waiting: [],
}

function fakeFetch(url: string, init?: RequestInit): Promise<Response> {
  const path = url.replace('/diagnostic-tutor/api', '')
  const response = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  // JSON 里没有 undefined，不设 tutorRunning 就等于宿主没给这个字段
  if (path.startsWith('/goal?')) {
    return Promise.resolve(response(200, { ok: true, view: server.view, tutorRunning: server.tutorRunning }))
  }
  return new Promise((resolve) => {
    const request: Sent = {
      path,
      body: init?.body == null ? {} : JSON.parse(String(init.body)) as Record<string, unknown>,
      reply: (status, body) => resolve(response(status, body)),
    }
    server.sent.push(request)
    server.waiting.push(request)
  })
}

/** 回最早一个还没回的请求，并核对它的地址。 */
async function reply(path: string, status: number, body: unknown): Promise<void> {
  const request = server.waiting.shift()
  expect(request?.path).toBe(path)
  await act(async () => { request!.reply(status, body) })
}

const refuse = (path: string, code: string, issues: readonly unknown[] = []): Promise<void> =>
  reply(path, code === 'invalid-input' ? 400 : 409, { ok: false, error: { code, message: `English: ${code}`, issues } })

/** 像宿主那样回最早一个试算：在它声明的基准版上应用全部改动。 */
async function acceptPreview(): Promise<void> {
  const { ops } = server.waiting[0]!.body as unknown as { ops: LearnerOp[] }
  const modules = applyLearnerOps(TUTOR_MODULES, ops)
  await reply('/blueprint/preview', 200, { ok: true, modules, warnings: [], ...blueprintStats(modules) })
}

/** 后台有了变化（导师写入新版本等），白板照常刷新。 */
async function boardRefreshes(view: GoalView): Promise<void> {
  server.view = view
  await act(async () => { await refreshGoal(SESSION) })
}

const previews = () => server.sent.filter((r) => r.path === '/blueprint/preview').map((r) => r.body)

/* ------------------------------------------------------------- 页面操作 */

let root: Root
let host: HTMLElement

async function mount(view: GoalView, sessionId = SESSION): Promise<void> {
  server.view = view
  await act(async () => { root.render(<BoardView sessionId={sessionId} variant="embedded" />) })
}

const find = <T extends HTMLElement>(selector: string): T | null => host.querySelector<T>(selector)
function get<T extends HTMLElement>(selector: string): T {
  const element = find<T>(selector)
  expect(element, selector).not.toBeNull()
  return element!
}
const button = (action: string) => get<HTMLButtonElement>(`[data-dt2-action="${action}"]`)
const titleInput = (id: string) => get<HTMLInputElement>(`[data-dt2-lesson="${id}"] .dt2-ol-title input`)
const minutesInput = (id: string) => get<HTMLInputElement>(`[data-dt2-lesson="${id}"] input[type="number"]`)
const meta = () => get('[data-dt2-outline-meta]').textContent!
const message = () => find('[data-dt2-outline-message]')?.textContent
const rowErrors = () => [...host.querySelectorAll<HTMLElement>('[data-dt2-row-error]')].map((e) => [e.dataset.dt2RowError, e.textContent])

async function click(action: string): Promise<void> {
  expect(button(action).disabled, `${action} 应该能点`).toBe(false)
  await act(async () => { button(action).click() })
}

/** 直接写入内容并发出 input 事件，不管焦点在哪，也不管有没有锁住（自动填充、浏览器扩展就是这样）。 */
function write(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input) as object, 'value')!.set!.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

/** 往输入框里打字，还没提交。 */
function type(input: HTMLInputElement, value: string): void {
  input.focus()
  write(input, value)
}

async function edit(input: HTMLInputElement, value: string): Promise<void> {
  await act(async () => { type(input, value) })
  await act(async () => { input.blur() })
}

const leave = (input: HTMLInputElement): boolean => input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))

/** 几格改动在同一瞬间提交，都抢在界面锁住之前：正常点按做不到，用来核对排队。 */
async function editTogether(...cells: ReadonlyArray<readonly [HTMLInputElement, string]>): Promise<void> {
  for (const [input, value] of cells) await act(async () => { write(input, value) })
  await act(async () => { for (const [input] of cells) leave(input) })
}

async function press(input: HTMLInputElement, init: KeyboardEventInit): Promise<void> {
  await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init })) })
}

const initialLocale = getLocale()
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
  setLocale('zh')
  server.tutorRunning = undefined
  server.sent = []
  server.waiting = []
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  resetClientStoreForTests()
  vi.unstubAllGlobals()
})
afterAll(() => setLocale(initialLocale))

/* ------------------------------------------------------------- 大纲区 */

describe('editing: trying out changes', () => {
  beforeEach(async () => {
    await mount(goalView([V1]))
    await click('edit-outline')
  })

  it('sends every accepted change plus the new one, against the revision being edited', async () => {
    await edit(titleInput('l-index'), '下标')
    await acceptPreview()
    await edit(minutesInput('l-for'), '50')
    await acceptPreview()
    const base = { sessionId: SESSION, basedOnRev: 1 }
    expect(previews()).toEqual([
      { ...base, ops: [rename('l-index', '下标')] },
      { ...base, ops: [rename('l-index', '下标'), minutes('l-for', 50)] },
    ])
    expect(meta()).toContain(`${fill(copy.outlineDraftRev, { rev: 1 })} · ${copy.outlineEditing}`)
    expect(host.textContent).toContain(fill(copy.editPending, { n: 2 }))
    expect([titleInput('l-index').value, minutesInput('l-for').value]).toEqual(['下标', '50'])
  })

  it('locks the table while a request is running, without dropping the keyboard focus', async () => {
    // 改完第一课按 Tab 移到第二课：失焦触发试算，第二课的输入框锁住但焦点还在
    await act(async () => { type(titleInput('l-index'), '下标') })
    await act(async () => { titleInput('l-methods').focus() })
    const inputs = () => [...host.querySelectorAll<HTMLInputElement>('.dt2-ol-table input')]
    const ops = () => [...host.querySelectorAll<HTMLButtonElement>('[data-dt2-op="delete"]')]
    expect(inputs()).toHaveLength(8)
    expect(inputs().every((i) => i.readOnly && !i.disabled)).toBe(true)
    expect(ops().every((b) => b.disabled)).toBe(true)
    expect(button('save-version').disabled).toBe(true)
    expect(document.activeElement).toBe(titleInput('l-methods'))
    await acceptPreview()
    expect(inputs().some((i) => i.readOnly)).toBe(false)
    expect(ops().some((b) => b.disabled)).toBe(false)
    expect(document.activeElement).toBe(titleInput('l-methods'))
  })

  it('submits a change once, however often its cell is revisited while the request is running', async () => {
    const input = titleInput('l-index')
    await edit(input, '下标')
    // 锁住的格子仍能聚焦：Shift+Tab 回来再离开、按回车，都不能把同一项改动再交一次
    await act(async () => { input.focus() })
    await act(async () => { titleInput('l-methods').focus() })
    await act(async () => { input.focus() })
    await press(input, {})
    expect(document.activeElement).toBe(input)
    await act(async () => { input.blur() })
    expect(previews()).toHaveLength(1)
    await acceptPreview()
    expect(previews()).toHaveLength(1)
    expect(server.waiting).toEqual([])
    expect(host.textContent).toContain(fill(copy.editPending, { n: 1 }))
    await click('save-version')
    expect(server.sent.at(-1)!.body).toMatchObject({ ops: [rename('l-index', '下标')] })
  })

  it('ignores text pushed into a locked cell by autofill or an extension', async () => {
    await edit(titleInput('l-index'), '下标')
    await edit(titleInput('l-for'), '自动填充')
    expect(titleInput('l-for').value).toBe('用 for 遍历列表')
    await acceptPreview()
    expect(previews()).toHaveLength(1)
  })

  it('tries queued changes one at a time, in order', async () => {
    await editTogether([titleInput('l-index'), '下标'], [titleInput('l-for'), '遍历'])
    expect(previews()).toHaveLength(1)
    await acceptPreview()
    expect(previews()[1]).toMatchObject({ ops: [rename('l-index', '下标'), rename('l-for', '遍历')] })
    await acceptPreview()
    expect(host.textContent).toContain(fill(copy.editPending, { n: 2 }))
  })

  it('stops at the first rejected change: keeps its message, drops the rest, replays nothing later', async () => {
    await editTogether([titleInput('l-index'), '太长的课名'], [titleInput('l-for'), '遍历'])
    await refuse('/blueprint/preview', 'invalid-input', [{ code: 'too_big', path: 'ops[0].title', message: 'Too big' }])
    expect(previews()).toHaveLength(1)
    expect(rowErrors()).toEqual([['l-index', copy.issueTitle]])
    expect([titleInput('l-index').value, titleInput('l-for').value]).toEqual(['下标从 0 开始', '用 for 遍历列表'])
    expect(button('save-version').disabled).toBe(true)

    await edit(minutesInput('l-for'), '50')
    expect(previews()[1]).toMatchObject({ ops: [minutes('l-for', 50)] })
    expect(rowErrors()).toEqual([])
  })

  it('drops local changes and shows the latest version when the host reports a conflict', async () => {
    await edit(titleInput('l-index'), '下标')
    server.view = goalView([V1, T2])
    await refuse('/blueprint/preview', 'revision-conflict')
    expect(message()).toBe(copy.conflictNotice)
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 2 }))
    expect(find('.dt2-ol-table input')).toBeNull()
    // 冲突说明不是重排提示：又来一版也不会自己消失
    await boardRefreshes(goalView([V1, T2, T3]))
    expect(message()).toBe(copy.conflictNotice)
    await boardRefreshes(goalView([V1, T2]))
    // 冲突后能在新版本上接着改
    await click('edit-outline')
    expect(message()).toBeUndefined()
    await edit(titleInput('l-for'), '遍历')
    expect(previews()[1]).toMatchObject({ basedOnRev: 2, ops: [rename('l-for', '遍历')] })
  })
})

describe('editing: while saving', () => {
  beforeEach(async () => {
    await mount(goalView([V1]))
    await click('edit-outline')
    await edit(titleInput('l-index'), '下标')
    await acceptPreview()
  })

  it('takes no change while saving, and never replays one after the save fails', async () => {
    // 一格改动和点「保存」撞在同一瞬间，抢在界面锁住之前：不收，并把输入框还原，屏幕上不留没生效的字
    await act(async () => { write(titleInput('l-for'), '抢进来的改动') })
    await act(async () => {
      button('save-version').click()
      leave(titleInput('l-for'))
    })
    expect(titleInput('l-for').value).toBe('用 for 遍历列表')
    expect(titleInput('l-for').readOnly).toBe(true)
    // 说明也锁住：保存成功后会清空，这时候打的字留不下来
    expect(get<HTMLInputElement>(`[aria-label="${copy.saveNoteLabel}"]`).readOnly).toBe(true)
    await reply('/blueprint/edit', 500, { ok: false, error: { code: 'internal', message: 'disk full' } })
    expect(message()).toBe('disk full')
    expect(previews()).toHaveLength(1)
    // 已接受的改动还在，可以接着改、再保存
    expect(titleInput('l-index').value).toBe('下标')
    await edit(minutesInput('l-for'), '50')
    expect(previews()[1]).toMatchObject({ ops: [rename('l-index', '下标'), minutes('l-for', 50)] })
    await acceptPreview()
    await click('save-version')
    expect(server.sent.at(-1)!.body).toEqual({
      sessionId: SESSION, basedOnRev: 1, ops: [rename('l-index', '下标'), minutes('l-for', 50)],
    })
  })

  it('leaves edit mode on the new version without mistaking it for someone else’s', async () => {
    await click('save-version')
    const saved = record(2, 'learner', applyLearnerOps(TUTOR_MODULES, [rename('l-index', '下标')]), '')
    server.view = goalView([V1, saved])
    await reply('/blueprint/edit', 200, { ok: true, view: server.view })
    expect(message()).toBeUndefined()
    expect(find('.dt2-ol-table input')).toBeNull()
    expect(meta()).toContain(`${fill(copy.outlineDraftRev, { rev: 2 })} · ${copy.author_learner}`)
  })

  it('recovers from a save conflict on the latest version', async () => {
    await click('save-version')
    server.view = goalView([V1, T2])
    await refuse('/blueprint/edit', 'revision-conflict')
    expect(message()).toBe(copy.conflictNotice)
    expect(get('[data-dt2-lesson="l-index"]').textContent).toContain('导师第 2 版的下标课')
    await click('edit-outline')
    expect(titleInput('l-index').value).toBe('导师第 2 版的下标课')
    expect(button('save-version').disabled).toBe(true)
  })
})

describe('editing: while a replan request is being sent', () => {
  it('takes no change, and never replays one afterwards', async () => {
    await mount(goalView([V1]))
    await click('edit-outline')
    await click('open-replan')
    const request = get<HTMLTextAreaElement>('[data-dt2-replan] textarea')
    await act(async () => { write(request, '每课短一点') })
    await act(async () => { write(titleInput('l-for'), '抢进来的改动') })
    await act(async () => {
      button('send-replan').click()
      leave(titleInput('l-for'))
    })
    expect(request.readOnly).toBe(true)
    expect(titleInput('l-for').value).toBe('用 for 遍历列表')
    // 锁住之后再改也一样
    await edit(titleInput('l-index'), '锁住之后的改动')
    expect(titleInput('l-index').value).toBe('下标从 0 开始')
    expect(server.sent.map((r) => [r.path, r.body])).toEqual([
      ['/blueprint/replan', { sessionId: SESSION, request: '每课短一点' }],
    ])
    await reply('/blueprint/replan', 200, { ok: true, prompted: true })
    expect(message()).toBe(copy.replanSent)
    expect(previews()).toEqual([])
    // 之后的改动只带它自己
    await edit(minutesInput('l-for'), '50')
    expect(previews()).toEqual([{ sessionId: SESSION, basedOnRev: 1, ops: [minutes('l-for', 50)] }])
  })
})

describe('the “sent to the tutor” message', () => {
  const REPLAN = '/blueprint/replan'

  beforeEach(async () => {
    await mount(goalView([V1]))
    await click('open-replan')
    await act(async () => { write(get<HTMLTextAreaElement>('[data-dt2-replan] textarea'), '每课短一点') })
    await click('send-replan')
  })

  it('stays until the new version shows up, then goes away by itself', async () => {
    await reply(REPLAN, 200, { ok: true, prompted: true })
    expect(message()).toBe(copy.replanSent)
    // 版本没变的刷新（轮询）不收
    await boardRefreshes(goalView([V1]))
    expect(message()).toBe(copy.replanSent)
    await boardRefreshes(goalView([V1, T2]))
    expect(message()).toBeUndefined()
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 2 }))
  })

  it('stays when the learner saves a version elsewhere, until the tutor’s version shows up', async () => {
    await reply(REPLAN, 200, { ok: true, prompted: true })
    // 学习者在右侧栏镜像里自己存了一版，导师还没写回
    await boardRefreshes(goalView([V1, V2]))
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 2 }))
    expect(message()).toBe(copy.replanSent)
    await boardRefreshes(goalView([V1, V2, T3]))
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 3 }))
    expect(message()).toBeUndefined()
  })

  it('does not linger when the new version lands before the request returns', async () => {
    await boardRefreshes(goalView([V1, T2]))
    await reply(REPLAN, 200, { ok: true, prompted: true })
    expect(message()).toBeUndefined()
  })
})

describe('editing: the tutor writes a new version meanwhile', () => {
  beforeEach(async () => {
    await mount(goalView([V1]))
    await click('edit-outline')
  })

  it('quietly moves to the new version when nothing has been changed yet', async () => {
    await boardRefreshes(goalView([V1, T2]))
    expect(message()).toBeUndefined()
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 2 }))
    expect(titleInput('l-index').value).toBe('导师第 2 版的下标课')
    await edit(titleInput('l-for'), '遍历')
    expect(previews()[0]).toMatchObject({ basedOnRev: 2 })
  })

  it('says so at once when there are unsaved changes, instead of waiting for the next click to fail', async () => {
    await edit(titleInput('l-index'), '下标')
    await acceptPreview()
    await boardRefreshes(goalView([V1, T2]))
    expect(message()).toBe(copy.conflictNotice)
    expect(find('[data-dt2-outline-bar="edit"]')).toBeNull()
    expect(meta()).toContain(`${fill(copy.outlineDraftRev, { rev: 2 })} · ${copy.author_tutor}`)
    expect(get('[data-dt2-lesson="l-index"]').textContent).toContain('导师第 2 版的下标课')
  })

  it('never labels the trial table of one version with another version’s number', async () => {
    await edit(titleInput('l-index'), '下标')
    await acceptPreview()
    await edit(titleInput('l-for'), '遍历')
    await boardRefreshes(goalView([V1, T2]))
    // 试算还没回来：表格仍是第 1 版的试算，表头也写第 1 版
    expect(titleInput('l-index').value).toBe('下标')
    expect(meta()).toContain(`${fill(copy.outlineDraftRev, { rev: 1 })} · ${copy.outlineEditing}`)
    await acceptPreview()
    expect(message()).toBe(copy.conflictNotice)
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 2 }))
  })

  it('explains that the route changed when it was confirmed elsewhere', async () => {
    await edit(titleInput('l-index'), '下标')
    await acceptPreview()
    await boardRefreshes(goalView([V1], 'confirmed'))
    expect(message()).toBe(copy.phaseChangedNotice)
    expect(meta()).toContain(fill(copy.outlineConfirmedRev, { rev: 1 }))
  })
})

describe('confirming', () => {
  const confirms = () => server.sent.filter((r) => r.path === '/blueprint/confirm').map((r) => r.body)

  beforeEach(async () => {
    await mount(goalView([V1]))
    await click('confirm-outline')
  })

  it('confirms the version that was on screen, then turns read-only', async () => {
    await click('confirm-yes')
    expect(confirms()).toEqual([{ sessionId: SESSION, rev: 1 }])
    server.view = goalView([V1], 'confirmed')
    await reply('/blueprint/confirm', 200, { ok: true, view: server.view })
    expect(message()).toBeUndefined()
    expect(get('[data-dt2-outline]').dataset.dt2Outline).toBe('confirmed')
    expect(find('[data-dt2-confirm-step]')).toBeNull()
    expect(get('[data-dt2-confirmed-note]').textContent).toBe(copy.confirmedNote)
  })

  it('closes the confirm step when a new version arrives, so an unseen version can’t be confirmed', async () => {
    await boardRefreshes(goalView([V1, T2]))
    expect(find('[data-dt2-action="confirm-yes"]')).toBeNull()
    expect(message()).toBe(copy.confirmConflictNotice)
    expect(confirms()).toEqual([])
    // 看过新版本再确认，锁的就是新版本
    await click('confirm-outline')
    expect(message()).toBeUndefined()
    await click('confirm-yes')
    expect(confirms()).toEqual([{ sessionId: SESSION, rev: 2 }])
  })

  it('closes the confirm step whenever the board shows any other version, even a lower one', async () => {
    await boardRefreshes(goalView([V1, T2]))
    await click('confirm-outline')
    await boardRefreshes(goalView([V1]))
    expect(find('[data-dt2-confirm-step]')).toBeNull()
    expect(message()).toBe(copy.confirmConflictNotice)
  })

  it('still sends the locked version when the new one lands mid-request, and recovers from the conflict', async () => {
    await click('confirm-yes')
    await boardRefreshes(goalView([V1, T2]))
    server.view = goalView([V1, T2, T3])
    await refuse('/blueprint/confirm', 'revision-conflict')
    expect(confirms()).toEqual([{ sessionId: SESSION, rev: 1 }])
    expect(message()).toBe(copy.confirmConflictNotice)
    expect(find('[data-dt2-confirm-step]')).toBeNull()
    expect(meta()).toContain(fill(copy.outlineDraftRev, { rev: 3 }))
    expect(button('confirm-outline').disabled).toBe(false)
  })
})

describe('cell inputs', () => {
  beforeEach(async () => {
    await mount(goalView([V1]))
    await click('edit-outline')
  })

  it('submits on Enter or on leaving the cell, once', async () => {
    await act(async () => { type(titleInput('l-index'), '  下标  ') })
    expect(previews()).toHaveLength(0)
    await press(titleInput('l-index'), {})
    expect(previews()).toHaveLength(1)
    await acceptPreview()
    await edit(minutesInput('l-for'), '50')
    await acceptPreview()
    expect(previews().at(-1)).toMatchObject({ ops: [rename('l-index', '下标'), minutes('l-for', 50)] })
    expect(previews()).toHaveLength(2)
  })

  it('restores the old value for blank, unchanged or out-of-range input', async () => {
    for (const value of ['   ', '下标从 0 开始 ']) {
      await edit(titleInput('l-index'), value)
      expect(titleInput('l-index').value).toBe('下标从 0 开始')
    }
    for (const value of ['', '4', '121', '7.5', '40']) {
      await edit(minutesInput('l-index'), value)
      expect(minutesInput('l-index').value).toBe('40')
    }
    expect(previews()).toEqual([])
  })

  it('leaves Enter to the input method while composing', async () => {
    const input = titleInput('l-index')
    await act(async () => { type(input, 'xiabiao') })
    // 选字时的回车：标准写法带 isComposing，有的浏览器只给 keyCode 229
    await press(input, { isComposing: true })
    await press(input, { keyCode: 229 })
    expect(previews()).toEqual([])
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('xiabiao')
    // 选完字再按回车才提交
    await act(async () => { type(input, '下标') })
    await press(input, { keyCode: 13 })
    expect(previews()).toEqual([{ sessionId: SESSION, basedOnRev: 1, ops: [rename('l-index', '下标')] }])
  })
})

/* ------------------------------------------------------------- 还没有大纲 */

const DRAFT = '/blueprint/draft'
const draftNotice = () => find('[data-dt2-draft-notice]')?.textContent
/** 脉冲动画那一行：只有导师真的在跑才出现。 */
const working = () => find('.dt2-ol-drafting.dt2-pulse')?.textContent
const askButton = () => find<HTMLButtonElement>('[data-dt2-action="request-draft"]')

describe('no outline yet and the tutor is not running', () => {
  const READY = goalView([])
  const idle = () => find('[data-dt2-draft-idle]')?.textContent

  beforeEach(async () => {
    server.tutorRunning = false
    await mount(READY)
  })

  it('asks for a draft once, then shows the drafting line right away', async () => {
    expect(idle()).toBe(copy.outlineNotDrafted)
    expect(working()).toBeUndefined()
    await click('request-draft')
    expect(button('request-draft').disabled).toBe(true)
    expect(server.sent.map((r) => [r.path, r.body])).toEqual([[DRAFT, { sessionId: SESSION }]])
    await reply(DRAFT, 200, { ok: true, prompted: true })
    expect(working()).toBe(copy.outlineDrafting)
    expect(idle()).toBeUndefined()
    expect(askButton()).toBeNull()
    // 导师跑完还是没起草：如实说，并能再请一次
    await boardRefreshes(READY)
    expect(idle()).toBe(copy.outlineNotDrafted)
    expect(button('request-draft').disabled).toBe(false)
    await boardRefreshes(goalView([V1]))
    expect(get('[data-dt2-outline]').dataset.dt2Outline).toBe('blueprint-draft')
    expect(askButton()).toBeNull()
  })

  it('says what to do when the tutor couldn’t be reached, until the tutor runs', async () => {
    await click('request-draft')
    await reply(DRAFT, 200, { ok: true, prompted: false, promptReason: 'no live agent' })
    expect(draftNotice()).toBe(copy.draftNotPrompted)
    expect(host.textContent).not.toContain('no live agent')
    expect(button('request-draft').disabled).toBe(false)
    // 学习者在对话里发了一句，导师跑起来了
    server.tutorRunning = true
    await boardRefreshes(READY)
    expect(draftNotice()).toBeUndefined()
    expect(working()).toBe(copy.outlineDrafting)
    expect(askButton()).toBeNull()
    // 之后停下来，也不会翻出旧说明
    server.tutorRunning = false
    await boardRefreshes(READY)
    expect(draftNotice()).toBeUndefined()
    expect(idle()).toBe(copy.outlineNotDrafted)
  })

  it('moves on to the latest state when a draft already exists', async () => {
    await click('request-draft')
    server.view = goalView([V1])
    await refuse(DRAFT, 'phase-error')
    expect(get('[data-dt2-outline]').dataset.dt2Outline).toBe('blueprint-draft')
    expect(host.textContent).not.toContain('English:')
  })

  it('reports any other failure and lets the learner try again', async () => {
    await click('request-draft')
    await reply(DRAFT, 500, { ok: false, error: { code: 'internal-error', message: 'disk full' } })
    expect(get('[role="alert"]').textContent).toBe('disk full')
    expect(idle()).toBe(copy.outlineNotDrafted)
    await click('request-draft')
    expect(find('[role="alert"]')).toBeNull()
    expect(server.sent.filter((r) => r.path === DRAFT)).toHaveLength(2)
  })
})

/* ------------------------------------------------------------- 结束诊断 */

describe('ending the diagnosis', () => {
  const END = '/diagnosis/end'
  const ENDED = goalView([])
  const DIAGNOSING: GoalView = { ...ENDED, phase: 'diagnosing', diagnosisComplete: false }
  delete (DIAGNOSING as { diagnosisCompleteReason?: unknown }).diagnosisCompleteReason

  beforeEach(async () => {
    await mount(DIAGNOSING)
    await click('end-diagnosis')
  })

  it('shows the drafting line when the tutor was reached', async () => {
    await reply(END, 200, { ok: true, view: ENDED, prompted: true })
    expect(host.textContent).toContain(copy.outlineDrafting)
    expect(draftNotice()).toBeUndefined()
  })

  it('asks the learner to write in the chat when the tutor couldn’t be reached, until a draft arrives', async () => {
    await reply(END, 200, { ok: true, view: ENDED, prompted: false, promptReason: 'no live agent' })
    expect(draftNotice()).toBe(copy.draftNotPrompted)
    expect(host.textContent).not.toContain('no live agent')
    expect(host.textContent).not.toContain(copy.outlineDrafting)
    await boardRefreshes(goalView([V1]))
    expect(draftNotice()).toBeUndefined()
    expect(get('[data-dt2-outline]').dataset.dt2Outline).toBe('blueprint-draft')
  })

  it('offers the request button under the notice, and drops the notice once the tutor runs', async () => {
    await reply(END, 200, { ok: true, view: ENDED, prompted: false })
    expect(draftNotice()).toBe(copy.draftNotPrompted)
    expect(askButton()).not.toBeNull()
    server.tutorRunning = true
    await boardRefreshes(ENDED)
    expect(draftNotice()).toBeUndefined()
    expect(working()).toBe(copy.outlineDrafting)
    expect(askButton()).toBeNull()
  })

  it('lets the learner ask for a draft when the diagnosis had already ended and nobody is drafting', async () => {
    server.view = ENDED
    server.tutorRunning = false
    await refuse(END, 'phase-error')
    expect(draftNotice()).toBe(copy.diagnosisAlreadyEnded)
    await click('request-draft')
    await reply(DRAFT, 200, { ok: true, prompted: true })
    expect(draftNotice()).toBeUndefined()
    expect(working()).toBe(copy.outlineDrafting)
  })

  it('rewords the notice when the learner switches language', async () => {
    await reply(END, 200, { ok: true, view: ENDED, prompted: false })
    await act(async () => { setLocale('en') })
    expect(draftNotice()).toBe(getText('en').draftNotPrompted)
  })

  it('moves on to the latest result when the diagnosis had already ended', async () => {
    server.view = ENDED
    await refuse(END, 'phase-error')
    expect(find('[data-dt2-result]')).not.toBeNull()
    expect(draftNotice()).toBe(copy.diagnosisAlreadyEnded)
    expect(host.textContent).not.toContain('English:')
  })

  it('reports any other failure and lets the learner try again', async () => {
    await reply(END, 500, { ok: false, error: { code: 'internal', message: 'disk full' } })
    expect(get('[role="alert"]').textContent).toBe('disk full')
    await click('end-diagnosis')
    expect(server.sent.filter((r) => r.path === END)).toHaveLength(2)
    expect(find('[role="alert"]')).toBeNull()
  })

  it('does not carry the notice over to another session', async () => {
    await reply(END, 200, { ok: true, view: ENDED, prompted: false })
    expect(draftNotice()).toBe(copy.draftNotPrompted)
    // 另一个会话以前打开过、有缓存，切过去不经过加载画面，白板不会自然重来
    server.view = ENDED
    await act(async () => { await refreshGoal('sess-2') })
    await mount(ENDED, 'sess-2')
    expect(draftNotice()).toBeUndefined()
    expect(host.textContent).toContain(copy.outlineDrafting)
  })
})
