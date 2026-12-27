/**
 * 这一段里，学习者眼前有没有东西看。字、式子和名词卡不算，画的、摆的、比的、资料上剪下来的都算。
 *
 * 看得出「没有」，看不出「该不该有」，所以只问导师一句，不替它决定：它觉得一句话就明白，原样再送一次就行。
 */
import type { Element } from './check.js'
import type { SegmentKind, Step } from './types.js'

export const SIGHTS: ReadonlySet<string> = new Set<Element['type']>(['diagram', 'plot', 'plane', 'table', 'bars', 'timeline', 'picture', 'molecule', 'circuit', 'ray', 'physics', 'scene', 'page', 'exam', 'clip', 'versus', 'brace'])
/** 两三句话的一小段，不用问。 */
const SHORT = 4
/** 学习者手上还有这么久的课没听，这时请导师重写一遍，他不会多等。 */
export const CALM_MS = 90_000

export interface PartLook { readonly kind: SegmentKind; readonly steps: readonly Step[]; readonly last?: boolean | undefined; readonly onBoard: ReadonlyMap<string, Element> }

/** 有东西看就是 undefined；没有，就告诉导师板上现成的有哪几样。 */
export function unseen({ kind, steps, last = false, onBoard }: PartLook): string | undefined {
  if (kind !== 'lesson' || last || steps.length < SHORT) return undefined
  const sees = steps.some(({ do: action }) => action !== undefined && SIGHTS.has('target' in action ? onBoard.get(action.target)?.type ?? '' : action.type))
  if (sees) return undefined
  const ready = [...onBoard.values()].filter(({ type }) => SIGHTS.has(type)).map(({ id, type }) => `${id} (${type})`)
  return `the learner has only words and formulas in front of them in this whole part. Go through it as they would: where something moves, grows, is compared, or cannot be imagined yet, let them see it at that line${ready.length > 0 ? `, by going on with something from an earlier part (${ready.join(', ')}) or by drawing something new` : ''}`
}
