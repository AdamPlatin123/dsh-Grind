/**
 * 白板视图：只展示服务端算好的 `GoalView`，并持有地图和大纲共用的选中状态（`useMapLink`）。
 *
 * - 未开始时显示 `IntakeForm`；读取报错且无缓存视图时显示错误与刷新按钮，不误弹开始表单。
 * - 诊断中：`Diagnosing`，知识点地图放在待回答提示和知识点列表之间。
 * - 诊断结束后（或已经有大纲时）：`DiagnosisResult` 依次显示结果摘要、知识点地图、课程大纲区（`OutlineSection`）
 *   和按状态分组的可展开卡片。结束时没能自动叫到导师，就在大纲区请学习者到对话里发一句话；
 *   导师跑起来以后收掉这句。
 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { GoalView } from '../../model/derive.js'
import { refreshGoal, useGoalState } from '../goal-store.js'
import { useText } from '../text.js'
import type { DraftIssue } from './diagnosing.js'
import { Diagnosing } from './diagnosing.js'
import { DiagnosisResult } from './diagnosis-result.js'
import { IntakeForm } from './intake.js'
import { useMapLink } from './map-link.js'
import { MapSection } from './map-section.js'
import type { Modules } from './outline-ops.js'
import { OutlineSection } from './outline.js'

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
  const link = useMapLink()
  /** 只存原因，文案在渲染时取，切换语言才会跟着变。 */
  const [draftIssue, setDraftIssue] = useState<DraftIssue | null>(null)
  // 导师跑起来了，「没能通知导师」就过时了
  useEffect(() => {
    if (tutorRunning) setDraftIssue((issue) => (issue === 'not-prompted' ? null : issue))
  }, [tutorRunning])

  const activeConcepts = view.concepts.filter((c) => !c.archived)
  const labelById = new Map(activeConcepts.map((c) => [c.id, c.label]))
  const renderMap = (modules: Modules | null): ReactNode => <MapSection view={view} modules={modules} link={link} />

  // 起草后导师再改地图，覆盖判断可能变回未完成；有大纲时仍按诊断结束显示，待回答 / 待判定提示也不再出现
  if (!view.diagnosisComplete && view.blueprint === null) {
    return (
      <Diagnosing
        sessionId={sessionId}
        view={view}
        concepts={activeConcepts}
        labelById={labelById}
        map={renderMap(null)}
        onDraftIssue={setDraftIssue}
      />
    )
  }

  const draftNotice = draftIssue === null
    ? null
    : draftIssue === 'not-prompted' ? copy.draftNotPrompted : copy.diagnosisAlreadyEnded
  const outline = (
    <OutlineSection
      sessionId={sessionId}
      view={view}
      link={link}
      renderMap={renderMap}
      tutorRunning={tutorRunning}
      draftNotice={draftNotice}
    />
  )
  return <DiagnosisResult view={view} concepts={activeConcepts} labelById={labelById} outline={outline} />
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
