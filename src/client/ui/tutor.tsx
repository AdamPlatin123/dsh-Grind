/** 导师的样子：小头像有三种表情，第一次来的时候整个人出来打招呼。画的出处和授权见 `art/README.md`。 */
import type { ReactNode } from 'react'

import figure from './art/tutor.webp'
import calm from './art/tutor-calm.webp'
import talk from './art/tutor-talk.webp'
import think from './art/tutor-think.webp'

export type Mood = 'calm' | 'talk' | 'think'

/** 讲话时，张嘴和闭嘴两张图轮着露出来。 */
export function TutorFace({ mood = 'calm', size }: { readonly mood?: Mood; readonly size?: number }): ReactNode {
  return (
    <i className="dt2-face" data-mood={mood} style={size === undefined ? undefined : { width: size, height: size }} aria-hidden="true">
      <img src={mood === 'think' ? think : calm} alt="" draggable={false} />
      {mood === 'talk' && <img className="dt2-face-open" src={talk} alt="" draggable={false} />}
    </i>
  )
}

export function TutorFigure(): ReactNode {
  return <img className="dt2-tutor" src={figure} alt="" draggable={false} />
}
