/**
 * 对话流内 `tool.call.toolview` 卡片组件：`tutor_ask` 与 `tutor_judge`。
 *
 * - 当方案 D（`uiConversation` + `conversation.chat.node` 的 `dtutor-question` 对话行）激活时，
 *   `tutor_ask` 的 toolview 仅显示一行简短摘要，避免与对话行里的完整卡片重复；
 *   若宿主未提供 `uiConversation`，则退回在此处渲染完整互动问题卡。
 * - `tutor_judge` 的 toolview 保持展示本地化判定徽章、知识点名称与判定依据。
 */
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'
import { useEffect } from 'react'

import type { ProbeKind } from '../../model/schema.js'
import { refreshGoal, useGoalState } from '../data.js'
import { STYLES } from '../styles.js'
import { askToolSummaryLabel, kindLabel, useText, verdictLabel } from '../text.js'
import { QuestionCardBody, useQuestionRowActive } from './question-row.js'
import { RichText } from './rich-text.js'
import {
  extractJudgeConceptIds,
  isProbeKind,
  isVerdict,
  matchStoredProbe,
  parseToolProps,
  resolveConceptLabels,
  stringArray,
} from './toolview-helpers.js'

/** `tutor_ask` 的工具行视图：方案 D 生效时只显示一行摘要，否则退回完整提问卡。 */
export function TutorAskToolView(props: PropsRuntime<'tool.call.toolview'>): ReactNode {
  const copy = useText()
  const sessionId = props.sessionId
  const turnRowActive = useQuestionRowActive()
  const { phase, args, result } = parseToolProps(props as unknown as Record<string, unknown>)
  const goalState = useGoalState(sessionId)

  const resultProbeId = typeof result?.probeId === 'string' ? result.probeId : undefined
  const rawQuestion =
    typeof result?.question === 'string'
      ? result.question
      : typeof args?.question === 'string'
        ? args.question
        : undefined
  const stored = matchStoredProbe(goalState.view?.probes, resultProbeId, rawQuestion)
  const probeId = resultProbeId ?? stored?.id
  const seq = typeof result?.seq === 'number' ? result.seq : stored?.seq
  const question = rawQuestion ?? stored?.question
  const rawKind = result?.kind ?? args?.kind ?? stored?.kind
  const kind: ProbeKind | undefined = isProbeKind(rawKind) ? rawKind : undefined
  const options = stringArray(result?.options) ?? stringArray(args?.options) ?? stored?.options
  const conceptIds = stringArray(result?.conceptIds) ?? stringArray(args?.conceptIds) ?? stored?.conceptIds
  const conceptLabels = conceptIds ? resolveConceptLabels(conceptIds, goalState.view?.concepts) : undefined

  useEffect(() => {
    if (sessionId) void refreshGoal(sessionId)
  }, [sessionId, phase, resultProbeId])

  if (turnRowActive) {
    return (
      <div
        className="dt2-toolcard"
        data-dt2-toolview="tutor_ask"
        data-dt2-toolview-mode="summary"
        data-dt2-probe-id={probeId ?? ''}
        data-dt2-tool-phase={phase}
      >
        <style>{STYLES}</style>
        <div className="dt2-card-head">
          <span>{askToolSummaryLabel(copy, seq)}</span>
          <div className="dt2-row">
            {conceptLabels && conceptLabels.length > 0 && (
              <span className="dt2-muted">{conceptLabels.join(' · ')}</span>
            )}
            {kind && <span className="dt2-badge">{kindLabel(copy, kind)}</span>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <QuestionCardBody
      sessionId={sessionId}
      source="toolview"
      phase={phase}
      {...(probeId === undefined ? {} : { probeId })}
      {...(kind === undefined ? {} : { kind })}
      {...(question === undefined ? {} : { question })}
      {...(options === undefined ? {} : { options })}
      {...(conceptIds === undefined ? {} : { conceptIds })}
    />
  )
}

/** `tutor_judge` 在对话流里的简短判断卡片，同时触发白板刷新。 */
export function TutorJudgeToolView(props: PropsRuntime<'tool.call.toolview'>): ReactNode {
  const copy = useText()
  const sessionId = props.sessionId
  const { phase, args, result } = parseToolProps(props as unknown as Record<string, unknown>)
  const goalState = useGoalState(sessionId)

  const probeId =
    typeof result?.probeId === 'string'
      ? result.probeId
      : typeof args?.probeId === 'string'
        ? args.probeId
        : ''
  const judgedProbe = matchStoredProbe(goalState.view?.probes, probeId || undefined, undefined)
  const judgment = judgedProbe?.judgment
  // 失败调用返回错误文本。即使这道题以前判过，也不能把旧判定算作本次成功。
  const storedVerdict = isVerdict(result?.storedVerdict) ? result.storedVerdict : undefined
  const verdict = result && result.ok !== false ? judgment?.verdict ?? storedVerdict : undefined
  const choiceDowngraded = verdict === 'partial' && (judgment?.choiceDowngraded || result?.choiceDowngraded === true)
  const reason = verdict ? judgment?.reason ?? (typeof args?.reason === 'string' ? args.reason : '') : ''

  const conceptIds = extractJudgeConceptIds(result, judgedProbe)
  const conceptLabels = conceptIds ? resolveConceptLabels(conceptIds, goalState.view?.concepts) : undefined

  useEffect(() => {
    if (sessionId) void refreshGoal(sessionId)
  }, [sessionId, phase, probeId, verdict])

  if (phase !== 'result') return null

  return (
    <div
      className="dt2-toolcard"
      data-dt2-toolview="tutor_judge"
      data-dt2-probe-id={probeId}
      data-dt2-verdict={verdict ?? ''}
    >
      <style>{STYLES}</style>
      <div className="dt2-card-head">
        <strong>{verdict ? copy.judgeCardTitle : copy.judgeNotRecorded}</strong>
        {verdict && <span className="dt2-badge">{verdictLabel(copy, verdict)}</span>}
      </div>
      {conceptLabels && conceptLabels.length > 0 && (
        <div className="dt2-muted">{conceptLabels.join(' · ')}</div>
      )}
      {reason && <div className="dt2-muted"><RichText text={reason} /></div>}
      {judgedProbe?.answer?.truncated && <p className="dt2-muted">{copy.answerTruncated}</p>}
      {verdict === 'claimed' && <p className="dt2-muted">{copy.judgeDowngraded}</p>}
      {choiceDowngraded && <p className="dt2-muted">{copy.choiceDowngraded}</p>}
    </div>
  )
}
