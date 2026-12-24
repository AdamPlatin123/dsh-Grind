/** 底部：字幕、播放控制和打断提问。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { LecturePlayer, PlayerView } from '../player.js'
import { useText } from '../text.js'

export type QuestionState = 'typing' | 'sent' | 'unanswered'
export interface ControlsProps {
  readonly player: LecturePlayer
  readonly view: PlayerView
  readonly tutorRunning: boolean
  readonly sound: boolean
  readonly question: QuestionState
  readonly onPlay: () => void
  readonly onSound: () => void
  readonly onAsk: (text: string) => Promise<void>
  readonly onMore: () => void
}

const icons = {
  play: 'M4 2.500v11l9-5.500z', pause: 'M4 2.500h3v11H4zM9 2.500h3v11H9z', back: 'M3 2.500h2v11H3zM13 2.500v11L6 8z', skip: 'M11 2.500h2v11h-2zM3 2.500v11L10 8z',
} as const
function Icon({ name }: { readonly name: keyof typeof icons }): ReactNode {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={icons[name]} /></svg>
}

function QuestionBox({ state, onAsk, onCancel }: { readonly state: QuestionState; readonly onAsk: (text: string) => Promise<void>; readonly onCancel: () => void }): ReactNode {
  const copy = useText()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  if (state !== 'typing') {
    return (
      <div className="dt2-wb-row">
        <span className="dt2-wb-status" role="status">{state === 'sent' ? copy.thinking : copy.inChat}</span>
        <button type="button" className="dt2-wb-btn" onClick={onCancel}>{state === 'sent' ? copy.cancel : copy.resume}</button>
      </div>
    )
  }
  const submit = async (): Promise<void> => {
    const text = draft.trim()
    if (!text || busy) return
    setBusy(true)
    try { await onAsk(text) } finally { setBusy(false) }
  }
  return (
    <form className="dt2-wb-row" data-dt2-wb-question="" onSubmit={(event) => { event.preventDefault(); void submit() }}>
      <input autoFocus className="dt2-wb-input" value={draft} maxLength={2000} placeholder={copy.questionPlaceholder} aria-label={copy.questionPlaceholder} onChange={(event) => setDraft(event.target.value)} />
      <button type="submit" className="dt2-wb-btn dt2-wb-btn-primary" disabled={busy || !draft.trim()}>{copy.send}</button>
      <button type="button" className="dt2-wb-btn" onClick={onCancel}>{copy.cancel}</button>
    </form>
  )
}

export function Controls(props: ControlsProps): ReactNode {
  const { player, view, tutorRunning, sound, question, onPlay, onSound, onAsk, onMore } = props
  const copy = useText()
  const { phase } = view
  const beat = view.beats[view.active]
  const parts = [...new Set(view.beats.map(({ part }) => part))]
  const started = view.active >= 0

  const main = (): ReactNode => {
    if (phase === 'interrupted') return <QuestionBox state={question} onAsk={onAsk} onCancel={() => player.resume()} />
    if (phase === 'asking') return <span className="dt2-wb-status" role="status">{copy.askFirst}</span>
    if (phase === 'answered') return <button type="button" className="dt2-wb-btn dt2-wb-btn-primary" data-dt2-wb-act="resume" onClick={onPlay}>{copy.resume}</button>
    if (phase === 'done') return <span className="dt2-wb-status" role="status">{copy.done}</span>
    if (phase === 'part-end') {
      if (view.hasNext) return <button type="button" className="dt2-wb-btn dt2-wb-btn-primary" data-dt2-wb-act="next-part" onClick={onPlay}>{copy.nextPart}</button>
      if (tutorRunning) return <span className="dt2-wb-status" role="status">{copy.preparingNext}</span>
      return <button type="button" className="dt2-wb-btn dt2-wb-btn-primary" data-dt2-wb-act="more" onClick={onMore}>{copy.askPrep}</button>
    }
    if (phase === 'playing') return <button type="button" className="dt2-wb-btn dt2-wb-btn-main" data-dt2-wb-act="pause" onClick={() => player.pause()}><Icon name="pause" />{copy.pause}</button>
    return <button type="button" className="dt2-wb-btn dt2-wb-btn-primary dt2-wb-btn-main" data-dt2-wb-act="play" onClick={onPlay}><Icon name="play" />{started ? copy.resumePlay : copy.play}</button>
  }

  return (
    <footer className="dt2-wb-controls" data-dt2-wb-phase={phase}>
      <p className="dt2-wb-caption" aria-live="polite">{view.caption}</p>
      <div className="dt2-wb-bar">
        <div className="dt2-wb-row dt2-wb-bar-main">
          {started && phase !== 'interrupted' && <button type="button" className="dt2-wb-btn dt2-wb-btn-icon" title={copy.back} aria-label={copy.back} onClick={() => player.back()}><Icon name="back" /></button>}
          {main()}
          {(phase === 'playing' || (phase === 'paused' && started)) && <button type="button" className="dt2-wb-btn dt2-wb-btn-icon" title={copy.skip} aria-label={copy.skip} onClick={() => player.skip()}><Icon name="skip" /></button>}
          {started && phase !== 'interrupted' && <button type="button" className="dt2-wb-btn" data-dt2-wb-act="interrupt" onClick={() => player.interrupt()}>{copy.interrupt}</button>}
        </div>
        {/* 打字提问时把整行让给输入框 */}
        {phase !== 'interrupted' && <div className="dt2-wb-row dt2-wb-bar-side">
          {beat && <span className="dt2-wb-count">{copy.part(parts.indexOf(beat.part) + 1, beat.index + 1, beat.segment.steps.length)}</span>}
          <select className="dt2-wb-select" aria-label={copy.pace} value={view.pace} onChange={(event) => player.setPace(event.target.value === 'step' ? 'step' : 'flow')}>
            <option value="flow">{copy.flow}</option><option value="step">{copy.step}</option>
          </select>
          <select className="dt2-wb-select" aria-label={copy.speed} value={view.rate} onChange={(event) => player.setRate(Number(event.target.value))}>
            {[0.8, 1, 1.25, 1.5, 2].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
          <button type="button" className="dt2-wb-btn" aria-pressed={sound} onClick={onSound}>{sound ? copy.sound : copy.soundOff}</button>
        </div>}
      </div>
    </footer>
  )
}
