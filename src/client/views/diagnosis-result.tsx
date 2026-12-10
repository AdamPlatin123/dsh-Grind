/**
 * 诊断结束后的结果区（白板最上方）：一句结束原因、各状态的知识点数量（不出现百分比或分数）、
 * 「学习路线下一步再定」的提示，以及按状态分组、默认收起的知识点卡片。
 *
 * - 分组只按服务端算好的 `concept.status` 归类，界面不重新推导状态。
 * - 顺序先放最该补的：有误解 → 还不会 → 部分会 → 只有自述 → 还没问（含先不问）→ 会。
 *   数量那一行用同样的顺序，眼睛能从数量直接对到下面的分组；没有知识点的状态不列。
 */
import type { ReactNode } from 'react'
import { Fragment } from 'react'

import type { ConceptStatus, ConceptView, GoalView } from '../../model/derive.js'
import { groupTitleLabel, resultReasonLabel, statusLabel, useText } from '../text.js'
import { ConceptCard } from './concept-card.js'

export const RESULT_GROUP_ORDER: readonly ConceptStatus[] = [
  'misconception',
  'gap',
  'partial',
  'claimed',
  'unprobed',
  'shown',
]

export interface DiagnosisResultProps {
  readonly view: GoalView
  /** 没归档的知识点（服务端顺序）。 */
  readonly concepts: readonly ConceptView[]
  readonly labelById: ReadonlyMap<string, string>
}

export function DiagnosisResult({ view, concepts, labelById }: DiagnosisResultProps): ReactNode {
  const copy = useText()
  const groups = RESULT_GROUP_ORDER.map((status) => ({
    status,
    items: concepts.filter((c) => c.status === status),
  })).filter((group) => group.items.length > 0)

  return (
    <section className="dt2-result" data-dt2-result={view.diagnosisCompleteReason ?? 'done'}>
      <h2 className="dt2-title">{copy.resultTitle}</h2>
      <p className="dt2-line" data-dt2-result-reason="">
        {resultReasonLabel(copy, view.diagnosisCompleteReason, view.probeCount, view.maxProbes)}
      </p>
      {groups.length > 0 && (
        <p className="dt2-result-counts" data-dt2-result-counts="">
          {groups.map((group, index) => (
            <Fragment key={group.status}>
              {index > 0 && <span className="dt2-muted" aria-hidden="true"> · </span>}
              <span data-dt2-count={group.status}>
                {statusLabel(copy, group.status)} {group.items.length}
              </span>
            </Fragment>
          ))}
        </p>
      )}
      <p className="dt2-muted" data-dt2-route-next="">{copy.resultRouteNext}</p>
      {groups.length === 0 ? (
        <p className="dt2-muted">{copy.resultEmpty}</p>
      ) : (
        groups.map((group) => (
          <section key={group.status} className="dt2-group" data-dt2-group={group.status}>
            <h3 className="dt2-group-title">{groupTitleLabel(copy, group.status, group.items.length)}</h3>
            {group.items.map((concept) => (
              <ConceptCard
                key={concept.id}
                concept={concept}
                edges={view.edges}
                labelById={labelById}
                collapsible
              />
            ))}
          </section>
        ))
      )}
    </section>
  )
}
