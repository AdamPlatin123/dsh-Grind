/** 还没有内容可看的时候：一幅画、一句话、最多一个按钮。讲课的准备和复习的开场、起草都用它。 */
import type { ReactNode } from 'react'

import { Cover } from './cover.js'
import { TutorFace } from './tutor.js'
import { Line } from './words.js'

export function Hero({ topic, title = topic, say, building = false, mood = 'calm', children, ...data }: {
  readonly topic: string; readonly title?: string; readonly say: ReactNode; readonly building?: boolean; readonly mood?: 'calm' | 'think'; readonly children?: ReactNode
  readonly [key: `data-${string}`]: unknown
}): ReactNode {
  return (
    <div className={building ? 'dt2-hero dt2-building' : 'dt2-hero'} {...data}>
      <Cover title={topic} draw={!building} />
      <h2 className="dt2-hero-title"><Line text={title} /></h2>
      <p className="dt2-hero-say" role="status"><TutorFace mood={mood} size={26} /><span>{say}</span></p>
      {children}
    </div>
  )
}

/** 正在读取。很快就好的话什么都不露，慢一点才出来，免得一闪而过，也免得看着像卡住了。 */
export function Opening({ say }: { readonly say: string }): ReactNode {
  return <p className="dt2-opening" role="status"><TutorFace mood="think" size={36} /><span>{say}</span></p>
}
