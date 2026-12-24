/** 导师的提问：点选项，或者自己写。回答只交给导师看，这里不判对错。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { Item } from '../fold.js'
import { useText } from '../text.js'

export function AskCard({ item, onReply }: { readonly item: Extract<Item, { kind: 'ask' }>; readonly onReply: (segmentId: string, text: string | null) => Promise<void> }): ReactNode {
  const copy = useText()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const reply = async (text: string | null): Promise<void> => {
    setBusy(true)
    try { await onReply(item.segmentId, text) } finally { setBusy(false) }
  }
  const open = item.reply === undefined
  return (
    <div className="dt2-wb-ask" data-dt2-wb-ask={open ? 'open' : 'closed'}>
      <span className="dt2-wb-tag">{copy.askTag}</span>
      <p className="dt2-wb-question">{item.action.question}</p>
      {item.action.options?.map((option, i) => (
        <button key={i} type="button" className="dt2-wb-option" aria-pressed={item.reply === option} disabled={!open || busy} onClick={() => { void reply(option) }}>
          <span className="dt2-wb-option-key">{String.fromCharCode(65 + i)}</span>{option}
        </button>
      ))}
      {open ? (
        <form className="dt2-wb-row" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) void reply(draft.trim()) }}>
          <input className="dt2-wb-input" value={draft} maxLength={2000} placeholder={copy.replyPlaceholder} aria-label={copy.replyPlaceholder} onChange={(event) => setDraft(event.target.value)} />
          <button type="submit" className="dt2-wb-btn dt2-wb-btn-primary" disabled={busy || !draft.trim()}>{copy.submit}</button>
          <button type="button" className="dt2-wb-btn" disabled={busy} onClick={() => { void reply(null) }}>{copy.skipAsk}</button>
        </form>
      ) : (
        <p className="dt2-wb-muted">{item.reply === null ? copy.skipped : `${copy.yourAnswer}${item.reply}`}</p>
      )}
    </div>
  )
}
