/**
 * `DtutorStore` 的错误类型、地图操作应用与出题校验（纯逻辑，无 IO）。
 */
import { CONCEPT_ID, ConceptMapSchema, MAX_CONCEPTS, MAX_PROBE_CONCEPTS, MAX_PROBES } from '../model/schema.js'
import type { Concept, ConceptMap, Edge, ProbeKind } from '../model/schema.js'
import { hasCycle } from '../model/derive.js'
import type { GoalView } from '../model/derive.js'

export type StoreErrorCode =
  | 'invalid-input' | 'not-found' | 'conflict' | 'revision-conflict'
  | 'phase-error' | 'already-answered' | 'unanswered' | 'already-judged'

export class StoreError extends Error {
  readonly code: StoreErrorCode
  constructor(code: StoreErrorCode, message: string) {
    super(message)
    this.name = 'StoreError'
    this.code = code
  }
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

/** 应用一批地图操作并校验知识点上限、悬空边与环。 */
export function applyMapOperations(current: ConceptMap, ops: readonly MapOp[], now: string): ConceptMap {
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
  if (view.unjudgedProbe !== null) {
    throw new StoreError(
      'conflict',
      `probe "${view.unjudgedProbe.id}" is answered but not yet judged; call tutor_judge for ${view.unjudgedProbe.id} first`,
    )
  }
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
