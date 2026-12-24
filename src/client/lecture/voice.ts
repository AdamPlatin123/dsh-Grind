/**
 * 朗读。只用电脑自带的语音（`localService`）：有些浏览器语音会把文字发到外面合成，这里一律不用。
 * 没有可用语音时换成「无声」：按估算时间走字幕，板书照常写。
 */
import { speechMs } from '../../model/lecture/timing.js'
import type { Locale } from '../../model/lecture/types.js'

export interface SpeakOptions {
  readonly rate: number
  readonly onStart: () => void
  /** 读到这一句的第几个字符。不是每种语音都会报。 */
  readonly onProgress: (index: number) => void
  readonly onEnd: () => void
  readonly onFail: () => void
}
export interface Voice {
  readonly silent: boolean
  /** 开始读一句，返回停止函数。停止之后不再回调。 */
  speak(text: string, options: SpeakOptions): () => void
}

export const silentVoice: Voice = {
  silent: true,
  speak(text, { rate, onStart, onEnd }) {
    const start = setTimeout(onStart, 0)
    const end = setTimeout(onEnd, speechMs(text, rate))
    return () => { clearTimeout(start); clearTimeout(end) }
  },
}

/** 语音列表是异步加载的，第一次用可能要好几秒，所以打开白板时就先要一次。列表有变化时调用 `onChange`。 */
export function warmVoices(onChange: () => void): () => void {
  const synth = globalThis.speechSynthesis as SpeechSynthesis | undefined
  if (!synth) return () => {}
  synth.getVoices()
  synth.addEventListener('voiceschanged', onChange)
  return () => synth.removeEventListener('voiceschanged', onChange)
}

/** 最多再等 1.5 秒。有的浏览器不发 voiceschanged，所以隔一会儿自己看一眼。 */
async function localVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const read = (): SpeechSynthesisVoice[] => synth.getVoices().filter((voice) => voice.localService)
  for (let waited = 0; waited < 1500 && read().length === 0; waited += 100) await new Promise((done) => { setTimeout(done, 100) })
  return read()
}

/** macOS 会列出一批搞怪音色，排在后面，别选中它们。 */
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|fred|junior|kathy|ralph/i

export function pickVoice<T extends Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'default'>>(voices: readonly T[], locale: Locale): T | undefined {
  const lang = (voice: T): string => voice.lang.replace('_', '-').toLowerCase()
  const score = (voice: T): number => {
    const code = lang(voice)
    if (!code.startsWith(locale)) return -1
    const region = locale === 'zh' ? /^zh-(cn|hans)/.test(code) : code === 'en-us'
    return (region ? 4 : 0) + (NOVELTY.test(voice.name) ? 0 : 2) + (voice.default ? 1 : 0)
  }
  return [...voices].sort((a, b) => score(b) - score(a)).find((voice) => score(voice) >= 0)
}

export async function systemVoice(locale: Locale): Promise<Voice | undefined> {
  const synth = globalThis.speechSynthesis as SpeechSynthesis | undefined
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return undefined
  const chosen = pickVoice(await localVoices(synth), locale)
  if (!chosen) return undefined
  return {
    silent: false,
    speak(text, { rate, onStart, onProgress, onEnd, onFail }) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.voice = chosen
      utterance.lang = chosen.lang
      utterance.rate = rate
      let live = true
      let started = false
      const settle = (run: () => void) => () => { if (live) { live = false; clearTimeout(stuck); run() } }
      // 引擎偶尔既不开始也不报错，2.5 秒没动静就当失败，换成无声继续
      const stuck = setTimeout(settle(onFail), 2500)
      utterance.onstart = () => { started = true; clearTimeout(stuck); if (live) onStart() }
      utterance.onboundary = (event) => { if (live) onProgress(event.charIndex) }
      // 有的环境不让出声，却照样马上报「说完了」；没开过口就不算说完
      utterance.onend = settle(() => { if (started) onEnd(); else onFail() })
      utterance.onerror = settle(onFail)
      synth.cancel()
      synth.speak(utterance)
      return () => { live = false; clearTimeout(stuck); synth.cancel() }
    },
  }
}
