/** 板上哪些还算数：重排时能作废哪几段，学习者改过的图还对不对得上眼前这块板。 */
import { revise } from '../../model/lecture/chalk/state.js'
import { actionsOf, elementsOf } from '../../model/lecture/elements.js'
import { playedParts, progressOf } from '../../model/lecture/guide.js'
import { keepThrough } from '../../model/lecture/tellings.js'
import type { LectureView, RaisedHand, Segment } from '../../model/lecture/types.js'

/** 回头重听不会使听完的段落变回待备课。旧课可能只记了结课时间。 */
export function discardable(view: LectureView): readonly Segment[] {
  if (view.lecture.finishedAt !== undefined) return []
  let through = keepThrough(view)
  // A rewind must not let replanning discard a pending question's parent.
  for (const { cursor } of view.lecture.hands ?? []) {
    if (cursor) through = Math.max(through, progressOf({ ...view, lecture: { ...view.lecture, cursor } }).current?.seq ?? 0)
  }
  return progressOf(view).ahead.filter(({ seq }) => seq > through)
}

/** 答疑可借的原图。revise 会去掉 guess，是否揭晓要回看发起预测的那一段。 */
export function boardsForAnswer(played: readonly Segment[]) {
  const board = elementsOf(played, true)
  for (const part of played) for (const a of actionsOf([part])) {
    if (a.type === 'cross' && !a.snippet) board.delete(a.target)
    if ('guess' in a && a.guess && 'id' in a && !Object.hasOwn(part.guesses ?? {}, a.id)) board.delete(a.id)
  }
  return board
}

/** 他改的是眼前看得见的那张图，还没猜的图不算，改完也画得出来。 */
export function fitsBoard(view: LectureView, edit: NonNullable<RaisedHand['edit']>, question: string | undefined): boolean {
  if (!view.lecture.cursor || !question || JSON.stringify(edit).length > 12000) return false
  const played = playedParts(view, progressOf(view).current)
  const original = boardsForAnswer(played).get(edit.target)
  return original?.type === 'chalk' && revise(original, edit).ok
}
