/**
 * 诊断中的白板，从上到下：导师沉默提示（`tutorSilent`）、阶段与「已问 N 题 · 最多 M 题」、结束诊断按钮、
 * 待回答 / 待判定提示、知识点地图（由白板传入 `map`），以及展开显示原话证据的知识点列表（无百分比）。
 * 点击待答题选项若未唤醒导师，提示 `copy.notPromptedNote`。
 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { ConceptView, GoalView } from '../../model/derive.js'
import { answerProbe, endDiagnosis } from '../data.js'
import { refreshGoal } from '../goal-store.js'
import { ApiError } from '../request.js'
import { phaseLabel, progressLabel, useText } from '../text.js'
import { ConceptCard } from './concept-card.js'
import { RichText } from './rich-text.js'

/** 结束诊断后，为什么大纲可能迟迟不来：没叫到导师，或者诊断之前已经在别处结束。 */
export type DraftIssue = 'not-prompted' | 'already-ended'

export function Diagnosing({ sessionId, view, concepts, labelById, map, onDraftIssue }: {
  readonly sessionId: string
  readonly view: GoalView
  /** 没归档的知识点（服务端顺序）。 */
  readonly concepts: readonly ConceptView[]
  readonly labelById: ReadonlyMap<string, string>
  readonly map: ReactNode
  /** 诊断一结束这里就不显示了，所以说明交给白板去留。 */
  readonly onDraftIssue: (issue: DraftIssue) => void
}): ReactNode {
  const copy = useText()
  const [ending, setEnding] = useState(false)
  const [answering, setAnswering] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const { pendingProbe, unjudgedProbe } = view

  const handleEnd = async (): Promise<void> => {
    setEnding(true)
    setActionError(null)
    setActionNotice(null)
    try {
      // promptReason 是写给开发者看的英文，不给学习者看；该做什么已经写在提示里
      const { prompted } = await endDiagnosis(sessionId)
      if (!prompted) onDraftIssue('not-prompted')
    } catch (err: unknown) {
      if (err instanceof ApiError && err.code === 'phase-error') {
        // 诊断已经在别处结束（另一个窗口，或上一次请求超时但其实成功了）：换成最新结果
        onDraftIssue('already-ended')
        await refreshGoal(sessionId)
      } else {
        setActionError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setEnding(false)
    }
  }

  const handleQuickOption = async (probeId: string, option: number, text: string): Promise<void> => {
    setAnswering(true)
    setActionError(null)
    setActionNotice(null)
    try {
      const res = await answerProbe({ sessionId, probeId, option, text })
      if (!res.prompted) setActionNotice(copy.notPromptedNote)
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : String(err))
    } finally {
      setAnswering(false)
    }
  }

  return (
    <>
      {view.tutorSilent === true && (
        <div className="dt2-banner dt2-banner-warn" role="status" data-dt2-tutor-silent="">
          {copy.tutorSilentNotice}
        </div>
      )}

      <div className="dt2-row" data-dt2-phase={view.phase}>
        <span className="dt2-badge">{phaseLabel(copy, view.phase)}</span>
        <span className="dt2-muted" data-dt2-progress="">
          {progressLabel(copy, view.probeCount, view.maxProbes)}
        </span>
        {view.phase === 'diagnosing' && (
          <button
            type="button"
            className="dt2-btn"
            data-dt2-action="end-diagnosis"
            disabled={ending}
            onClick={() => { void handleEnd() }}
          >
            {ending ? copy.endingDiagnosis : copy.endDiagnosis}
          </button>
        )}
      </div>

      {actionError !== null && <p className="dt2-error" role="alert">{actionError}</p>}
      {actionNotice !== null && <p className="dt2-muted" role="status" data-dt2-not-prompted="">{actionNotice}</p>}

      {pendingProbe !== null && (
        <section className="dt2-banner" data-dt2-pending={pendingProbe.id}>
          <strong>{copy.pendingBanner} (#{pendingProbe.seq})</strong>
          <div><RichText text={pendingProbe.question} /></div>
          {pendingProbe.options && pendingProbe.options.length > 0 ? (
            <div className="dt2-options">
              {pendingProbe.options.map((opt, idx) => (
                <button
                  key={`${pendingProbe.id}-${idx}`}
                  type="button"
                  className="dt2-option-btn"
                  data-dt2-board-option={idx}
                  disabled={answering}
                  onClick={() => { void handleQuickOption(pendingProbe.id, idx, opt) }}
                >
                  <RichText text={opt} />
                </button>
              ))}
            </div>
          ) : (
            <p className="dt2-muted">{copy.replyInChatHint}</p>
          )}
        </section>
      )}

      {pendingProbe === null && unjudgedProbe !== null && (
        <section className="dt2-banner" data-dt2-unjudged={unjudgedProbe.id}>
          <strong>{copy.unjudgedBanner}</strong>
          <p className="dt2-quote">{unjudgedProbe.answer?.text}</p>
          {unjudgedProbe.answer?.truncated && <p className="dt2-muted">{copy.answerTruncated}</p>}
        </section>
      )}

      {map}

      <section className="dt2-list">
        <h2 className="dt2-title">{copy.conceptsTitle}</h2>
        {concepts.length === 0 ? (
          <p className="dt2-muted">{copy.conceptsEmpty}</p>
        ) : (
          concepts.map((concept) => (
            <ConceptCard key={concept.id} concept={concept} edges={view.edges} labelById={labelById} />
          ))
        )}
      </section>
    </>
  )
}
