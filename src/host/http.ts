/**
 * 学习者操作的 HTTP 路由（M0）：读取 GoalView、开始学习、卡片作答、结束诊断。
 *
 * - 全部路由都经过 `guarded()` 宿主鉴权（旧宿主使用回环围栏）。
 * - 不直接碰 Cordis 或宿主服务，唤醒导师通过注入的 `prompt` 回调完成。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'

import type { GoalView } from '../model/derive.js'
import { LocaleSchema, MAX_ANSWER_LENGTH, SAFE_KEY } from '../model/schema.js'
import { DtutorStore, StoreError } from './store.js'
import type { HostConnection } from './trust-fence.js'
import { guarded } from './trust-fence.js'

export const API_PREFIX = '/diagnostic-tutor/api'
const MAX_BODY_BYTES = 64 * 1024

export interface WebServerLike {
  register(route: {
    kind: 'prefix'
    path: string
    handler: (req: IncomingMessage, res: ServerResponse) => Promise<void> | void
  }): () => void
}

export interface PromptResult {
  readonly prompted: boolean
  readonly reason?: string
}

export interface HttpDeps {
  readonly connection?: HostConnection | undefined
  readonly store: DtutorStore
  readonly prompt: (sessionId: string | undefined, text: string) => PromptResult
}

const StartBodySchema = z.object({
  sessionId: z.string().regex(SAFE_KEY),
  goal: z.string().min(1).max(300),
  locale: LocaleSchema.default('zh'),
  background: z.string().max(500).optional(),
  purpose: z.string().max(500).optional(),
  targetLevel: z.string().max(500).optional(),
  timeBudget: z.string().max(500).optional(),
})

const AnswerBodySchema = z.object({
  sessionId: z.string().regex(SAFE_KEY),
  probeId: z.string().regex(SAFE_KEY),
  text: z.string().max(MAX_ANSWER_LENGTH).optional(),
  option: z.number().int().nonnegative().optional(),
  wake: z.boolean().optional(),
})

const EndDiagnosisBodySchema = z.object({
  sessionId: z.string().regex(SAFE_KEY),
})

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function sendError(res: ServerResponse, status: number, code: string, message: string): void {
  sendJson(res, status, { ok: false, error: { code, message } })
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer)
    total += buf.length
    if (total > MAX_BODY_BYTES) {
      throw new StoreError('invalid-input', 'request body exceeds limit')
    }
    chunks.push(buf)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (raw.length === 0) return {}
  try {
    return JSON.parse(raw) as unknown
  } catch {
    throw new StoreError('invalid-input', 'request body is not valid JSON')
  }
}

function statusForStoreError(error: StoreError): number {
  switch (error.code) {
    case 'not-found':
      return 404
    case 'conflict':
    case 'revision-conflict':
    case 'already-answered':
    case 'already-judged':
      return 409
    case 'phase-error':
    case 'unanswered':
    case 'invalid-input':
      return 400
  }
}

function startPromptText(view: GoalView): string {
  const { text, locale } = view.goal
  const hasBackground = !view.missingIntake.includes('background')
  if (locale === 'zh') {
    const next = hasBackground ? '我已填写背景，请直接建图并出第一题。' : '请先用普通对话简短了解我的背景，再建图出第一题。'
    return `我想学习「${text}」。${next}`
  }
  const next = hasBackground
    ? 'My background is already recorded. Please build the map and ask the first question.'
    : 'Please ask briefly about my background in chat, then build the map and ask the first question.'
  return `I want to learn "${text}". ${next}`
}

function cardAnswerPromptText(probeId: string, text: string, locale: 'zh' | 'en'): string {
  return locale === 'zh'
    ? `我已在题目卡片上回答了问题 ${probeId}：${text}`
    : `I answered probe ${probeId} on the question card: ${text}`
}

/** 构造受信任围栏保护的请求处理函数（同时供单元测试直接调用）。 */
export function createHttpHandler(deps: HttpDeps): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return guarded(deps, async (req, res) => {
    const method = (req.method ?? 'GET').toUpperCase()
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const subPath = url.pathname.startsWith(API_PREFIX)
      ? url.pathname.slice(API_PREFIX.length) || '/'
      : url.pathname

    try {
      if (subPath === '/goal') {
        if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', 'use GET /goal')
        const goalId = url.searchParams.get('goalId') ?? undefined
        const sessionId = url.searchParams.get('sessionId') ?? undefined
        const view =
          goalId !== undefined
            ? (deps.store.goalView(goalId) ?? null)
            : sessionId !== undefined
              ? (deps.store.goalViewForSession(sessionId) ?? null)
              : null
        return sendJson(res, 200, { ok: true, view })
      }

      if (subPath === '/start') {
        if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', 'use POST /start')
        const parsed = StartBodySchema.safeParse(await readJsonBody(req))
        if (!parsed.success) {
          return sendError(res, 400, 'invalid-input', parsed.error.issues.map((i) => i.message).join('; '))
        }
        const data = parsed.data
        const intake: Partial<Record<'background' | 'purpose' | 'targetLevel' | 'timeBudget', string>> = {}
        if (data.background !== undefined) intake.background = data.background
        if (data.purpose !== undefined) intake.purpose = data.purpose
        if (data.targetLevel !== undefined) intake.targetLevel = data.targetLevel
        if (data.timeBudget !== undefined) intake.timeBudget = data.timeBudget

        const view = await deps.store.createGoalForSession({
          sessionId: data.sessionId,
          text: data.goal,
          locale: data.locale,
          intake,
        })
        const prompt = deps.prompt(data.sessionId, startPromptText(view))
        return sendJson(res, 200, {
          ok: true,
          view,
          prompted: prompt.prompted,
          ...(prompt.reason === undefined ? {} : { promptReason: prompt.reason }),
        })
      }

      if (subPath === '/probes/answer') {
        if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', 'use POST /probes/answer')
        const parsed = AnswerBodySchema.safeParse(await readJsonBody(req))
        if (!parsed.success) {
          return sendError(res, 400, 'invalid-input', parsed.error.issues.map((i) => i.message).join('; '))
        }
        const data = parsed.data
        const goalId = deps.store.getSessionLink(data.sessionId)?.goalId
        if (goalId === undefined) {
          return sendError(res, 404, 'not-found', 'no linked goal found for this session')
        }
        const goal = deps.store.getGoal(goalId)
        const probe = deps.store.listProbes(goalId).find((p) => p.id === data.probeId)
        if (goal === undefined || probe === undefined) {
          return sendError(res, 404, 'not-found', `probe "${data.probeId}" not found`)
        }
        let text = data.text?.trim() ?? ''
        if (data.option !== undefined) {
          const chosen = probe.options?.[data.option]
          if (chosen === undefined) {
            return sendError(res, 400, 'invalid-input', `option index ${data.option} is out of range`)
          }
          if (text.length === 0) text = chosen
        }
        if (text.length === 0) {
          return sendError(res, 400, 'invalid-input', 'answer text or valid option index is required')
        }
        const { view } = await deps.store.recordAnswer(goalId, data.probeId, {
          text,
          via: 'card',
          ...(data.option === undefined ? {} : { option: data.option }),
          at: new Date().toISOString(),
        })
        const sessionView = deps.store.goalViewForSession(data.sessionId) ?? view
        const shouldWake = data.wake ?? true
        const prompt = shouldWake
          ? deps.prompt(data.sessionId, cardAnswerPromptText(probe.id, text, goal.locale))
          : { prompted: false }
        return sendJson(res, 200, {
          ok: true,
          view: sessionView,
          prompted: prompt.prompted,
          ...(prompt.reason === undefined ? {} : { promptReason: prompt.reason }),
        })
      }

      if (subPath === '/diagnosis/end') {
        if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', 'use POST /diagnosis/end')
        const parsed = EndDiagnosisBodySchema.safeParse(await readJsonBody(req))
        if (!parsed.success) {
          return sendError(res, 400, 'invalid-input', parsed.error.issues.map((i) => i.message).join('; '))
        }
        const goalId = deps.store.getSessionLink(parsed.data.sessionId)?.goalId
        if (goalId === undefined) {
          return sendError(res, 404, 'not-found', 'no linked goal found for this session')
        }
        const view = await deps.store.endDiagnosisByLearner(goalId)
        return sendJson(res, 200, { ok: true, view })
      }

      return sendError(res, 404, 'not-found', `unknown route: ${subPath}`)
    } catch (error) {
      if (error instanceof StoreError) {
        return sendError(res, statusForStoreError(error), error.code, error.message)
      }
      return sendError(res, 500, 'internal-error', error instanceof Error ? error.message : String(error))
    }
  })
}

export function registerHttp(server: WebServerLike, deps: HttpDeps): () => void {
  return server.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: createHttpHandler(deps),
  })
}
