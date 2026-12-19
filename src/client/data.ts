/**
 * 浏览器端唯一的 HTTP 客户端与共享 Store（useSyncExternalStore）。
 *
 * - 只读服务端算好的 `GoalView`，界面绝不自己推算掌握状态或阶段。
 * - 修复旧版 `keepalive` 未透传给 `fetch` 的问题。
 * - 会话投影更新时刷新共享缓存。仅在有订阅者时轮询（10 秒一次，只作兜底：rc.5 实跑确认投影推送能到，出题到白板显示约 34 毫秒）。
 * - 出错时抛 `ApiError`，带服务端的 `code` 和 `issues`；大纲的路由在 `data-blueprint.ts`，也走这里的 `request`。
 */
import { useCallback, useEffect, useSyncExternalStore } from 'react'

import type { UseBoardProjection } from './host-types.js'
import type { Issue } from '../model/blueprint.js'
import type { GoalView } from '../model/derive.js'
import type { IntakeField, Locale } from '../model/schema.js'

const BASE = '/diagnostic-tutor/api'
const TIMEOUT_MS = 8000
const POLL_MS = 10000

export interface SessionGoalSnapshot {
  readonly view: GoalView | null
  readonly loading: boolean
  readonly error: string | null
}

interface Envelope {
  readonly ok?: unknown
  readonly error?: { readonly code?: string; readonly message?: string; readonly issues?: readonly Issue[] }
}

interface GoalResponse {
  readonly ok: true
  readonly view: GoalView | null
}

/** 写操作返回最新 GoalView；会唤醒导师的操作另带 prompted / promptReason。 */
export interface PromptedViewResponse {
  readonly ok: true
  readonly view: GoalView
  readonly prompted: boolean
  readonly promptReason?: string
}
export type StartResponse = PromptedViewResponse
export type AnswerResponse = PromptedViewResponse
export type EndDiagnosisResponse = PromptedViewResponse

/** 服务端返回的错误：界面按 `code`（如 `revision-conflict`）和 `issues` 写本地化提示。 */
export class ApiError extends Error {
  constructor(message: string, readonly code: string | undefined, readonly issues: readonly Issue[]) {
    super(message)
  }
}

export async function request<T>(
  path: string,
  init?: RequestInit & { readonly keepalive?: boolean },
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(`${BASE}${path}`, {
      ...init,
      ...(init?.keepalive === undefined ? {} : { keepalive: init.keepalive }),
      signal: controller.signal,
      headers: { accept: 'application/json', ...(init?.headers ?? {}) },
    })

    let body: unknown
    try {
      body = await response.json()
    } catch {
      throw new Error(`unreadable response (HTTP ${response.status})`)
    }

    const envelope = body as Envelope
    if (!response.ok || envelope.ok === false) {
      const error = envelope.error
      throw new ApiError(error?.message ?? error?.code ?? `HTTP ${response.status}`, error?.code, error?.issues ?? [])
    }
    return body as T
  } finally {
    clearTimeout(timer)
  }
}

/* ----------------------------------------------------------- 共享 Store */

const EMPTY_SNAPSHOT: SessionGoalSnapshot = { view: null, loading: false, error: null }

interface SessionSlot {
  snapshot: SessionGoalSnapshot
  readonly listeners: Set<() => void>
  timer: ReturnType<typeof setInterval> | null
  inFlight: Promise<void> | null
}

const slots = new Map<string, SessionSlot>()

function getSlot(sessionId: string): SessionSlot {
  let slot = slots.get(sessionId)
  if (slot === undefined) {
    slot = { snapshot: { view: null, loading: true, error: null }, listeners: new Set(), timer: null, inFlight: null }
    slots.set(sessionId, slot)
  }
  return slot
}

function publish(slot: SessionSlot, next: SessionGoalSnapshot): void {
  slot.snapshot = next
  for (const listener of [...slot.listeners]) listener()
}

export function updateView(sessionId: string, view: GoalView | null): void {
  const slot = getSlot(sessionId)
  publish(slot, { view, loading: false, error: null })
}

