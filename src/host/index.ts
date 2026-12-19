/**
 * dsh-diagnostic-tutor v2 — 宿主端入口。
 *
 * 宿主纪律：
 *   1. 只用具名导出（不用默认导出，防止 Cordis 静默丢弃 inject）。
 *   2. inject 只声明标准配置一定有的服务（tools、storageDomain）；
 *      webServer 与 systemPrompt 优先直接取，取不到再用 ctx.inject 延迟挂接。
 *   3. 存储打不开时报错并保持静默，绝不拖垮整个配置。
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-storage-domain'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-tools'

import { mountBoardSignal } from './board-signal.js'
import { attachAnswerCapture } from './capture.js'
import { API_PREFIX, registerHttp } from './http.js'
import type { WebServerLike } from './http.js'
import { DTUTOR_DOMAIN_NAME, openDtutorStore } from './store.js'
import { isTutorRunning, promptSession, registerTutorPrompt } from './tutor/prompt.js'
import type { SystemPromptLike } from './tutor/prompt.js'
import { createTutorRegistry } from './tutor/tools.js'

export const name = 'diagnostic-tutor'
export const inject = ['tools', 'storageDomain']

export async function apply(ctx: Context): Promise<void> {
  const tools = ctx.get('tools')
  const facility = ctx.get('storageDomain')
  if (!tools || !facility) {
    ctx.logger.error(
      `[diagnostic-tutor] missing required service(s):${tools ? '' : ' tools'}${facility ? '' : ' storageDomain'}`,
    )
    return
  }

  let store
  try {
    store = await openDtutorStore(facility)
  } catch (error) {
    ctx.logger.error(
      `[diagnostic-tutor] could not open storage domain "${DTUTOR_DOMAIN_NAME}": ${
        error instanceof Error ? error.message : String(error)
      }. Plugin loaded inert.`,
    )
    return
  }

  ctx.effect(() => () => store.close())

  const mountHttp = (targetCtx: Context, server: unknown): void => {
    if (!server) return
    targetCtx.effect(() =>
      registerHttp(server as WebServerLike, {
        store,
        prompt: (sessionId, text) => promptSession(ctx, sessionId, text),
        tutorRunning: (sessionId) => isTutorRunning(ctx, sessionId),
      }),
    )
    ctx.logger.debug(`[diagnostic-tutor] HTTP API mounted at ${API_PREFIX}`)
  }
  const webServer = ctx.get('webServer')
  if (webServer) mountHttp(ctx, webServer)
  else ctx.inject(['webServer'], (webCtx) => mountHttp(webCtx, webCtx.get('webServer')))

  // 挂接按会话门控的教学协议与动态状态上下文
  const mountPrompt = (targetCtx: Context, sp: unknown): void => {
    if (!sp) return
    targetCtx.effect(() => registerTutorPrompt(sp as SystemPromptLike, store))
    ctx.logger.debug('[diagnostic-tutor] systemPrompt section/context registered')
  }
  const systemPrompt = ctx.get('systemPrompt')
  if (systemPrompt) mountPrompt(ctx, systemPrompt)
  else ctx.inject(['systemPrompt'], (spCtx) => mountPrompt(spCtx, spCtx.get('systemPrompt')))

  mountBoardSignal(ctx)

  // 入队时绑定题目，pre-step 中等待作答写入
  ctx.effect(() => attachAnswerCapture(ctx, store))

  const registry = createTutorRegistry(ctx, store)
  ctx.effect(() => {
    const disposeRegistry = tools.include(registry)
    const disposeAskGuard = tools.guard?.(({ name, agent }) => {
      if (name === 'ask_user_question' && agent !== undefined && store.getSessionLink(String(agent.id)) !== undefined) {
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
