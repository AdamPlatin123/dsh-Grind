/** 选项按钮和写回答的一行，白板提问、举手提问和复习出题都用它们。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useState } from 'react'

import { Icon } from './icons.js'

export function Choice({ index, chosen = false, disabled, onPick, children, ...data }: {
  readonly index: number; readonly chosen?: boolean; readonly disabled: boolean; readonly onPick: () => void; readonly children: ReactNode
  readonly [key: `data-${string}`]: unknown
}): ReactNode {
  return (
    <button type="button" className="dt2-choice" aria-pressed={chosen} disabled={disabled} onClick={onPick} {...data}>
      <span className="dt2-choice-key" aria-hidden="true">{chosen ? <Icon name={data['data-mark'] === 'wrong' ? 'close' : 'check'} size={16} /> : String.fromCharCode(65 + index)}</span>
      <span>{children}</span>
    </button>
  )
}

/** 回车发送，Shift 加回车换行。发送失败时写好的字留着。 */
export function AnswerRow({ placeholder, send, maxLength = 2000, disabled = false, autoFocus = false, onSend, onDraft, children }: {
  readonly placeholder: string; readonly send: string; readonly maxLength?: number; readonly disabled?: boolean; readonly autoFocus?: boolean
  readonly onSend: (text: string) => Promise<void> | void
  /** 正在写的字，边写边告诉外面。 */
  readonly onDraft?: ((text: string) => void) | undefined
  /** 放在发送按钮左边的次要按钮。 */
  readonly children?: ReactNode
}): ReactNode {
  const [draft, setDraft] = useState('')
  const text = draft.trim()
  const submit = (): void => { if (text && !disabled) void onSend(text) }
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }
  return (
    <form className="dt2-answer-row" onSubmit={(event) => { event.preventDefault(); submit() }}>
      <textarea autoFocus={autoFocus} className="dt2-answer-text" rows={1} value={draft} maxLength={maxLength} readOnly={disabled} placeholder={placeholder} aria-label={placeholder} onChange={(event) => { setDraft(event.target.value); onDraft?.(event.target.value.trim()) }} onKeyDown={onKeyDown} />
      {children}
      <button type="submit" className={text ? 'dt2-btn dt2-btn-icon dt2-btn-accent' : 'dt2-btn dt2-btn-icon'} aria-label={send} title={send} disabled={disabled || !text}><Icon name="send" /></button>
    </form>
  )
}
