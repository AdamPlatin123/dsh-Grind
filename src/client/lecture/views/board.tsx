/** 白板本体：按段落排列讲过的内容，并跟着正在讲的地方滚动。 */
import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { focusBeat, foldBoard } from '../fold.js'
import type { Item } from '../fold.js'
import type { LecturePlayer, PlayerView } from '../player.js'
import { useText } from '../text.js'
import { AskCard } from './ask.js'
import { DiagramCard } from './diagram.js'
import { PlotCard } from './plot.js'
import { WriteCard } from './write.js'

export interface BoardProps {
  readonly player: LecturePlayer
  readonly view: PlayerView
  readonly topic: string
  readonly onReply: (segmentId: string, text: string | null) => Promise<void>
}

/** 回答框左右的内边距加边框，和样式里的 .dt2-wb-group-answer 对应。 */
const ANSWER_INSET = 34

export function Board({ player, view, topic, onReply }: BoardProps): ReactNode {
  const copy = useText()
  const scroller = useRef<HTMLDivElement | null>(null)
  const sheet = useRef<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(560)
  const [follow, setFollow] = useState(true)
  const groups = useMemo(() => foldBoard(view.beats), [view.beats])
  const focus = focusBeat(view.beats, view.active)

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
    el.scrollTo({ top: top - spare, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [focus, view.active, follow])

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
        {groups.length === 0 && <div className="dt2-wb-empty dt2-wb-ready"><h2 className="dt2-wb-start-title">{topic}</h2><p className="dt2-wb-muted">{copy.ready}</p></div>}
        <div ref={sheet} className="dt2-wb-sheet" hidden={groups.length === 0}>
          {groups.map((group) => (
            <section key={group.key} className={`dt2-wb-group dt2-wb-group-${group.kind}`} data-dt2-wb-group={group.segmentId}>
              {group.kind === 'answer' && group.heading && <span className="dt2-wb-tag">{copy.answerTag}</span>}
              {group.heading && <h2 className="dt2-wb-title">{group.title}</h2>}
              {group.items.map((item) => <div key={item.beat} data-beat={item.beat} className={item.beat === focus ? 'dt2-wb-item dt2-wb-item-now' : 'dt2-wb-item'}>{card(item, group.kind === 'answer' ? width - ANSWER_INSET : width)}</div>)}
            </section>
          ))}
        </div>
      </div>
      {!follow && view.active >= 0 && <button type="button" className="dt2-wb-btn dt2-wb-follow" onClick={() => setFollow(true)}>{copy.follow}</button>}
    </div>
  )
}
