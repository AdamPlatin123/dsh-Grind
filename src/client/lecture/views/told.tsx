/** 「换你来讲」几块面板共用的两小样：导师在听的那一行，和学习者说过的一句话。 */
import type { ReactNode } from 'react'

import type { Piece } from '../../../model/lecture/retell.js'
import { TutorFace } from '../../ui/tutor.js'
import { useText } from '../text.js'
import type { RetellSide } from './retell-state.js'

/** 学习者说的一句话，讲对的和没讲对的分开标。他打的字原样摆，里面的记号不当格式。 */
export const Said = ({ pieces }: { readonly pieces: readonly Piece[] }): ReactNode => pieces.map(({ text, mark }, i) => <span key={i} className="dt2-wb-piece" data-heard={mark?.heard}>{text}</span>)

export function Head({ side, mood, children }: { readonly side: RetellSide; readonly mood: 'calm' | 'talk' | 'think'; readonly children: ReactNode }): ReactNode {
  const copy = useText()
  return (
    <div className="dt2-wb-say">
      <TutorFace mood={mood} size={36} />
      <p className="dt2-wb-caption" aria-live="polite">{children}</p>
      <span className="dt2-wb-tell-tag" data-round={side.stage === 'tell' ? side.rounds + 1 : undefined}>{copy.feynman}</span>
    </div>
  )
}
