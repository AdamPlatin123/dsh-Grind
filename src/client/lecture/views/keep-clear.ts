/** 底下那块变高（留了题让人自己算、冒出几句可以问的），白板就矮了一截：正讲的往上让一让，别盖住要看的字。 */
import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'

export function useKeepClear({ scroller, target, on, lap }: { readonly scroller: RefObject<HTMLElement | null>; readonly target: () => HTMLElement | undefined; readonly on: () => boolean; readonly lap: number }): void {
  const clear = useRef<() => void>(() => undefined)
  clear.current = () => {
    const [el, now] = [scroller.current, target()]
    if (!el || !now || !on()) return
    const [box, pane] = [now.getBoundingClientRect(), el.getBoundingClientRect()]
    // 装不下时先保住开头
    const hidden = Math.min(box.bottom - pane.bottom + lap, box.top - pane.top - 24)
    if (hidden > 1) el.scrollTo({ top: el.scrollTop + hidden, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    const el = scroller.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    let tall = el.clientHeight
    const observer = new ResizeObserver(() => {
      const next = el.clientHeight
      if (next < tall - 8) clear.current()
      tall = next
    })
    observer.observe(el)
    // 答案越写越长，答题框跟着变高：别让正在写的那一行钻到底下那块后面
    const written = (event: Event): void => {
      const card = event.target instanceof Element ? event.target.closest('[data-dt2-wb-ask]') : null
      if (!card) return
      requestAnimationFrame(() => {
        const over = card.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom + 40
        if (over > 1) el.scrollTop += over
      })
    }
    el.addEventListener('input', written)
    return () => { observer.disconnect(); el.removeEventListener('input', written) }
  }, [scroller])
}
