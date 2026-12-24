/** 复习考试走到哪一步了：答题、定路线、开始学。只是路标，不能点。 */
import type { ReactNode } from 'react'

import type { GoalPhase } from '../../model/derive.js'
import { useText } from '../text.js'
import { Icon } from '../ui/icons.js'

export function Steps({ phase }: { readonly phase: GoalPhase }): ReactNode {
  const copy = useText()
  const now = phase === 'confirmed' ? 2 : phase === 'ready-for-blueprint' || phase === 'blueprint-draft' ? 1 : 0
  return (
    <ol className="dt2-steps" aria-label={copy.stepsLabel}>
      {[copy.stepAnswer, copy.stepRoute, copy.stepLearn].map((name, i) => (
        <li key={name} className="dt2-step" data-state={i < now ? 'done' : i === now ? 'now' : 'next'} aria-current={i === now ? 'step' : undefined}>
          <span className="dt2-step-no">{i < now ? <Icon name="check" size={14} /> : i + 1}</span>
          <span className="dt2-step-name">{name}</span>
        </li>
      ))}
    </ol>
  )
}
