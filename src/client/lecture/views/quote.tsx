/** 选中白板上或者字幕里的几个字，旁边冒出「问这段」。要说得准的时候用它，不用拿笔圈。 */
import type { ReactNode, RefObject } from 'react'
import { useEffect, useState } from 'react'

import { Icon } from '../../ui/icons.js'
import { readSelection } from '../circle/read.js'
import { useText } from '../text.js'

export type Quoted = NonNullable<ReturnType<typeof readSelection>>
interface Spot { readonly x: number; readonly y: number; readonly below: boolean }

/** 选中的是讲课的内容才算：板书和导师正在说的话。按钮、输入框里的不算。 */
function selected(root: HTMLElement | null): Range | null {
  const picked = root?.ownerDocument.getSelection()
  if (!root || !picked || picked.isCollapsed || picked.rangeCount === 0) return null
  const range = picked.getRangeAt(0)
  const lies = (node: Node): boolean => {
    const el = node instanceof Element ? node : node.parentElement
    return el !== null && root.contains(el) && el.closest('.dt2-wb-board, .dt2-wb-caption') !== null && el.closest('textarea, input') === null
  }
  return lies(range.startContainer) && lies(range.endContainer) && range.toString().trim() !== '' ? range : null
}

export function QuoteButton({ root, onQuote }: { readonly root: RefObject<HTMLElement | null>; readonly onQuote: (quoted: Quoted) => void }): ReactNode {
  const copy = useText()
  const [spot, setSpot] = useState<Spot | null>(null)
  useEffect(() => {
    const doc = root.current?.ownerDocument ?? document
    let frame = 0
    let held = false
    const place = (): void => {
      const range = held ? null : selected(root.current)
      const own = root.current?.getBoundingClientRect()
      const rects = range ? [...range.getClientRects()].filter(({ width, height }) => width > 0.5 && height > 0.5) : []
      const [first, last] = [rects[0], rects.at(-1)]
      if (!own || !first || !last) { setSpot(null); return }
      // 放在选中的最后一行下面；下面没地方了就放上面。滚出去看不见时，也留在白板里
      const below = last.bottom + 48 < own.bottom
      const y = below ? last.bottom + 8 : first.top - 8
      // 一个字一块，把挨着的那一行合起来，按钮放在正中
      const by = below ? last : first
      const line = rects.filter(({ top, bottom }) => top < by.bottom - 2 && bottom > by.top + 2)
      const middle = (Math.min(...line.map(({ left }) => left)) + Math.max(...line.map(({ right }) => right))) / 2
      setSpot({ x: Math.min(own.width - 70, Math.max(70, middle - own.left)), y: Math.min(own.height - 48, Math.max(below ? 8 : 48, y - own.top)), below })
    }
    const later = (): void => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place) }
    // 还按着鼠标在选，先不冒出来挡着
    const down = (event: Event): void => { held = !(event.target instanceof Element && event.target.closest('.dt2-wb-quote')); if (held) later() }
    const up = (): void => { held = false; later() }
    const on: readonly (readonly [string, (event: Event) => void])[] = [['selectionchange', later], ['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['scroll', later]]
    for (const [type, listener] of on) doc.addEventListener(type, listener, true)
    return () => { cancelAnimationFrame(frame); for (const [type, listener] of on) doc.removeEventListener(type, listener, true) }
  }, [root])
  if (!spot) return null
  const quote = (): void => {
    const range = selected(root.current)
    const quoted = range && readSelection(root.current?.querySelector('.dt2-wb-sheet') ?? null, range, copy.spots)
    setSpot(null)
    if (!quoted) return
    root.current?.ownerDocument.getSelection()?.removeAllRanges()
    onQuote(quoted)
  }
  // 按下去的时候不能把选中的弄没了
  return <button type="button" className="dt2-btn dt2-btn-accent dt2-wb-quote" data-dt2-wb-act="quote" data-below={spot.below ? '' : undefined} style={{ left: spot.x, top: spot.y }} onPointerDown={(event) => event.preventDefault()} onMouseDown={(event) => event.preventDefault()} onClick={quote}><Icon name="hand" size={16} />{copy.quoteThis}</button>
}
