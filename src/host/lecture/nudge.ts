/**
 * 这一段该有图却没有，要不要跟导师说一声，说哪一样。
 *
 * 先看有没有现成的实验，再看素材库，最后才是笼统的一句。同一样东西一节课最多提两次：它看过两回都觉得不用，就不再催。
 */
import type { Element } from '../../model/lecture/check.js'
import { labHint, omittedModel } from '../../model/lecture/physics/choose.js'
import { unpictured } from '../../model/lecture/pictured.js'
import { unseen } from '../../model/lecture/seen.js'
import type { SegmentKind, Step } from '../../model/lecture/types.js'
import { drawingsOn, drawsHere, sideless, undrawnMaterial } from '../../model/lecture/undrawn.js'
import { motionless } from './physics.js'

interface Part { readonly kind: SegmentKind; readonly title: string; readonly steps: readonly Step[]; readonly last?: boolean | undefined; readonly onBoard: ReadonlyMap<string, Element> }
/** `bare`：可以晚一段再补的。`undrawn`：没有图就只能凭空想的，哪怕他正等着也值得补这一次。 */
export interface Nudge { readonly bare?: string | undefined; readonly undrawn?: string | undefined }

export function drawingNudge(): (lesson: string, part: Part, opening: string, context: readonly (string | undefined)[]) => Nudge {
  const times = new Map<string, number>()
  return (lesson, part, opening, context) => {
    const { kind, title, steps, onBoard } = part
    const twice = (name: string | undefined): string | undefined => {
      if (!name) return undefined
      const key = `${lesson} ${name}`, before = times.get(key) ?? 0
      times.set(key, before + 1)
      return before < 2 ? name : undefined
    }
    const wrong = sideless(part)
    if (wrong && twice('a tree drawn as a graph')) return { undrawn: wrong }
    const lab = drawsHere(steps, onBoard, false) ? undefined : twice(omittedModel(title, steps, opening, context))
    const found = lab ? undefined : undrawnMaterial({ kind, title, steps, onBoard, topic: context[0] })
    const shelved = twice(found?.material.name) && found?.message
    const shape = unpictured({ kind, steps, onBoard })
    return {
      bare: lab ? labHint(lab) : shelved ?? motionless(steps, onBoard) ?? unseen({ kind, steps, last: part.last, onBoard }),
      undrawn: shape || !drawingsOn(onBoard).length ? shelved ?? shape : undefined,
    }
  }
}
