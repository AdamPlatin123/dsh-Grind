/**
 * 诊断结束后的白板，从上到下依次是：结果摘要（一句结束原因、各状态的知识点数量，不出现百分比或分数）、
 * 知识点地图和课程大纲区（由白板一起传入 `outline`），以及按状态分组、默认收起的知识点卡片。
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
  /** 放在结果摘要和知识点分组之间的地图和课程大纲区。 */
  readonly outline?: ReactNode
}

export function DiagnosisResult({ view, concepts, labelById, outline }: DiagnosisResultProps): ReactNode {
  const copy = useText()
  const groups = RESULT_GROUP_ORDER.map((status) => ({
    status,
    items: concepts.filter((c) => c.status === status),
  })).filter((group) => group.items.length > 0)
  // 自评过的知识点也可能在等前置，所以只看 `blockedBy`，不看状态
  const blocked = concepts.filter((c) => (c.blockedBy?.length ?? 0) > 0).length

  return (
    <>
      <section className="dt2-result" data-dt2-result={view.diagnosisCompleteReason ?? 'done'}>
        <h2 className="dt2-title">{copy.resultTitle}</h2>
        <p className="dt2-line" data-dt2-result-reason="">
          {resultReasonLabel(copy, view.diagnosisCompleteReason, view.probeCount, view.maxProbes, blocked)}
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
      </section>
      {outline}
      <section className="dt2-result" data-dt2-result-groups="">
        <h2 className="dt2-title">{copy.conceptsTitle}</h2>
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
    </>
  )
}
