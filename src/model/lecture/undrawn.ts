/**
 * 这一段讲的东西素材库里画得出来，学习者眼前却一张图也没有：说清楚是哪一步、哪一样、怎么填。
 *
 * 课本的页、式子、表格和名词卡都不算图：看着一页书上的方程，看不见它在说什么形状。
 */
import type { Element } from './check.js'
import { materialLine, materialsIn } from './chalk/kit-shelf.js'
import type { Material } from './chalk/kit-types.js'
import { SIGHTS } from './seen.js'
import { stepActions } from './types.js'
import type { SegmentKind, Step } from './types.js'

const NOT_DRAWN: ReadonlySet<string> = new Set<Element['type']>(['table', 'versus', 'brace', 'timeline', 'page', 'exam', 'clip'])
export const isDrawing = (type: string): boolean => SIGHTS.has(type) && !NOT_DRAWN.has(type)
export const drawingsOn = (onBoard: ReadonlyMap<string, Element>): string[] => [...onBoard.values()].flatMap(({ id, type }) => (isDrawing(type) ? [id] : []))

/** 这一段里画了东西没有，接着旧图往下画也算。`boxes` 为假时，方框流程图和小场景不算：它们常常只是把词框起来。 */
export function drawsHere(steps: readonly Step[], onBoard: ReadonlyMap<string, Element>, boxes = true): boolean {
  return steps.flatMap(stepActions).some((action) => {
    const type = 'target' in action ? onBoard.get(action.target)?.type ?? '' : action.type
    return isDrawing(type) && (boxes || (type !== 'diagram' && type !== 'scene'))
  })
}

/** 这一步里听到的和写在板上的，式子也算：`x^2+2x` 就认得出是哪一样。 */
function wordsOf(step: Step): string {
  return [step.say, ...stepActions(step).flatMap((action) => (
    action.type === 'write' ? [action.text]
      : action.type === 'term' || action.type === 'derive' ? [JSON.stringify(action).replace(/\\\\/g, '\\')]
        : action.type === 'table' ? [action.label ?? '', ...action.rows.map((row) => row.join(' '))]
          : action.type === 'ask' ? [action.question, ...(action.options ?? [])] : []))].join('\n')
}

export interface Undrawn { readonly step: number; readonly material: Material; readonly message: string }

/** 标题就在说它，或者有两步在说它，才是这一段的正事；顺口提一句的不算。 */
export function undrawnMaterial({ kind, title, steps, onBoard }: {
  readonly kind: SegmentKind; readonly title: string; readonly steps: readonly Step[]; readonly onBoard: ReadonlyMap<string, Element>
}): Undrawn | undefined {
  if (kind !== 'lesson' || steps.length < 3) return undefined
  if (drawsHere(steps, onBoard)) return undefined
  const told = steps.map(wordsOf)
  const material = materialsIn([title, told.join('\n')]).find(({ cue }) => {
    const times = told.filter((text) => cue.test(text)).length
    return times >= 2 || (times === 1 && cue.test(title))
  })
  if (!material) return undefined
  // 前面已经摆过这一样：接着用那一张就行，不催新的
  if ([...onBoard.values()].some((one) => one.type === 'chalk' && one.parts.some(({ of }) => of === material.name))) return undefined
  const step = told.findIndex((text) => material.cue.test(text)) + 1
  return {
    step, material,
    message: `step ${step} speaks of something with a shape (${material.title[1]}), and the learner has only text, formulas or a page in front of them. The shelf of kit has it. Show this very case at step ${step} with its own values, then speak to it:\n${materialLine(material)}`,
  }
}
