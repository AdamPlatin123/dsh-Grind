/** 碰的是图里的物体；改的仍是下面那把尺。同一组约束、同一个时钟，不另算一套动画。 */
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { createContext, useContext, useRef } from 'react'
import type { Control, Params } from '../../../model/lecture/physics/types.js'
import { decimal } from '../../../model/lecture/physics/registry.js'

// 以原来的整格为基准，扩大下限不移动旧刻度。非整格的题面按方向键先到相邻一格。
export const onScale = (c: Control, n: number): boolean =>
  [c.min, n].every(v => Math.abs((v - c.initial) / c.step - Math.round((v - c.initial) / c.step)) < 1e-8)

export function snapToScale(c: Control, value: number, direction = 0): number {
  const index = (value - c.initial) / c.step
  const grid = direction > 0 ? Math.floor(index + 1e-8) : direction < 0 ? Math.ceil(index - 1e-8) : Math.round(index)
  if (!direction && (value <= c.min || value >= c.max)) return value <= c.min ? c.min : c.max
  return Math.max(c.min, Math.min(c.max, Number((c.initial + grid * c.step).toFixed(10))))
}

export type Where = 'start' | 'end' | 'keep' | 'release' | 'opposite'
type Gesture = 'hold' | 'move' | 'drop' | 'cancel'
export interface Hands {
  zh: boolean
  controls: Control[]
  p: Params
  t: number
  duration: number
  tick: string
  change: (key: string, value: number, at: Where, gesture: Gesture) => void
}
export const Hand = createContext<Hands | null>(null)

interface Handle {
  cx: number
  cy: number
  r?: number
  control: string
  value: (x: number, y: number) => number
  at?: Where | ((x: number, y: number) => Where)
  label?: string
}
interface Hold {
  id: number
  dx: number
  dy: number
  last: number
  at: Where
  inverse: DOMMatrix
}

/** 留住按下时的坐标系和偏移。手指不必正好按在圆心，转动中的尺子也不会追着指尖跑。 */
export function Drag({ cx, cy, r = 26, control, value, at = 'keep', label }: Handle): ReactNode {
  const hand = useContext(Hand)
  const held = useRef<Hold | null>(null)
  if (!hand) return null
  const clock = control === 'time'
  const c = hand.controls.find(({ key }) => key === control)
  if (!clock && !c) return null
  const now = clock ? hand.t : hand.p[control]!
  const min = c?.min ?? 0, max = c?.max ?? hand.duration
  const step = c?.step ?? max / 100
  const name = label ?? (c ? (hand.zh ? c.label : c.en) : (hand.zh ? '实验进度' : 'Experiment progress'))
  const amount = c ? `${decimal(now, 5)} ${c.unit}`.trim() : hand.tick
  const where = (x: number, y: number): Where => typeof at === 'function' ? at(x, y) : at
  const key = (e: KeyboardEvent): void => {
    const steps = e.shiftKey ? 10 : 1
    switch (e.key) {
      case 'ArrowLeft': case 'ArrowDown': case 'ArrowRight': case 'ArrowUp':
      case 'Home': case 'End': case 'PageUp': case 'PageDown': break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
    const dir = e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'PageDown' ? -1 : 1
    const target = e.key === 'Home' ? min : e.key === 'End' ? max :
      now + dir * step * (e.key.startsWith('Page') ? 10 : steps)
    hand.change(control, c ? snapToScale(c, target, e.key.startsWith('Arrow') ? dir : 0) : target, where(cx, cy), 'drop')
  }
  const start = (e: PointerEvent<SVGCircleElement>): void => {
    if (held.current || !e.isPrimary || e.button !== 0) return
    const el = e.currentTarget, matrix = el.getScreenCTM()
    if (!matrix) return
    e.preventDefault()
    e.stopPropagation()
    el.focus({ preventScroll: true })
    el.setPointerCapture(e.pointerId)
    const inverse = matrix.inverse()
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse)
    held.current = { id: e.pointerId, dx: cx - pt.x, dy: cy - pt.y, last: now, at: where(cx, cy), inverse }
    hand.change(control, now, 'keep', 'hold')
  }
  const move = (e: PointerEvent<SVGCircleElement>): void => {
    const h = held.current
    if (!h || e.pointerId !== h.id) return
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inverse)
    const x = pt.x + h.dx, y = pt.y + h.dy
    const next = value(x, y)
    if (!Number.isFinite(next)) return
    h.last = next
    h.at = where(x, y)
    hand.change(control, next, h.at, 'move')
  }
  const finish = (e: PointerEvent<SVGCircleElement>): void => {
    const h = held.current
    if (!h || e.pointerId !== h.id) return
    held.current = null
    hand.change(control, h.last, h.at, e.type === 'pointerup' ? 'drop' : 'cancel')
  }
  return <circle className="dt2-lab-drag" cx={cx} cy={cy} r={r} fill="transparent" stroke="transparent"
    tabIndex={0} role="slider" data-grab={control} aria-label={name} aria-valuemin={min} aria-valuemax={max}
    aria-valuenow={now} aria-valuetext={amount} onKeyDown={key}
    onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
    <title>{hand.zh ? `拖动调整${name}` : `Drag to change ${name}`}</title>
  </circle>
}
