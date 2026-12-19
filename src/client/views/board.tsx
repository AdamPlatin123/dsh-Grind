/**
 * 极简白板视图：只展示服务端算好的 `GoalView`。
 *
 * - 未开始时显示 `IntakeForm`；读取报错且无缓存视图时显示错误与刷新按钮，不误弹开始表单。
 * - 诊断中：导师沉默提示（`tutorSilent`）、阶段与「已问 N 题 · 最多 M 题」、结束诊断按钮、
 *   待回答 / 待判定提示，以及展开显示原话证据的知识点列表（无百分比）；
 *   点击待答题选项若未唤醒导师，提示 `copy.notPromptedNote`。
 * - 诊断结束后（或已经有大纲时）：`DiagnosisResult` 依次显示结果摘要、课程大纲区（`OutlineSection`）
 *   和按状态分组的可展开卡片。结束时没能自动叫到导师，就在大纲区请学习者到对话里发一句话；
 *   导师跑起来以后收掉这句。
 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { GoalView } from '../../model/derive.js'
import { answerProbe, endDiagnosis } from '../data.js'
import { refreshGoal, useGoalState } from '../goal-store.js'
import { ApiError } from '../request.js'
import { phaseLabel, progressLabel, useText } from '../text.js'
import { ConceptCard } from './concept-card.js'
import { DiagnosisResult } from './diagnosis-result.js'
import { IntakeForm } from './intake.js'
import { OutlineSection } from './outline.js'
import { RichText } from './rich-text.js'

export interface BoardViewProps {
  readonly sessionId?: string | undefined
  readonly variant: 'embedded' | 'mirror'
  readonly onReturnToChat?: () => void
  readonly onOpenMirror?: () => void
  readonly onOpenEmbedded?: () => void
}

/** 已开始学习的白板主体（导出给测试直接渲染）。 */
export function GoalBoard({ sessionId, view, tutorRunning = true }: {
  readonly sessionId: string
  readonly view: GoalView
  readonly tutorRunning?: boolean
}): ReactNode {
  const copy = useText()
  const [ending, setEnding] = useState(false)
  const [answering, setAnswering] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  /** 为什么大纲可能迟迟不来。只存原因，文案在渲染时取，切换语言才会跟着变。 */
  const [draftIssue, setDraftIssue] = useState<'not-prompted' | 'already-ended' | null>(null)
  // 导师跑起来了，「没能通知导师」就过时了
  useEffect(() => {
    if (tutorRunning) setDraftIssue((issue) => (issue === 'not-prompted' ? null : issue))
  }, [tutorRunning])

  const activeConcepts = view.concepts.filter((c) => !c.archived)
  const labelById = new Map(activeConcepts.map((c) => [c.id, c.label]))
  // 起草后导师再改地图，覆盖判断可能变回未完成；有大纲时仍按诊断结束显示
  const done = view.diagnosisComplete || view.blueprint !== null
  // 待回答 / 待判定提示只在诊断中出现；学习者结束诊断后不再催答
  const pendingProbe = done ? null : view.pendingProbe
  const unjudgedProbe = done ? null : view.unjudgedProbe

  const handleEnd = async (): Promise<void> => {
    setEnding(true)
    setActionError(null)
    setActionNotice(null)
    try {
      // promptReason 是写给开发者看的英文，不给学习者看；该做什么已经写在提示里
      const { prompted } = await endDiagnosis(sessionId)
      if (!prompted) setDraftIssue('not-prompted')
    } catch (err: unknown) {
      if (err instanceof ApiError && err.code === 'phase-error') {
        // 诊断已经在别处结束（另一个窗口，或上一次请求超时但其实成功了）：换成最新结果
        setDraftIssue('already-ended')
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

  if (done) {
    const draftNotice = draftIssue === null
      ? null
      : draftIssue === 'not-prompted' ? copy.draftNotPrompted : copy.diagnosisAlreadyEnded
    const outline = <OutlineSection sessionId={sessionId} view={view} tutorRunning={tutorRunning} draftNotice={draftNotice} />
    return <DiagnosisResult view={view} concepts={activeConcepts} labelById={labelById} outline={outline} />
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

      <section className="dt2-list">
        <h2 className="dt2-title">{copy.conceptsTitle}</h2>
        {activeConcepts.length === 0 ? (
          <p className="dt2-muted">{copy.conceptsEmpty}</p>
        ) : (
          activeConcepts.map((concept) => (
            <ConceptCard key={concept.id} concept={concept} edges={view.edges} labelById={labelById} />
          ))
        )}
      </section>
    </>
  )
}

export function BoardView(props: BoardViewProps): ReactNode {
  const { sessionId, variant, onReturnToChat, onOpenMirror, onOpenEmbedded } = props
  const copy = useText()
  const state = useGoalState(sessionId)

  if (sessionId === undefined || sessionId.length === 0) {
    return (
      <div className="dt2-board" data-dt2-board={variant}>
        <p className="dt2-empty">{copy.noSession}</p>
      </div>
    )
  }

  return (
    <div className="dt2-board" data-dt2-board={variant} data-dt2-session={sessionId}>
      <header className="dt2-head">
        <div>
          <h1 className="dt2-title">{state.view ? state.view.goal.text : copy.boardHeading}</h1>
          <p className="dt2-muted">{copy.boardHeading}</p>
        </div>
        <div className="dt2-row">
          <button
            type="button"
            className="dt2-btn"
            data-dt2-action="refresh"
            onClick={() => { void refreshGoal(sessionId) }}
          >
            {copy.refresh}
          </button>
          {variant === 'embedded' && onReturnToChat && (
            <button type="button" className="dt2-btn" data-dt2-action="return-chat" onClick={onReturnToChat}>
              {copy.returnToChat}
            </button>
          )}
          {variant === 'embedded' && onOpenMirror && (
            <button type="button" className="dt2-btn" data-dt2-action="open-mirror" onClick={onOpenMirror}>
              {copy.openMirror}
            </button>
          )}
          {variant === 'mirror' && onOpenEmbedded && (
            <button type="button" className="dt2-btn" data-dt2-action="open-embedded" onClick={onOpenEmbedded}>
              {copy.openEmbedded}
            </button>
          )}
        </div>
      </header>

      {state.error !== null && state.view !== null && <p className="dt2-error" role="alert">{state.error}</p>}
      {state.loading && state.view === null ? (
        <p className="dt2-muted">{copy.loading}</p>
      ) : state.error !== null && state.view === null ? (
        <section className="dt2-card" data-dt2-load-error="">
          <p className="dt2-error" role="alert">{state.error}</p>
          <button
            type="button"
            className="dt2-btn"
            data-dt2-action="retry-load"
            onClick={() => { void refreshGoal(sessionId) }}
          >
            {copy.refresh}
          </button>
        </section>
      ) : state.view === null ? (
        <IntakeForm sessionId={sessionId} />
      ) : (
        // 换会话时丢掉上一个会话的提示和没保存的改动
        <GoalBoard key={sessionId} sessionId={sessionId} view={state.view} tutorRunning={state.tutorRunning} />
      )}
    </div>
  )
}
