/**
 * 学习者自己的书翻到一页，摆上白板。
 *
 * - 一页太高，先开一扇窗，窗口对着正在讲的那几行；导师圈到哪，书就滑到哪。想看整页就点开。
 * - 圈和线照字的位置画，不用认图。
 * - 书只在这台电脑上：存成文件发给别人的课里没有这一页，只写圈的是哪几句。
 */
import type { ReactNode } from 'react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { findOnPage, overFigure } from '../../../model/book/find.js'
import type { Spot } from '../../../model/book/find.js'
import type { BookPage } from '../../../model/book/types.js'
import { booksAway, useSheet } from '../../book/sheets.js'
import { useBookText } from '../../book/text.js'
import { Icon } from '../../ui/icons.js'
import { spotsOn } from '../circle/page.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { ease, useProgress } from './progress.js'
import { Mark } from './write.js'

/** 再宽，字就比板书还大了。 */
const WIDEST = 640
/** 横着的一张 PPT 可以宽一点，反正不高。 */
const WIDEST_SLIDE = 720
const WINDOW = 420
const GLIDE = 560

/** 这几个框的中间在这一页的多高的地方。 */
const middleOf = (spots: readonly Spot[] | null | undefined): number | undefined => (spots?.length ? (Math.min(...spots.map(({ y }) => y)) + Math.max(...spots.map(({ y, h }) => y + h))) / 2 : undefined)

/** 书在窗口里滑动。一帧一帧地挪，描在书上的圈才跟得住。 */
function useGlide(top: number, ready: boolean): { readonly current: HTMLDivElement | null } {
  const paper = useRef<HTMLDivElement | null>(null)
  const at = useRef<number | null>(null)
  useLayoutEffect(() => {
    const put = (value: number): void => { at.current = value; if (paper.current) paper.current.style.transform = `translateY(${(-value).toFixed(1)}px)` }
    const from = at.current
    if (!ready || from === null || Math.abs(from - top) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) { put(top); return undefined }
    const start = performance.now()
    let frame = 0
    const step = (now: number): void => {
      const part = Math.min(1, Math.max(0, (now - start) / GLIDE))
      put(from + (top - from) * ease(part))
      if (part < 1) frame = requestAnimationFrame(step)
    }
    step(start)
    return () => cancelAnimationFrame(frame)
  }, [top, ready])
  return paper
}

/** 没画成图的一页，照字的位置摆出来。 */
const Letters = ({ page, wide, high }: { readonly page: BookPage; readonly wide: number; readonly high: number }): ReactNode => (
  <svg viewBox={`0 0 ${wide} ${high}`} width={wide} height={high} aria-hidden="true">
    {page.lines.flatMap(({ y, h, runs }, i) => runs.map(([x, w, text], n) => <text key={`${i}-${n}`} x={x * wide} y={(y + h * 0.77) * high} fontSize={h * high * 0.83} textLength={Math.max(1, w * wide)} lengthAdjust="spacingAndGlyphs">{text}</text>))}
  </svg>
)

/** `look`：学习者点了某个圈，要翻回那一处看看。 */
export function PageCard({ item, player, width, look }: { readonly item: Extract<Item, { kind: 'page' }>; readonly player: LecturePlayer; readonly width: number; readonly look?: { readonly spots: readonly string[]; readonly n: number } | null | undefined }): ReactNode {
  const copy = useBookText()
  const { book, page: no, focus, label = '' } = item.action
  const sheet = useSheet(book, no)
  const part = ease(useProgress(player, item.beat))
  const [open, setOpen] = useState(false)
  const page = sheet?.page
  const tall = page ? page.h / page.w : 1.414
  const wide = Math.max(200, Math.min(width, tall < 1 ? WIDEST_SLIDE : WIDEST))
  const high = Math.round(wide * tall)
  const cut = high > WINDOW * 1.12
  const shown = cut && !open ? WINDOW : high
  const found = useMemo(() => item.marks.map(({ action }) => (page ? findOnPage(page, action.snippet ?? '') : null) ?? []), [page, item.marks.length])
  const boxes = found.map((spots) => spots.map(({ x, y, w, h }) => ({ x: x * wide, y: y * high, w: w * wide, h: h * high })))

  const start = page && focus ? middleOf(findOnPage(page, focus)) : undefined
  const clamp = (value: number): number => Math.max(0, Math.min(high - shown, value))
  const rest = item.marks.reduce((now, { action }, i) => {
    const at = middleOf(found[i])
    if (at === undefined) return now
    // 看得舒服就不动；讲的是图的标题，就把它放低一点，露出上面的图
    const [y, figure] = [at * high, overFigure(action.snippet ?? '')]
    return y - now > shown * (figure ? 0.5 : 0.1) && y - now < shown * (figure ? 0.95 : 0.82) ? now : clamp(y - shown * (figure ? 0.88 : 0.4))
  }, clamp((start ?? 0) * high - shown * 0.4))
  const [back, setBack] = useState<number>()
  useEffect(() => { setBack(undefined) }, [item.marks.length])
  useEffect(() => { const at = page && look ? middleOf(spotsOn(page, look.spots)) : undefined; if (at !== undefined) setBack(at) }, [look?.n])
  const top = back === undefined ? clamp(rest) : clamp(back * high - shown * 0.4)
  const paper = useGlide(top, page !== undefined)

  const quoted = item.marks.map(({ action }) => action.snippet).filter((text) => text !== undefined)
  const told = booksAway() ? (quoted.length > 0 ? copy.sharedPage : copy.sharedPlain) : copy.lostPage
  return (
    <figure className="dt2-wb-page" data-dt2-page={sheet ? 'ready' : sheet === null ? 'lost' : 'loading'} style={part < 1 ? { opacity: part, transform: `translateY(${((1 - part) * 18).toFixed(1)}px) rotate(${((1 - part) * 1.2).toFixed(2)}deg)` } : undefined}>
      <figcaption style={{ maxWidth: wide }}>
        <Icon name="book" size={16} /><span>{label}</span>
        {sheet && cut && <button type="button" className="dt2-btn-link" data-dt2-wb-act="whole-page" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? copy.closePage : copy.openPage}</button>}
      </figcaption>
      {sheet === null ? (
        <div className="dt2-wb-page-away" style={{ maxWidth: wide }}><p>{told}</p>{quoted.map((text, i) => <q key={i}>{text}</q>)}</div>
      ) : (
        <div className="dt2-wb-page-view" data-above={top > 4 ? '' : undefined} data-below={top + shown < high - 4 ? '' : undefined} style={{ width: wide, height: shown }}>
          <div ref={paper} className="dt2-wb-page-paper" data-book={book} data-no={no} role="img" aria-label={label} style={{ width: wide, height: high }}>
            {sheet ? (sheet.src ? <img src={sheet.src} alt="" draggable={false} /> : <Letters page={sheet.page} wide={wide} high={high} />) : <p className="dt2-wb-page-wait"><i /><i /><i /><i /><span>{copy.turning}</span></p>}
            <svg className="dt2-wb-marks" aria-hidden="true">{item.marks.map((mark, i) => <Mark key={mark.beat} mark={mark} boxes={boxes[i] ?? []} player={player} />)}</svg>
          </div>
        </div>
      )}
    </figure>
  )
}
