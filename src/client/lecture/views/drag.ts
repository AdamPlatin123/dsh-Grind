/** 图上的点和箭头拖着走：按下以后一直跟到松手，手滑出圆点也不会断。 */
import type { PointerEvent, RefObject } from 'react'

/** `onMove` 收到的是手在这张图里的位置，横竖都从 0 到 1，图被放大缩小了也对得上。`now`：按下那一刻就算一次。 */
export function follow(event: PointerEvent, frame: RefObject<Element | null>, onMove: (at: { x: number; y: number }) => void, now = false): void {
  event.preventDefault()
  const handle = event.currentTarget
  handle.setPointerCapture(event.pointerId)
  const move = (next: Event): void => {
    const box = frame.current?.getBoundingClientRect()
    const { clientX, clientY } = next as globalThis.PointerEvent
    if (box) onMove({ x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height })
  }
  const stop = (): void => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', stop)
    handle.removeEventListener('pointercancel', stop)
  }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', stop)
  handle.addEventListener('pointercancel', stop)
  if (now) move(event.nativeEvent)
}
