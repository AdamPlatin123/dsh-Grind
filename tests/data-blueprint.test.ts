/**
 * 大纲路由（`src/client/data-blueprint.ts`）：用假的 fetch 核对路径和请求体；保存和确认把返回的 GoalView
 * 放进共享 Store，试算不碰 Store；409 / 400 抛出的 `ApiError` 带着服务端的 `code` 和 `issues`。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  confirmBlueprint, editBlueprint, fetchBlueprintRev, previewBlueprint, replanBlueprint, requestDraft,
} from '../src/client/data-blueprint.js'
import * as goalStore from '../src/client/goal-store.js'
import { ApiError } from '../src/client/request.js'
import type { GoalView } from '../src/model/derive.js'
import type { LearnerOp } from '../src/model/schema.js'

const BASE = '/diagnostic-tutor/api'
const OPS: LearnerOp[] = [{ op: 'set-minutes', lessonId: 'l-a', minutes: 40 }]
const VIEW = { phase: 'blueprint-draft', blueprint: { latestRev: 3 } } as unknown as GoalView

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** 唯一一次请求的地址、方法和解析后的请求体。 */
function sent(fetchMock: ReturnType<typeof mockFetch>) {
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0]!
  return { url, method: init?.method, body: init?.body == null ? undefined : JSON.parse(String(init.body)) as unknown }
}

async function rejection(task: Promise<unknown>): Promise<ApiError> {
  const error = await task.then(() => undefined, (err: unknown) => err)
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  goalStore.resetClientStoreForTests()
})

describe('blueprint routes', () => {
  it('previews all ops against the base revision without touching the shared store', async () => {
    const update = vi.spyOn(goalStore, 'updateView')
    const preview = { ok: true, modules: [], warnings: [{ code: 'uncovered', path: 'modules', conceptId: 'a', message: 'm' }], lessonCount: 0, totalMinutes: 0 }
    const fetchMock = mockFetch(200, preview)
    await expect(previewBlueprint({ sessionId: 'sess-1', basedOnRev: 2, ops: OPS })).resolves.toEqual(preview)
    expect(sent(fetchMock)).toEqual({
      url: `${BASE}/blueprint/preview`, method: 'POST', body: { sessionId: 'sess-1', basedOnRev: 2, ops: OPS },
    })
    expect(update).not.toHaveBeenCalled()
  })

  it('saves edits as one new version, sends the note only when there is one, and stores the returned view', async () => {
    const update = vi.spyOn(goalStore, 'updateView')
    for (const note of ['只看第二课', '', undefined]) {
      const fetchMock = mockFetch(200, { ok: true, view: VIEW })
      await expect(editBlueprint({ sessionId: 'sess-1', basedOnRev: 2, ops: OPS, note })).resolves.toEqual(VIEW)
      expect(sent(fetchMock)).toEqual({
        url: `${BASE}/blueprint/edit`, method: 'POST',
        body: { sessionId: 'sess-1', basedOnRev: 2, ops: OPS, ...(note ? { note } : {}) },
      })
    }
    expect(update).toHaveBeenCalledTimes(3)
    expect(update).toHaveBeenLastCalledWith('sess-1', VIEW)
  })

  it('sends the replan request text and passes prompted / promptReason through', async () => {
    const reply = { ok: true, prompted: false, promptReason: 'no live agent' }
    const fetchMock = mockFetch(200, reply)
    await expect(replanBlueprint('sess-1', '每课不超过 30 分钟')).resolves.toEqual(reply)
    expect(sent(fetchMock)).toEqual({
      url: `${BASE}/blueprint/replan`, method: 'POST', body: { sessionId: 'sess-1', request: '每课不超过 30 分钟' },
    })
  })

  it('asks for a draft by session only, and records whether the tutor was reached', async () => {
    const running = vi.spyOn(goalStore, 'updateTutorRunning')
    for (const reply of [{ ok: true, prompted: true }, { ok: true, prompted: false, promptReason: 'no live agent' }]) {
      const fetchMock = mockFetch(200, reply)
      await expect(requestDraft('sess-1')).resolves.toEqual(reply)
      expect(sent(fetchMock)).toEqual({ url: `${BASE}/blueprint/draft`, method: 'POST', body: { sessionId: 'sess-1' } })
      expect(running).toHaveBeenLastCalledWith('sess-1', reply.prompted)
    }
    mockFetch(400, { ok: false, error: { code: 'phase-error', message: 'not ready for a blueprint' } })
    expect((await rejection(requestDraft('sess-1'))).code).toBe('phase-error')
    expect(running).toHaveBeenCalledTimes(2)
  })

  it('confirms the latest revision and stores the confirmed view', async () => {
    const update = vi.spyOn(goalStore, 'updateView')
    const fetchMock = mockFetch(200, { ok: true, view: VIEW })
    await expect(confirmBlueprint('sess-1', 3)).resolves.toEqual(VIEW)
    expect(sent(fetchMock)).toEqual({ url: `${BASE}/blueprint/confirm`, method: 'POST', body: { sessionId: 'sess-1', rev: 3 } })
    expect(update).toHaveBeenCalledWith('sess-1', VIEW)
  })

  it('reads one revision by session with a GET', async () => {
    const blueprint = { v: 1, goalId: 'g-1', rev: 1, author: 'tutor', changeNote: '', modules: [], createdAt: '2026-12-16T00:00:00Z' }
    const fetchMock = mockFetch(200, { ok: true, blueprint })
    await expect(fetchBlueprintRev('sess 1', 1)).resolves.toEqual(blueprint)
    expect(sent(fetchMock)).toEqual({ url: `${BASE}/blueprint?sessionId=sess%201&rev=1`, method: undefined, body: undefined })
  })

  it('throws ApiError with the server code on a revision conflict and leaves the store alone', async () => {
    const update = vi.spyOn(goalStore, 'updateView')
    mockFetch(409, { ok: false, error: { code: 'revision-conflict', message: 'blueprint revision is 3, not 2' } })
    const error = await rejection(editBlueprint({ sessionId: 'sess-1', basedOnRev: 2, ops: OPS }))
    expect(error.code).toBe('revision-conflict')
    expect(error.issues).toEqual([])
    expect(error.message).toBe('blueprint revision is 3, not 2')
    mockFetch(409, { ok: false, error: { code: 'revision-conflict' } })
    expect((await rejection(confirmBlueprint('sess-1', 2))).code).toBe('revision-conflict')
    expect(update).not.toHaveBeenCalled()
  })

  it('throws ApiError with the issues of a rejected change', async () => {
    const issues = [{ code: 'too_big', path: 'ops[0].minutes', message: 'Too big: expected number to be <=120' }]
    mockFetch(400, { ok: false, error: { code: 'invalid-input', message: 'ops[0].minutes: Too big', issues } })
    const error = await rejection(previewBlueprint({ sessionId: 'sess-1', basedOnRev: 2, ops: OPS }))
    expect(error.code).toBe('invalid-input')
    expect(error.issues).toEqual(issues)
    mockFetch(400, { ok: false, error: { code: 'phase-error', message: 'only a draft blueprint can be replanned' } })
    expect((await rejection(replanBlueprint('sess-1', 'x'))).code).toBe('phase-error')
  })
})
