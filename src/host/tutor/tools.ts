/**
 * M0 的 5 个导师工具（全部 `tutor_` 前缀）：
 *   `tutor_state`、`tutor_intake`、`tutor_map`、`tutor_ask`、`tutor_judge`。
 *
 * - 参数全部由 zod 定义，通过 `toolSpec()` 投影到宿主 DSL，执行前再次用 zod 校验。
 * - 不是已绑定学习目标的会话调用一律拒绝。
 * - 不提供任何「确认」或直接写掌握状态的工具。
 */
import { defineTool } from '@deepseek-ai/dsh-tools'
import type {
  ParameterSchemaSpec,
  ToolDefinition,
  ToolRegistrationOptions,
  ValueSchemaSpec,
} from '@deepseek-ai/dsh-tools'
import { z } from 'zod'

import {
  CONCEPT_ID,
  JUDGE_VERDICTS,
  MAX_PROBE_CONCEPTS,
  PROBE_KINDS,
  SAFE_KEY,
} from '../../model/schema.js'
import type { IntakeField } from '../../model/schema.js'
import { isConceptCovered, nextHint } from '../../model/derive.js'
import type { GoalView } from '../../model/derive.js'
import type { DtutorStore, MapOp } from '../store.js'
import { ToolFailureGuard } from './guard.js'

type JsonVal = string | number | boolean | null | JsonVal[] | { [key: string]: JsonVal }
type JsonRecord = Record<string, JsonVal>

const toJson = (value: unknown): JsonRecord => JSON.parse(JSON.stringify(value)) as JsonRecord

/** 把 zod schema 投影成 dsh-tools 的 ValueSchemaSpec；语义约束仍由 zod 校验。 */
export function toolSpec(schema: z.ZodType): ValueSchemaSpec {
  const project = (value: Record<string, unknown>): ValueSchemaSpec => {
    const union = (value.anyOf ?? value.oneOf) as Record<string, unknown>[] | undefined
    if (union) {
      return { oneOf: union.map(project) as [ValueSchemaSpec, ValueSchemaSpec, ...ValueSchemaSpec[]] }
    }
    if (value.type === 'object') {
      const required = (value.required ?? []) as string[]
      const properties: ParameterSchemaSpec = {}
      for (const [key, child] of Object.entries((value.properties ?? {}) as Record<string, Record<string, unknown>>)) {
        properties[key] = { ...project(child), ...(required.includes(key) ? { required: true as const } : {}) }
      }
      return { type: 'object', additionalProperties: false, properties }
    }
    if (value.type === 'array') {
      return { type: 'array', items: project(value.items as Record<string, unknown>) }
    }
    let scalarType = value.type as string | undefined
    if (scalarType === undefined && value.const !== undefined) {
      scalarType = value.const === null ? 'null' : typeof value.const
    }
    if (scalarType === undefined && Array.isArray(value.enum) && value.enum.length > 0) {
      scalarType = value.enum[0] === null ? 'null' : typeof value.enum[0]
    }
    if (scalarType === undefined || !['string', 'number', 'integer', 'boolean', 'null'].includes(scalarType)) {
      throw new Error(`Unsupported tutor tool schema type: ${String(scalarType)}`)
    }
    return {
      type: scalarType,
      ...(value.enum !== undefined ? { enum: value.enum } : {}),
      ...(value.const !== undefined ? { const: value.const } : {}),
    } as ValueSchemaSpec
  }
  return project(z.toJSONSchema(schema) as Record<string, unknown>)
}

function parameterSpec(schema: z.ZodObject<z.ZodRawShape>): ParameterSchemaSpec {
  const projected = toolSpec(schema)
  if (!('type' in projected) || projected.type !== 'object') {
    throw new Error('Tool parameter root must project to an object schema')
  }
  return projected.properties ?? {}
}

