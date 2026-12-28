/** 导师的样子：小头像有三种表情，摸底时整个人站在旁边，主页上每天换一个姿势加油。画的出处和授权见 `art/README.md`。 */
import type { ReactNode } from 'react'

import cheerFist from './art/cheer-fist.webp'
import cheerRead from './art/cheer-read.webp'
import cheerTea from './art/cheer-tea.webp'
import aha from './art/react-aha.webp'
import bye from './art/react-bye.webp'
import miss from './art/react-miss.webp'
import right from './art/react-right.webp'
import wonder from './art/react-think.webp'
import figure from './art/tutor.webp'
import calm from './art/tutor-calm.webp'
import talk from './art/tutor-talk.webp'
import think from './art/tutor-think.webp'
import { usePlain } from './plain.js'

export type Mood = 'calm' | 'talk' | 'think'

/** 讲话时，张嘴和闭嘴两张图轮着露出来。 */
export function TutorFace({ mood = 'calm', size }: { readonly mood?: Mood; readonly size?: number }): ReactNode {
  // 简约模式里只在她「在想」的时候留一个会动的点，免得看着像停住了
  if (usePlain()) return mood === 'think' ? <i className="dt2-thinking" aria-hidden="true" /> : null
  return (
    <i className="dt2-face" data-mood={mood} style={size === undefined ? undefined : { width: size, height: size }} aria-hidden="true">
      <img src={mood === 'think' ? think : calm} alt="" draggable={false} />
      {mood === 'talk' && <img className="dt2-face-open" src={talk} alt="" draggable={false} />}
    </i>
  )
}

const REACTIONS = { think: wonder, aha, right, miss, bye }
export type Reaction = keyof typeof REACTIONS
/** 上课时的反应：在想、听懂了、猜对了、没猜中、下课了。旁边都有字说同一件事，所以读屏时跳过。 */
export function TutorReaction({ kind }: { readonly kind: Reaction }): ReactNode {
  if (usePlain()) return null
  return <img key={kind} className="dt2-react" data-dt2-react={kind} src={REACTIONS[kind]} alt="" draggable={false} />
}

/** `behind`：图只画到裙摆，要站在下面那张卡片后面。 */
const CHEERS = [{ src: cheerRead }, { src: cheerFist, behind: true }, { src: cheerTea, behind: true }] as const
/** `turn` 是第几天。 */
export function CheerFigure({ turn }: { readonly turn: number }): ReactNode {
  if (usePlain()) return null
  const { src, ...cheer } = CHEERS[turn % CHEERS.length]!
  return <img className="dt2-tutor" src={src} data-behind={'behind' in cheer ? '' : undefined} alt="" draggable={false} />
}

export function TutorFigure(): ReactNode {
  if (usePlain()) return null
  return <img className="dt2-tutor" src={figure} alt="" draggable={false} />
}
