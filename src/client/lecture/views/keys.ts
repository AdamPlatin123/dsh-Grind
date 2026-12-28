/**
 * 听课时的快捷键：空格播放和暂停，左右方向键上一步、下一步；按住右键，或者按住板上空的地方，就快进，松开恢复。
 * 点过「开始听」焦点会落回页面，所以听的是整个页面；正在打字、拖滑块、在别的地方操作时一律不管。
 */
import type { MouseEvent, MutableRefObject, PointerEvent, RefObject } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { LecturePlayer } from '../player.js'

/** 按住多久算长按。鼠标慢一点，免得点一下、选字都变成快进。 */
const HOLD_KEY_MS = 350
const HOLD_PRESS_MS = 500
const TYPING = 'input, select, textarea, [contenteditable="true"], [role="slider"], [role="tab"], [role="radio"]'
const TOUCHY = `${TYPING}, button, a, label, summary, video, [role="button"], [tabindex="0"], .dt2-wb-dock`

export interface Keys {
  /** 正在按住快进，是几倍。 */
  readonly fast: number | null
  readonly press: { readonly onPointerDown: (event: PointerEvent) => void; readonly onContextMenu: (event: MouseEvent) => void }
}

/** `usual`：按住快进时，平常是几倍速。报给导师的还是平常的。 */
export function useKeys({ root, player, blocked, play, usual }: {
  readonly root: RefObject<HTMLElement | null>; readonly player: LecturePlayer; readonly blocked: boolean; readonly play: () => void; readonly usual: MutableRefObject<number | null>
}): Keys {
  const [fast, setFast] = useState<number | null>(null)
  const now = useRef({ blocked, play })
  now.current = { blocked, play }
  const drop = useRef<() => void>(() => undefined)

  const hurry = (): void => {
    const { phase, rate } = player.getView()
    if (phase !== 'playing' || usual.current !== null) return
    usual.current = rate
    player.setRate(rate >= 2 ? 3 : 2)
    setFast(rate >= 2 ? 3 : 2)
  }
  const ease = (): void => {
    if (usual.current === null) return
    player.setRate(usual.current)
    usual.current = null
    setFast(null)
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const letGo = (): void => { clearTimeout(timer); timer = undefined; drop.current(); ease() }
    const mine = (event: KeyboardEvent): boolean => {
      const target = event.target as HTMLElement
      const at = root.current
      return !now.current.blocked && at !== null && at.checkVisibility?.() !== false && !event.defaultPrevented && !event.isComposing
        && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
        && (target === document.body || at.contains(target)) && !target.closest?.(TYPING)
    }
    const down = (event: KeyboardEvent): void => {
      if (!/^( |ArrowLeft|ArrowRight)$/.test(event.key) || !mine(event)) return
      const { phase, hasNext } = player.getView()
      const moving = phase === 'playing' || phase === 'paused'
      if (event.key === ' ') {
        // 焦点在按钮上，空格就是按那个按钮
        if ((event.target as HTMLElement).closest?.('button, a, summary, [role="button"]')) return
        event.preventDefault()
        if (event.repeat) return
        if (phase === 'playing') player.pause()
        else now.current.play()
      } else if (event.key === 'ArrowLeft') {
        if (!moving) return
        event.preventDefault()
        if (!event.repeat) player.back()
      } else if (moving || (phase === 'part-end' && hasNext)) {
        event.preventDefault()
        if (event.repeat || timer !== undefined) return
        // 先不动：很快松开是下一步，一直按着是快进
        timer = setTimeout(hurry, HOLD_KEY_MS)
      }
    }
    const up = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowRight' || timer === undefined) return
      const held = usual.current !== null
      letGo()
      if (held || !mine(event)) return
      const { phase, hasNext } = player.getView()
      if (phase === 'part-end' && hasNext) now.current.play()
      else player.skip()
    }
    document.addEventListener('keydown', down)
    document.addEventListener('keyup', up)
    // 按着的时候切走了，收不到松开
    window.addEventListener('blur', letGo)
    return () => {
      letGo()
      document.removeEventListener('keydown', down)
      document.removeEventListener('keyup', up)
      window.removeEventListener('blur', letGo)
    }
  }, [player])

  const onPointerDown = (event: PointerEvent): void => {
    const target = event.target as HTMLElement
    if (event.button !== 0 || !event.isPrimary || now.current.blocked || player.getView().phase !== 'playing' || target.closest(TOUCHY)) return
    // 按的是滚动条
    if (target.clientWidth > 0 && event.clientX > target.getBoundingClientRect().left + target.clientWidth) return
    drop.current()
    const { clientX, clientY } = event
    const timer = setTimeout(hurry, HOLD_PRESS_MS)
    // 手一挪就是在选字或者滚动，不是长按
    const move = (next: globalThis.PointerEvent): void => { if (Math.hypot(next.clientX - clientX, next.clientY - clientY) > 8) end() }
    const end = (): void => { drop.current(); ease() }
    drop.current = () => {
      clearTimeout(timer)
      drop.current = () => undefined
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  return { fast, press: { onPointerDown, onContextMenu: (event) => { if (usual.current !== null) event.preventDefault() } } }
}
