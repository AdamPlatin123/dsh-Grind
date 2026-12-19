/**
 * `DtutorStore` 的错误类型、地图操作、出题校验和蓝图版本校验（纯逻辑，无 IO）。
 */
import {
  BlueprintSchema, CONCEPT_ID, ConceptMapSchema, GoalSchema, MAX_CONCEPTS, MAX_PROBE_CONCEPTS, MAX_PROBES, normalizeJudgment,
} from '../model/schema.js'
import type { Blueprint, Concept, ConceptMap, Edge, LearnerOp, Probe, ProbeKind } from '../model/schema.js'
import {
  applyLearnerOps, BlueprintValidationError, checkBlueprint, fallbackBlueprint, fallbackChangeNote, schemaIssues,
} from '../model/blueprint.js'
import { hasCycle } from '../model/derive.js'
import type { GoalView } from '../model/derive.js'

export type StoreErrorCode =
  | 'invalid-input' | 'not-found' | 'conflict' | 'revision-conflict'
  | 'phase-error' | 'already-answered' | 'unanswered' | 'already-judged'

export class StoreError extends Error {
  readonly code: StoreErrorCode
  constructor(code: StoreErrorCode, message: string, readonly next?: string) {
    super(message)
    this.name = 'StoreError'
    this.code = code
  }
}

export function prepareDiagnosisEnd(view: GoalView) {
  if (view.diagnosisComplete || view.phase === 'ready-for-blueprint' || view.phase === 'blueprint-draft' || view.phase === 'confirmed') {
    throw new StoreError('phase-error', `cannot end diagnosis in phase "${view.phase}"`)
  }
  return GoalSchema.parse({ ...view.goal, diagnosisEndedByLearner: true })
}

function requireJudgedAnswers(view: GoalView): void {
  if (view.unjudgedProbe !== null) {
    throw new StoreError(
      'conflict',
      `probe "${view.unjudgedProbe.id}" is answered but not yet judged; call tutor_judge for ${view.unjudgedProbe.id} first`,
    )
  }
}

export interface CreateBlueprintInput {
  author: 'tutor' | 'fallback'
  basedOnRev?: number
  changeNote: string
  modules: Blueprint['modules']
}

/** 在写队列里按当前视图检查工具参数，校验失败时才判断是否需要骨架。 */
export interface TutorBlueprintAttempt {
  parse(view: GoalView): CreateBlueprintInput
  shouldFallback(): boolean
}

export interface EditBlueprintInput {
  basedOnRev: number
  ops: readonly LearnerOp[]
  note?: string
}

export function checkBlueprintRevision(view: GoalView, rev: number, initialAllowed: boolean): void {
  if (initialAllowed && !view.blueprint) requireJudgedAnswers(view)
  if (view.phase !== 'blueprint-draft' && !(initialAllowed && view.phase === 'ready-for-blueprint')) {
    throw new StoreError('phase-error', `cannot write blueprint in phase "${view.phase}"`)
  }
  const latestRev = view.blueprint?.latestRev ?? 0
  if (rev !== latestRev) {
    throw new StoreError('revision-conflict', `requested revision ${rev} does not match latest blueprint rev ${latestRev}`)
  }
}

export function validateBlueprintChange(view: GoalView, input: CreateBlueprintInput | EditBlueprintInput) {
  const rev = input.basedOnRev ?? 0
  checkBlueprintRevision(view, rev, !('ops' in input))
  const author = 'ops' in input ? 'learner' : input.author
  if (author === 'fallback' && rev !== 0) throw new StoreError('phase-error', 'a skeleton is only allowed for the first draft')
  const modules = 'ops' in input ? applyLearnerOps(view.blueprint!.latest.modules, input.ops) : input.modules
  const { errors, warnings } = checkBlueprint(modules, view, author)
  if (errors.length) throw new BlueprintValidationError(errors)
  return { rev, author, modules, warnings }
}

export function prepareBlueprint(
  view: GoalView, input: CreateBlueprintInput | EditBlueprintInput | TutorBlueprintAttempt, now: string,
): Blueprint {
  if (!('parse' in input)) return checkedBlueprint(view, input, now)
  try {
    return checkedBlueprint(view, input.parse(view), now)
  } catch (error) {
    if (!(error instanceof BlueprintValidationError) || view.blueprint || !input.shouldFallback()) throw error
    return checkedBlueprint(view, {
      author: 'fallback', basedOnRev: 0, changeNote: fallbackChangeNote(view.goal), modules: fallbackBlueprint(view),
    }, now)
  }
}

function checkedBlueprint(view: GoalView, input: CreateBlueprintInput | EditBlueprintInput, now: string): Blueprint {
  const { rev, author, modules } = validateBlueprintChange(view, input)
  const parsed = BlueprintSchema.safeParse({
    v: 1, goalId: view.goal.id, rev: rev + 1, ...(rev ? { parentRev: rev } : {}),
    author, modules, changeNote: 'ops' in input ? input.note ?? '' : input.changeNote, createdAt: now,
  })
  if (!parsed.success) throw new BlueprintValidationError(schemaIssues(parsed.error.issues))
  return parsed.data
}

export type MapOp =
  | { readonly op: 'add'; readonly id: string; readonly label: string; readonly summary?: string }
  | { readonly op: 'rename'; readonly id: string; readonly label: string; readonly summary?: string }
  | { readonly op: 'link'; readonly from: string; readonly to: string }
  | { readonly op: 'unlink'; readonly from: string; readonly to: string }
  | { readonly op: 'archive'; readonly id: string }

