/** 课上又在同一个知识点上选错了：找出以前错过的几次，写成学习者对导师说的话。 */
import { aimOf, pointKey } from '../../model/course/slips.js'
import type { Slip } from '../../model/course/slips.js'
import { pointParts, splitKey } from '../../model/course/types.js'
import type { CourseView } from '../../model/course/types.js'
import { judged } from '../../model/lecture/ask.js'
import type { LectureStore } from '../lecture/store.js'
import type { CourseStore } from './store.js'

/** 说得出是哪几次：在哪、题目、当时选了什么。 */
export function slipsText({ course: { locale }, lessons }: CourseView, slips: readonly Slip[]): string {
  const zh = locale === 'zh'
  return slips.map(({ in: id, on, question, chose }) => {
    const no = lessons.findIndex((lesson) => lesson.id === id) + 1
    const said = chose === null ? (zh ? '说不准' : 'was not sure') : on === 'words' ? (zh ? `写的是「${chose.slice(0, 120)}」` : `wrote “${chose.slice(0, 120)}”`) : zh ? `选了「${chose}」` : `chose “${chose}”`
    return zh ? `第 ${no} 节${on === 'quiz' ? '小测' : '课上'}「${question}」，我${said}` : `lesson ${no}${on === 'quiz' ? ' quiz' : ''}, “${question}”: I ${said}`
  }).join(zh ? '；' : '; ')
}

/** 头一回错的不算。以前错过、后来又答对两次的，也当头一回。 */
export function wrongAgain(store: CourseStore, lectures: LectureStore, key: string, segmentId: string, choice: string): { mends: string; text: string } | undefined {
  const { sessionId, lessonId } = splitKey(key)
  const segment = lectures.view(key)?.segments.find(({ id }) => id === segmentId)
  const ask = segment?.steps.at(-1)?.do
  const view = store.view(sessionId)
  if (!lessonId || !view || ask?.type !== 'ask' || segment!.reply !== undefined || judged(ask, choice) !== false) return undefined
  const aim = aimOf(ask, segment!, lessonId)
  const lesson = aim && view.lessons.find(({ id }) => id === aim.lesson)
  const [mark, point] = [lesson?.marks[(aim?.point ?? 0) - 1], lesson?.points[(aim?.point ?? 0) - 1]]
  if (!aim || !mark?.slips?.length || point === undefined || !(mark.recent ?? (mark.missed || mark.again))) return undefined
  const { term, text } = pointParts(point)
  const zh = view.course.locale === 'zh'
  const before = slipsText(view, mark.slips.slice(-Math.min(2, mark.recent ?? mark.slips.length)))
  return {
    mends: pointKey(aim.lesson, aim.point),
    text: zh ? `「${ask.question}」我选了「${choice}」，又错了。「${term ?? text}」这一处我以前也错过：${before}。请专门帮我把这一处补一补。`
      : `“${ask.question}” I chose “${choice}” and got it wrong. I have been wrong on “${term ?? text}” before: ${before}. Please help me with this one point.`,
  }
}

/** 学习者请导师讲这一个知识点，它又是反复错的：这一回就算专门去补的。 */
export function mendsOf(store: CourseStore, key: string, point: number): string | undefined {
  const { sessionId, lessonId } = splitKey(key)
  const mark = lessonId && store.view(sessionId)?.lessons.find(({ id }) => id === lessonId)?.marks[point - 1]
  return mark && mark.again ? pointKey(lessonId, point) : undefined
}
