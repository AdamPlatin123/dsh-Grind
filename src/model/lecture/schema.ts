/** 指令和存储记录的 zod 定义。只给宿主端用，客户端只能 import type，免得把 zod 打进浏览器包。 */
import { z } from 'zod'
import type { Action, Lecture, Segment, Step } from './types.js'

export const SAFE_KEY = /^[A-Za-z0-9_-]{1,128}$/
const Id = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,31}$/, 'must start with a letter; letters, digits, - and _ only, up to 32')
const Label = z.string().trim().min(1).max(40)
const Value = z.string().trim().max(24)

export const ActionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('write'), id: Id, text: z.string().min(1).max(700) }),
  z.strictObject({ type: z.literal('mark'), target: Id, snippet: z.string().min(1).max(120), style: z.enum(['circle', 'highlight', 'underline']) }),
  z.strictObject({
    type: z.literal('diagram'), id: Id,
    nodes: z.array(z.strictObject({ id: Id, label: Label, row: z.number().int().min(0).max(5), col: z.number().int().min(0).max(5), value: Value.optional() })).min(2).max(12),
    edges: z.array(z.strictObject({ from: Id, to: Id, label: z.string().trim().max(24).optional() })).max(16),
  }),
  z.strictObject({ type: z.literal('send'), target: Id, from: Id, to: Id, label: z.string().trim().min(1).max(24) }),
  z.strictObject({ type: z.literal('set'), target: Id, node: Id, value: Value }),
  z.strictObject({ type: z.literal('plot'), id: Id, fn: z.string().min(1).max(120), xMin: z.number(), xMax: z.number(), label: Label.optional() }),
  z.strictObject({ type: z.literal('point'), target: Id, x: z.number(), label: Label.optional() }),
  z.strictObject({ type: z.literal('ask'), question: z.string().trim().min(1).max(300), options: z.array(z.string().trim().min(1).max(120)).min(2).max(4).optional() }),
]) satisfies z.ZodType<Action>

export const StepSchema = z.strictObject({ say: z.string().trim().min(1).max(400), do: ActionSchema.optional() }) satisfies z.ZodType<Step>
export const MAX_STEPS = { lesson: 9, answer: 5 } as const

export const TeachArgsSchema = z.strictObject({
  kind: z.enum(['lesson', 'answer']),
  title: z.string().trim().min(1).max(60),
  steps: z.array(StepSchema).min(1).max(MAX_STEPS.lesson),
  last: z.boolean().optional(),
  replan: z.boolean().optional(),
  /** 在一门课里时，这一段属于哪一节。 */
  lesson: z.string().regex(/^l\d+$/, 'must be a lesson id such as "l2"').optional(),
})
export type TeachArgs = z.infer<typeof TeachArgsSchema>

const Key = z.string().regex(SAFE_KEY)
export const LocaleSchema = z.enum(['zh', 'en'])
export const CursorSchema = z.object({ segmentId: Key, step: z.number().int().nonnegative() })

export const LectureSchema: z.ZodType<Lecture> = z.object({
  v: z.literal(1), sessionId: Key, topic: z.string().min(1).max(300), background: z.string().max(500).optional(),
  locale: LocaleSchema, cursor: CursorSchema.optional(), wokenAfter: z.number().int().optional(), finishedAt: z.string().optional(), createdAt: z.string(),
})
export const SegmentSchema: z.ZodType<Segment> = z.object({
  v: z.literal(1), id: Key, sessionId: Key, seq: z.number().int().positive(), kind: z.enum(['lesson', 'answer']),
  title: z.string(), steps: z.array(StepSchema).min(1), last: z.boolean().optional(), dropped: z.boolean().optional(),
  anchor: z.string().max(160).optional(), reply: z.string().max(2000).nullable().optional(), repliedAfter: z.number().int().optional(), createdAt: z.string(),
})
