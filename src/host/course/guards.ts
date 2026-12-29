/** 课程状态和排课范围。写入时在同一把锁内复核。 */
import { pilesOf } from '../../model/book/exam.js'
import type { CourseExam } from '../../model/book/exam.js'
import { mergeSpans, within } from '../../model/book/types.js'
import type { CourseBook } from '../../model/book/types.js'
import { firstLoad } from '../../model/course/check-plan.js'
import { examDay, scheduleOf, timingNote } from '../../model/course/schedule.js'
import { isNewcomer } from '../../model/course/types.js'
import type { PlanArgs } from '../../model/course/schema.js'
import type { Course, CourseView, PlanLesson } from '../../model/course/types.js'

export class CourseError extends Error {
  constructor(readonly code: 'not-found' | 'conflict' | 'invalid-input', message: string) { super(message) }
}

/** 照着资料排的课：每节的页码要在学习者勾的范围里。 */
export function checkPages(books: readonly CourseBook[] | undefined, lessons: PlanArgs['lessons'], lookup: boolean): void {
  const problems = lessons.flatMap(({ pages }, i) => {
    if (!pages) return []
    const book = books?.find(({ id }) => id === pages.book)
    if (!book) return [`lesson ${i + 1}: the learner brought no material "${pages.book}"${books ? `; available: ${books.map(({ id }) => id).join(', ')}` : ', so leave out "pages"'}`]
    return within(book.picks, pages.from, pages.to) ? [] : [`lesson ${i + 1}: sheets ${pages.from} to ${pages.to} are not all among the chosen ones: ${mergeSpans(book.picks).map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ')}`]
  })
  // 带了往年卷子的、读论文的，资料是拿来查的，不要求每节都写
  if (books && !lookup && !lessons.some(({ pages }) => pages)) problems.push('the learner brought their own material: say with "pages" which sheets each lesson covers')
  if (problems.length > 0) throw new CourseError('invalid-input', problems.join('; '))
}

/** 照着往年卷子排的课：学习者挑的每个考点都要有一节讲到，没挑的不排。 */
export function checkTopics(exam: CourseExam | undefined, lessons: PlanArgs['lessons'], kept: readonly PlanLesson[]): void {
  const used = lessons.flatMap(({ exam: own = [] }) => own)
  if (!exam) { if (used.length > 0) throw new CourseError('invalid-input', 'the learner brought no past papers, so leave out "exam"'); return }
  const problems = lessons.flatMap(({ exam: own = [] }, i) => own.filter((id) => !exam.picked?.includes(id)).map((id) => `lesson ${i + 1}: ${exam.topics?.some((topic) => topic.id === id) ? `the learner left topic ${id} out. If their latest message asks for it, tell them to tick it on the page of topics first` : `no topic "${id}"`}`))
  const left = pilesOf(exam).flatMap(({ picked, topic: { id } }) => (picked && !used.includes(id) && !kept.some((lesson) => lesson.exam?.includes(id)) ? [id] : []))
  if (left.length > 0) problems.push(`no lesson covers ${left.map((id) => `${id} (${exam.topics?.find((topic) => topic.id === id)?.name})`).join(', ')}; the learner chose every one of them. Say with "exam" which topics a lesson covers; one lesson may cover several`)
  if (problems.length > 0) throw new CourseError('invalid-input', problems.join('; '))
}

/** 普通新课须有一轮真实摸底。新手、学生明确跳过、选过考点或已存在的路线仍可按原入口排课。 */
export function requireIntake({ course, asking, phase }: CourseView): void {
  if (phase === 'textbooks') throw new CourseError('conflict', 'the learner is choosing a textbook; stop and wait')
  // 别人排好的课没有摸底，学习者看着路线让改就改
  if (course.fromOther && course.plan) return
  if (!course.basics || asking) throw new CourseError('conflict', 'the learner has not finished answering; stop and wait')
  if (course.exam && !course.exam.picked) throw new CourseError('conflict', 'the learner has not chosen what to review yet; stop and wait')
  if (phase === 'gauging') throw new CourseError('conflict', course.gauge ? 'the learner is still going through the memory check; stop and wait' : 'call course_gauge before planning, then wait. Only the learner can skip the memory check.')
  if (phase === 'asking') throw new CourseError('conflict', 'call course_ask for this topic before planning, then wait. Only the learner can skip the questions.')
}

/** 仅来自学生按钮。未答不写成自述。过期按钮不能跳过后来收到的另一批题。 */
export function skipRemaining({ course, asking, phase }: CourseView, roundId: string | undefined, answers: (string | null)[]): Partial<Course> {
  if (!course.basics || course.exam || phase !== 'asking' || asking?.id !== roundId) throw new CourseError('conflict', 'intake questions changed')
  const intakeSkippedAt = new Date().toISOString()
  if (!asking) {
    if (answers.length) throw new CourseError('invalid-input', 'no questions to answer')
    return { intakeSkippedAt }
  }
  const left = asking.questions.length - answers.length
  if (left <= 0) throw new CourseError('invalid-input', 'no more questions to skip')
  const saved = { ...asking, answers: [...answers, ...Array<null>(left).fill(null)], skippedFrom: answers.length, answeredAt: intakeSkippedAt }
  return { intakeSkippedAt, rounds: course.rounds.map(item => item === asking ? saved : item) }
}

/** 导师第一次排课的内容约束。估时不足与日期冲突另在可修改的草稿上显示。 */
export function checkStart(view: CourseView, lessons: PlanLesson[]): void {
  const { course } = view
  if (course.confirmedAt || view.lessons.some(l => l.started) || !isNewcomer(course)) return
  const problems = firstLoad(lessons)
  if (!course.exam && course.kind === 'review' && (lessons[0]?.kind === 'test' || (examDay(course) && lessons[0]?.day !== 1))) {
    problems.push('Begin on day 1 with a short lesson. Check one prerequisite, show one worked example and give one independent question before a test.')
  }
  if (problems.length) {
    const timing = timingNote(scheduleOf(course, lessons))
    throw new CourseError('invalid-input', 'rejected, no route was saved. ' + [...problems, timing].filter(Boolean).join(' '))
  }
}
