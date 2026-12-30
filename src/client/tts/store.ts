/**
 * 语音设置与多来源目录的共享状态。
 *
 * 主页「语音：xxx」按钮和白板「管理声音」按钮打开同一个弹窗；配置改动后，全站白板与顶栏同步刷新。
 */
import { useSyncExternalStore } from 'react'

import type { GptSovitsView, OpenAiTtsEndpointView } from '../../model/tts-types.js'
import { checkGptSovitsReady, fetchTtsState, prepareGptSovits } from './api.js'
import type { RawVoiceState } from './api.js'

export type TtsTab = 'gptsovits' | 'community' | 'openai'

const CONSENT_KEY = 'dsh-diagnostic-tutor:community-consent'

function readConsent(): boolean {
  try { return localStorage.getItem(CONSENT_KEY) === '1' } catch { return false }
}

export interface TtsClientState {
  readonly loaded: boolean
  readonly deepseekReady: boolean
  readonly gptsovits: GptSovitsView | null
  readonly openai: readonly OpenAiTtsEndpointView[]
  readonly dialogOpen: boolean
  readonly tab: TtsTab
  readonly communityConsented: boolean
  readonly blockingMessage: string | null
}

const makeInitial = (): TtsClientState => ({
  loaded: false,
  deepseekReady: false,
  gptsovits: null,
  openai: [],
  dialogOpen: false,
  tab: 'gptsovits',
  communityConsented: readConsent(),
  blockingMessage: null,
})

let state: TtsClientState = makeInitial()
const listeners = new Set<() => void>()

function emit(next: Partial<TtsClientState>): void {
  state = { ...state, ...next }
  for (const listener of [...listeners]) listener()
}

export const getTtsState = (): TtsClientState => state
export const watchTtsState = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export const useTtsState = (): TtsClientState => useSyncExternalStore(watchTtsState, getTtsState, makeInitial)

export function applyRawTtsState(raw: RawVoiceState): void {
  emit({
    loaded: true,
    deepseekReady: raw.deepseek?.ready ?? raw.ready === true,
    gptsovits: raw.gptsovits ?? state.gptsovits,
    openai: raw.openai ?? state.openai,
  })
}

export async function refreshTtsState(): Promise<TtsClientState> {
  try {
    const raw = await fetchTtsState()
    applyRawTtsState(raw)
  } catch {
    emit({ loaded: true })
  }
  return state
}

export function openVoiceSettings(tab?: TtsTab): void {
  emit({ dialogOpen: true, ...(tab ? { tab } : {}) })
  void refreshTtsState()
}

export function closeVoiceSettings(): void {
  emit({ dialogOpen: false })
}

export function setVoiceSettingsTab(tab: TtsTab): void {
  emit({ tab })
}

let blockingCancel: (() => void) | null = null

export function setVoiceBlocking(message: string | null, onCancel?: () => void): void {
  blockingCancel = message ? (onCancel ?? null) : null
  if (state.blockingMessage === message) return
  emit({ blockingMessage: message })
}

export function cancelVoiceBlocking(): void {
  const fn = blockingCancel
  blockingCancel = null
  if (state.blockingMessage !== null) emit({ blockingMessage: null })
  fn?.()
}

/** 播放或试听 GPT-SoVITS 音色前确保服务与模型权重已就绪；冷启动或切换权重期间全屏阻塞交互（支持手动关闭取消等待）。 */
export async function ensureGptSovitsReady(choice: string, blockingMessage: string): Promise<boolean> {
  if (!choice.startsWith('gptsovits:')) return true
  const voiceId = choice.slice(10)
  if (await checkGptSovitsReady(voiceId)) return true
  const controller = new AbortController()
  setVoiceBlocking(blockingMessage, () => controller.abort())
  try {
    applyRawTtsState(await prepareGptSovits(voiceId, controller.signal))
    return true
  } catch (error) {
    if (controller.signal.aborted) return false
    throw error
  } finally {
    setVoiceBlocking(null)
  }
}

export function acceptCommunityConsent(): void {
  try { localStorage.setItem(CONSENT_KEY, '1') } catch { /* ignore */ }
  emit({ communityConsented: true })
}

/** 测试辅助：还原初始状态。 */
export function resetTtsStateForTests(): void {
  try { localStorage.removeItem(CONSENT_KEY) } catch { /* ignore */ }
  state = { ...makeInitial(), communityConsented: false }
  for (const listener of [...listeners]) listener()
}
