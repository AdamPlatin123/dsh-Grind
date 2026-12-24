// @vitest-environment jsdom
/**
 * 共享 store（`src/client/goal-store.ts`）里读取和写操作的先后。
 *
 * 所有请求（包括 `GET /goal`）都先挂起，由测试决定谁先回，这样才能摆出「读取先发出，写操作成功，旧读取最后才到」。
 * 画面用整块白板（`BoardView`）核对：旧读取不能让起草按钮再冒出来，也不能让白板退回诊断页。
 */
import type { ReactNode } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { refreshGoal, resetClientStoreForTests, useBoardSignal } from '../src/client/goal-store.js'
import { BoardView } from '../src/client/views/board.js'
import type { GoalView } from '../src/model/derive.js'
import { goalView, V1 } from './outline-fixtures.js'

const SESSION = 'sess-1'
const READ = `/goal?sessionId=${SESSION}`
const END = '/diagnosis/end'
const DRAFT = '/blueprint/draft'

/** 诊断结束、还没有大纲；诊断中；已经有大纲草稿。 */
const READY = goalView([])
const DIAGNOSING: GoalView = { ...READY, phase: 'diagnosing', diagnosisComplete: false }
delete (DIAGNOSING as { diagnosisCompleteReason?: unknown }).diagnosisCompleteReason
const DRAFTED = goalView([V1])

const goal = (view: GoalView, tutorRunning: boolean) => ({ ok: true, view, tutorRunning })

/* ------------------------------------------------------------- 假宿主 */

interface Pending {
  readonly path: string
  readonly reply: (status: number, body: unknown) => void
}
let waiting: Pending[] = []
const pending = (): string[] => waiting.map((request) => request.path)

function fakeFetch(url: string): Promise<Response> {
  return new Promise((resolve) => {
    waiting.push({
      path: url.replace('/diagnostic-tutor/api', ''),
      reply: (status, body) => resolve(
        new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
      ),
    })
  })
}

/** 回这个地址最早一个还没回的请求，等画面跟上。 */
async function reply(path: string, status: number, body: unknown): Promise<void> {
  const index = waiting.findIndex((request) => request.path === path)
  expect(index, `${path} 应该在等回复`).toBeGreaterThanOrEqual(0)
  const [request] = waiting.splice(index, 1)
  await act(async () => {
    request!.reply(status, body)
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

/* ------------------------------------------------------------- 页面 */

let root: Root
let host: HTMLElement

const find = (selector: string) => host.querySelector<HTMLElement>(selector)
const button = (action: string) => host.querySelector<HTMLButtonElement>(`[data-dt2-action="${action}"]`)
const onResultPage = () => find('[data-dt2-result]') !== null && button('end-diagnosis') === null
const outlinePhase = () => find('[data-dt2-outline]')?.dataset.dt2Outline

async function click(action: string): Promise<void> {
  expect(button(action)?.disabled, `${action} 应该能点`).toBe(false)
  await act(async () => { button(action)!.click() })
}

/** 打开白板并读到第一份状态，再发一个读取让它停在半路：后面的写操作都发生在它发出之后。 */
async function openWithReadInProgress(view: GoalView): Promise<void> {
  await act(async () => { root.render(<BoardView sessionId={SESSION} variant="embedded" />) })
  await reply(READ, 200, goal(view, false))
  await act(async () => { void refreshGoal(SESSION) })
  expect(pending()).toEqual([READ])
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
  waiting = []
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  resetClientStoreForTests()
  vi.unstubAllGlobals()
})

describe('a read sent before a write', () => {
  it('cannot bring the draft button back after the tutor was asked to draft', async () => {
    await openWithReadInProgress(READY)
    await click('request-draft')
    await reply(DRAFT, 200, { ok: true, prompted: true })
    expect(button('request-draft')).toBeNull()

    await reply(READ, 200, goal(READY, false))
    expect(button('request-draft')).toBeNull()
    // 作废以后补读一次，补读的结果照常显示
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(DRAFTED, true))
    expect(outlinePhase()).toBe('blueprint-draft')
    expect(pending()).toEqual([])
  })

  it.each([
    ['an old result', 200, goal(DIAGNOSING, false)],
    ['an error', 500, { ok: false, error: { code: 'internal', message: 'disk full' } }],
  ] as const)('cannot undo the end of the diagnosis when it comes back with %s', async (_what, status, body) => {
    await openWithReadInProgress(DIAGNOSING)
    await click('end-diagnosis')
    await reply(END, 200, { ok: true, view: READY, prompted: true })
    expect(onResultPage()).toBe(true)

    await reply(READ, status, body)
    expect(onResultPage()).toBe(true)
    expect(button('request-draft')).toBeNull()
    expect(find('[role="alert"]')).toBeNull()
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(DRAFTED, true))
    expect(outlinePhase()).toBe('blueprint-draft')
    expect(pending()).toEqual([])
  })

  it('is read again only once after two writes in a row', async () => {
    await openWithReadInProgress(DIAGNOSING)
    await click('end-diagnosis')
    await reply(END, 200, { ok: true, view: READY, prompted: false })
    await click('request-draft')
    await reply(DRAFT, 200, { ok: true, prompted: true })

    await reply(READ, 200, goal(DIAGNOSING, false))
    expect(onResultPage()).toBe(true)
    expect(button('request-draft')).toBeNull()
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(READY, true))
    expect(onResultPage()).toBe(true)
    expect(button('request-draft')).toBeNull()
    expect(pending()).toEqual([])
  })

  it('settles when the second write lands during the extra read', async () => {
    await openWithReadInProgress(DIAGNOSING)
    await click('end-diagnosis')
    await reply(END, 200, { ok: true, view: READY, prompted: false })
    await reply(READ, 200, goal(DIAGNOSING, false))
    expect(onResultPage()).toBe(true)

    // 补读还在路上，又请导师起草：补读也作废，再读一次就停
    await click('request-draft')
    await reply(DRAFT, 200, { ok: true, prompted: true })
    await reply(READ, 200, goal(READY, false))
    expect(button('request-draft')).toBeNull()
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(DRAFTED, false))
    expect(outlinePhase()).toBe('blueprint-draft')
    expect(pending()).toEqual([])
  })
})

