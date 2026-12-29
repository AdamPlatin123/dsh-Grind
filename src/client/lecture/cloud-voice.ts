/**
 * 宿主端合成的声音（DeepSeek、GPT-SoVITS、OpenAI 兼容）：宿主负责合成，这里只管预取与播放。
 *
 * - 严格按所选声音播放：出错时直接停止并上报错因（`onTrouble(code, detail)` + `onFail()`），绝不静默回退到系统语音或无声字幕。
 * - GPT-SoVITS 本地按需冷启动时阻塞等待（最多 95 秒，同时通过 `onStatus('starting')` 提示正在加载模型），
 *   加载完再开讲；预取只提前 1 句，且等服务热起来后再预取，不跟第一句抢显卡/内存。
 */
import type { CloudVoice } from '../../model/lecture/timing.js'
import type { Locale } from '../../model/lecture/types.js'
import type { SpeakOptions, Voice } from './voice.js'

const BASE = '/diagnostic-tutor/voice'
/** 云端一句话等这么久还没合成好，就报错。 */
const WAIT_MS = 15_000
/** GPT-SoVITS 首次按需冷启动等待上限（阻塞听课直到服务就绪或报错）。 */
const GPTSOVITS_COLD_MS = 95_000
/** GPT-SoVITS 热启动后的单句等待上限（兼容 v4/v5 48kHz 声码器长句推理）。 */
const GPTSOVITS_WARM_MS = 60_000
/** 超过这么久没回就提示正在启动 GPT-SoVITS。 */
const GPTSOVITS_HINT_MS = 1_500
const KEEP = 24
/** 放着放着不动了，过这么久就当播放出错。 */
const STALL_MS = 4_000
/** `lost`：哪种声音都连着几句没念出来。 */
export type CloudProblem = 'no-account' | 'no-balance' | 'not-configured' | 'busy' | 'offline' | 'failed' | 'lost'
export type RemoteStatus = 'starting' | 'ready'
/** 兼容旧导出：远程语音出错不再自动隐藏提示。 */
export const PASSING = ['lost'] as const satisfies readonly CloudProblem[]

export class RemoteVoiceError extends Error {
  constructor(readonly code: string, readonly detail?: string) {
    super(detail || code)
  }
}

export async function cloudReady(): Promise<boolean> {
  try { return ((await (await fetch(`${BASE}/state`)).json()) as { ready?: boolean }).ready === true } catch { return false }
}

interface ClipRequest {
  readonly text: string
  readonly voice: string
  readonly locale?: Locale | undefined
  readonly priority?: 'play' | 'prefetch' | undefined
  readonly legacy?: boolean | undefined
}

async function clip({ text, voice, locale, priority, legacy }: ClipRequest): Promise<string> {
  const payload = legacy
    ? { text, voice }
    : { text, voice, ...(locale ? { locale } : {}), ...(priority ? { priority } : {}) }
  const reply = await fetch(`${BASE}/speak`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!reply.ok) {
    const body = (await reply.json().catch(() => ({}))) as { error?: { code?: string; message?: string } }
    throw new RemoteVoiceError(body.error?.code ?? 'failed', body.error?.message)
  }
  return URL.createObjectURL(await reply.blob())
}

export interface RemoteVoiceOptions {
  readonly locale?: Locale | undefined
  readonly backup?: Voice | undefined
  readonly onTrouble: (problem: CloudProblem, detail?: string) => void
  readonly onStatus?: ((status: RemoteStatus) => void) | undefined
  readonly legacy?: boolean | undefined
  readonly warmed?: boolean | undefined
}

