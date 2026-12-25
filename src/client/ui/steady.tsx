/** 双击的第二下要是落在了别的按钮上，不算数：第一下已经把画面换了，那不是学习者想点的。 */
import type { MouseEvent, ReactNode } from 'react'

const CONTROLS = 'button, a, select, summary, label, [role="button"]'
const saysOf = (control: Element): string => control.getAttribute('aria-label') ?? control.textContent ?? ''

/** 这一串连点的第一下点在哪、当时写着什么。换了页面也要记得，所以放在外面。 */
let first: { readonly control: Element; readonly says: string } | null = null

export function steady(event: MouseEvent): void {
  const target = event.target as Element
  // 对话是 DSH 自己的，不管它
  if (target.closest('.dt2-chat-col')) return
  const control = target.closest(CONTROLS)
  if (event.detail <= 1) { first = control ? { control, says: saysOf(control) } : null; return }
  if (!control || !first || (control === first.control && saysOf(control) === first.says)) return
  event.preventDefault()
  event.stopPropagation()
}

/** 套在整个学习页外面，自己不占地方。 */
export function Steady({ children }: { readonly children: ReactNode }): ReactNode {
  return <div className="dt2-steady" onClickCapture={steady}>{children}</div>
}