export interface AskInput {
  readonly conceptIds: readonly string[]
  readonly kind: ProbeKind
  readonly question: string
  readonly options?: readonly string[]
  readonly intent: string
}

export interface JudgeInput {
  readonly probeId: string
  readonly verdict: 'solid' | 'partial' | 'gap' | 'misconception' | 'skipped'
  readonly reason: string
  readonly misconception?: string
}

export function prepareJudgment(probe: Probe, input: JudgeInput, now: string) {
  if (probe.answer === undefined) throw new StoreError('unanswered', `probe "${probe.id}" has no captured learner answer yet; wait for the learner to reply before calling tutor_judge`)
  if (probe.judgment !== undefined) throw new StoreError('already-judged', `probe "${probe.id}" has already been judged`)
  const misconception = input.misconception?.trim()
  return normalizeJudgment(probe.kind, {
    verdict: input.verdict,
    reason: input.reason.trim(),
    ...(misconception ? { misconception } : {}),
    at: now,
  })
}

/** 应用一批地图操作并校验知识点上限、悬空边与环。 */
export function applyMapOperations(current: ConceptMap, ops: readonly MapOp[], now: string, latest?: Blueprint): ConceptMap {
  const concepts: Concept[] = current.concepts.map((c) => ({ ...c }))
  let edges: Edge[] = current.edges.map((e) => ({ ...e }))
  const byId = new Map(concepts.map((c) => [c.id, c]))

  for (const op of ops) {
    if (op.op === 'add') {
      if (!CONCEPT_ID.test(op.id)) throw new StoreError('invalid-input', `invalid concept id "${op.id}"`)
      if (byId.has(op.id)) throw new StoreError('conflict', `concept "${op.id}" already exists`)
      const created: Concept = {
        id: op.id,
        label: op.label.trim(),
        ...(op.summary === undefined ? {} : { summary: op.summary.trim() }),
      }
      concepts.push(created)
      byId.set(created.id, created)
    } else if (op.op === 'rename') {
      const target = byId.get(op.id)
      if (!target) throw new StoreError('not-found', `concept "${op.id}" does not exist`)
      target.label = op.label.trim()
      if (op.summary !== undefined) target.summary = op.summary.trim()
    } else if (op.op === 'link') {
      if (op.from === op.to) throw new StoreError('invalid-input', `cannot link concept "${op.from}" to itself`)
      const from = byId.get(op.from)
      const to = byId.get(op.to)
      if (!from || from.archived) throw new StoreError('invalid-input', `dangling or archived edge.from "${op.from}"`)
      if (!to || to.archived) throw new StoreError('invalid-input', `dangling or archived edge.to "${op.to}"`)
      if (!edges.some((e) => e.from === op.from && e.to === op.to)) edges.push({ from: op.from, to: op.to })
    } else if (op.op === 'unlink') {
      edges = edges.filter((e) => !(e.from === op.from && e.to === op.to))
    } else if (op.op === 'archive') {
      const target = byId.get(op.id)
      if (!target) throw new StoreError('not-found', `concept "${op.id}" does not exist`)
      if (latest?.modules.some(m => m.lessons.some(l => l.conceptIds.includes(op.id)))) {
        throw new StoreError('invalid-input', `cannot archive concept "${op.id}" referenced by blueprint rev ${latest.rev}`)
      }
      target.archived = true
      edges = edges.filter((e) => e.from !== op.id && e.to !== op.id)
    }
  }

  const active = concepts.filter((c) => !c.archived)
  if (active.length > MAX_CONCEPTS) throw new StoreError('invalid-input', `active concepts cannot exceed ${MAX_CONCEPTS}`)
  if (hasCycle(active, edges)) throw new StoreError('invalid-input', 'prerequisite edges must not form a cycle')

  return ConceptMapSchema.parse({ v: 1, goalId: current.goalId, rev: current.rev + 1, concepts, edges, updatedAt: now })
}

/** 校验 `tutor_ask` 写入前置条件（阶段、单未答题、题数上限、知识点与选项）。 */
export function validateAskAgainstView(view: GoalView, input: AskInput): void {
  if (view.phase !== 'diagnosing') {
    throw new StoreError(
      'phase-error',
      view.phase === 'intake' ? 'cannot ask before concepts exist; call tutor_map first' : `cannot ask in phase "${view.phase}"`,
    )
  }
  if (view.pendingProbe !== null) {
    throw new StoreError(
      'conflict',
      `probe "${view.pendingProbe.id}" is still unanswered; wait for the learner before asking another question`,
    )
  }
  requireJudgedAnswers(view)
  if (view.probeCount >= MAX_PROBES) {
    throw new StoreError('phase-error', `reached the maximum of ${MAX_PROBES} diagnostic probes`)
  }
  if (input.conceptIds.length > MAX_PROBE_CONCEPTS) {
    throw new StoreError('invalid-input', `conceptIds must list at most ${MAX_PROBE_CONCEPTS} concepts directly tested by the question`)
  }
  const activeIds = new Set(view.concepts.filter((c) => !c.archived).map((c) => c.id))
  for (const id of input.conceptIds) {
    if (!activeIds.has(id)) throw new StoreError('invalid-input', `concept "${id}" does not exist or is archived`)
  }
  if (input.kind === 'choice') {
    if (!input.options || input.options.length < 2 || input.options.length > 5) {
      throw new StoreError('invalid-input', 'choice probes require 2..5 options')
    }
  } else if (input.options && input.options.length > 0) {
    throw new StoreError('invalid-input', 'options are only allowed when kind is "choice"')
  }
}
