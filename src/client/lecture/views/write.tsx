/**
 * 一块板书：整块先排好版，字都藏着，再一个个显示，所以写的时候不会跳行。
 * 逐字显示直接改 DOM 的 class，不让 React 每一帧重画几百个字。
 */
import katex from 'katex'
import type { ReactNode } from 'react'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { findSnippet, parseInk, unitsOf } from '../../../model/lecture/ink.js'
import type { Block, Unit } from '../../../model/lecture/ink.js'
import type { MarkAction } from '../../../model/lecture/types.js'
import type { At, Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { ease, progressAt, useProgress } from './progress.js'

function tex(source: string, display: boolean): string {
  return katex.renderToString(source, { displayMode: display, output: 'mathml', throwOnError: false, strict: 'ignore', trust: false })
}

function UnitView({ unit, index }: { readonly unit: Unit; readonly index: number }): ReactNode {
  if (unit.kind === 'math') return <span data-u={index} className="dt2-wb-math" dangerouslySetInnerHTML={{ __html: tex(unit.tex, unit.display) }} />
  if (unit.ch === '\n') return <span data-u={index}><br /></span>
  return <span data-u={index} className={unit.code ? 'dt2-wb-code' : unit.bold ? 'dt2-wb-bold' : undefined}>{unit.ch}</span>
}

/** 文字内容不变就不重画，已经显示出来的字才不会被 React 改回去。 */
const Ink = memo(function Ink({ blocks }: { readonly blocks: readonly Block[] }): ReactNode {
  let index = 0
  return blocks.map((block, at) => {
    const first = index
    const units = block.units.map((unit) => <UnitView key={index} unit={unit} index={index++} />)
    return (
      <div key={at} className={`dt2-wb-line dt2-wb-line-${block.kind}`}>
        {block.marker !== undefined && <span className="dt2-wb-marker" data-u={first}>{block.marker}</span>}
        <div className="dt2-wb-line-body">{units}</div>
      </div>
    )
  })
})

interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

/** 被标记的字在卡片里的位置，换行时每行一个框。 */
function measure(root: HTMLElement, from: number, to: number): Box[] {
  const origin = root.getBoundingClientRect()
  const lines: { l: number; t: number; r: number; b: number }[] = []
  for (const el of root.querySelectorAll<HTMLElement>('.dt2-wb-line-body [data-u]')) {
    const index = Number(el.dataset.u)
    if (index < from || index > to) continue
    const rect = el.getBoundingClientRect()
    if (rect.width === 0) continue
    const line = lines.at(-1)
    const middle = (rect.top + rect.bottom) / 2
    if (line && middle > line.t && middle < line.b && rect.left >= line.l) {
      line.r = Math.max(line.r, rect.right)
      line.t = Math.min(line.t, rect.top)
      line.b = Math.max(line.b, rect.bottom)
    } else lines.push({ l: rect.left, t: rect.top, r: rect.right, b: rect.bottom })
  }
  return lines.map(({ l, t, r, b }) => ({ x: l - origin.left, y: t - origin.top, w: r - l, h: b - t }))
}

/** 手画的圈：绕一圈多一点，半径慢慢变，首尾不完全接上。 */
export function loopPath({ x, y, w, h }: Box): string {
  const [cx, cy, rx, ry] = [x + w / 2, y + h / 2, w / 2 + 5, h / 2 + 3]
  const points = Array.from({ length: 45 }, (_, i) => {
    const angle = -2.2 + (i / 44) * Math.PI * 2.14
    const drift = 1 + 0.035 * Math.sin(i * 0.61 + w) + (i / 44) * 0.05
    return `${(cx + Math.cos(angle) * rx * drift).toFixed(1)} ${(cy + Math.sin(angle) * ry * drift).toFixed(1)}`
  })
  return `M${points.join('L')}`
}

function Mark({ mark, boxes, player }: { readonly mark: At<MarkAction>; readonly boxes: readonly Box[]; readonly player: LecturePlayer }): ReactNode {
  const p = ease(useProgress(player, mark.beat))
  if (p === 0) return null
  return boxes.map((box, i) => {
    const part = Math.min(1, Math.max(0, p * boxes.length - i))
    if (mark.action.style === 'highlight') return <rect key={i} className="dt2-wb-hl" x={box.x - 2} y={box.y} width={(box.w + 4) * part} height={box.h} rx={3} />
    const d = mark.action.style === 'circle' ? loopPath(box) : `M${box.x - 1} ${box.y + box.h + 1}q${box.w / 2} 3 ${box.w + 2} -0.5`
    return <path key={i} className="dt2-wb-stroke" d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - part} />
  })
}

export function WriteCard({ item, player }: { readonly item: Extract<Item, { kind: 'write' }>; readonly player: LecturePlayer }): ReactNode {
  const root = useRef<HTMLDivElement | null>(null)
  const pen = useRef<SVGSVGElement | null>(null)
  const { text } = item.action
  const blocks = useMemo(() => parseInk(text), [text])
  const units = useMemo(() => unitsOf(blocks), [blocks])
  const [size, setSize] = useState(0)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return undefined
    const byUnit: HTMLElement[][] = units.map(() => [])
    for (const span of el.querySelectorAll<HTMLElement>('[data-u]')) byUnit[Number(span.dataset.u)]?.push(span)
    let shown = 0
    const draw = (): void => {
      const p = progressAt(player, item.beat)
      const count = Math.round(p * units.length)
      for (; shown < count; shown += 1) for (const span of byUnit[shown] ?? []) span.classList.add('dt2-wb-on')
      for (; shown > count; shown -= 1) for (const span of byUnit[shown - 1] ?? []) span.classList.remove('dt2-wb-on')
      const tip = p > 0 && p < 1 ? byUnit[count - 1]?.at(-1) : undefined
      if (pen.current) {
        pen.current.style.display = tip ? 'block' : 'none'
        if (tip) pen.current.style.transform = `translate(${tip.offsetLeft + tip.offsetWidth}px, ${tip.offsetTop + tip.offsetHeight - 20}px)`
      }
    }
    draw()
    return player.onFrame(draw)
  }, [player, units, item.beat])

  // 宽度变了会重新换行，圈的位置要跟着重量
  useEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => setSize(el.clientWidth * 10_000 + el.clientHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const [boxes, setBoxes] = useState<readonly (readonly Box[])[]>([])
  const marks = item.marks
  const markKey = marks.map(({ beat }) => beat).join()
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    setBoxes(marks.map(({ action }) => {
      const found = findSnippet(units, action.snippet)
      return found ? measure(el, found.from, found.to) : []
    }))
    // marks 每次重算画面都是新数组，用 markKey 判断内容有没有变
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markKey, units, size])

  return (
    <div ref={root} className="dt2-wb-note">
      <svg className="dt2-wb-marks" aria-hidden="true">{marks.map((mark, i) => <Mark key={mark.beat} mark={mark} boxes={boxes[i] ?? []} player={player} />)}</svg>
      <Ink blocks={blocks} />
      <svg ref={pen} className="dt2-wb-pen" width="18" height="20" viewBox="0 0 18 20" aria-hidden="true">
        <g transform="rotate(38 1 19)">
          <path className="dt2-wb-pen-tip" d="M-1.2 19L-3 13H5L3.2 19z" />
          <path className="dt2-wb-pen-body" d="M-4 13.5V-12a2 2 0 0 1 2-2H4a2 2 0 0 1 2 2V13.5z" />
          <path className="dt2-wb-pen-cap" d="M-4-4H6V1H-4z" />
        </g>
      </svg>
    </div>
  )
}
