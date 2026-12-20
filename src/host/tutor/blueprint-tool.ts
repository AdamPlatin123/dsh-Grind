import { z } from 'zod'

import { BlueprintSchema } from '../../model/schema.js'
import type { SessionLink } from '../../model/schema.js'
import { blueprintStats, BlueprintValidationError, schemaIssues } from '../../model/blueprint.js'
import { nextHint } from '../../model/derive.js'
import type { GoalView } from '../../model/derive.js'
import { StoreError, type DtutorStore } from '../store.js'
import { checkBlueprintRevision, type CreateBlueprintInput } from '../store-ops.js'
import { CONSECUTIVE_FAILURE_LIMIT, type ToolFailureGuard } from './guard.js'

const Revision = z.number().int().nonnegative()
const RevisionFields = z.object({ expectedRev: z.unknown().optional(), basedOnRev: z.unknown().optional() })
export const BlueprintArgsSchema = z.strictObject({
  expectedRev: Revision,
  basedOnRev: Revision.optional(),
  changeNote: BlueprintSchema.shape.changeNote,
  modules: BlueprintSchema.shape.modules,
})

export const BLUEPRINT_DESCRIPTION = [
  'Draft after the diagnosis summary (expectedRev 0), or replan only on learner request (expectedRev and optional basedOnRev must match the latest revision).',
  'Write lesson and module titles, lesson goals and changeNote (at most 300 characters) in the language of the learner’s original goal and recent messages.',
  'Aim for 2–8 nonempty modules (minimum 1), up to 40 lessons total, 5–120 minutes each. Keep module and lesson IDs unique across the draft and reuse lesson IDs across revisions.',
  'Cover 1–3 active concepts per lesson. Cover every gap, partial and misconception. First teach each prerequisite in an earlier lesson than its dependent if both are covered.',
  'Missing claimed/unprobed concepts and lessons entirely on shown concepts produce warnings. Only the learner can confirm.',
].join(' ')

export function presentBlueprint(raw: unknown) {
  const args = BlueprintArgsSchema.safeParse(raw)
  if (!args.success) return undefined
  const { expectedRev, modules } = args.data
  return {
    card: 'generic' as const, title: 'Learning blueprint', kind: 'other' as const,
    // 调用时还没有会话信息，实际作者、版号和提醒以写入结果为准。
    rawInput: { rev: expectedRev + 1, author: 'tutor', moduleCount: modules.length, ...blueprintStats(modules), warningCount: null },
  }
}

/**
 * 重排保存后的提醒，导师最后那段回复主要照 `next` 写。措辞和 `REPLAN_PREREQUISITE_HINT` 一致，但不提 `changeNote`：
 * 这时它已经存好了，再提会让导师为了补说明多存一版。
 */
const EXPLAIN_PREREQUISITE_CHANGES = 'If you changed prerequisites via `tutor_map` while replanning (archiving a concept also removes its links), explain which links you added or removed and why in your reply to the learner. '

function result(view: GoalView) {
  const { latest, warnings, totalMinutes, versions } = view.blueprint!
  const { rev, author, modules } = latest
  const next = author === 'fallback'
    ? `The program saved a skeleton draft (rev ${rev}). Tell the learner in one sentence that this program-generated draft can be edited on the board or replanned by the tutor. Do not call tutor_blueprint again unless the learner makes a new request. Stop and wait.`
    : `Explain the ordering in one or two sentences. ${rev > 1 ? EXPLAIN_PREREQUISITE_CHANGES : ''}Invite the learner to review, edit and confirm on the board, then stop and wait.`
  return {
    // 分支会话会带走旧对话，卡片靠 goalId 认出自己是不是白板上这个目标的
    ok: true, goalId: view.goal.id, rev, author, moduleCount: modules.length, lessonCount: versions.at(-1)!.lessonCount,
    totalMinutes, warnings, warningCount: warnings.length, next,
  }
}

function parseDraft(view: GoalView, raw: unknown): CreateBlueprintInput {
  const parsed = BlueprintArgsSchema.safeParse(raw)
  // 内容和版号可能同时有错。待判、阶段错误和过期请求都不计入校验失败次数。
  const revisions = parsed.data ?? RevisionFields.safeParse(raw).data
  const expected = Revision.safeParse(revisions?.expectedRev).data
  const based = Revision.safeParse(revisions?.basedOnRev).data
  checkBlueprintRevision(view, expected ?? view.blueprint?.latestRev ?? 0, true)
  if (based !== undefined) checkBlueprintRevision(view, based, true)
  if (!parsed.success) throw new BlueprintValidationError(schemaIssues(parsed.error.issues))
  const { expectedRev, changeNote, modules } = parsed.data
  return { author: 'tutor', basedOnRev: expectedRev, changeNote, modules }
}

export async function runBlueprint(store: DtutorStore, guard: ToolFailureGuard, { goalId, sessionId }: SessionLink, raw: unknown) {
  try {
    // 直接跟踪写队列的结果，在下一次校验前更新计数。面向导师的提示在计数后生成。
    const saved = await guard.run('tutor_blueprint', sessionId, () => store.createBlueprint(goalId, {
      parse: view => parseDraft(view, raw),
      shouldFallback: () => guard.getCount(sessionId, 'tutor_blueprint') + 1 >= CONSECUTIVE_FAILURE_LIMIT,
    }))
    return result(saved)
  } catch (error) {
    if (!(error instanceof StoreError)) throw error
    const view = store.goalView(goalId)
    if (!view) throw error
    const next = nextHint(view)
    const hint = error.code === 'revision-conflict' ? ' Check expectedRev and basedOnRev.' : ''
    throw new StoreError(error.code, `${error.code}: ${error.message}.${hint} Next: ${next}`, next)
  }
}
