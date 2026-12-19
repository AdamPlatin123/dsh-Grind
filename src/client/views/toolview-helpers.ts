/**
 * `toolviews.tsx` 的纯辅助函数：解析 rc.5 工具卡片参数、匹配服务端记录、
 * 把知识点 id 映射为地图名称（拿不到时回退为 id），以及读出大纲卡片要显示的数字。
 *
 * 仅使用 `import type` 引用 `model/`，确保模型校验运行时不进入客户端产物。
 */
import type { ConceptView } from '../../model/derive.js'
import type { Probe, ProbeKind, Verdict } from '../../model/schema.js'

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return undefined
}

export function tryJsonObject(raw: unknown): Record<string, unknown> | undefined {
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed.startsWith('{')) return undefined
    try {
      return asRecord(JSON.parse(trimmed))
    } catch {
      return undefined
    }
  }
  return asRecord(raw)
}

export interface ParsedToolView {
  readonly phase: string
  readonly args: Record<string, unknown> | undefined
  readonly result: Record<string, unknown> | undefined
}

/**
 * rc.5 `ToolCallOwnerProps` = `{ phase, block }`（asar:691676-691690）：
 * start 阶段参数在 `block.argsRaw`；result 阶段参数在 `block.call.argsRaw`，
 * 结果是 `block.content` 里的文本块（tools.ts 把返回值 JSON 序列化进去）。
 */
export function parseToolProps(props: Record<string, unknown>): ParsedToolView {
  const phase = String(props.phase ?? 'preparing')
  const block = asRecord(props.block)
  const argsRaw = block?.argsRaw ?? asRecord(block?.call)?.argsRaw
  const args = tryJsonObject(argsRaw) ?? tryJsonObject(asRecord(block?.presentation)?.rawInput ?? block?.rawInput)
  let result: Record<string, unknown> | undefined
  if (phase === 'result' && Array.isArray(block?.content)) {
    for (const item of block.content) {
      const rec = asRecord(item)
      result = rec?.type === 'text' ? tryJsonObject(rec.text) : undefined
      if (result) break
    }
  }
  return { phase, args, result }
}

const PROBE_KINDS: readonly unknown[] = ['explain', 'apply', 'predict', 'compare', 'choice', 'self-rate']
export const isProbeKind = (value: unknown): value is ProbeKind => PROBE_KINDS.includes(value)

const VERDICTS: readonly unknown[] = ['solid', 'partial', 'gap', 'misconception', 'skipped', 'claimed']
export const isVerdict = (value: unknown): value is Verdict => VERDICTS.includes(value)

export function stringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  const out = value.filter((item): item is string => typeof item === 'string' && item.length > 0)
  return out.length > 0 ? out : undefined
}

export function matchStoredProbe(
  probes: readonly Probe[] | undefined,
  probeId: string | undefined,
  question: string | undefined,
): Probe | undefined {
  if (!probes || probes.length === 0) return undefined
  if (probeId) {
    const exact = probes.find((p) => p.id === probeId)
    if (exact) return exact
  }
  if (question) {
    const byQuestion = [...probes].reverse().find((p) => p.question === question)
    if (byQuestion) return byQuestion
  }
  return undefined
}

/** 从地图里查知识点名称；查不到时才退回 id。 */
export function resolveConceptLabels(
  conceptIds: readonly string[],
  concepts: readonly ConceptView[] | undefined,
): string[] {
  if (!concepts || concepts.length === 0) return [...conceptIds]
  const labelById = new Map(concepts.map((c) => [c.id, c.label]))
  return conceptIds.map((id) => labelById.get(id) ?? id)
}

interface BlueprintCounts {
  readonly moduleCount?: number | undefined
  readonly lessonCount?: number | undefined
}

export type BlueprintCard =
  | (BlueprintCounts & { readonly state: 'drafting' | 'failed' })
  | (BlueprintCounts & {
    readonly state: 'saved'
    /** 这份大纲属于哪个目标。以前存下的结果没有。 */
    readonly goalId?: string | undefined
    readonly rev: number
    readonly fallback: boolean
    readonly totalMinutes?: number | undefined
    readonly warningCount?: number | undefined
  })

const count = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined

/**
 * `tutor_blueprint` 卡片要显示的内容。成功结果以服务端返回为准；参数还在生成时，从参数数出模块数和课数
 * （和宿主端 `presentCall` 的估算同一算法）；失败时只给状态，不带错误原文。
 */
export function readBlueprintCard(
  phase: string,
  args: Record<string, unknown> | undefined,
  result: Record<string, unknown> | undefined,
): BlueprintCard {
  if (phase === 'result') {
    const rev = count(result?.rev)
    if (result === undefined || result.ok !== true || rev === undefined || rev === 0) return { state: 'failed' }
    return {
      state: 'saved',
      goalId: typeof result.goalId === 'string' && result.goalId !== '' ? result.goalId : undefined,
      rev,
      fallback: result.author === 'fallback',
      moduleCount: count(result.moduleCount),
      lessonCount: count(result.lessonCount),
      totalMinutes: count(result.totalMinutes),
      warningCount: count(result.warningCount),
    }
  }
  const rawModules = args?.modules
  const modules: unknown[] | undefined = Array.isArray(rawModules) ? rawModules : undefined
  const lessons = modules?.map((m) => asRecord(m)?.lessons).filter((l): l is unknown[] => Array.isArray(l))
  return {
    state: 'drafting',
    moduleCount: count(args?.moduleCount) ?? modules?.length,
    lessonCount: count(args?.lessonCount) ?? lessons?.reduce((n, l) => n + l.length, 0),
  }
}

/** 从已存 probe 或 `tutor_judge` 返回的 `updatedConcepts` 里提取涉及的知识点 id。 */
export function extractJudgeConceptIds(
  result: Record<string, unknown> | undefined,
  storedProbe: Probe | undefined,
): string[] | undefined {
  if (storedProbe && storedProbe.conceptIds.length > 0) return [...storedProbe.conceptIds]
  const updated = result?.updatedConcepts
  if (!Array.isArray(updated)) return undefined
  const ids = updated
    .map((item) => asRecord(item)?.id)
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
  return ids.length > 0 ? ids : undefined
}
