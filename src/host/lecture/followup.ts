/** 原题上追问状态的纯变更。校验都在这里，存储层只在同一写队列里调用并落盘。 */
import { fixFor, followResult } from '../../model/lecture/ask.js'
import type { AskFollowAttempt, AskFollowMove, Segment } from '../../model/lecture/types.js'

export type FollowupChange =
  | { readonly ok: true; readonly changed: boolean; readonly followup?: AskFollowAttempt | undefined }
  | { readonly ok: false; readonly code: 'conflict' | 'invalid-input'; readonly message: string }

export function advanceFollowup(segment: Segment, move: AskFollowMove, now: string): FollowupChange {
  if (segment.dropped) return { ok: false, code: 'conflict', message: 'this question was replaced' }
  const ask = segment.steps.at(-1)?.do
  if (ask?.type !== 'ask' || !ask.options) return { ok: false, code: 'invalid-input', message: 'this part has no choice question' }
  const fix = fixFor(ask, segment.reply)
  if (!fix || segment.fixBypassed) return { ok: false, code: 'invalid-input', message: 'this question has no follow-up for that answer' }
  const current = segment.followup?.for === fix.for ? segment.followup : undefined
  if (current?.repliedAt !== undefined) {
    const same = move.act !== 'open' && current.reply === (move.act === 'skip' ? null : move.reply)
    return same ? { ok: true, changed: false, followup: current } : { ok: false, code: 'conflict', message: 'this follow-up is already answered' }
  }
  let followup = current
  if (move.act === 'open') {
    if (!followup) followup = { for: fix.for, openedAt: now }
  } else if (!followup) return { ok: false, code: 'conflict', message: 'open the follow-up before answering it' }
  else if (move.act === 'answer') {
    const reply = move.reply.trim()
    if (followResult(fix.follow, reply) === undefined) return { ok: false, code: 'invalid-input', message: 'copy the follow-up answer from one of its options' }
    followup = { ...followup, reply, repliedAt: now }
  } else followup = { ...followup, reply: null, repliedAt: now }
  return followup === current ? { ok: true, changed: false, followup } : { ok: true, changed: true, followup }
}
