/**
 * dsh-diagnostic-tutor v2 — 宿主端入口。
 *
 * 一个插件，两种模式：教学（`lecture/`，白板讲课）和复习考试（`tutor/`，诊断）。
 * `study.ts` 记着每个对话处在哪种模式，两边的规则、工具和回答捕获都先问它。
 *
 * 宿主纪律：
 *   1. 只用具名导出（不用默认导出，防止 Cordis 静默丢弃 inject）。
 *   2. inject 只声明标准配置一定有的服务（tools、storageDomain）；webServer 与 systemPrompt 用 ctx.inject 挂接。
 *   3. 存储打不开时报错并保持静默，绝不拖垮整个配置。讲课记录单独打不开时，诊断照常能用。
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-storage-domain'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-tools'

import { mountBoardSignal } from './board-signal.js'
import { attachAnswerCapture } from './capture.js'
import { registerStudyHttp } from './http-study.js'
import { API_PREFIX, registerHttp } from './http.js'
import type { WebServerLike } from './http.js'
import { API_PREFIX as LECTURE_PREFIX, createHandler as createLectureHandler } from './lecture/http.js'
import { registerPrompt as registerLecturePrompt, wake as wakeLecturer } from './lecture/prompt.js'
import { mountSignal as mountLectureSignal } from './lecture/signal.js'
import { DOMAIN_NAME as LECTURE_DOMAIN, openLectureStore } from './lecture/store.js'
import type { LectureStore } from './lecture/store.js'
import { createRegistry as createLectureRegistry } from './lecture/tools.js'
import { DTUTOR_DOMAIN_NAME, openDtutorStore } from './store.js'
import type { DtutorStore } from './store.js'
import { openStudy, STUDY_DOMAIN_NAME } from './study.js'
import type { Study } from './study.js'
import { isTutorRunning, promptSession, registerTutorPrompt } from './tutor/prompt.js'
import type { SystemPromptLike } from './tutor/prompt.js'
import { createTutorRegistry } from './tutor/tools.js'

export const name = 'diagnostic-tutor'
export const inject = ['tools', 'storageDomain']

/** 服务已经在就直接挂，还没来就等它。 */
function withService(ctx: Context, service: 'webServer' | 'systemPrompt', mount: (target: Context, value: unknown) => void): void {
  const ready: unknown = ctx.get(service)
  if (ready) mount(ctx, ready)
  else ctx.inject([service], (scope) => { mount(scope, scope.get(service)) })
}

export async function apply(ctx: Context): Promise<void> {
  const tools = ctx.get('tools')
  const facility = ctx.get('storageDomain')
  if (!tools || !facility) {
    ctx.logger.error(
      `[diagnostic-tutor] missing required service(s):${tools ? '' : ' tools'}${facility ? '' : ' storageDomain'}`,
    )
    return
  }

  const open = async <T extends { close(): Promise<void> }>(domain: string, effect: string, task: () => Promise<T>): Promise<T | undefined> => {
    try {
      const store = await task()
      ctx.effect(() => () => store.close())
      return store
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      ctx.logger.error(`[diagnostic-tutor] could not open storage domain "${domain}": ${reason}. ${effect}`)
      return undefined
    }
  }
  const running = (sessionId: string): boolean => isTutorRunning(ctx, sessionId)

  const store = await open<DtutorStore>(DTUTOR_DOMAIN_NAME, 'Plugin loaded inert.', () => openDtutorStore(facility))
  if (!store) return
  const lecture = await open<LectureStore>(LECTURE_DOMAIN, 'Teaching mode is off.', () => openLectureStore(facility))
  const study = await open<Study>(STUDY_DOMAIN_NAME, 'Plugin loaded inert.', () => openStudy(facility, {
    tutor: store, lecture, running,
    onSaveError: (error) => ctx.logger.warn(`[diagnostic-tutor] could not save the learning mode: ${String(error)}`),
  }))
  if (!study) return
  const reviewing = (sessionId: string): boolean => study.active(sessionId) === 'review'
  const teaching = (sessionId: string): boolean => study.active(sessionId) === 'teach'

  // 这一轮结束，切换才对导师生效
  ctx.effect(() => ctx.on('session/event', (session, event) => { if (event.type === 'turn/end') study.turnEnded(String(session.id)) }))
  ctx.effect(() => ctx.on('session/disposed', (session) => { study.turnEnded(String(session.id)) }))

  withService(ctx, 'webServer', (target, value) => {
    const server = value as WebServerLike
    target.effect(() => registerStudyHttp(server, study))
    target.effect(() => registerHttp(server, {
      store,
      tutorRunning: running,
      prompt: (sessionId, text) => {
        // 学习者在哪一边做了事，就进入哪种模式
        if (sessionId) void study.enter(sessionId, 'review')
        return promptSession(ctx, sessionId, text)
      },
    }))
    if (lecture) {
      target.effect(() => server.register({
        kind: 'prefix', path: LECTURE_PREFIX, auth: 'required',
        handler: createLectureHandler({
          store: lecture, running,
          teaching: (sessionId) => study.mode(sessionId) === 'teach',
          wake: (sessionId, text) => {
            void study.enter(sessionId, 'teach')
            return wakeLecturer(ctx, sessionId, text, teaching(sessionId))
          },
        }),
      }))
    }
    ctx.logger.debug(`[diagnostic-tutor] HTTP API mounted at ${API_PREFIX}`)
  })

  withService(ctx, 'systemPrompt', (target, value) => {
    const systemPrompt = value as SystemPromptLike
    target.effect(() => registerTutorPrompt(systemPrompt, store, reviewing))
    if (lecture) target.effect(() => registerLecturePrompt(systemPrompt, lecture, teaching))
    ctx.logger.debug('[diagnostic-tutor] systemPrompt section/context registered')
  })

  mountBoardSignal(ctx)
  mountLectureSignal(ctx)

  // 入队时绑定题目，pre-step 中等待作答写入
  ctx.effect(() => attachAnswerCapture(ctx, store, reviewing))

  const registry = createTutorRegistry(ctx, store, reviewing)
  if (lecture) ctx.effect(() => tools.include(createLectureRegistry(ctx, lecture, teaching)))
  ctx.effect(() => {
    const disposeRegistry = tools.include(registry)
    const disposeAskGuard = tools.guard?.(({ name, agent }) => {
      if (name === 'ask_user_question' && agent !== undefined && reviewing(String(agent.id))) {
        return 'Use ordinary chat for background and tutor_ask for diagnostic questions in this learning session.'
      }
    })
    return () => {
      disposeAskGuard?.()
      disposeRegistry()
    }
  })

  ctx.logger.debug(`[diagnostic-tutor] v2 ready — domain "${store.name}", ${registry.getAll().length} tools registered`)
}
