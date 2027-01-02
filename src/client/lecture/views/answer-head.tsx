/** 导师回应卡片的抬头：把学习者举手问的原话（连同圈住的地方）和「导师的回应」摆在一起。 */
import type { ReactNode } from 'react'

import type { Circled } from '../../../model/lecture/types.js'
import { Icon } from '../../ui/icons.js'
import { TutorFace } from '../../ui/tutor.js'
import { Line } from '../../ui/words.js'
import type { Group } from '../fold.js'
import { useText } from '../text.js'
import { ringIdOf, type Ring } from './pen.js'

export interface AnswerHeadProps {
  readonly group: Pick<Group, 'segmentId' | 'correction' | 'asked'>
  readonly rings: readonly Ring[]
  readonly onLookBack: (ring: Ring) => void
}

export function AnswerHead({ group, rings, onLookBack }: AnswerHeadProps): ReactNode {
  const copy = useText()
  const entries = group.asked ?? []
  const hasQuestion = entries.some(({ question }) => question !== undefined)
  const fallbackRing = rings.find(({ answer }) => answer === group.segmentId)
  const ringFor = (spot: Circled, solo: boolean): Ring | undefined =>
    rings.find(({ id }) => id === ringIdOf(spot)) ?? (solo ? fallbackRing : undefined)
  const spotPill = (spot: Circled, ring: Ring | undefined): ReactNode =>
    ring
      ? <button type="button" className="dt2-wb-caught" data-dt2-wb-act="look-back" title={copy.circleBack} onClick={() => onLookBack(ring)}><Icon name="circle" size={15} /><span>{copy.circleGot} <Line text={ring.circled.words} /></span></button>
      : <span className="dt2-wb-caught"><Icon name="circle" size={15} /><span>{copy.circleGot} <Line text={spot.words} /></span></span>

  return (
    <div className="dt2-wb-answer-head">
      {hasQuestion && (
        <div className="dt2-wb-asked" data-dt2-wb-asked="">
          {entries.map(({ question, circled }, i) => {
            const ring = circled ? ringFor(circled, entries.length === 1) : undefined
            return (
              <div key={i} className="dt2-wb-asked-item">
                {(i === 0 || circled) && (
                  <div className="dt2-wb-asked-meta">
                    {i === 0 && <span className="dt2-wb-asked-tag"><Icon name="hand" size={14} />{copy.askedTag}</span>}
                    {circled && spotPill(circled, ring)}
                  </div>
                )}
                {question && <p className="dt2-wb-asked-text"><Line text={question} /></p>}
              </div>
            )
          })}
        </div>
      )}
      <div className="dt2-wb-answer-by">
        <span className="dt2-wb-tag"><TutorFace size={24} />{group.correction ? copy.fixTag : copy.answerTag}</span>
        {!hasQuestion && fallbackRing && spotPill(fallbackRing.circled, fallbackRing)}
      </div>
    </div>
  )
}
