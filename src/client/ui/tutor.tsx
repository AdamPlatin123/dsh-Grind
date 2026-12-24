/** 导师的样子：小头像有三种表情，摸底时整个人站在旁边，主页上每天换一个姿势加油。画的出处和授权见 `art/README.md`。 */
import type { ReactNode } from 'react'

import cheerFist from './art/cheer-fist.webp'
import cheerRead from './art/cheer-read.webp'
import cheerTea from './art/cheer-tea.webp'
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

/** `behind`：图只画到裙摆，要站在下面那张卡片后面。 */
const CHEERS = [{ src: cheerRead }, { src: cheerFist, behind: true }, { src: cheerTea, behind: true }] as const
/** `turn` 是第几天。 */
export function CheerFigure({ turn }: { readonly turn: number }): ReactNode {
  const { src, ...cheer } = CHEERS[turn % CHEERS.length]!
  return <img className="dt2-tutor" src={src} data-behind={'behind' in cheer ? '' : undefined} alt="" draggable={false} />
}

export function TutorFigure(): ReactNode {
  return <img className="dt2-tutor" src={figure} alt="" draggable={false} />
}
