/** 一个会话的白板：读数据、管播放器和声音，把开课表单、白板和控制条拼起来。 */
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import type { Locale } from '../../../model/lecture/types.js'
import type { LectureApi, StateReply } from '../api.js'
import { LecturePlayer } from '../player.js'
import { useLocale, useText } from '../text.js'
import { silentVoice, systemVoice, warmVoices } from '../voice.js'
import type { Voice } from '../voice.js'
import { Icon } from '../../ui/icons.js'
import { Board } from './board.js'
import { Controls } from './controls.js'
import type { QuestionState } from './controls.js'
import { Hero } from '../../ui/hero.js'

interface Prefill { readonly topic: string; readonly background: string }

function StartForm({ prefill, onStart }: { readonly prefill: Prefill | undefined; readonly onStart: (topic: string, background: string) => Promise<void> }): ReactNode {
  const copy = useText()
  const [topic, setTopic] = useState(prefill?.topic ?? '')
  const [background, setBackground] = useState(prefill?.background ?? '')
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!topic.trim() || busy) return
    setBusy(true)
    try { await onStart(topic.trim(), background.trim()) } finally { setBusy(false) }
  }
  return (
    <Hero topic={topic} title={copy.startTitle} say={copy.startHint}>
      <form className="dt2-wb-start" data-dt2-wb-start="" onSubmit={(event) => { void submit(event) }}>
        <label className="dt2-wb-field">{copy.topic}<input className="dt2-input" name="topic" value={topic} maxLength={300} placeholder={copy.topicPlaceholder} onChange={(event) => setTopic(event.target.value)} /></label>
        <label className="dt2-wb-field">{copy.background}<input className="dt2-input" name="background" value={background} maxLength={500} placeholder={copy.backgroundPlaceholder} onChange={(event) => setBackground(event.target.value)} /></label>
        <button type="submit" className="dt2-btn dt2-btn-accent dt2-btn-lg" disabled={busy || !topic.trim()}>{busy ? copy.starting : copy.start}</button>
      </form>
    </Hero>
  )
}

/** 推动播放器往前走。页面在后台时浏览器不给动画帧，改用定时器，声音和进度才不会脱节。 */
function useClock(player: LecturePlayer, running: boolean): void {
  useEffect(() => {
    if (!running) return undefined
    let last = performance.now()
    let frame = 0
    const step = (): void => { const now = performance.now(); player.tick(Math.min(500, now - last)); last = now }
    const loop = (): void => { step(); frame = requestAnimationFrame(loop) }
    frame = requestAnimationFrame(loop)
    const timer = setInterval(() => { if (document.hidden) step() }, 250)
    return () => { cancelAnimationFrame(frame); clearInterval(timer) }
  }, [player, running])
}

export interface StageProps {
  readonly api: LectureApi
  /** 宿主推来的数字，变了就说明对话有动静，重新读一次。 */
  readonly signal?: number | undefined
  /** 这个主题已经做过复习考试时，开课表单先填好它的主题和背景。 */
  readonly prefill?: Prefill | undefined
  readonly onStarted?: () => void
  /** 讲完以后去复习考试，或者回主页。 */
  readonly onReview?: () => void
  readonly onHome?: () => void
}