/** 立刻向宿主拉取该会话的最新 GoalView。 */
export function refreshGoal(sessionId: string): Promise<void> {
  const slot = getSlot(sessionId)
  if (slot.inFlight !== null) return slot.inFlight
  const task = request<GoalResponse>(`/goal?sessionId=${encodeURIComponent(sessionId)}`)
    .then((res) => {
      publish(slot, { view: res.view, loading: false, error: null })
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      publish(slot, { view: slot.snapshot.view, loading: false, error: message })
    })
    .finally(() => {
      slot.inFlight = null
    })
  slot.inFlight = task
  return task
}

function subscribeSession(sessionId: string | undefined, listener: () => void): () => void {
  if (sessionId === undefined || sessionId.length === 0) return () => {}
  const slot = getSlot(sessionId)
  slot.listeners.add(listener)
  if (slot.timer === null) {
    void refreshGoal(sessionId)
    slot.timer = setInterval(() => {
      void refreshGoal(sessionId)
    }, POLL_MS)
  }
  return () => {
    slot.listeners.delete(listener)
    if (slot.listeners.size === 0 && slot.timer !== null) {
      clearInterval(slot.timer)
      slot.timer = null
    }
  }
}

function snapshotSession(sessionId: string | undefined): SessionGoalSnapshot {
  if (sessionId === undefined || sessionId.length === 0) return EMPTY_SNAPSHOT
  return getSlot(sessionId).snapshot
}

/** 订阅当前会话的 GoalView（空会话时返回空快照，不发请求）。 */
export function useGoalState(sessionId: string | undefined): SessionGoalSnapshot {
  const subscribe = useCallback((listener: () => void) => subscribeSession(sessionId, listener), [sessionId])
  return useSyncExternalStore(subscribe, () => snapshotSession(sessionId), () => EMPTY_SNAPSHOT)
}

/** 嵌入对话和镜像页都在 session 作用域。已有读取可能早于该事件，等它结束再取最新状态。 */
export function useBoardSignal(sessionId: string, useProjection?: UseBoardProjection): number | undefined {
  const rev = useProjection?.('dtutor')
  useEffect(() => {
    if (rev === undefined) return
    const pending = getSlot(sessionId).inFlight
    if (pending) void pending.then(() => refreshGoal(sessionId))
    else void refreshGoal(sessionId)
  }, [sessionId, rev])
  return rev
}

/* ----------------------------------------------------------- 写操作路由 */

export async function startGoal(input: {
  readonly sessionId: string
  readonly goal: string
  readonly locale: Locale
  readonly intake?: Partial<Record<Exclude<IntakeField, 'goal'>, string>>
}): Promise<StartResponse> {
  const res = await request<StartResponse>('/start', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      sessionId: input.sessionId,
      goal: input.goal,
      locale: input.locale,
      ...(input.intake ?? {}),
    }),
  })
  updateView(input.sessionId, res.view)
  return res
}

export async function answerProbe(input: {
  readonly sessionId: string
  readonly probeId: string
  readonly text?: string
  readonly option?: number
  readonly keepalive?: boolean
}): Promise<AnswerResponse> {
  const res = await request<AnswerResponse>('/probes/answer', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    ...(input.keepalive === undefined ? {} : { keepalive: input.keepalive }),
    body: JSON.stringify({
      sessionId: input.sessionId,
      probeId: input.probeId,
      ...(input.text === undefined ? {} : { text: input.text }),
      ...(input.option === undefined ? {} : { option: input.option }),
    }),
  })
  updateView(input.sessionId, res.view)
  return res
}

export async function endDiagnosis(sessionId: string): Promise<EndDiagnosisResponse> {
  const res = await request<EndDiagnosisResponse>('/diagnosis/end', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  })
  updateView(sessionId, res.view)
  return res
}

/** 测试用：清空客户端缓存与定时器。 */
export function resetClientStoreForTests(): void {
  for (const slot of slots.values()) {
    if (slot.timer !== null) clearInterval(slot.timer)
  }
  slots.clear()
}
