/**
 * 答完后的白板，从上到下依次是：结果摘要（一句结束原因、各状态的知识点数量，不出现百分比或分数）、
 * 学习路线和知识地图（由白板一起传入 `outline`），以及按状态分组、默认收起的知识点卡片。
 *
 * - 路线定好以后，最上面换成接下来做什么：去白板上听课。
 * - 分组只按服务端算好的 `concept.status` 归类，界面不重新推导状态。
 * - 顺序先放最该补的：有误解 → 还不会 → 部分会 → 只有自述 → 还没问（含先不问）→ 会。
 *   数量那一行用同样的顺序，眼睛能从数量直接对到下面的分组；没有知识点的状态不列。
 */
import type { ReactNode } from 'react'

import type { ConceptStatus, ConceptView, GoalView } from '../../model/derive.js'
import { groupTitleLabel, resultReasonLabel, statusLabel, useText } from '../text.js'
import { StatusGlyph } from '../board/graph-view.js'
import { TutorFace } from '../ui/tutor.js'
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
  /** 路线定好以后去白板上听课。 */
  readonly onTeach?: () => void
}

export function DiagnosisResult({ view, concepts, labelById, outline, onTeach }: DiagnosisResultProps): ReactNode {
  const copy = useText()
  const groups = RESULT_GROUP_ORDER.map((status) => ({
    status,
    items: concepts.filter((c) => c.status === status),
  })).filter((group) => group.items.length > 0)
  // 自评过的知识点也可能在等前置，所以只看 `blockedBy`，不看状态
  const confirmed = view.phase === 'confirmed'
  const blocked = concepts.filter((c) => (c.blockedBy?.length ?? 0) > 0).length

  return (
    <>
      <section className="dt2-result" data-dt2-result={view.diagnosisCompleteReason ?? 'done'}>
        <TutorFace size={56} />
        <h2 className="dt2-title">{confirmed ? copy.confirmedTitle : copy.resultTitle}</h2>
        {confirmed ? <p className="dt2-line" data-dt2-confirmed-note="">{copy.confirmedNote}</p> : (
          <p className="dt2-line" data-dt2-result-reason="">
            {resultReasonLabel(copy, view.diagnosisCompleteReason, view.probeCount, view.maxProbes, blocked)}
          </p>
        )}
        {confirmed && <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-action="go-teach" onClick={onTeach}>{copy.goTeach}</button>}
        {groups.length > 0 && (
          <p className="dt2-result-counts" data-dt2-result-counts="">
            {groups.map(({ status, items }) => (
              <span key={status} data-dt2-count={status}><StatusGlyph status={status} />{statusLabel(copy, status)} {items.length}</span>
            ))}
          </p>
        )}
      </section>
      {outline}
      <section className="dt2-groups" data-dt2-result-groups="">
        <h2 className="dt2-title">{copy.conceptsTitle}</h2>
        {groups.length === 0 ? <p className="dt2-muted">{copy.resultEmpty}</p> : groups.map(({ status, items }) => (
          <section key={status} className="dt2-group" data-dt2-group={status}>
            <h3 className={`dt2-group-title dt2-status-${status}`}><StatusGlyph status={status} />{groupTitleLabel(copy, status, items.length)}</h3>
            <div className="dt2-group-cards">
              {items.map((concept) => <ConceptCard key={concept.id} concept={concept} edges={view.edges} labelById={labelById} />)}
            </div>
          </section>
        ))}
      </section>
    </>
  )
}
