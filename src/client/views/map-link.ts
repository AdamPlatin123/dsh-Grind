/**
 * 地图和大纲共用的一份选中状态，以及「把视线带过去」的请求。由白板持有，传给地图区和大纲区。
 *
 * - 只记 id。选中的知识点归档了、课被删了，各处查不到它，就当没有选中；这里不用跟着清。
 * - 跳转要等选中后的内容渲染出来才能滚动和移焦点，所以做成请求，由目标所在的组件在渲染后执行。
 *   每个组件只在自己的 ref 里找元素：主面板和右侧栏镜像会同时显示同一份白板。
 */
import { useEffect, useRef, useState } from 'react'

export interface Selection {
  readonly kind: 'concept' | 'lesson'
  readonly id: string
}

/** `panel`：地图下面的面板；`lesson`：表格里选中的那一课。每次请求都是新对象。 */
interface Jump {
  readonly to: 'panel' | 'lesson'
}

export interface MapLink {
  readonly selection: Selection | null
  readonly jump: Jump | null
  readonly select: (next: Selection | null) => void
  /** 选中；已经选中的再点一次就取消。 */
  readonly toggle: (next: Selection) => void
  readonly jumpTo: (to: Jump['to']) => void
}

export function useMapLink(): MapLink {
  const [selection, select] = useState<Selection | null>(null)
  const [jump, setJump] = useState<Jump | null>(null)
  return {
    selection,
    jump,
    select,
    toggle: (next) => select(selection?.kind === next.kind && selection.id === next.id ? null : next),
    jumpTo: (to) => setJump({ to }),
  }
}

/** 来了新的跳转请求就执行一次。`run` 返回 false 表示目标还没渲染出来，下次渲染再试。 */
export function useJump(link: MapLink, to: Jump['to'], run: () => boolean): void {
  // 从当前的请求算起：组件重新挂载时不重放旧请求
  const handled = useRef(link.jump)
  useEffect(() => {
    if (link.jump === handled.current || link.jump?.to !== to) return
    if (run()) handled.current = link.jump
  })
}

/** 滚到看得见的地方。系统设置了减少动态效果时直接跳过去。 */
export function scrollToView(target: Element, block: ScrollLogicalPosition): void {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView?.({ block, behavior: still ? 'auto' : 'smooth' })
}
