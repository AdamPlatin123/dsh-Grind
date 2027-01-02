/** 课上用哪个声音讲：把选的那个备好交给播放器；断了说一声，课照样往下讲；GPT-SoVITS 没起来，先用电脑自带的顶上。 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { Locale } from '../../../model/lecture/types.js'
import { launchVoiceFixSession } from '../../tts/dialog.js'
import { problemOf } from '../../tts/sample.js'
import { computedHere, endpointName, ensureGptSovitsReady, openVoiceSettings, settingsVisits, setVoiceBlocking, wakeGptSovits } from '../../tts/store.js'
import { Icon } from '../../ui/icons.js'
import { PASSING } from '../cloud-voice.js'
import type { RemoteStatus } from '../cloud-voice.js'
import { AWAY_MS } from '../left.js'
import type { LecturePlayer } from '../player.js'
import { troubleText, useLocale, useText } from '../text.js'
import type { VoiceProblem } from '../text.js'
import { chosenVoice, silentVoice, warmVoices } from '../voice.js'
import type { Voice } from '../voice.js'

/** GPT-SoVITS 起不来，隔这么久才再叫它，免得每点一次播放都等一回。 */
const GPTSOVITS_REST_MS = 120_000

/** 声音有话说的时候，说给眼前这个界面听。`sick`：出过毛病。 */
interface Tell { sick?: boolean; trouble: (problem: VoiceProblem, detail?: string) => void; status: (status: RemoteStatus) => void }
/** 播放器手上的声音。`told`：这个声音用不了，已经说过一次。`visits`：挑它的时候进过几次语音设置。 */
interface Bound { readonly locale: Locale; readonly choice: string; readonly voice: Voice | undefined; readonly standIn?: boolean; told?: boolean; readonly tell?: Tell; readonly visits?: number }
/** `fix`：GPT-SoVITS 装在自己电脑上，可以请 DSH 来修。 */
interface Trouble { readonly text: string; readonly problem: VoiceProblem; readonly fix?: string | undefined }

/**
 * 走开时手上的声音。备好的句子、模型加载好没有，都记在它里面，几分钟内回来、或者换一节课，接着用，不用从头等。
 * 出过毛病的、临时顶上的不留；换了声音、进过语音设置的不接着用。
 */
let spare: Bound | undefined
let clearing: ReturnType<typeof setTimeout> | undefined
function keepSpare(now: Bound | null): void {
  if (!now?.voice || !now.tell || now.tell.sick || now.told) return
  clearTimeout(clearing)
  spare = now
  clearing = setTimeout(() => { spare = undefined }, AWAY_MS)
}
function takeSpare(locale: Locale, choice: string): Bound | null {
  const found = spare?.locale === locale && spare.choice === choice && spare.visits === settingsVisits() ? spare : null
  clearTimeout(clearing)
  spare = undefined
  return found
}

export interface StageVoice {
  /** 声音出了什么毛病。没有就是空的。 */
  readonly note: ReactNode
  readonly apply: (on: boolean) => Promise<void>
  /** 重新打开声音时再试一次，说不定刚才只是暂时用不了。 */
  readonly renew: () => void
  /** 不在讲课的时候念一句：导师听完说的话，和它当时是怎么讲的。 */
  readonly speak: (text: string, rate: number, onEnd: () => void, ahead?: string) => () => void
}

