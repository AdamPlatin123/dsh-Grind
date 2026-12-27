/**
 * 推导、术语卡、大括号、对比上的圈，和圈边上手写的一句。
 * 便签是一个字一个字排的，圈在 `write.tsx` 里量；这几样是一块一块排的，要到画好的字里去找。
 */
import type { ReactNode, RefObject } from 'react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { bitWith, flat } from '../../../model/lecture/bits.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { Aside, asidesOf } from './aside.js'
import { Mark } from './write.js'
import type { Box } from './write.js'

type Marked = Extract<Item, { kind: 'derive' | 'term' | 'brace' | 'versus' }>
interface Letter { readonly node: Text; readonly at: number; readonly ch: string }

/** 这一块里看得见的字，一个个排好。公式另外藏着一份给读屏用的，不算。 */
function lettersOf(bit: Element): Letter[] {
  const out: Letter[] = []
  const walker = document.createTreeWalker(bit, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (node.parentElement?.closest('.katex-mathml, annotation, .dt2-wb-aside')) continue
    for (let at = 0; at < node.data.length; at += 1) for (const ch of flat(node.data[at]!)) out.push({ node, at, ch })
  }
  return out
}

/** 要圈的字在哪几个框里，换行时每行一个。分数之类拆开排的式子对不上字，就圈住整个式子。 */
export function boxesIn(root: Element, bit: Element, snippet: string): Box[] {
  const letters = lettersOf(bit)
  const wanted = flat(snippet)
  const from = letters.map(({ ch }) => ch).join('').indexOf(wanted)
  const picked = wanted !== '' && from >= 0 ? letters.slice(from, from + wanted.length) : letters
  const origin = root.getBoundingClientRect()
  const lines: { l: number; t: number; r: number; b: number; maths: Element | null }[] = []
  const range = document.createRange()
  for (const { node, at } of picked) {
    range.setStart(node, at)
    range.setEnd(node, at + 1)
    const { left, top, right, bottom, width } = range.getBoundingClientRect()
    if (width === 0) continue
    const maths = node.parentElement!.closest('.katex')
    const line = lines.at(-1)
    // 同一个式子里的上标、分子分母高低不一样，还是一个框
    if (line && ((maths && maths === line.maths) || ((top + bottom) / 2 > line.t && (top + bottom) / 2 < line.b))) {
      Object.assign(line, { l: Math.min(line.l, left), t: Math.min(line.t, top), r: Math.max(line.r, right), b: Math.max(line.b, bottom), maths })
    } else lines.push({ l: left, t: top, r: right, b: bottom, maths })
  }
  return lines.map(({ l, t, r, b }) => ({ x: l - origin.left, y: t - origin.top, w: r - l, h: b - t }))
}

/** `rings`：盖在上面的圈。`beside`：这几块底下手写的那几句。 */
export function useMarks<T extends HTMLElement>(item: Marked, player: LecturePlayer): { readonly root: RefObject<T>; readonly rings: ReactNode; readonly beside: (...keys: string[]) => ReactNode } {
  const { action, marks, planned } = item
  const root = useRef<T>(null)
  const [size, setSize] = useState(0)
  const [boxes, setBoxes] = useState<readonly (readonly Box[])[]>([])
  const markKey = marks.map(({ beat }) => beat).join()
  useEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === 'undefined' || markKey === '') return undefined
    const observer = new ResizeObserver(() => setSize(el.clientWidth * 10_000 + el.clientHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [markKey])
  useLayoutEffect(() => {
    const el = root.current
    if (!el || markKey === '') return
    setBoxes(marks.map(({ action: { snippet } }) => {
      const bit = el.querySelector(`[data-m="${bitWith(action, snippet) ?? ''}"]`)
      return bit ? boxesIn(el, bit, snippet) : []
    }))
    // marks 每次重算画面都是新数组，用 markKey 判断内容有没有变
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markKey, action, size])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const asides = useMemo(() => asidesOf(marks, planned).map((mark, no) => ({ mark, no, key: bitWith(action, mark.action.snippet) })), [markKey, action, planned.length])
  return {
    root,
    rings: marks.length > 0 && <svg className="dt2-wb-marks" aria-hidden="true">{marks.map((mark, i) => <Mark key={mark.beat} mark={mark} boxes={boxes[i] ?? []} player={player} />)}</svg>,
    beside: (...keys) => asides.flatMap(({ mark, no, key }) => (key !== undefined && keys.includes(key) ? [<Aside key={`n${no}`} mark={mark} under={`[data-m="${key}"]`} no={no} player={player} />] : [])),
  }
}
