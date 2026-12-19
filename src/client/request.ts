/**
 * 浏览器端唯一的 HTTP 请求函数：读取（`goal-store.ts`）和写操作（`data.ts`、`data-blueprint.ts`）都走这里。
 *
 * - 8 秒没有回应就放弃。`keepalive` 明确传给 `fetch`。
 * - 出错时抛 `ApiError`，带服务端的 `code` 和 `issues`。
 */
import type { Issue } from '../model/blueprint.js'

const BASE = '/diagnostic-tutor/api'
const TIMEOUT_MS = 8000

interface Envelope {
  readonly ok?: unknown
  readonly error?: { readonly code?: string; readonly message?: string; readonly issues?: readonly Issue[] }
}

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
