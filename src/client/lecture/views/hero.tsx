/** 讲完时的收尾卡。 */
import type { ReactNode } from 'react'

import { Orb } from '../../ui/icons.js'
import type { Group } from '../fold.js'
import { useText } from '../text.js'

const INKS = ['accent', 'coral', 'amber', 'teal']
/** 一圈马克笔短线，讲完时划一次。 */
function Burst(): ReactNode {
  return (
    <svg className="dt2-wb-burst" viewBox="-100 -100 200 200" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2 + 0.2
        const [from, to] = [54, i % 2 ? 80 : 94]
        return <path key={i} pathLength={1} style={{ stroke: `var(--dt2-${INKS[i % INKS.length]})` }} d={`M${(Math.cos(angle) * from).toFixed(1)} ${(Math.sin(angle) * from).toFixed(1)}L${(Math.cos(angle) * to).toFixed(1)} ${(Math.sin(angle) * to).toFixed(1)}`} />
      })}
    </svg>
  )
}

/** 只说讲了几段、回答了几题，不评价学得怎么样。 */
export function EndCard({ groups, onReview, onHome }: { readonly groups: readonly Group[]; readonly onReview?: (() => void) | undefined; readonly onHome?: (() => void) | undefined }): ReactNode {
  const copy = useText()
  const parts = new Set(groups.filter(({ kind }) => kind === 'lesson').map(({ segmentId }) => segmentId)).size
  const answers = groups.flatMap(({ items }) => items).filter((item) => item.kind === 'ask' && typeof item.reply === 'string').length
  return (
    <section className="dt2-wb-end" data-dt2-wb-end="">
      <Burst />
      <Orb size={56} />
      <h3>{copy.done}</h3>
      <p className="dt2-wb-muted">{copy.doneFacts(parts, answers)}</p>
      <div className="dt2-row">
        {onReview && <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-wb-act="review" onClick={onReview}>{copy.toReview}</button>}
        {onHome && <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-lg" onClick={onHome}>{copy.toHome}</button>}
      </div>
    </section>
  )
}
