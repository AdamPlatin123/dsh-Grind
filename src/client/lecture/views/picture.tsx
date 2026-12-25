/** 贴在白板上的一张照片：白边、一条胶带，下面写清楚是谁拍的、在哪找到的。 */
import type { ReactNode } from 'react'

import { plainMath } from '../../../model/lecture/ink.js'
import { PICK } from '../../../model/lecture/types.js'
import type { Item } from '../fold.js'
import { usePicture } from '../pictures.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { ease, useProgress } from './progress.js'

/** 竖着的图不能太高，不然一张就占满整块白板。 */
const TALLEST = 400
/** 小图不硬拉大，免得发糊。 */
const NATURAL = 1.25

export function PictureCard({ item, player }: { readonly item: Extract<Item, { kind: 'picture' }>; readonly player: LecturePlayer }): ReactNode {
  const copy = useText()
  const { pick, label } = item.action
  const picture = usePicture(pick)
  const part = ease(useProgress(player, item.beat))
  const [, w = '3', h = '2'] = PICK.exec(pick) ?? []
  const [wide, high] = [Number(w), Number(h)]
  return (
    <figure className="dt2-wb-photo" data-dt2-photo={picture ? 'ready' : picture === null ? 'lost' : 'loading'} style={part < 1 ? { opacity: part, transform: `translateY(${((1 - part) * -14).toFixed(1)}px) rotate(${((1 - part) * -2.4).toFixed(2)}deg) scale(${(1.05 - part * 0.05).toFixed(3)})` } : undefined}>
      <div className="dt2-wb-photo-print" style={{ maxWidth: Math.round(Math.min(TALLEST * (wide / high), wide * NATURAL)) }}>
        <div className="dt2-wb-photo-frame" style={{ aspectRatio: `${wide} / ${high}` }}>
          {picture ? <img src={picture.src} alt={label ?? picture.title} draggable={false} /> : picture === null && <span className="dt2-wb-muted">{copy.photoLost}</span>}
        </div>
        {label && <figcaption>{plainMath(label)}</figcaption>}
        {picture && <small>{[picture.by, picture.license].filter(Boolean).join(' · ')}{' · '}<a href={picture.page} target="_blank" rel="noreferrer noopener" title={picture.title}>{copy.photoSource}</a></small>}
      </div>
    </figure>
  )
}