function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`).join('; ')
    throw new Error(`invalid arguments: ${issues}`)
  }
  return parsed.data
}

function extractSessionId(exec: unknown): string | undefined {
  const sessionId = (exec as { agent?: { id?: unknown } } | undefined)?.agent?.id
  return typeof sessionId === 'string' && sessionId.length > 0 ? sessionId : undefined
}

function sessionOf(exec: unknown): string {
  const sessionId = extractSessionId(exec)
  if (sessionId === undefined) {
    throw new Error('tutor tools require an active conversation session')
  }
  return sessionId
}

function requireLearningSession(store: DtutorStore, exec: unknown): { sessionId: string; goalId: string } {
  const sessionId = sessionOf(exec)
  const link = store.getSessionLink(sessionId)
  if (link === undefined) {
    throw new Error('not-a-learning-session: this conversation has no linked learning goal; do not call tutor_* tools here')
  }
  return { sessionId, goalId: link.goalId }
}

const toolOutput = {
  schema: { type: 'object', additionalProperties: true } as const,
  render: (_args: unknown, value: unknown) => [{ type: 'text' as const, text: JSON.stringify(value) }],
}

function compactView(view: GoalView): Record<string, unknown> {
  return {
    goalId: view.goal.id,
    goalText: view.goal.text,
    locale: view.goal.locale,
    phase: view.phase,
    missingIntake: view.missingIntake,
    mapRev: view.mapRev,
    concepts: view.concepts.map((c) => ({
      id: c.id,
      label: c.label,
      ...(c.archived ? { archived: true } : {}),
      status: c.status,
      probeCount: c.probeCount,
      ...(c.blockedBy !== undefined && c.blockedBy.length > 0 ? { blockedBy: c.blockedBy } : {}),
    })),
    edges: view.edges,
    probeCount: view.probeCount,
    maxProbes: view.maxProbes,
    pendingProbe: view.pendingProbe === null ? null : { id: view.pendingProbe.id, seq: view.pendingProbe.seq, question: view.pendingProbe.question },
    unjudgedProbe:
      view.unjudgedProbe === null
        ? null
        : {
            id: view.unjudgedProbe.id,
            seq: view.unjudgedProbe.seq,
            question: view.unjudgedProbe.question,
            answer: view.unjudgedProbe.answer,
          },
    diagnosisComplete: view.diagnosisComplete,
    ...(view.diagnosisCompleteReason === undefined ? {} : { diagnosisCompleteReason: view.diagnosisCompleteReason }),
    nextFocus: view.nextFocus,
    next: nextHint(view),
  }
}

/* --------------------------------------------------------- Zod 输入定义 */

const StateArgsSchema = z.object({})

const IntakeArgsSchema = z.object({
  goal: z.string().min(1).max(500).optional(),
  background: z.string().min(1).max(500).optional(),
  purpose: z.string().min(1).max(500).optional(),
  targetLevel: z.string().min(1).max(500).optional(),
  timeBudget: z.string().min(1).max(500).optional(),
})

const MapOpSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('add'), id: z.string().regex(CONCEPT_ID), label: z.string().min(1).max(80), summary: z.string().max(300).optional() }),
  z.object({ op: z.literal('rename'), id: z.string().regex(CONCEPT_ID), label: z.string().min(1).max(80), summary: z.string().max(300).optional() }),
  z.object({ op: z.literal('link'), from: z.string().regex(CONCEPT_ID), to: z.string().regex(CONCEPT_ID) }),
  z.object({ op: z.literal('unlink'), from: z.string().regex(CONCEPT_ID), to: z.string().regex(CONCEPT_ID) }),
  z.object({ op: z.literal('archive'), id: z.string().regex(CONCEPT_ID) }),
])

const MapArgsSchema = z.object({
  expectedRev: z.number().int().nonnegative(),
  ops: z.array(MapOpSchema).min(1).max(30),
})

const AskArgsSchema = z.object({
  conceptIds: z.array(z.string().regex(CONCEPT_ID)).min(1)
    .max(MAX_PROBE_CONCEPTS, `List at most ${MAX_PROBE_CONCEPTS} concepts directly tested by this question.`),
  kind: z.enum(PROBE_KINDS),
  question: z.string().min(1).max(300),
  options: z.array(z.string().min(1).max(120)).min(2).max(5).optional(),
  intent: z.string().min(1).max(300),
})

const JudgeArgsSchema = z.object({
  probeId: z.string().regex(SAFE_KEY),
  verdict: z.enum(JUDGE_VERDICTS),
  reason: z.string().min(1).max(300),
  misconception: z.string().max(300).optional(),
})

/** 构造 M0 的 5 个导师工具定义（不包含确认或大纲写入）。 */
/**
 * 按步激活条件：仅在已绑定学习目标的会话里向模型声明并开放 `tutor_*` 工具；
 * 普通会话完全看不到这些工具。执行期仍保留 `requireLearningSession` 作双保险。
 * （`Agent.id` 即 `SessionId`，见 `@deepseek-ai/dsh-agent` `types.d.ts:12-15`。）
 */
export function tutorToolActivation(store: DtutorStore): ToolRegistrationOptions {
  return {
    when: ({ agent }) => {
      const sessionId = agent?.id
      return typeof sessionId === 'string' && sessionId.length > 0 && store.getSessionLink(sessionId) !== undefined
    },
  }
}

export function createTutorTools(store: DtutorStore): ToolDefinition[] {
  const guard = new ToolFailureGuard()

  const runGuarded = <T>(toolName: string, exec: unknown, task: () => Promise<T>): Promise<T> => {
    const sessionId = extractSessionId(exec)
    return guard.run(toolName, sessionId, task)
  }

  return [
    defineTool({
      name: 'tutor_state',
      description: 'Read the compact GoalView for this linked learning session (phase, concept statuses, edges, pending/unjudged probe, nextFocus).',
      parameters: parameterSpec(StateArgsSchema),
      output: toolOutput,
      execute: (raw, exec) =>
        runGuarded('tutor_state', exec, async () => {
          parseOrThrow(StateArgsSchema, raw)
          const { sessionId, goalId } = requireLearningSession(store, exec)
          const view = store.goalViewForSession(sessionId)
          if (!view) throw new Error(`goal "${goalId}" not found`)
          return toJson(compactView(view))
        }),
    }),

    defineTool({
      name: 'tutor_intake',
      description: 'Record the learner self-reported goal, background, purpose, targetLevel, or timeBudget. Stored as self-report only; never counts as mastery.',
      parameters: parameterSpec(IntakeArgsSchema),
      output: toolOutput,
      execute: (raw, exec) =>
        runGuarded('tutor_intake', exec, async () => {
          const input = parseOrThrow(IntakeArgsSchema, raw)
          const { goalId } = requireLearningSession(store, exec)
          const patch: Partial<Record<IntakeField, string>> = {}
          if (input.goal !== undefined) patch.goal = input.goal
          if (input.background !== undefined) patch.background = input.background
          if (input.purpose !== undefined) patch.purpose = input.purpose
          if (input.targetLevel !== undefined) patch.targetLevel = input.targetLevel
          if (input.timeBudget !== undefined) patch.timeBudget = input.timeBudget
          const { view, recorded } = await store.updateIntake(goalId, patch, 'tutor')
          return toJson({
            ok: true,
            goalId,
            recorded,
            missing: view.missingIntake,
            phase: view.phase,
            next: nextHint(view),
          })
        }),
    }),

    defineTool({
      name: 'tutor_map',
      description: 'Update the prerequisite concept map with expectedRev. Supports add, rename, link (from is prerequisite of to), unlink, and archive. Rejects cycles and dangling edges.',
      parameters: parameterSpec(MapArgsSchema),
      output: toolOutput,
      execute: (raw, exec) =>
        runGuarded('tutor_map', exec, async () => {
          const input = parseOrThrow(MapArgsSchema, raw)
          const { goalId } = requireLearningSession(store, exec)
          const ops: MapOp[] = input.ops.map((item): MapOp => {
            if (item.op === 'add') {
              return {
                op: 'add',
                id: item.id,
                label: item.label,
                ...(item.summary === undefined ? {} : { summary: item.summary }),
              }
            }
            if (item.op === 'rename') {
              return {
                op: 'rename',
                id: item.id,
                label: item.label,
                ...(item.summary === undefined ? {} : { summary: item.summary }),
              }
            }
            return item
          })
          const { map, view } = await store.applyMapOps(goalId, input.expectedRev, ops)
          return toJson({
            ok: true,
            rev: map.rev,
            conceptCount: map.concepts.filter((c) => !c.archived).length,
            edgeCount: map.edges.length,
            phase: view.phase,
            next: nextHint(view),
          })
        }),
    }),

    defineTool({
      name: 'tutor_ask',
      description: `Ask ONE diagnostic question. List 1–${MAX_PROBE_CONCEPTS} directly tested concepts; the judgment applies to each. Fails if another probe is still unanswered. After success, wait for the learner without repeating the question.`,
      parameters: parameterSpec(AskArgsSchema),
      output: toolOutput,
      presentCall: (args) => ({ card: 'generic', title: 'Diagnostic question', kind: 'other', rawInput: args }),
      execute: (raw, exec) =>
        runGuarded('tutor_ask', exec, async () => {
          const input = parseOrThrow(AskArgsSchema, raw)
          const { sessionId, goalId } = requireLearningSession(store, exec)
          const { probe, view } = await store.createProbe(goalId, sessionId, {
            conceptIds: input.conceptIds,
            kind: input.kind,
            question: input.question,
            ...(input.options === undefined ? {} : { options: input.options }),
            intent: input.intent,
          })
          return toJson({
            ok: true,
            probeId: probe.id,
            seq: probe.seq,
            kind: probe.kind,
            conceptIds: probe.conceptIds,
            question: probe.question,
            ...(probe.options === undefined ? {} : { options: probe.options }),
            message: 'The question card is already shown to the learner. Do not repeat it; stop and wait for the learner to answer.',
            next: nextHint(view),
          })
        }),
    }),

    defineTool({
      name: 'tutor_judge',
      description: 'Judge a captured learner answer. Describe what the answer shows or omits in reason without giving the correct answer. Solid is stored as claimed for self-rate and partial for choice. A misconception verdict requires the learner’s specific mistaken belief.',
      parameters: parameterSpec(JudgeArgsSchema),
      output: toolOutput,
      presentCall: (args) => ({ card: 'generic', title: 'Evaluate answer', kind: 'other', rawInput: args }),
      execute: (raw, exec) =>
        runGuarded('tutor_judge', exec, async () => {
          const input = parseOrThrow(JudgeArgsSchema, raw)
          const misconception = input.misconception?.trim()
          if (input.verdict === 'misconception' && (!misconception || misconception.length === 0)) {
            throw new Error('invalid arguments: misconception: must be a non-empty string when verdict is "misconception"')
          }
          const { goalId } = requireLearningSession(store, exec)
          const { probe, storedVerdict, selfRateDowngraded, choiceDowngraded, view } = await store.judgeProbe(goalId, {
            probeId: input.probeId,
            verdict: input.verdict,
            reason: input.reason,
            ...(input.verdict === 'misconception' && misconception ? { misconception } : {}),
          })
          const active = view.concepts.filter((c) => !c.archived)
          const covered = active.filter(isConceptCovered).length
          return toJson({
            ok: true,
            probeId: probe.id,
            storedVerdict,
            selfRateDowngraded,
            choiceDowngraded,
            updatedConcepts: view.concepts
              .filter((c) => probe.conceptIds.includes(c.id))
              .map((c) => ({
                id: c.id,
                status: c.status,
                probeCount: c.probeCount,
                ...(c.blockedBy !== undefined && c.blockedBy.length > 0 ? { blockedBy: c.blockedBy } : {}),
              })),
            coverage: { covered, total: active.length },
            phase: view.phase,
            next: nextHint(view),
          })
        }),
    }),
  ]
}
