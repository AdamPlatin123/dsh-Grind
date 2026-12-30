/** 试听一句。只用选中的那个声音念，念不成就说出了什么事，不换别的声音顶替。 */
import { useEffect, useRef, useState } from 'react'

import type { Locale } from '../../model/lecture/types.js'
import { troubleText, useText } from '../lecture/text.js'
import type { VoiceProblem } from '../lecture/text.js'
import { chosenVoice } from '../lecture/voice.js'
import { TtsApiError } from './api.js'
import { endpointName, ensureGptSovitsReady, setVoiceBlocking } from './store.js'

export interface SamplePlayer {
  /** 正在念的是哪个声音。 */
  readonly playingId: string | null
  readonly status: string | null
  readonly error: string | null
  /** 出错的是哪个声音，和服务自己给的原因。 */
  readonly failed: { readonly choice: string; readonly detail?: string | undefined } | null
  readonly play: (choice: string) => void
  readonly stop: () => void
  /** 停下，也把刚才的报错收起来。 */
  readonly clear: () => void
}

export function problemOf(error: unknown): VoiceProblem {
  const code = error instanceof TtsApiError ? error.code : ''
  return (['not-configured', 'busy', 'offline'] as const).find((one) => one === code) ?? 'failed'
}

export function useSamplePlayer(locale: Locale): SamplePlayer {
  const copy = useText()
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [trouble, setTrouble] = useState<{ choice: string; text: string; detail?: string | undefined } | null>(null)
  const stopRef = useRef<() => void>(() => {})
  /** 第几次点的试听。等模型加载时又点了别的，先前那次就不念了。 */
  const turn = useRef(0)

  const stop = (): void => {
    turn.current += 1
    stopRef.current()
    stopRef.current = () => {}
    setPlayingId(null)
    setStatus(null)
  }
  useEffect(() => () => { turn.current += 1; stopRef.current() }, [])

  const play = (choice: string): void => {
    if (playingId === choice) { stop(); return }
    stop()
    const mine = turn.current
    setTrouble(null)
    setPlayingId(choice)
    const fail = (problem: VoiceProblem, detail?: string): void => { setTrouble({ choice, detail, text: troubleText(copy, choice, problem, { who: endpointName(choice), detail, alone: true }) }) }
    void (async () => {
      try {
        const ready = await ensureGptSovitsReady(choice, copy.gptsovitsStarting)
        if (turn.current !== mine) return
        if (!ready) { setPlayingId(null); return }
      } catch (error) {
        if (turn.current !== mine) return
        setPlayingId(null)
        fail(problemOf(error), error instanceof Error ? error.message : undefined)
        return
      }
      const speaker = await chosenVoice(locale, choice, fail, {
        alone: true,
        warmed: choice.startsWith('gptsovits:'),
        onStatus: (now) => { setStatus(now === 'starting' ? copy.gptsovitsStarting : null); setVoiceBlocking(now === 'starting' ? copy.gptsovitsStarting : null) },
      })
      if (turn.current !== mine) return
      if (!speaker) { setPlayingId(null); setTrouble({ choice, text: copy.noVoice }); return }
      stopRef.current = speaker.speak(copy.tryLine, {
        rate: 1,
        onStart: () => { setStatus(null) },
        onProgress: () => {},
        onEnd: () => { setPlayingId(null); setStatus(null) },
        onFail: () => { setPlayingId(null); setStatus(null); setTrouble((known) => known ?? { choice, text: copy.noVoice }) },
      })
    })()
  }
  return { playingId, status, error: trouble?.text ?? null, failed: trouble, play, stop, clear: () => { stop(); setTrouble(null) } }
}