export function Stage({ api, signal, prefill, onStarted, onReview, onHome }: StageProps): ReactNode {
  const copy = useText()
  const locale = useLocale()
  const [reply, setReply] = useState<StateReply | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [sound, setSound] = useState(true)
  const [question, setQuestion] = useState<QuestionState>('typing')
  const voice = useRef<{ locale: Locale; voice: Voice | undefined } | null>(null)
  const tickets = useRef({ next: 0, applied: 0 })

  /** 请求可能乱序返回，只认更晚发出的那一次。 */
  const run = useCallback(async (task: () => Promise<StateReply>): Promise<boolean> => {
    const ticket = (tickets.current.next += 1)
    const result = await task()
    if (ticket < tickets.current.applied) return true
    tickets.current.applied = ticket
    setReply(result)
    setLoadFailed(false)
    return true
  }, [])
  const act = useCallback(async (task: () => Promise<StateReply>): Promise<boolean> => {
    setNotice(null)
    try { return await run(task) } catch { setNotice(copy.failed); return false }
  }, [copy.failed, run])

  const player = useMemo(() => new LecturePlayer({
    // 进度没报上去不影响听课，下一步会再报
    onCursor: (cursor) => { run(() => api.cursor(cursor)).catch(() => undefined) },
    onAnchor: (id, anchor) => { run(() => api.anchor(id, anchor)).catch(() => undefined) },
    onVoiceFail: () => { voice.current = voice.current && { ...voice.current, voice: undefined }; setNotice(copy.noVoice) },
  }), [api, copy.noVoice, run])
  useEffect(() => {
    player.setInstant(matchMedia('(prefers-reduced-motion: reduce)').matches)
    return () => player.dispose()
  }, [player])
  // 语音列表来晚了：把「没有语音」的结论作废，下次点播放时重新找
  useEffect(() => warmVoices(() => { if (voice.current && !voice.current.voice) voice.current = null }), [])
  const view = useSyncExternalStore(player.subscribe, player.getView, player.getView)

  const refresh = useCallback(() => { run(() => api.state()).catch(() => setLoadFailed(true)) }, [api, run])
  useEffect(refresh, [refresh, signal])
  const running = reply?.tutorRunning === true
  // 推送是主要途径，轮询只兜底：导师在忙时 3 秒一次，平时 15 秒一次
  useEffect(() => {
    if (!reply?.view) return undefined
    const timer = setInterval(refresh, running ? 3000 : 15_000)
    return () => clearInterval(timer)
  }, [refresh, running, reply?.view === null])

  const lecture = reply?.view
  useEffect(() => { if (lecture) player.load(lecture.segments, lecture.lecture.cursor) }, [player, lecture])
  useClock(player, view.phase === 'playing')

  // 提问发出去以后，导师停下来却没在白板上回答，就提示去看对话
  useEffect(() => { if (view.phase !== 'interrupted') setQuestion('typing') }, [view.phase])
  useEffect(() => {
    if (question !== 'sent' || running) return undefined
    const timer = setTimeout(() => setQuestion('unanswered'), 2500)
    return () => clearTimeout(timer)
  }, [question, running])

  const applyVoice = async (on: boolean): Promise<void> => {
    if (!on || !lecture) { player.setVoice(silentVoice); return }
    const want = lecture.lecture.locale
    if (voice.current?.locale !== want) {
      voice.current = { locale: want, voice: await systemVoice(want) }
      if (!voice.current.voice) setNotice(copy.noVoice)
    }
    player.setVoice(voice.current.voice ?? silentVoice)
  }
  const play = (): void => { void applyVoice(sound).then(() => player.play()) }
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== ' ' || (event.target as HTMLElement).closest('button, input, select, textarea')) return
    event.preventDefault()
    if (view.phase === 'playing') player.pause()
    else play()
  }

  if (!reply) return loadFailed ? <Hero topic={prefill?.topic ?? ''} title={copy.loadFailed} say={copy.loadFailedHint}><button type="button" className="dt2-btn dt2-btn-accent" onClick={refresh}>{copy.retry}</button></Hero> : <div className="dt2-wb-stage" />
  if (!lecture) {
    return (
      <div className="dt2-wb-stage">
        <StartForm prefill={prefill} onStart={async (topic, background) => { if (await act(() => api.start({ topic, locale, ...(background ? { background } : {}) }))) onStarted?.() }} />
        {notice && <p className="dt2-wb-notice" role="alert">{notice}</p>}
      </div>
    )
  }
  if (view.phase === 'empty') {
    return (
      <Hero topic={lecture.lecture.topic} say={reply.prompted === false ? copy.noAgent : running ? copy.preparing : copy.idle} building={running} mood={running ? 'think' : 'calm'} data-dt2-wb-phase="empty">
        {!running && reply.prompted !== false && <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" onClick={() => { void act(() => api.more()) }}>{copy.askPrep}</button>}
      </Hero>
    )
  }
  const toggleSound = (): void => {
    // 重新打开声音时再试一次语音，说不定刚才只是暂时用不了
    if (!sound) voice.current = null
    setSound(!sound)
    setNotice(null)
    void applyVoice(!sound)
  }
  if (view.active < 0) {
    return (
      <div className="dt2-wb-stage">
        <Hero topic={lecture.lecture.topic} say={copy.ready} data-dt2-wb-phase={view.phase}>
          <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-wb-act="play" onClick={play}><Icon name="play" />{copy.play}</button>
          <button type="button" className="dt2-btn dt2-btn-quiet dt2-hero-sound" aria-pressed={sound} onClick={toggleSound}><Icon name={sound ? 'sound' : 'mute'} size={16} />{sound ? copy.withSound : copy.withoutSound}</button>
        </Hero>
        {notice && <p className="dt2-wb-notice" role="alert">{notice}</p>}
      </div>
    )
  }
  return (
    <div className="dt2-wb-stage" tabIndex={-1} onKeyDown={onKeyDown}>
      <Board player={player} view={view} notice={notice} onReview={onReview} onHome={onHome} onReply={async (id, text) => { await act(() => api.reply(id, text)) }} />
      <Controls
        player={player} view={view} tutorRunning={running} sound={sound} question={question} onPlay={play}
        onSound={toggleSound}
        onAsk={async (text) => { if (await act(() => api.question(text))) setQuestion('sent') }}
        onMore={() => { void act(() => api.more()) }}
      />
    </div>
  )
}
