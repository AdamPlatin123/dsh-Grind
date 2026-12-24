/**
 * DeepSeek 的声音：宿主端合成，这里只管播放。学习者自己选了才会用。
 * 下一句提前要好，中间不停顿；哪一句没拿到，就换电脑自带的声音接着讲，不让课停下来。
 */
import type { CloudVoice } from '../../model/lecture/timing.js'
import type { SpeakOptions, Voice } from './voice.js'

const BASE = '/diagnostic-tutor/voice'
/** 一句话等这么久还没合成好，就先用别的声音。 */
const WAIT_MS = 12_000
const KEEP = 24
export type CloudProblem = 'no-account' | 'no-balance' | 'busy' | 'failed'

export async function cloudReady(): Promise<boolean> {
  try { return ((await (await fetch(`${BASE}/state`)).json()) as { ready?: boolean }).ready === true } catch { return false }
}

async function clip(text: string, voice: CloudVoice): Promise<string> {
  const reply = await fetch(`${BASE}/speak`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, voice }) })
  if (!reply.ok) throw new Error(((await reply.json().catch(() => ({}))) as { error?: { code?: string } }).error?.code ?? 'failed')
  return URL.createObjectURL(await reply.blob())
}

export function cloudVoice(id: CloudVoice, backup: Voice | undefined, onTrouble: (problem: CloudProblem) => void): Voice {
  const clips = new Map<string, Promise<string>>()
  let broken = false
  const load = (text: string): Promise<string> => {
    const known = clips.get(text)
    if (known) return known
    const next = clip(text, id)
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
  return {
    silent: false,
    prepare: (texts) => { if (!broken) for (const text of texts) load(text).catch(() => undefined) },
    speak(text, options) {
      const instead = (): (() => void) => { if (backup) return backup.speak(text, options); options.onFail(); return () => {} }
      if (broken) return instead()
      let stop = (): void => {}
      let live = true
      const giveUp = (problem: string): void => {
        if (!live) return
        clearTimeout(late)
        stop()
        broken = true
        onTrouble((['no-account', 'no-balance', 'busy'] as const).find((known) => known === problem) ?? 'failed')
        stop = instead()
      }
      const late = setTimeout(() => giveUp('busy'), WAIT_MS)
      load(text).then((url) => { if (live && !broken) stop = play(url, text, options, () => clearTimeout(late), () => giveUp('failed')) }, (error: Error) => giveUp(error.message))
      return () => { live = false; clearTimeout(late); stop() }
    },
  }
}

function play(url: string, text: string, { rate, onStart, onProgress, onEnd }: SpeakOptions, heard: () => void, fail: () => void): () => void {
  const audio = new Audio(url)
  let live = true
  let frame = 0
  audio.playbackRate = rate
  // 没有逐字的位置，就按放到几成来估
  const follow = (): void => {
    if (!live) return
    if (audio.duration > 0 && Number.isFinite(audio.duration)) onProgress(Math.floor((audio.currentTime / audio.duration) * text.length))
    frame = requestAnimationFrame(follow)
  }
  const over = (then: () => void) => () => { if (live) { live = false; cancelAnimationFrame(frame); then() } }
  audio.onplaying = () => { if (live) { heard(); onStart(); follow() } }
  audio.onended = over(onEnd)
  audio.onerror = over(fail)
  audio.play().catch(over(fail))
  return () => { live = false; cancelAnimationFrame(frame); audio.pause() }
}
