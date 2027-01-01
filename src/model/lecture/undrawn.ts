/**
 * 这一段讲的东西素材库里画得出来，学习者眼前却一张图也没有：说清楚是哪一步、哪一样、怎么填。
 *
 * 课本的页、式子、表格和名词卡都不算图：看着一页书上的方程，看不见它在说什么形状。
 */
import type { Element } from './check.js'
import { materialLine, materialOf, materialsIn } from './chalk/kit-shelf.js'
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

const SIDES = /[左右](?:孩子|子树|儿子|旋)|(?:左边|左侧)[^。；]{0,12}(?:小|大)|二叉|完全树|(?:left|right) (?:child|subtree|rotation)|binary (?:search )?tree/i
/** 拿点和线的图去画二叉树：那种图不分左右，话里说的左孩子，图上可能站在右边。 */
export function sideless({ title, steps, onBoard }: { readonly title: string; readonly steps: readonly Step[]; readonly onBoard: ReadonlyMap<string, Element> }): string | undefined {
  const step = steps.findIndex((one) => stepActions(one).some((action) => {
    const board = 'target' in action ? onBoard.get(action.target) : action
    return action.type !== 'light' && board?.type === 'chalk' && 'domain' in board && board.domain === 'graph'
  })) + 1
  const told = [title, steps.map(wordsOf).join('\n')]
  if (!step || !told.some((text) => SIDES.test(text))) return undefined
  const trees = ['search-tree', 'binary-tree', 'heap-steps', 'huffman'], material = materialsIn(told, 9).find(({ name }) => trees.includes(name)) ?? materialOf('binary-tree')!
  return `step ${step} draws a binary tree as a graph. A graph has no left and right, so a left child may stand on the right and the picture contradicts your words. Draw it with kit instead, in a new picture:\n${materialLine(material)}`
}

export interface Undrawn { readonly step: number; readonly material: Material; readonly message: string }

/** 标题就在说它，或者有两步在说它，才是这一段的正事；顺口提一句的不算。 */
export function undrawnMaterial({ kind, title, steps, onBoard, topic }: {
  readonly kind: SegmentKind; readonly title: string; readonly steps: readonly Step[]; readonly onBoard: ReadonlyMap<string, Element>
  /** 整节课的题目。板上还一张图都没有时，按它也能想起该画哪一样，不用等导师说出专业词。 */
  readonly topic?: string | undefined
}): Undrawn | undefined {
  if (kind !== 'lesson' || steps.length < 3) return undefined
  if (drawsHere(steps, onBoard)) return undefined
  const told = steps.map(wordsOf)
  // 说得最多的那一样才是正事
  const times = ({ cue }: Material): number => told.filter((text) => cue.test(text)).length + (cue.test(title) ? 1 : 0)
  const named = materialsIn([title, told.join('\n')]).filter((one) => times(one) >= 2 && told.some((text) => one.cue.test(text))).sort((a, b) => times(b) - times(a))[0]
  const meant = named || !topic || drawingsOn(onBoard).length ? undefined : materialsIn([topic])[0], material = named ?? meant
  if (!material) return undefined
  // 前面已经摆过这一样：接着用那一张就行，不催新的
  if ([...onBoard.values()].some((one) => one.type === 'chalk' && one.parts.some(({ of }) => of === material.name))) return undefined
  const step = told.findIndex((text) => material.cue.test(text)) + 1
  if (meant) return { step: 0, material, message: `the learner has asked about something with a shape (${material.title[1]}) and has seen no picture yet, only text, formulas or a table. The shelf of kit has it. Show this very case in this part with its own values, then speak to it:\n${materialLine(material)}` }
  return {
    step, material,
    message: `step ${step} speaks of something with a shape (${material.title[1]}), and the learner has only text, formulas or a page in front of them. The shelf of kit has it. Show this very case at step ${step} with its own values, then speak to it:\n${materialLine(material)}`,
  }
}
