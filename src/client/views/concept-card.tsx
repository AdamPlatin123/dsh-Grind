/**
 * 白板知识点卡片：名字、服务端算好的状态、前置，以及每条真实作答的题目、原话和导师理由。
 *
 * - 诊断中（`collapsible` 不传）：直接展开显示证据。
 * - 诊断结束后（`collapsible`）：用原生 `<details>` 默认收起，只露出名字、状态和一句话；
 *   点开看证据。`<summary>` 本身能用 Tab 聚焦、Enter / 空格展开收起。
 * - `blockedBy` 只是「暂时不用问」的推断，显示成「先不问」；状态徽章照旧用服务端给的 status，
 *   不会说成「还不会」。
 */
import type { ReactNode } from 'react'

import type { ConceptView } from '../../model/derive.js'
import type { Edge, Evidence } from '../../model/schema.js'
import type { Copy } from '../text.js'
import { blockedNoteLabel, fieldLabel, kindLabel, statusLabel, useText, verdictLabel } from '../text.js'
import { RichText } from './rich-text.js'

export interface ConceptCardProps {
  readonly concept: ConceptView
  readonly edges: readonly Edge[]
  /** 没归档的知识点 id → 名称；查不到时退回 id。 */
  readonly labelById: ReadonlyMap<string, string>
  /** 诊断结束后为 true：默认收起，点开看证据。 */
  readonly collapsible?: boolean
}

/** 证据保留已存原话的换行，若采集时截断则在引文外提示。知识点卡片和地图面板共用。 */
export function EvidenceItem({ ev, copy }: { readonly ev: Evidence; readonly copy: Copy }): ReactNode {
  return (
    <div className="dt2-evidence" data-dt2-evidence={ev.id} data-dt2-verdict={ev.verdict}>
      <div className="dt2-row dt2-muted">
        <span>{kindLabel(copy, ev.kind)}</span>
        <span>· {ev.answer.via === 'card' ? copy.viaCard : copy.viaChat}</span>
      </div>
      <div className="dt2-line" data-dt2-evidence-question="">
        <span className="dt2-key">{fieldLabel(copy, copy.questionLabel)}</span>
        <RichText text={ev.question} />
      </div>
      <p className="dt2-line dt2-key">{fieldLabel(copy, copy.yourAnswerLabel)}</p>
      <p className="dt2-quote dt2-answer" data-dt2-evidence-answer="">{ev.answer.text}</p>
      {ev.answer.truncated && <p className="dt2-line dt2-muted">{copy.answerTruncated}</p>}
      <p className="dt2-line">
        <span className="dt2-key">{fieldLabel(copy, copy.tutorVerdictLabel)}</span>
        <span className="dt2-badge">{verdictLabel(copy, ev.verdict)}</span>
      </p>
      {ev.reason ? (
        <div className="dt2-line">
          <span className="dt2-key">{fieldLabel(copy, copy.reasonLabel)}</span>
          <RichText text={ev.reason} />
        </div>
      ) : null}
      {ev.misconception ? (
        <div className="dt2-line" data-dt2-misconception="">
          <span className="dt2-key">{fieldLabel(copy, copy.misconceptionLabel)}</span>
          <RichText text={ev.misconception} />
        </div>
      ) : null}
      {ev.selfReport && (
        <p className="dt2-line dt2-muted" data-dt2-self-report="">{copy.selfReportNote}</p>
      )}
      {ev.choiceDowngraded && (
        <p className="dt2-line dt2-muted" data-dt2-choice-downgraded="">{copy.choiceDowngraded}</p>
      )}
    </div>
  )
}

export function ConceptCard({ concept, edges, labelById, collapsible = false }: ConceptCardProps): ReactNode {
  const copy = useText()
  const nameOf = (id: string): string => labelById.get(id) ?? id
  const prereqNames = edges.filter((e) => e.to === concept.id).map((e) => nameOf(e.from))
  const blockedBy = concept.blockedBy ?? []

  // 收起时也看得到的部分：名字、状态、一句话简介、先不问的原因（<summary> 里只放行内元素）
  const head = (
    <>
      <span className="dt2-card-head">
        <strong className="dt2-concept-name">{concept.label}</strong>
        <span className={`dt2-badge dt2-status-${concept.status}`}>{statusLabel(copy, concept.status)}</span>
      </span>
      {concept.summary ? <span className="dt2-line dt2-muted">{concept.summary}</span> : null}
      {blockedBy.length > 0 && (
        <span className="dt2-line dt2-muted" data-dt2-blocked-by={blockedBy.join(' ')}>
          {blockedNoteLabel(copy, blockedBy.map(nameOf))}
        </span>
      )}
    </>
  )

  const body = (
    <>
      {prereqNames.length > 0 && (
        <p className="dt2-line dt2-muted">
          <span className="dt2-key">{fieldLabel(copy, copy.prerequisitesLabel)}</span>
          {prereqNames.join(copy.listSeparator)}
        </p>
      )}
      {concept.evidence.length === 0 ? (
        <p className="dt2-line dt2-muted">{copy.evidenceEmpty}</p>
      ) : (
        concept.evidence.map((ev) => <EvidenceItem key={ev.id} ev={ev} copy={copy} />)
      )}
    </>
  )

  if (collapsible) {
    return (
      <details className="dt2-card dt2-concept" data-dt2-concept={concept.id} data-dt2-status={concept.status}>
        <summary className="dt2-concept-summary">{head}</summary>
        <div className="dt2-concept-body">{body}</div>
      </details>
    )
  }

  return (
    <article className="dt2-card" data-dt2-concept={concept.id} data-dt2-status={concept.status}>
      {head}
      {body}
    </article>
  )
}
