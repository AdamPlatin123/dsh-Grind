/**
 * 指令的语义检查：引用在不在、要圈的字找不找得到、格子有没有撞、算式算不算得出来。
 * 全部是纯函数，错误信息写给模型看，要说清哪一步、错在哪、怎么改。
 */
import { compileExpr } from './expr.js'
import { findSnippet, formulasIn, parseInk, unitsOf } from './ink.js'
import { plotRange } from './layout.js'
import type { Action, Segment, SegmentKind, Step } from './types.js'

export type Element = Extract<Action, { id: string }>
export interface CheckInput {
  readonly kind: SegmentKind
  readonly steps: readonly Step[]
  /** 之前已经上板的东西，可以被这一段继续圈、继续动。 */
  readonly onBoard: ReadonlyMap<string, Element>
  /** 试排一个公式，返回错误原因，排得出返回 null。 */
  readonly checkTex: (tex: string) => string | null
}
export interface Issue { readonly step: number; readonly message: string }

export function elementsOf(segments: readonly Pick<Segment, 'steps' | 'dropped'>[]): Map<string, Element> {
  const out = new Map<string, Element>()
  for (const segment of segments) {
    if (segment.dropped) continue
    for (const { do: action } of segment.steps) if (action && 'id' in action) out.set(action.id, action)
  }
  return out
}

const listed = (ids: Iterable<string>): string => [...ids].map((id) => `"${id}"`).join(', ') || 'none'

function checkAction(action: Action, known: ReadonlyMap<string, Element>, checkTex: CheckInput['checkTex']): string[] {
  const issues: string[] = []
  const find = <T extends Element['type']>(id: string, type: T): Extract<Element, { type: T }> | undefined => {
    const element = known.get(id)
    if (element?.type === type) return element as Extract<Element, { type: T }>
    const options = [...known.values()].filter((e) => e.type === type).map((e) => e.id)
    issues.push(`target "${id}" is not a ${type} on the board yet; available: ${listed(options)}`)
    return undefined
  }
  if ('id' in action && known.has(action.id)) issues.push(`id "${action.id}" is already used; pick a new id`)

  switch (action.type) {
    case 'write': {
      if (unitsOf(parseInk(action.text)).length === 0) issues.push('text has nothing to write')
      if (/^\s*\|.*\|\s*$/m.test(action.text)) issues.push('tables are not supported; use short lines or bullets')
      for (const tex of formulasIn(action.text)) {
        const problem = checkTex(tex)
        if (problem !== null) issues.push(`formula "${tex}" does not typeset: ${problem}`)
      }
      break
    }
    case 'mark': {
      const target = find(action.target, 'write')
      if (target && !findSnippet(unitsOf(parseInk(target.text)), action.snippet)) {
        issues.push(`snippet "${action.snippet}" is not in "${action.target}"; copy it exactly from: ${JSON.stringify(target.text)}`)
      }
      break
    }
    case 'diagram': {
      const ids = new Set<string>()
      const cells = new Map<string, string>()
      for (const node of action.nodes) {
        if (ids.has(node.id)) issues.push(`node id "${node.id}" is used twice`)
        ids.add(node.id)
        const cell = `${node.row},${node.col}`
        const other = cells.get(cell)
        if (other !== undefined) issues.push(`nodes "${other}" and "${node.id}" share row ${node.row}, col ${node.col}`)
        cells.set(cell, node.id)
      }
      const pairs = new Set<string>()
      for (const { from, to } of action.edges) {
        if (!ids.has(from) || !ids.has(to)) issues.push(`edge ${from} → ${to} uses an unknown node; nodes: ${listed(ids)}`)
        if (from === to) issues.push(`edge ${from} → ${to} points at itself`)
        if (pairs.has(`${from}>${to}`)) issues.push(`edge ${from} → ${to} is listed twice`)
        pairs.add(`${from}>${to}`)
      }
      break
    }
    case 'send': {
      const target = find(action.target, 'diagram')
      if (target && !target.edges.some(({ from, to }) =>
        (from === action.from && to === action.to) || (from === action.to && to === action.from))) {
        issues.push(`no edge joins "${action.from}" and "${action.to}" in "${action.target}"; edges: ${target.edges.map((e) => `${e.from}→${e.to}`).join(', ') || 'none'}`)
      }
      break
    }
    case 'set': {
      const target = find(action.target, 'diagram')
      if (target && !target.nodes.some((n) => n.id === action.node)) {
        issues.push(`node "${action.node}" is not in "${action.target}"; nodes: ${listed(target.nodes.map((n) => n.id))}`)
      }
      break
    }
    case 'plot': {
      if (action.xMin >= action.xMax) { issues.push('xMin must be smaller than xMax'); break }
      try {
        if (plotRange(action).valid < 0.3) issues.push(`"${action.fn}" has almost no real values between ${action.xMin} and ${action.xMax}`)
      } catch (error) { issues.push(error instanceof Error ? error.message : String(error)) }
      break
    }
    case 'point': {
      const target = find(action.target, 'plot')
      if (!target) break
      if (action.x < target.xMin || action.x > target.xMax) issues.push(`x must stay between ${target.xMin} and ${target.xMax}`)
      else {
        let y = 0
        // 算式本身读不懂时，画曲线那一步已经报过错，这里不重复报
        try { y = compileExpr(target.fn)(action.x) } catch { break }
        if (!Number.isFinite(y)) issues.push(`"${target.fn}" has no value at x = ${action.x}`)
      }
      break
    }
    case 'ask': break
  }
  return issues
}

export function checkSteps({ kind, steps, onBoard, checkTex }: CheckInput): Issue[] {
  const issues: Issue[] = []
  const known = new Map(onBoard)
  steps.forEach(({ say, do: action }, index) => {
    const step = index + 1
    if (/[$\\`]|\*\*/.test(say)) issues.push({ step, message: 'say is read aloud: write plain spoken words, no $, \\, ` or **' })
    if (!action) return
    if (action.type === 'ask' && (kind === 'answer' || index < steps.length - 1)) {
      issues.push({ step, message: 'ask must be the final step of a lesson part' })
    }
    const found = checkAction(action, known, checkTex)
    issues.push(...found.map((message) => ({ step, message })))
    // 有错的东西也先算上板：这一段反正要整个重写，免得后面几步跟着报一串「没有这个目标」
    if ('id' in action && !known.has(action.id)) known.set(action.id, action)
  })
  return issues
}

/** 模型连着几次改不对时的退路：去掉画不出来的动作，话照讲。提示错的地方仍然退回给模型看。 */
export function salvage(input: CheckInput): { steps: Step[]; dropped: number[] } {
  const dropped: number[] = []
  const kept: Step[] = []
  const known = new Map(input.onBoard)
  input.steps.forEach((step, index) => {
    const say = step.say.replace(/[$\\`]|\*\*/g, '').trim()
    let action = step.do
    const misplacedAsk = action?.type === 'ask' && (input.kind === 'answer' || index < input.steps.length - 1)
    if (action && (misplacedAsk || checkAction(action, known, input.checkTex).length > 0)) {
      dropped.push(index + 1)
      action = undefined
    }
    if (action && 'id' in action) known.set(action.id, action)
    if (say || action) kept.push({ say: say || '…', ...(action ? { do: action } : {}) })
  })
  return { steps: kept, dropped }
}
