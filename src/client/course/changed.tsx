/** 导师改完路线，写一行和刚才比差在哪。只写看得出来的：少了哪几节、多了几节、几节换了日子。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { CourseView, LessonView } from '../../model/course/types.js'
import { Line } from '../ui/words.js'
import type { Changed } from './state.js'
import { useCourseText } from './text.js'

/** 少掉的课先写这么多节的名字。 */
const NAMED = 3

export interface Difference {
  readonly gone: readonly LessonView[]
  readonly added: ReadonlySet<string>
  /** 换了日子的有几节。 */
  readonly moved: number
}

/**
 * 导师重排时，没上的课会换编号。所以先按编号对，对不上的再按课名和类型对，同名的照先后一个对一个。
 * 改了课名的认不出来，算少一节、多一节。
 */
export function differenceOf(before: readonly LessonView[], now: readonly LessonView[]): Difference {
  const left = new Map(now.map((lesson) => [lesson.id, lesson]))
  const pairs: [LessonView, LessonView][] = []
  const match = (old: LessonView, found: LessonView | undefined): boolean => {
    if (found) { pairs.push([old, found]); left.delete(found.id) }
    return found !== undefined
  }
  const loose = before.filter((old) => !match(old, left.get(old.id)))
  const gone = loose.filter((old) => !match(old, [...left.values()].find(({ title, kind }) => title === old.title && kind === old.kind)))
  return { gone, added: new Set(left.keys()), moved: pairs.filter(([old, found]) => old.day !== found.day).length }
}

const NOTHING: Difference = { gone: [], added: new Set(), moved: 0 }
/** 只是加了课，原来的一节没动，就不算改路线：新的几节已经标着「新加的」，后面的日子顺着往后挪也不用再说。 */
export function changeIn({ lessons }: CourseView, changed: Changed | null): Difference {
  if (!changed) return NOTHING
  const ids = new Set(lessons.map(({ id }) => id))
  const found = differenceOf(changed.from, lessons)
  return found.added.size > 0 && changed.from.every(({ id }) => ids.has(id)) ? { ...NOTHING, added: found.added } : found
}

export function ChangeLine({ change: { gone, added, moved } }: { readonly change: Difference }): ReactNode {
  const copy = useCourseText().changed
  const [all, setAll] = useState(false)
  const more = gone.length > NAMED
  const parts = [
    ...(gone.length > 0 ? [copy.gone((all ? gone : gone.slice(0, NAMED)).map(({ title }) => title), all ? 0 : Math.max(0, gone.length - NAMED))] : []),
    ...(gone.length + moved > 0 && added.size > 0 ? [copy.added(added.size)] : []),
    ...(moved > 0 ? [copy.moved(moved)] : []),
  ]
  if (parts.length === 0) return null
  return (
    <p className="dt2-route-changed" role="status" data-dt2-changed="">
      <Line text={copy.line(parts)} />
      {more && <button type="button" className="dt2-btn-link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? copy.fold : copy.all}</button>}
    </p>
  )
}
