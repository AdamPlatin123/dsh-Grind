/** 白板本体：按段落排列讲过的内容，并跟着正在讲的地方滚动。 */
import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { focusBeat, foldBoard } from '../fold.js'
import type { Item } from '../fold.js'
import type { LecturePlayer, PlayerView } from '../player.js'
import { Icon } from '../../ui/icons.js'
import { TutorFace } from '../../ui/tutor.js'
import { useText } from '../text.js'
import { AskCard } from './ask.js'
import { DiagramCard } from './diagram.js'
import { EndCard } from './hero.js'
import type { EndProps } from './hero.js'
import { PlotCard } from './plot.js'
import { WriteCard } from './write.js'

export interface BoardProps extends EndProps {
  readonly player: LecturePlayer
  readonly view: PlayerView
  /** 出了小状况时的一句话，浮在底栏上方，不挡板书。 */
  readonly notice?: string | null
  /** 主页小窗里只放板书，不放结尾卡。 */
  readonly plain?: boolean
  readonly onReply: (segmentId: string, text: string | null) => Promise<void>
}

/** 回答框左右的内边距，和样式里的 .dt2-wb-group-answer 对应。 */
const ANSWER_INSET = 48

export function Board({ player, view, notice, plain, onReview, onHome, sample, onReply }: BoardProps): ReactNode {
  const copy = useText()
  const scroller = useRef<HTMLDivElement | null>(null)
  const sheet = useRef<HTMLDivElement | null>(null)
  /** 上一次滚动时的宽度：刚打开、或者宽度变了重新排过，就直接跳过去，不慢慢滚。 */
  const settled = useRef(0)
  const [width, setWidth] = useState(560)
  const [follow, setFollow] = useState(true)
  const groups = useMemo(() => foldBoard(view.beats), [view.beats])
  const lessons = [...new Set(groups.filter(({ kind }) => kind === 'lesson').map(({ segmentId }) => segmentId))]
  const now = focusBeat(view.beats, view.active)
  const over = view.phase === 'done' && !plain
  const focus = over ? 'end' : now

  useEffect(() => {
    // 量内容区而不是外面的滚动区：滚动条出现时会吃掉几像素，只有内容区知道
    const el = sheet.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    // 藏起来时量到 0，保留原来的宽度，免得切回来时整块重排
    const observer = new ResizeObserver(([entry]) => {
      // 向下取整：clientWidth 会四舍五入，多出半像素就会冒出一条横向滚动条
      const inner = Math.floor(entry?.contentRect.width ?? 0)
      if (inner > 0) setWidth(Math.min(760, inner))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // 只滚白板自己，不用 scrollIntoView，免得把宿主页面也带着滚
  useEffect(() => {
    const el = scroller.current
    const target = el?.querySelector<HTMLElement>(`[data-beat="${focus}"]`)
    if (!el || !target || !follow) return
    const box = target.getBoundingClientRect()
    const top = el.scrollTop + box.top - el.getBoundingClientRect().top
    const spare = Math.max(24, (el.clientHeight - box.height) / 2.6)
    const jump = settled.current !== width || matchMedia('(prefers-reduced-motion: reduce)').matches
    settled.current = width
    el.scrollTo({ top: top - spare, behavior: jump ? 'auto' : 'smooth' })
  }, [focus, view.active, follow, width])

  const card = (item: Item, width: number): ReactNode => {
    switch (item.kind) {
      case 'write': return <WriteCard item={item} player={player} />
      case 'diagram': return <DiagramCard item={item} player={player} width={width} active={view.active} />
      case 'plot': return <PlotCard item={item} player={player} width={width} />
      case 'ask': return <AskCard item={item} onReply={onReply} />
    }
  }

  return (
    <div className="dt2-wb-board-wrap">
      <div ref={scroller} className="dt2-wb-board" data-dt2-wb-board="" onWheel={() => setFollow(false)} onTouchMove={() => setFollow(false)}>
        <div ref={sheet} className="dt2-wb-sheet">
          {groups.map((group) => (
            <section key={group.key} className={`dt2-wb-group dt2-wb-group-${group.kind}`} data-dt2-wb-group={group.segmentId}>
              {group.kind === 'answer' && group.heading && <span className="dt2-wb-tag"><TutorFace size={24} />{copy.answerTag}</span>}
              {group.heading && (
                <div className="dt2-wb-group-head">
                  {group.kind === 'lesson' && <span className="dt2-wb-group-no" aria-hidden="true">{lessons.indexOf(group.segmentId) + 1}</span>}
                  <h2 className="dt2-wb-title"><span>{group.title}</span></h2>
                </div>
              )}
              {group.items.map((item) => <div key={item.beat} data-beat={item.beat} className={item.beat === now ? 'dt2-wb-item dt2-wb-item-now' : 'dt2-wb-item'}>{card(item, group.kind === 'answer' ? width - ANSWER_INSET : width)}</div>)}
            </section>
          ))}
          {over && <div data-beat="end"><EndCard groups={groups} onReview={onReview} onHome={onHome} sample={sample} /></div>}
        </div>
      </div>
      <div className="dt2-wb-float">
        {notice && <p className="dt2-wb-notice" role="alert">{notice}</p>}
        {!follow && view.active >= 0 && <button type="button" className="dt2-btn dt2-wb-follow" onClick={() => setFollow(true)}><Icon name="down" size={16} />{copy.follow}</button>}
      </div>
    </div>
  )
}
