/**
 * 一门课里导师的三个工具：出摸底选择题 `course_ask`、排课 `course_plan`、出小测 `course_quiz`。讲课用白板那边的 `whiteboard_teach`。
 *
 * - 只给正在上课程的会话。没有「替学习者确认路线」的工具。
 * - 每次返回都带上 `next`，导师照着做就行。
 */
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { ScopeKey } from '@deepseek-ai/dsh-scope'
import { parameterSchemaSpecToJsonSchema } from '@deepseek-ai/dsh-tools'
import type { ParameterSchemaSpec, ToolDefinition, ToolRegistry, ToolRunContext } from '@deepseek-ai/dsh-tools'
import type { z } from 'zod'

import { AskArgsSchema, PlanArgsSchema, QuizArgsSchema } from '../../model/course/schema.js'
import type { CourseView } from '../../model/course/types.js'
import { toSpec, unwrap } from '../lecture/tool-spec.js'
import { ASK_DESCRIPTION, PLAN_DESCRIPTION, QUIZ_DESCRIPTION } from './protocol.js'
import { COURSE_DOMAIN } from './store.js'
import type { CourseStore } from './store.js'

/** 有的模型会把整个数组写成一段 JSON 文字，先还原再查。 */
function read<T>(schema: z.ZodType<T>, raw: unknown): T {
  const plain = typeof raw === 'object' && raw !== null ? Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, unwrap(value)])) : raw
  const parsed = schema.safeParse(plain)
  if (parsed.success) return parsed.data
  const problems = parsed.error.issues.slice(0, 8).map((issue) => {
    const [root, index, ...rest] = issue.path
    const where = typeof index === 'number' ? `${root === 'lessons' ? 'lesson' : 'question'} ${index + 1}${rest.length ? ` ${rest.join('.')}` : ''}` : issue.path.join('.') || 'arguments'
    return `- ${where}: ${issue.message}`
  })
  throw new Error(`rejected, nothing was shown to the learner. Fix and send it all again:\n${problems.join('\n')}`)
}

export function createCourseTools(store: CourseStore, isLinked: (agent: Agent | undefined) => boolean, hintOf: (sessionId: string) => string): ToolDefinition[] {
  const tool = <T>(name: string, title: string, description: string, schema: z.ZodType<T>, run: (sessionId: string, args: T) => Promise<Record<string, unknown>>): ToolDefinition => ({
    name,
    description,
    parameters: { ...parameterSchemaSpecToJsonSchema((toSpec(schema) as { properties: ParameterSchemaSpec }).properties) },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    presentCall: (args: unknown) => ({ card: 'generic', title, kind: 'other', rawInput: args }),
    execute: async (raw: unknown, { agent }: ToolRunContext) => {
      if (!agent || !isLinked(agent)) throw new Error(`this conversation has no course; do not call ${name} here`)
      const sessionId = String(agent.id)
      const result = await run(sessionId, read(schema, raw))
      return JSON.parse(JSON.stringify({ ok: true, ...result, next: hintOf(sessionId) })) as Record<string, unknown>
    },
  } as ToolDefinition)
  const planned = ({ course, lessons }: CourseView): Record<string, unknown> => ({
    rev: course.plan?.rev, lessonCount: lessons.length, lessons: lessons.map(({ id, title, day }) => ({ id, title, day })),
  })
  return [
    tool('course_ask', 'Questions', ASK_DESCRIPTION, AskArgsSchema, async (sessionId, { questions }) => {
      await store.ask(sessionId, questions)
      return { questionCount: questions.length }
    }),
    tool('course_plan', 'Course route', PLAN_DESCRIPTION, PlanArgsSchema, async (sessionId, args) => planned(await store.setPlan(sessionId, args))),
    tool('course_quiz', 'Quiz', QUIZ_DESCRIPTION, QuizArgsSchema, async (sessionId, args) => {
      const view = await store.addQuiz(sessionId, args)
      return { lesson: args.lesson, title: view.lessons.find(({ id }) => id === args.lesson)?.title, questionCount: args.questions.length }
    }),
  ]
}

/** 按会话开放工具，做法和白板那边一样。 */
export function createCourseRegistry(
  ctx: Context, store: CourseStore, isActive: (sessionId: string) => boolean, hintOf: (sessionId: string) => string,
  bookTool?: (isLinked: (agent: Agent | undefined) => boolean) => ToolDefinition,
): Pick<ToolRegistry, 'get' | 'getAll'> {
  const linked = new WeakSet<ScopeKey>()
  const refresh = (agent: Agent): void => { if (store.has(String(agent.id))) linked.add(agent); else linked.delete(agent) }
  const teaching = (scope: ScopeKey): boolean => linked.has(scope) && isActive(String((scope as Agent).id))
  ctx.on('agent/created', ({ agent }) => { refresh(agent); return undefined })
  ctx.on('domain/changed', ({ domain, table, key }) => {
    if (domain !== COURSE_DOMAIN || table !== 'courses') return
    const agent = ctx.get('agents')?.get(key as Agent['id'])
    if (agent) refresh(agent)
  })
  for (const agent of ctx.get('agents')?.list() ?? []) refresh(agent)
  const mine = (agent: Agent | undefined): boolean => agent !== undefined && teaching(agent)
  const tools = createCourseTools(store, mine, hintOf)
  const book = bookTool?.(mine)
  /** 学习者带了资料，才给读资料的工具。开课时就定了，中途不会多出来。 */
  const brought = (scope: ScopeKey): boolean => (store.view(String((scope as Agent).id))?.course.books?.length ?? 0) > 0
  const getAll = (scope?: ScopeKey): ToolDefinition[] => (scope === undefined || teaching(scope) ? [...tools, ...(book && (scope === undefined || brought(scope)) ? [book] : [])] : [])
  return { getAll, get: (name, scope) => getAll(scope).find((tool) => tool.name === name) }
}
