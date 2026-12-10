/**
 * `toolviews.tsx` 的纯辅助函数：解析 rc.5 工具卡片参数、匹配服务端记录、
 * 把知识点 id 映射为地图名称（拿不到时回退为 id）。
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
  let result: Record<string, unknown> | undefined
  if (phase === 'result' && Array.isArray(block?.content)) {
    for (const item of block.content) {
      const rec = asRecord(item)
      result = rec?.type === 'text' ? tryJsonObject(rec.text) : undefined
      if (result) break
    }
  }
  return { phase, args: tryJsonObject(argsRaw), result }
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
