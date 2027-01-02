/** 圈好以后，在那几个字底下用手写体写的一句。地方一开始就留好，写的时候别的字不会动。 */
import type { ReactNode } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'

import type { CrossAction, MarkAction } from '../../../model/lecture/types.js'
import { Line } from '../../ui/words.js'
import { spot } from '../circle/spots.js'
import type { At } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { useText } from '../text.js'
import { clamp01, ease, useProgress } from './progress.js'

/** 从左往右露出来，像刚写上去。 */
const wipe = (part: number): { clipPath: string } | undefined => (part >= 1 ? undefined : { clipPath: `inset(-8px ${((1 - part) * 100).toFixed(1)}% -8px -4px)` })

/** 一样东西边上的几句：已经写上的，和还没轮到、先占好地方的（拍子写成无穷大）。 */
export function asidesOf(marks: readonly At<MarkAction | CrossAction>[], planned: readonly MarkAction[]): At<MarkAction>[] {
  const drawn = marks.flatMap(({ action, beat }) => (action.type === 'mark' && action.note !== undefined ? [{ action, beat }] : []))
  return [...drawn, ...planned.filter((mark) => !drawn.some(({ action }) => action === mark)).map((action) => ({ action, beat: Number.MAX_SAFE_INTEGER }))]
}

/** `under`：接在同一行里哪一处的底下。 */
export function Aside({ mark, under, no, player }: { readonly mark: At<MarkAction>; readonly under: string; readonly no: number; readonly player: LecturePlayer }): ReactNode {
  const { spots } = useText()
  const { note = '' } = mark.action
  const root = useRef<HTMLParagraphElement | null>(null)
  const [left, setLeft] = useState(0)
  const p = useProgress(player, mark.beat)
  useLayoutEffect(() => {
    const aside = root.current
    const line = aside?.parentElement
    if (!aside || !line) return undefined
    const measure = (): void => {
      const first = line.querySelector(under)
      const span = aside.firstElementChild
      if (!first || !span) return
      // 先去掉旧缩进，避免收窄后量到已经换行的旁注。
      const padding = aside.style.paddingLeft
      aside.style.paddingLeft = '0px'
      const box = aside.getBoundingClientRect()
      const at = first.getBoundingClientRect().left - box.left
      const room = box.width - span.getBoundingClientRect().width - 4
      aside.style.paddingLeft = padding
      setLeft(Math.max(0, Math.min(at, room)))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(line)
    return () => observer.disconnect()
  }, [under, note])
  return (
    <p ref={root} className="dt2-wb-aside" style={{ paddingLeft: left }} aria-hidden={p === 0}>
      <span {...spot(`n${no}`, spots.quote(note))} style={p === 0 ? { visibility: 'hidden' } : wipe(ease(clamp01(p * 1.6 - 0.6)))}>
        <svg viewBox="0 0 16 14" width="16" height="14" aria-hidden="true"><path d="M3 1.500c0 6 2 9 10 9.500M10 7.500l3.200 3.600L9 13" /></svg><Line text={note} />
      </span>
    </p>
  )
}
