/** 导师的提问：点选项，或者自己写。选了选项的，照导师写的答案标出对错；自己写的交给导师看。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import { AnswerRow, Choice } from '../../ui/answer.js'
import { TutorFace } from '../../ui/tutor.js'
import { Line, Words } from '../../ui/words.js'
import { spot } from '../circle/spots.js'
import type { Item } from '../fold.js'
import { fixFor, judged, rightOf } from '../../../model/lecture/ask.js'
import type { AskFollow } from '../../../model/lecture/types.js'
import { skipExplanation } from '../../../model/lecture/instant.js'
import { shownOf } from '../../../model/lecture/said.js'
import { useLocale, useText } from '../text.js'

/** `shared`：存成文件的课，答完提醒一句，后面回应的是当时那位同学。 */
export function AskCard({ item, shared = false, onReply }: { readonly item: Extract<Item, { kind: 'ask' }>; readonly shared?: boolean; readonly onReply: (segmentId: string, text: string | null) => Promise<void> }): ReactNode {
  const copy = useText()
  const zh = useLocale() === 'zh'
  const [busy, setBusy] = useState(false)
  const reply = async (text: string | null): Promise<void> => {
    setBusy(true)
    try { await onReply(item.segmentId, text) } finally { setBusy(false) }
  }
  const { options = [], question } = item.action
  const open = item.reply === undefined
  const picked = options.some((option) => option === item.reply)
  // 自己写的那种，对不对等导师回，先不把答案摊开
  const right = open || (item.reply !== null && !picked) ? undefined : rightOf(item.action)
  const verdict = judged(item.action, item.reply)
  const fix = fixFor(item.action, item.reply)
  const [followOpen, setFollowOpen] = useState(false)
  const [followReply, setFollowReply] = useState<string | null | undefined>(undefined)
  const markOf = (option: string): string | undefined => (open ? undefined : option === right ? 'right' : option === item.reply ? (verdict === false ? 'wrong' : 'picked') : 'rest')
  return (
    <div className="dt2-wb-ask" data-dt2-wb-ask={open ? 'open' : 'closed'}>
      <span className="dt2-wb-tag"><TutorFace size={24} />{copy.askTag}</span>
      <div className="dt2-wb-question" {...spot('q', copy.spots.quote(question))}><Words text={shownOf(question)} /></div>
      {options.map((option, i) => <Choice key={i} index={i} chosen={item.reply === option} disabled={!open || busy} onPick={() => { void reply(option) }} data-mark={markOf(option)}><span {...spot(`o${i}`, copy.spots.quote(option))}><Line text={shownOf(option)} /></span></Choice>)}
      {open && (
        <AnswerRow placeholder={options.length > 0 ? copy.replyInstead : copy.replyPlaceholder} send={copy.submit} disabled={busy} onSend={reply}>
          <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="skip-ask" disabled={busy} onClick={() => { void reply(null) }}>{copy.skipAsk}</button>
        </AnswerRow>
      )}
      {right !== undefined && <p className="dt2-wb-verdict" role="status" data-right={verdict}>{verdict ? <b>{copy.askRight}</b> : <>{verdict === false && <b>{copy.askWrong}</b>}{copy.askAnswer}<Line text={shownOf(right)} /></>}</p>}
      {!open && !picked && <p className="dt2-wb-yours">{item.reply === null ? copy.skipped : <>{copy.yourAnswer}<Line text={picked ? shownOf(item.reply ?? '') : item.reply ?? ''} /></>}</p>}
      {item.reply === null && right !== undefined && !skipExplanation(item.action) && (
        <p className="dt2-wb-muted" data-dt2-wb-skip-help>
          {zh ? `想知道理由？有导师在时，点「${copy.interrupt}」问“为什么是` : `To ask why, choose “${copy.interrupt}” in a live lesson and ask “How did we get `}
          <Line text={shownOf(right)} />{zh ? '？”' : '?”'}
        </p>
      )}
      {!open && shared && !item.action.replies && <p className="dt2-wb-muted">{copy.sharedNote}</p>}
      {fix && <div className="dt2-wb-fix" data-dt2-wb-fix={followOpen ? 'follow' : 'explain'}>
        <p className="dt2-wb-fix-say"><b>{zh ? '导师补讲' : 'Your tutor'}</b>　<Line text={shownOf(fix.say)} /></p>
        {!followOpen && <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-wb-act="try-followup" onClick={() => setFollowOpen(true)}>{zh ? '换一题试试' : 'Try another one'}</button>}
        {followOpen && <FollowUp follow={fix.follow} reply={followReply} zh={zh} onPick={(value) => setFollowReply(value)} />}
      </div>}
    </div>
  )
}

/** 答错后的追问题：只练刚才那个错因。答对了确认迁移，答错或跳过说明原因并留给以后回顾。 */
function FollowUp({ follow, reply, zh, onPick }: { readonly follow: AskFollow; readonly reply: string | null | undefined; readonly zh: boolean; readonly onPick: (value: string | null) => void }): ReactNode {
  const done = reply !== undefined
  const right = follow.answer
  const picked = reply === null ? -1 : follow.options.indexOf(reply ?? '')
  const correct = reply === right
  return (
    <div className="dt2-wb-followup" data-dt2-wb-followup={done ? (correct ? 'right' : 'wrong') : 'open'}>
      <p className="dt2-wb-followup-q"><b>{zh ? '再试一题' : 'One more check'}</b>　<Words text={shownOf(follow.question)} /></p>
      {follow.options.map((option, i) => <Choice key={i} index={i} chosen={done && reply === option} disabled={done} onPick={() => onPick(option)} data-mark={done ? (option === right ? 'right' : option === reply ? 'wrong' : 'rest') : undefined}><Line text={shownOf(option)} /></Choice>)}
      {!done && <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="skip-followup" onClick={() => onPick(null)}>{zh ? '还是没想好，先看解释' : 'Show the explanation'}</button>}
      {done && <>
        <p className="dt2-wb-verdict" role="status" data-right={correct}>{correct ? <b>{zh ? '这次分开了。' : 'That separates them.'}</b> : <b>{zh ? '这个点先记下，稍后再问。' : 'Noted for a later review.'}</b>}</p>
        {follow.replies?.[picked >= 0 ? picked : follow.options.length] && <p className="dt2-wb-fix-say"><Line text={shownOf(follow.replies[picked >= 0 ? picked : follow.options.length]!)} /></p>}
        <p className="dt2-wb-muted">{correct ? (zh ? '订正只在这里练一次；刚才的错题仍会按原有复习安排再见。' : 'This correction is practice; the original miss stays in your normal review.') : (zh ? '回到听课时不用重听整段，原题的错因已记在这张卡上。' : 'You can carry on listening; this misconception is kept on this card.')}</p>
      </>}
    </div>
  )
}