export function useStageVoice({ player, want, choice, sound, shared, early, failed }: {
  readonly player: LecturePlayer
  /** 这堂课用哪种语言讲。课还没拿到就是空的。 */
  readonly want: Locale | undefined
  readonly choice: string
  readonly sound: boolean
  readonly shared: boolean
  /** 这堂课多半马上要听：GPT-SoVITS 先在后台启动。听完了回来翻的、存成文件的不用。 */
  readonly early: boolean
  /** 播放器念到一半发现没声音，从这里说。 */
  readonly failed: { current: () => void }
}): StageVoice {
  const copy = useText()
  const locale = useLocale()
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const bound = useRef<Bound | null>(null)
  const restUntil = useRef(0)
  /** 挑声音要等一会儿，等的时候又换了，前一次的就不算。 */
  const turn = useRef(0)

  // 断了一下，看到就够了。能请 DSH 修的，多留一会儿好点按钮
  useEffect(() => {
    if (!trouble || !PASSING.some((one) => one === trouble.problem)) return undefined
    const timer = setTimeout(() => setTrouble(null), trouble.fix === undefined ? 6000 : 20_000)
    return () => clearTimeout(timer)
  }, [trouble])
  // 语音列表来晚了：把「没有语音」的结论作废，下次点播放时重新找
  useEffect(() => warmVoices(() => { if (bound.current && !bound.current.voice) bound.current = null }), [])

  const mute = (): void => setTrouble({ text: copy.noVoice, problem: 'lost' })
  const complain = (problem: VoiceProblem, detail?: string): void => {
    setTrouble({ problem, text: troubleText(copy, choice, problem, { who: endpointName(choice) }), fix: choice.startsWith('gptsovits:') && problem !== 'lost' ? detail ?? problem : undefined })
  }
  const status = (now: RemoteStatus): void => {
    if (now === 'ready') { setVoiceBlocking(null); setTrouble(null) }
    else setVoiceBlocking(copy.gptsovitsStarting, () => { void standIn() }, copy.skipStarting)
  }
  /** 交给播放器。`aloud`：马上要开口，没有声音得说一声；只是先备着就不说。 */
  const give = (aloud: boolean): void => {
    const now = bound.current
    if (aloud && now && !now.voice && !now.told) { now.told = true; mute() }
    player.setVoice(now?.voice ?? silentVoice)
  }
  /** 已经挑好的不重挑。返回这次绑定的序号，中途换了声音就不返回。 */
  const bind = async (aloud: boolean, warmed = false): Promise<number | undefined> => {
    if (!want) return
    const now = bound.current
    if (now?.locale !== want || now.choice !== choice) {
      const mine = (turn.current += 1)
      const tell: Tell = { trouble: complain, status }
      const visits = settingsVisits()
      const here = await computedHere(choice)
      const voice = await chosenVoice(want, choice, (problem, detail) => { tell.sick = true; tell.trouble(problem, detail) }, { warmed, here, onStatus: (now) => tell.status(now) })
      if (mine !== turn.current) return
      bound.current = { locale: want, choice, voice, tell, visits }
    } else if (warmed) now.voice?.markWarmed?.()
    give(aloud)
    return turn.current
  }
  /** GPT-SoVITS 没起来，或者不想等它：这一会儿先用电脑自带的声音讲。 */
  const standIn = async (): Promise<void> => {
    if (!want) return
    restUntil.current = Date.now() + GPTSOVITS_REST_MS
    const mine = (turn.current += 1)
    const voice = await chosenVoice(want, '', complain)
    if (mine !== turn.current) return
    bound.current = { locale: want, choice, voice, standIn: true }
    give(true)
  }
  const apply = async (on: boolean): Promise<void> => {
    if (!on || !want) { turn.current += 1; player.setVoice(silentVoice); return }
    if (!choice.startsWith('gptsovits:') || Date.now() < restUntil.current) { await bind(true); return }
    const mine = turn.current
    try {
      const ready = await ensureGptSovitsReady(choice, copy.gptsovitsStarting, copy.skipStarting)
      if (mine !== turn.current) return
      if (!ready) return standIn()
    } catch (error) {
      if (mine !== turn.current) return
      complain(problemOf(error), error instanceof Error ? error.message : undefined)
      return standIn()
    }
    if (bound.current?.standIn) bound.current = null
    await bind(true, true)
  }
  /** 声音先备着，服务在后台启动；起来了就开始备开头几句。中间换了声音、点了「先用电脑自带的」，就不管它了。 */
  const wake = async (): Promise<void> => {
    const mine = await bind(false)
    if (mine !== turn.current) return
    if (await wakeGptSovits(choice) && mine === turn.current) await bind(false, true)
  }
  const renew = (): void => {
    // 新音色可能要等系统把列表交回来，旧队列现在就停。
    bound.current?.voice?.cancelPrefetch?.()
    bound.current = null; restUntil.current = 0; turn.current += 1
  }

  failed.current = () => { bound.current = bound.current && { ...bound.current, voice: undefined, told: true }; mute() }
  // 课一打开、换了声音，就把声音备好：直接举手问、答题、点下一步，都是老师自己开讲的，不经过播放按钮，不然是哑的
  useEffect(() => {
    renew()
    setTrouble(null)
    const kept = sound && want ? takeSpare(want, choice) : null
    if (kept?.tell) { Object.assign(kept.tell, { trouble: complain, status } satisfies Tell); bound.current = kept }
    if (sound) void (early && want && choice.startsWith('gptsovits:') ? wake() : bind(false))
    else player.setVoice(silentVoice)
    // 走了就不再备：迟到的声音交不到播放器手上
    return () => { turn.current += 1 }
  }, [want, sound, choice, player])
  useEffect(() => () => keepSpare(bound.current), [])

  return {
    apply,
    renew,
    speak: (text, rate, onEnd, ahead) => {
      let stop = (): void => undefined
      let over = false
      const say = (by: Voice): void => {
        stop = by.speak(text, {
          rate,
          // 回听真的开口后才备下一句，中途退出最多多备一句。
          onStart: () => { if (!over && ahead) by.prepare?.([ahead]) },
          onProgress: () => undefined,
          onEnd,
          onFail: () => { if (!over) say(silentVoice) },
        })
      }
      void apply(sound).then(() => { if (!over) say(sound ? bound.current?.voice ?? silentVoice : silentVoice) })
      return () => { over = true; stop() }
    },
    note: trouble && (
      <>
        <span>{trouble.text}</span>
        {trouble.fix !== undefined && !shared && (
          <button type="button" className="dt2-btn" data-dt2-wb-act="fix-voice" onClick={() => { void launchVoiceFixSession(locale, trouble.fix!, choice).then((ok) => { if (!ok) openVoiceSettings('gptsovits') }) }}>
            <Icon name="spark" size={14} />{copy.fixVoiceByDsh}
          </button>
        )}
      </>
    ),
  }
}