export function remoteVoice(choice: string, { locale, onTrouble, onStatus, legacy, warmed: initiallyWarm }: RemoteVoiceOptions): Voice {
  const isGptSovits = choice.startsWith('gptsovits:')
  const clips = new Map<string, Promise<string>>()
  let warmed = initiallyWarm ?? !isGptSovits
  const prefetchQueue: string[] = []
  let prefetching = false

  const load = (text: string, priority: 'play' | 'prefetch'): Promise<string> => {
    const known = clips.get(text)
    if (known) return known
    const next = clip({ text, voice: choice, locale, priority, legacy })
    clips.set(text, next)
    // 没拿到的不留着，下次再要
    next.catch(() => clips.delete(text))
    for (const [old, url] of clips) {
      if (clips.size <= KEEP) break
      clips.delete(old)
      void url.then((href) => URL.revokeObjectURL(href), () => undefined)
    }
    return next
  }

  /** 串行预取队列：一次只在后台合成 1 句，合成完自动接下一句，绝不把浏览器连接或本地 GPU 堵死。 */
  const drainPrefetch = (): void => {
    if (prefetching || (isGptSovits && !warmed)) return
    while (prefetchQueue.length > 0) {
      const next = prefetchQueue.shift()!
      if (clips.has(next)) continue
      prefetching = true
      void load(next, 'prefetch').then(
        () => { prefetching = false; drainPrefetch() },
        () => { prefetching = false },
      )
      return
    }
  }

  return {
    silent: false,
    strict: true,
    prefetchCount: isGptSovits ? 5 : 4,
    markWarmed: () => { warmed = true; drainPrefetch() },
    prepare: (texts) => {
      // GPT-SoVITS 冷启动期间先不发预取，热起来后在后台串行提前缓存下几段
      if (isGptSovits && !warmed) return
      const limit = isGptSovits ? 5 : 4
      const batch = texts.slice(0, limit)
      if (!isGptSovits) {
        for (const text of batch) load(text, 'prefetch').catch(() => undefined)
        return
      }
      for (const text of batch) {
        if (!clips.has(text) && !prefetchQueue.includes(text)) prefetchQueue.push(text)
      }
      drainPrefetch()
    },
    speak(text, asked) {
      let begun = false
      const options: SpeakOptions = {
        ...asked,
        onStart: () => { if (!begun) { begun = true; asked.onStart() } },
        onProgress: (index) => asked.onProgress(index),
      }
      let stop = (): void => {}
      let live = true
      let settled = false
      let notifiedStarting = false
      const clearStatus = (): void => { if (notifiedStarting) { notifiedStarting = false; onStatus?.('ready') } }
      const hintTimer = isGptSovits && !warmed
        ? setTimeout(() => { if (live && !settled) { notifiedStarting = true; onStatus?.('starting') } }, GPTSOVITS_HINT_MS)
        : undefined
      const failNow = (problem: string, detail?: string): void => {
        if (!live || settled) return
        settled = true
        clearTimeout(late)
        if (hintTimer) clearTimeout(hintTimer)
        clearStatus()
        stop()
        const known = (['no-account', 'no-balance', 'not-configured', 'busy', 'offline'] as const).find((one) => one === problem) ?? 'failed'
        onTrouble(known, detail)
        options.onFail()
      }
      const timeoutMs = isGptSovits ? (warmed ? GPTSOVITS_WARM_MS : GPTSOVITS_COLD_MS) : WAIT_MS
      const late = setTimeout(() => failNow('busy'), timeoutMs)
      load(text, 'play').then(
        (url) => {
          if (live && !settled) {
            if (hintTimer) clearTimeout(hintTimer)
            clearStatus()
            stop = play(
              url,
              text,
              options,
              () => { clearTimeout(late); warmed = true },
              () => failNow('failed', 'audio playback failed'),
            )
          }
        },
        (error: unknown) => {
          if (error instanceof RemoteVoiceError) failNow(error.code, error.detail)
          else failNow(error instanceof Error ? error.message : 'failed')
        },
      )
      return () => { live = false; clearTimeout(late); if (hintTimer) clearTimeout(hintTimer); clearStatus(); stop() }
    },
  }
}

/** 兼容旧签名：DeepSeek 云端声音（严格报错，不回退系统语音）。 */
export function cloudVoice(id: CloudVoice, backup: Voice | undefined, onTrouble: (problem: CloudProblem, detail?: string) => void): Voice {
  return remoteVoice(id, { backup, onTrouble, legacy: true })
}

function play(url: string, text: string, { rate, from = 0, onStart, onProgress, onEnd }: SpeakOptions, heard: () => void, fail: () => void): () => void {
  const audio = new Audio(url)
  let live = true
  let frame = 0
  audio.playbackRate = rate
  if (from > 0) audio.onloadedmetadata = () => { if (Number.isFinite(audio.duration)) audio.currentTime = (from / text.length) * audio.duration }
  // 没有逐字的位置，就按放到几成来估
  const follow = (): void => {
    if (!live) return
    if (audio.duration > 0 && Number.isFinite(audio.duration)) onProgress(Math.floor((audio.currentTime / audio.duration) * text.length))
    frame = requestAnimationFrame(follow)
  }
  // 耳机断开、别的软件抢走声音，会把它停在半路，也不报错：先请它接着放，放不动就换别的声音
  let [seen, still] = [-1, 0]
  const watch = setInterval(() => {
    if (audio.ended) return
    still = audio.currentTime === seen ? still + 1_000 : 0
    seen = audio.currentTime
    if (still >= STALL_MS) over(fail)()
    else if (still > 0 && audio.paused) audio.play().catch(() => undefined)
  }, 1_000)
  const over = (then: () => void) => () => { if (live) { live = false; cancelAnimationFrame(frame); clearInterval(watch); audio.pause(); then() } }
  audio.onplaying = () => { if (live) { heard(); onStart(); follow() } }
  audio.onended = over(onEnd)
  audio.onerror = over(fail)
  audio.play().catch(over(fail))
  return () => { live = false; cancelAnimationFrame(frame); clearInterval(watch); audio.pause() }
}