describe('a refresh while a read is in progress', () => {
  it('waits for a read sent after the phase error, not for the older one', async () => {
    await openWithReadInProgress(READY)
    await click('request-draft')
    await reply(DRAFT, 400, { ok: false, error: { code: 'phase-error', message: 'a draft already exists' } })
    expect(button('request-draft')?.disabled).toBe(true)

    // 旧读取回来了，还没有大纲：按钮继续锁着，等新发出的那一次
    await reply(READ, 200, goal(READY, false))
    expect(button('request-draft')?.disabled).toBe(true)
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(DRAFTED, false))
    expect(outlinePhase()).toBe('blueprint-draft')
    expect(pending()).toEqual([])
  })

  it('is done when its own read comes back, even if more refreshes keep coming', async () => {
    await openWithReadInProgress(READY)
    const done = vi.fn()
    void refreshGoal(SESSION).then(done)
    await reply(READ, 200, goal(READY, true))
    expect(done).not.toHaveBeenCalled()

    // 等的那次还在路上，又有新的刷新排在后面；那次失败了也算有结果
    void refreshGoal(SESSION)
    await reply(READ, 500, { ok: false, error: { code: 'internal', message: 'disk full' } })
    expect(done).toHaveBeenCalledTimes(1)
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(DRAFTED, false))
    expect(pending()).toEqual([])
  })

  it('waits for the next read when a write makes its own read out of date', async () => {
    await openWithReadInProgress(DIAGNOSING)
    const done = vi.fn()
    void refreshGoal(SESSION).then(done)
    await reply(READ, 200, goal(DIAGNOSING, false))
    await click('end-diagnosis')
    await reply(END, 200, { ok: true, view: READY, prompted: true })

    await reply(READ, 200, goal(DIAGNOSING, false))
    expect(done).not.toHaveBeenCalled()
    await reply(READ, 200, goal(DRAFTED, false))
    expect(done).toHaveBeenCalledTimes(1)
    expect(pending()).toEqual([])
  })

  it('reads once more when the board signal changes meanwhile', async () => {
    function Signal({ rev }: { readonly rev: number }): ReactNode {
      useBoardSignal(SESSION, () => rev)
      return null
    }
    for (const rev of [1, 2, 3]) await act(async () => { root.render(<Signal rev={rev} />) })
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(READY, true))
    expect(pending()).toEqual([READ])
    await reply(READ, 200, goal(READY, true))
    expect(pending()).toEqual([])
  })
})

describe('when the tutor stopped halfway', () => {
  it('offers one button that calls it again, and says so when that does not reach it', async () => {
    await act(async () => { root.render(<BoardView sessionId={SESSION} variant="embedded" />) })
    await reply(READ, 200, goal(DIAGNOSING, false))
    await click('call-again')
    expect(button('call-again')?.disabled).toBe(true)
    await reply('/nudge', 200, { ok: true, view: DIAGNOSING, prompted: false })
    expect(find('[data-dt2-not-prompted]')).not.toBeNull()
    await click('call-again')
    await reply('/nudge', 200, { ok: true, view: DIAGNOSING, prompted: true })
    expect(find('[data-dt2-not-prompted]')).toBeNull()
    expect(button('call-again')).toBeNull()
  })
})
