/**
 * 目标与自述背景输入表单：提交后走 `POST /diagnostic-tutor/api/start`。
 * 这个主题已经在白板上讲过时，先把主题和背景填好。
 */
import type { FormEvent, ReactNode } from 'react'
import { useState } from 'react'

import { startGoal } from '../data.js'
import { topicStarted, useStudy } from '../study/state.js'
import { useStudyText } from '../study/text.js'
import { useLocale, useText } from '../text.js'

export function IntakeForm({ sessionId }: { readonly sessionId: string }): ReactNode {
  const copy = useText()
  const locale = useLocale()
  const topic = useStudy().topics[sessionId]
  const study = useStudyText()
  const [goal, setGoal] = useState(topic?.title ?? '')
  const [background, setBackground] = useState(topic?.background ?? '')
  const [purpose, setPurpose] = useState('')
  const [targetLevel, setTargetLevel] = useState('')
  const [timeBudget, setTimeBudget] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    const trimmed = goal.trim()
    if (trimmed.length === 0 || submitting) return
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const intake: Partial<Record<'background' | 'purpose' | 'targetLevel' | 'timeBudget', string>> = {}
      if (background.trim()) intake.background = background.trim()
      if (purpose.trim()) intake.purpose = purpose.trim()
      if (targetLevel.trim()) intake.targetLevel = targetLevel.trim()
      if (timeBudget.trim()) intake.timeBudget = timeBudget.trim()
      const res = await startGoal({ sessionId, goal: trimmed, locale, intake })
      if (!res.prompted) setNotice(copy.notPromptedNote)
      void topicStarted(sessionId)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="dt2-form" onSubmit={(e) => { void handleSubmit(e) }} data-dt2-form="intake">
      <h2 className="dt2-title">{topic ? study.reviewThis : copy.intakeTitle}</h2>
      <p className="dt2-muted">{copy.intakeHint}</p>
      <label className="dt2-field">
        <span className="dt2-label">{copy.goalLabel}</span>
        <input
          className="dt2-input"
          data-dt2-input="goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder={copy.goalPlaceholder}
          maxLength={300}
          required
        />
      </label>
      <label className="dt2-field">
        <span className="dt2-label">{copy.backgroundLabel}</span>
        <input
          className="dt2-input"
          data-dt2-input="background"
          value={background}
          onChange={(e) => setBackground(e.target.value)}
          placeholder={copy.backgroundPlaceholder}
          maxLength={500}
        />
      </label>
      <label className="dt2-field">
        <span className="dt2-label">{copy.purposeLabel}</span>
        <input
          className="dt2-input"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder={copy.purposePlaceholder}
          maxLength={500}
        />
      </label>
      <label className="dt2-field">
        <span className="dt2-label">{copy.targetLevelLabel}</span>
        <input
          className="dt2-input"
          value={targetLevel}
          onChange={(e) => setTargetLevel(e.target.value)}
          placeholder={copy.targetLevelPlaceholder}
          maxLength={500}
        />
      </label>
      <label className="dt2-field">
        <span className="dt2-label">{copy.timeBudgetLabel}</span>
        <input
          className="dt2-input"
          value={timeBudget}
          onChange={(e) => setTimeBudget(e.target.value)}
          placeholder={copy.timeBudgetPlaceholder}
          maxLength={500}
        />
      </label>
      {error !== null && <p className="dt2-error" role="alert">{error}</p>}
      {notice !== null && <p className="dt2-muted" role="status">{notice}</p>}
      <div className="dt2-row">
        <button
          type="submit"
          className="dt2-btn dt2-btn-accent"
          data-dt2-action="start"
          disabled={submitting || goal.trim().length === 0}
        >
          {submitting ? copy.startingButton : copy.startButton}
        </button>
      </div>
    </form>
  )
}
