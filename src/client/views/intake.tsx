/**
 * 复习考试的开场：一幅画、一句话、主题和一个按钮，提交后走 `POST /diagnostic-tutor/api/start`。
 * 这个主题已经在白板上讲过时，主题和背景先填好，点一下就能开始；背景、目的这些收在「多说两句」里。
 */
import type { FormEvent, ReactNode } from 'react'
import { useState } from 'react'

import { startGoal } from '../data.js'
import { topicStarted, useStudy } from '../study/state.js'
import { useStudyText } from '../study/text.js'
import type { Copy } from '../text.js'
import { useLocale, useText } from '../text.js'
import { Hero } from '../ui/hero.js'
import { Icon } from '../ui/icons.js'

type Extra = 'background' | 'purpose' | 'targetLevel' | 'timeBudget'
const EXTRAS: readonly Extra[] = ['background', 'purpose', 'targetLevel', 'timeBudget']
const label = (copy: Copy, name: Extra): string => copy[`${name}Label`]

export function IntakeForm({ sessionId }: { readonly sessionId: string }): ReactNode {
  const copy = useText()
  const locale = useLocale()
  const { topics, starting, startError } = useStudy()
  const topic = topics[sessionId]
  const study = useStudyText()
  const [goal, setGoal] = useState(topic?.title ?? '')
  const [extras, setExtras] = useState<Record<Extra, string>>({ background: topic?.background ?? '', purpose: '', targetLevel: '', timeBudget: '' })
  const [more, setMore] = useState(false)
  const [sending, setSubmitting] = useState(false)
  // 从「考考我」过来时，外面已经替学习者点了开始
  const submitting = sending || starting
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ready = goal.trim().length > 0

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!ready || submitting) return
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const intake = Object.fromEntries(EXTRAS.flatMap((name) => (extras[name].trim() ? [[name, extras[name].trim()]] : []))) as Partial<Record<Extra, string>>
      const { prompted } = await startGoal({ sessionId, goal: goal.trim(), locale, intake })
      if (!prompted) setNotice(copy.notPromptedNote)
      void topicStarted(sessionId)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Hero topic={goal} title={topic ? study.reviewThis : copy.intakeTitle} say={copy.intakeHint}>
      <form className="dt2-start" onSubmit={(event) => { void submit(event) }} data-dt2-form="intake">
        <input className="dt2-input" data-dt2-input="goal" value={goal} onChange={(event) => setGoal(event.target.value)} aria-label={copy.goalLabel} placeholder={copy.goalPlaceholder} maxLength={300} required />
        {more && (
          <div className="dt2-start-more">
            {EXTRAS.map((name) => (
              <label key={name} className="dt2-field">
                <span className="dt2-label">{label(copy, name)}</span>
                <input className="dt2-input" data-dt2-input={name} value={extras[name]} onChange={(event) => setExtras({ ...extras, [name]: event.target.value })} placeholder={copy[`${name}Placeholder`]} maxLength={500} />
              </label>
            ))}
          </div>
        )}
        {(error !== null || startError !== null) && <p className="dt2-error" role="alert">{error ?? study.startFailed}</p>}
        {notice !== null && <p className="dt2-muted" role="status">{notice}</p>}
        <button type="submit" className={ready ? 'dt2-btn dt2-btn-lg dt2-btn-accent' : 'dt2-btn dt2-btn-lg'} data-dt2-action="start" disabled={submitting || !ready}>{submitting ? copy.startingButton : copy.startButton}</button>
        <button type="button" className="dt2-btn dt2-btn-quiet" aria-expanded={more} onClick={() => setMore(!more)}>{!more && <Icon name="plus" size={16} />}{more ? study.less : study.more}</button>
      </form>
    </Hero>
  )
}
