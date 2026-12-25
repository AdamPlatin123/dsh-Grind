/** 导师的提问：点选项，或者自己写。回答只交给导师看，这里不判对错。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import { AnswerRow, Choice } from '../../ui/answer.js'
import { TutorFace } from '../../ui/tutor.js'
import { Line, Words } from '../../ui/words.js'
import { spot } from '../circle/spots.js'
import type { Item } from '../fold.js'
import { shownOf } from '../../../model/lecture/said.js'
import { useText } from '../text.js'

/** `shared`：存成文件的课，答完提醒一句，后面回应的是当时那位同学。 */
export function AskCard({ item, shared = false, onReply }: { readonly item: Extract<Item, { kind: 'ask' }>; readonly shared?: boolean; readonly onReply: (segmentId: string, text: string | null) => Promise<void> }): ReactNode {
  const copy = useText()
  const [busy, setBusy] = useState(false)
  const reply = async (text: string | null): Promise<void> => {
    setBusy(true)
    try { await onReply(item.segmentId, text) } finally { setBusy(false) }
  }
  const { options = [], question } = item.action
  const open = item.reply === undefined
  const picked = options.some((option) => option === item.reply)
  return (
    <div className="dt2-wb-ask" data-dt2-wb-ask={open ? 'open' : 'closed'}>
      <span className="dt2-wb-tag"><TutorFace size={24} />{copy.askTag}</span>
      <div className="dt2-wb-question" {...spot('q', copy.spots.quote(question))}><Words text={shownOf(question)} /></div>
      {options.map((option, i) => <Choice key={i} index={i} chosen={item.reply === option} disabled={!open || busy} onPick={() => { void reply(option) }}><span {...spot(`o${i}`, copy.spots.quote(option))}><Line text={shownOf(option)} /></span></Choice>)}
      {open && (
        <AnswerRow placeholder={options.length > 0 ? copy.replyInstead : copy.replyPlaceholder} send={copy.submit} disabled={busy} onSend={reply}>
          <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="skip-ask" disabled={busy} onClick={() => { void reply(null) }}>{copy.skipAsk}</button>
        </AnswerRow>
      )}
      {!open && !picked && <p className="dt2-wb-yours">{item.reply === null ? copy.skipped : <>{copy.yourAnswer}<Line text={picked ? shownOf(item.reply ?? '') : item.reply ?? ''} /></>}</p>}
      {!open && shared && !item.action.replies && <p className="dt2-wb-muted">{copy.sharedNote}</p>}
    </div>
  )
}
