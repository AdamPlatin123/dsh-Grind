/**
 * 换你来讲（费曼学习法）：讲给没学过的人听，看哪里讲不清，回去补，再用更简单的话讲一遍。
 * 这里只整理事实：哪几个字讲对了、哪几个字没讲对、漏了什么。不打分，也不替学习者说懂没懂。
 */
import type { Circled, Heard, HeardBack, Lecture, LineMark, Retell } from './types.js'

/** 一遍最多讲这么多段，一段最多这么长。一段是指着同一处说的话。讲给没学过的人听，本来就该短。 */
export const TELL_LINES = 12
export const TELL_LENGTH = 400
/** 留着最近这几遍。 */
export const KEEP_ROUNDS = 6

/** 刚讲完、导师还没听完的那一遍。 */
export function openRetell({ retells = [] }: Lecture): Retell | undefined {
  const last = retells.at(-1)
  return last && !last.back ? last : undefined
}
export type HeardRetell = Retell & { readonly back: HeardBack }
/** 导师听完的最近一遍。`before`：只看这一遍之前的。 */
export function lastHeard({ retells = [] }: Lecture, before = Infinity): HeardRetell | undefined {
  return retells.filter((one): one is HeardRetell => one.back !== undefined && one.no < before).at(-1)
}

/** 还没讲清的一处：讲错的、讲得含糊的（`what` 是学习者的原话），和漏掉的。 */
export interface Gap { readonly id: string; readonly heard: Exclude<Heard, 'right'> | 'missed'; readonly what: string; readonly note: string; readonly shown?: Circled | undefined }
export function gapsOf({ no, lines, back }: Retell): Gap[] {
  if (!back) return []
  return [
    ...back.marks.flatMap(({ line, quote, heard, note = '', shown }, i): Gap[] => {
      const told = lines[line - 1]
      return heard === 'right' || !told ? [] : [{ id: `r${no}-${i}`, heard, what: quote ?? told.text, note, shown: shown ?? told.circled }]
    }),
    ...back.missed.map(({ what, note, shown }, i): Gap => ({ id: `r${no}-m${i}`, heard: 'missed', what, note, shown })),
  ]
}

export interface Piece { readonly text: string; readonly mark?: LineMark | undefined }
/** 一句话按标注切开：哪几个字是对的、哪几个字没讲对。整句的标注管剩下的字。 */
export function piecesOf(text: string, marks: readonly LineMark[]): Piece[] {
  const whole = marks.find(({ quote }) => quote === undefined)
  const cuts = marks.flatMap((mark) => { const at = mark.quote === undefined ? -1 : text.indexOf(mark.quote); return at < 0 ? [] : [{ at, end: at + mark.quote!.length, mark }] }).sort((a, b) => a.at - b.at)
  const out: Piece[] = []
  let from = 0
  for (const { at, end, mark } of cuts) {
    if (at < from) continue
    if (at > from) out.push({ text: text.slice(from, at), mark: whole })
    out.push({ text: text.slice(at, end), mark })
    from = end
  }
  if (from < text.length) out.push({ text: text.slice(from), mark: whole })
  return out
}

/** 写的话里用到了哪几个难词。 */
export const hardIn = (text: string, hard: readonly string[]): string[] => hard.filter((word) => text.toLowerCase().includes(word.toLowerCase()))

/** 只数事实：几处讲对了，还差几处。 */
export const countHeard = (retell: Retell): { readonly right: number; readonly left: number } => ({ right: retell.back?.marks.filter(({ heard }) => heard === 'right').length ?? 0, left: gapsOf(retell).length })
