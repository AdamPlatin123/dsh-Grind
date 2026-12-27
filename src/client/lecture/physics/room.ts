import { useLayoutEffect, useRef, useState } from 'react'

/** 量的是白板里分给图的那一列，不是浏览器。底部讲课条向上压着白板 28px。 */
export function useLabRoom(active: boolean, frozen: boolean) {
  const frame = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  const [stack, setStack] = useState(false)
  useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    // SVG 子图元的 touch-action 不一定生效。只接管抓住器材的单指，空白处仍可滚动。
    const grab = (e: TouchEvent): void => {
      if (e.cancelable && e.touches.length === 1 && e.target instanceof Element && e.target.closest('.dt2-lab-drag')) {
        e.preventDefault()
      }
    }
    el.addEventListener('touchstart', grab, { passive: false })
    return () => el.removeEventListener('touchstart', grab)
  }, [])
  useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    const board = el.closest<HTMLElement>('.dt2-wb-board')
    const tools = el.nextElementSibling
    const measure = (): void => {
      const width = el.clientWidth
      if (!width) return
      const narrow = width < 500
      setCompact(narrow)
      // 并排时每列至少留 334px，400 格里的 15 号字能读到约 12.5px。
      setStack(width < 674)
      if (!board || !board.clientHeight) return
      // 短窗里先保住器材和刻度。再小就滚动白板，不能继续把字缩成一条线。
      const lab = el.parentElement
      const marking = lab?.hasAttribute('data-prediction')
      // 猜之前还有一行题设。把标题和题设都算进去，揭晓时也给下方的说明留足同一块地方。
      const tags = lab?.querySelector('.dt2-lab-pair-key')?.clientHeight ?? 0
      const above = tags + (lab?.querySelector('header')?.clientHeight ?? 0) + (lab?.querySelector('.dt2-lab-givens')?.clientHeight ?? 0)
      const room = board.clientHeight - (marking ? 88 : 65) - above - (tools?.clientHeight ?? 0)
      el.style.setProperty('--dt2-lab-fit', `${narrow ? Math.max(marking ? 260 : board.clientHeight < 580 ? 218 : 238, room - 14) : Math.max(470, room * 2)}px`)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (board) observer.observe(board)
    if (tools && board) observer.observe(tools)
    if (el.parentElement && board) observer.observe(el.parentElement)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const el = frame.current, tools = el?.nextElementSibling
    if (!(tools instanceof HTMLElement)) return
    tools.inert = frozen
    const board = el?.closest<HTMLElement>('.dt2-wb-board')
    if (!active || frozen || !board || !el) return
    // 只在工具刚展开或高度改变时让出位置。学生已经滚到别的段落时不能拉回。
    const reveal = (): void => {
      const pane = board.getBoundingClientRect(), box = tools.getBoundingClientRect()
      if (box.bottom < pane.top || box.top > pane.bottom + pane.height / 2) return
      const overlay = board.closest('.dt2-wb-stage')?.querySelector('.dt2-wb-dock') ? 43 : 10
      const down = box.bottom - (pane.bottom - overlay)
      const top = el.getBoundingClientRect().top - pane.top - 4
      // 展开工具后器材会重新适配高度，别按适配前的图高多滚一截。
      let distance = down > 1 ? down : top < -1 ? Math.max(down, top) : 0
      // 读数太长时，先保住回到板书和第一行。不要为了显示最末的出处，把按钮卷走。
      const first = tools.querySelector('.dt2-lab-notes .dt2-lab-metrics > span')
      const header = el.parentElement?.querySelector('header')
      if (first && header) {
        const start = header.getBoundingClientRect().top
        const fits = first.getBoundingClientRect().bottom - start <= pane.height - overlay - 4
        // 极矮的窗里先让控件和读数一起出现，白板仍可上下滚动。
        distance = Math.min(distance, (fits ? start : box.top) - pane.top - 4)
      }
      if (Math.abs(distance) > 1) board.scrollTo({ top: board.scrollTop + distance, behavior: 'auto' })
    }
    if (typeof ResizeObserver === 'undefined') { reveal(); return }
    const observer = new ResizeObserver(reveal)
    observer.observe(el)
    observer.observe(tools)
    observer.observe(board)
    return () => observer.disconnect()
  }, [active, frozen])
  return { frame, compact, stack }
}
