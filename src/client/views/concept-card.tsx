/**
 * 白板知识点卡片：展示单个知识点的证据派生状态与每条真实作答原话。
 */
import type { ReactNode } from 'react'

import type { ConceptView } from '../../model/derive.js'
import { kindLabel, statusLabel, useText } from '../text.js'

export interface ConceptCardProps {
  readonly concept: ConceptView
  readonly prereqLabels: readonly string[]
}

export function ConceptCard({ concept, prereqLabels }: ConceptCardProps): ReactNode {
  const copy = useText()
  return (
    <article
      className="dt2-card"
      data-dt2-concept={concept.id}
      data-dt2-status={concept.status}
    >
      <div className="dt2-card-head">
        <strong>{concept.label}</strong>
        <span className={`dt2-badge dt2-status-${concept.status}`}>
          {statusLabel(copy, concept.status)}
        </span>
      </div>
      {concept.summary && <p className="dt2-muted">{concept.summary}</p>}
      {prereqLabels.length > 0 && (
        <p className="dt2-muted">
          {copy.prerequisitesLabel}: {prereqLabels.join(', ')}
        </p>
      )}
      {concept.evidence.length === 0 ? (
        <p className="dt2-muted">{copy.evidenceEmpty}</p>
      ) : (
        concept.evidence.map((ev) => (
          <div key={ev.id} className="dt2-evidence" data-dt2-evidence={ev.id}>
            <div className="dt2-row">
              <span>{kindLabel(copy, ev.kind)}</span>
              <span>· {ev.answer.via === 'card' ? copy.viaCard : copy.viaChat}</span>
              {ev.selfReport && <span>· {copy.selfReportNote}</span>}
            </div>
            <p className="dt2-quote">
              <strong>{copy.yourAnswerLabel}:</strong> {ev.answer.text}
            </p>
            <p className="dt2-muted">
              {copy.reasonLabel}: {ev.reason}
            </p>
          </div>
        ))
      )}
    </article>
  )
}
