/** 底下那块变高（留了题让人自己算、冒出几句可以问的），白板就矮了一截：正讲的往上让一让，别盖住要看的字。 */
import type { RefObject } from 'react'
import { useEffect, useLayoutEffect, useRef } from 'react'

/** 图最多缩到这么小，再小就看不清字了。 */
const SMALLEST = 0.66
/** 缩到多大才能和题一起看见。本来就放得下的不缩；怎么缩也露不出多少的，也不折腾它。 */
export function fitting(space: number, picture: number, rest: number): number {
  const scale = (space - rest) / picture
  return !(picture > 0) || scale >= 1 || scale < 0.4 ? 1 : Math.max(SMALLEST, scale)
}

/** 停下来问的时候，题和它说的那张图要同时看得见：窗口矮、挤不下，就把图等比缩一点。答完也留着，免得版面跳来跳去；再讲到这张图时才放回原样。 */
function useFitPicture(scroller: RefObject<HTMLElement | null>, target: () => HTMLElement | undefined, picture: () => HTMLElement | undefined, when: readonly unknown[]): void {
  const fitted = useRef(new Map<HTMLElement, readonly [zoom: string, width: string, margin: string]>())
  const back = (one: HTMLElement): void => {
    const was = fitted.current.get(one)
    if (was) [one.style.zoom, one.style.width, one.style.marginInline] = was
    fitted.current.delete(one)
  }
  const laid = useRef('')
  useLayoutEffect(() => {
    const [el, now, drawn] = [scroller.current, target(), picture()]
    const sizes = when.slice(1, 3).join()
    if (sizes !== laid.current) [...fitted.current.keys()].forEach(back)
    laid.current = sizes
    if (now) back(now)
    if (!el || !now?.querySelector('[data-dt2-wb-ask="open"]') || !drawn || drawn === now || drawn.closest('.dt2-wb-two')) return
    back(drawn)
    const [ask, box] = [now.getBoundingClientRect(), drawn.getBoundingClientRect()]
    const scale = fitting(el.clientHeight - 64, box.height, ask.bottom - box.bottom)
    if (scale === 1 || ask.top < box.bottom - 1) return
    const zoom = Number(drawn.style.zoom) || 1
    fitted.current.set(drawn, [drawn.style.zoom, drawn.style.width, drawn.style.marginInline])
    // 宽度按原来的定住，里面就不会跟着重新排
    Object.assign(drawn.style, { zoom: String(zoom * scale), width: `${box.width / zoom}px`, marginInline: 'auto' })
  }, when)
}

export function useKeepClear({ scroller, target, picture, when, on, lap }: { readonly scroller: RefObject<HTMLElement | null>; readonly target: () => HTMLElement | undefined; readonly picture: () => HTMLElement | undefined; readonly when: readonly [focus: unknown, width: number, size: unknown, asking: boolean]; readonly on: () => boolean; readonly lap: number }): void {
  useFitPicture(scroller, target, picture, when)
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
    // 答案越写越长、打开手写板，答题框跟着变高：别让正在写的地方钻到底下那块后面
    const written = (event: Event): void => {
      const card = event.target instanceof Element ? event.target.closest('[data-dt2-wb-ask]') : null
      if (!card) return
      requestAnimationFrame(() => {
        if (event.type === 'click' && !card.querySelector('[data-dt2-hand-desk]')) return
        const over = card.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom + 40
        if (over > 1) el.scrollTop += over
      })
    }
    el.addEventListener('input', written)
    el.addEventListener('click', written)
    return () => { observer.disconnect(); el.removeEventListener('input', written); el.removeEventListener('click', written) }
  }, [scroller])
}
