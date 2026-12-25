/** 课程和小测的存储。写操作排队执行，不会互相覆盖；能不能写都在这里查。 */
import { randomUUID } from 'node:crypto'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain, DomainFacility } from '@deepseek-ai/dsh-storage-domain'

import { courseView } from '../../model/course/guide.js'
import { CourseSchema, MAX_LESSONS, MAX_ROUNDS, QuizSchema } from '../../model/course/schema.js'
import type { LessonEdit, PlanArgs, QuizArgs } from '../../model/course/schema.js'
import { lessonKey } from '../../model/course/types.js'
import { mergeSpans, within } from '../../model/book/types.js'
import type { CourseBook } from '../../model/book/types.js'
import type { Course, CourseKind, CourseSource, CourseView, LessonView, PlanLesson, Quiz, Told } from '../../model/course/types.js'
import { tidyUnits, UNIT_FREE } from '../../model/course/units.js'
import type { LectureView, Locale } from '../../model/lecture/types.js'

export const COURSE_DOMAIN = 'dtcourse'
const domainDef = defineDomain({
  name: COURSE_DOMAIN,
  version: 1,
  layout: 'per-record',
  invalidRecords: 'backup-and-skip',
  tables: { courses: domainTable<string, Course>(CourseSchema), quizzes: domainTable<string, Quiz>(QuizSchema) },
})

export class CourseError extends Error {
  constructor(readonly code: 'not-found' | 'conflict' | 'invalid-input', message: string) { super(message) }
}

/** 选项打乱：模型爱把对的放在同一个位置。 */
function shuffled(options: readonly string[]): string[] {
  const out = [...options]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
const inOrder = (lessons: PlanLesson[]): PlanLesson[] => tidyUnits(lessons.map((lesson, i) => [lesson, i] as const).sort(([a, i], [b, j]) => a.day - b.day || i - j).map(([lesson]) => lesson))

/** 每一题都要说清考的是哪一处，每一处都要考到。 */
function checkPlaces(count: number, questions: QuizArgs['questions']): void {
  const given = questions.map(({ place }) => place)
  const problems = given.flatMap((place, i) => (place !== undefined && place <= count ? [] : [`question ${i + 1}: "place" must be the number of the place it is about, 1 to ${count}`]))
  for (let place = 1; place <= count; place += 1) if (!given.includes(place)) problems.push(`no question about place ${place}`)
  if (problems.length > 0) throw new CourseError('invalid-input', `the learner asked to be tested only on the places where they paused. ${problems.join('; ')}`)
}

/** 照着资料排的课：每节的页码要在学习者勾的范围里。 */
function checkPages(books: readonly CourseBook[] | undefined, lessons: PlanArgs['lessons']): void {
  const problems = lessons.flatMap(({ pages }, i) => {
    if (!pages) return []
    const book = books?.find(({ id }) => id === pages.book)
    if (!book) return [`lesson ${i + 1}: the learner brought no material "${pages.book}"${books ? `; available: ${books.map(({ id }) => id).join(', ')}` : ', so leave out "pages"'}`]
    return within(book.picks, pages.from, pages.to) ? [] : [`lesson ${i + 1}: sheets ${pages.from} to ${pages.to} are not all among the chosen ones: ${mergeSpans(book.picks).map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ')}`]
  })
  if (books && !lessons.some(({ pages }) => pages)) problems.push('the learner brought their own material: say with "pages" which sheets each lesson covers')
  if (problems.length > 0) throw new CourseError('invalid-input', problems.join('; '))
}

export class CourseStore {
  #queue: Promise<unknown> = Promise.resolve()
  constructor(private readonly domain: Domain<typeof domainDef>, private readonly lectures: { view(id: string): LectureView | undefined } | undefined) {}

  close(): Promise<void> { return this.domain.close() }

  #write<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(task, task)
    this.#queue = run.catch(() => undefined)
    return run
  }

  has(sessionId: string): boolean { return this.domain.table('courses').get(sessionId) !== undefined }
  sessionIds(): string[] { return [...this.domain.table('courses').entries()].map(([id]) => id) }
  quizzes(sessionId: string): Quiz[] {
    return [...this.domain.table('quizzes').entries()].flatMap(([, quiz]) => (quiz.sessionId === sessionId ? [quiz] : []))
  }

  view(sessionId: string): CourseView | undefined {
    const course = this.domain.table('courses').get(sessionId)
    return course && courseView({ course, quizzes: this.quizzes(sessionId), lectureOf: (id) => this.lectures?.view(lessonKey(sessionId, id)) })
  }
  need(sessionId: string): CourseView {
    const view = this.view(sessionId)
    if (!view) throw new CourseError('not-found', 'this conversation has no course')
    return view
  }
  needLesson(sessionId: string, lessonId: string): LessonView {
    const lesson = this.need(sessionId).lessons.find(({ id }) => id === lessonId)
    if (!lesson) throw new CourseError('not-found', `no lesson "${lessonId}" on the route`)
    return lesson
  }

  start(input: { sessionId: string; kind: CourseKind; topic: string; locale: Locale; source?: CourseSource | undefined; books?: CourseBook[] | undefined }): Promise<CourseView> {
    return this.#write(async () => {
      if (this.has(input.sessionId)) throw new CourseError('conflict', 'this conversation already has a course')
      await this.domain.table('courses').put(input.sessionId, { v: 1, ...input, createdAt: new Date().toISOString(), rounds: [], lastLesson: 0 })
      return this.need(input.sessionId)
    })
  }

  #patch(sessionId: string, change: (view: CourseView) => Partial<Course>): Promise<CourseView> {
    return this.#write(async () => {
      const view = this.need(sessionId)
      await this.domain.table('courses').put(sessionId, { ...view.course, ...change(view) })
      return this.need(sessionId)
    })
  }

  /* --------------------------------------------------------- 摸底 */

  setBasics(sessionId: string, basics: Told[]): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => {
      if (course.basics) throw new CourseError('conflict', 'these questions are already answered')
      return { basics }
    })
  }

  ask(sessionId: string, questions: Course['rounds'][number]['questions']): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, phase, asking }) => {
      if (phase !== 'asking' && phase !== 'planning') throw new CourseError('conflict', 'the route already exists; do not ask intake questions now')
      if (asking) throw new CourseError('conflict', 'your earlier questions are still waiting for answers; stop and wait')
      if (course.rounds.length >= MAX_ROUNDS) throw new CourseError('conflict', `you have already asked ${MAX_ROUNDS} times; plan the route with what you know`)
      return { rounds: [...course.rounds, { id: `r-${randomUUID().slice(0, 8)}`, askedAt: new Date().toISOString(), questions }] }
    })
  }

  answerRound(sessionId: string, roundId: string, answers: (string | null)[]): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => {
      const round = course.rounds.find(({ id }) => id === roundId)
      if (!round) throw new CourseError('not-found', 'no such questions')
      if (round.answers) throw new CourseError('conflict', 'these questions are already answered')
      if (answers.length !== round.questions.length) throw new CourseError('invalid-input', 'answer every question, or leave it as null')
      return { rounds: course.rounds.map((item) => (item === round ? { ...round, answers, answeredAt: new Date().toISOString() } : item)) }
    })
  }

  /* --------------------------------------------------------- 路线 */

  /** 导师排课。已经开始过的课原样留着，只换还没开始的。 */
  setPlan(sessionId: string, { note, lessons }: PlanArgs): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, asking, lessons: now }) => {
      if (!course.basics || asking) throw new CourseError('conflict', 'the learner has not finished answering; stop and wait')
      const kept = (course.plan?.lessons ?? []).filter(({ id }) => now.find((lesson) => lesson.id === id)?.started)
      if (kept.length + lessons.length > MAX_LESSONS) throw new CourseError('invalid-input', `at most ${MAX_LESSONS} lessons in all`)
      const loose = lessons.findIndex(({ unit }) => !unit)
      if (kept.length + lessons.length > UNIT_FREE && loose >= 0) throw new CourseError('invalid-input', `lesson ${loose + 1} has no unit. With more than ${UNIT_FREE} lessons, group them: give every lesson the name of its unit`)
      checkPages(course.books, lessons)
      let last = course.lastLesson
      // 新课排在上过的课后面，日子也不会跑到前面去
      const floor = Math.max(1, ...kept.map(({ day }) => day))
      const added = inOrder(lessons.map((lesson) => ({ id: `l${(last += 1)}`, ...lesson, day: Math.max(floor, lesson.day) })))
      return { plan: { rev: (course.plan?.rev ?? 0) + 1, note, lessons: tidyUnits([...kept, ...added]), by: 'tutor' }, lastLesson: last }
    })
  }

  /** 学习者改路线：交上整张单子。开始过的课不能删，内容也不改，只能换日子和名字。 */
  editPlan(sessionId: string, rev: number, edits: readonly LessonEdit[]): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, lessons: now }) => {
      if (!course.plan) throw new CourseError('conflict', 'there is no route yet')
      if (course.plan.rev !== rev) throw new CourseError('conflict', 'the route has changed; read it again')
      const ids = edits.flatMap(({ id }) => id ?? [])
      if (new Set(ids).size !== ids.length || ids.some((id) => !now.some((lesson) => lesson.id === id))) throw new CourseError('invalid-input', 'unknown or repeated lesson')
      if (now.some(({ id, started }) => started && !ids.includes(id))) throw new CourseError('invalid-input', 'a lesson that has started cannot be removed')
      let last = course.lastLesson
      const lessons = edits.map(({ id, ...edit }): PlanLesson => {
        const before = now.find((lesson) => lesson.id === id)
        return { ...edit, id: id ?? `l${(last += 1)}`, kind: before?.kind ?? edit.kind, ...(before?.pages ? { pages: before.pages } : {}) }
      })
      return { plan: { ...course.plan, rev: rev + 1, lessons: inOrder(lessons), by: 'learner' }, lastLesson: last }
    })
  }

  /** 只有学习者能点头，导师没有这个工具。 */
  confirm(sessionId: string, rev: number, startOn: string): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, phase }) => {
      if (phase !== 'draft') throw new CourseError('conflict', 'there is no draft to confirm')
      if (course.plan?.rev !== rev) throw new CourseError('conflict', 'the route has changed; read it again')
      return { confirmedAt: new Date().toISOString(), startOn }
    })
  }

  open(sessionId: string, lessonId: string): Promise<CourseView> {
    this.needLesson(sessionId, lessonId)
    return this.#patch(sessionId, ({ course }) => {
      if (course.confirmedAt === undefined) throw new CourseError('conflict', 'confirm the route first')
      // 去上别的课了，刚才说要考的那几处就先放下
      return { open: lessonId, ...(course.checking && course.checking.lessonId !== lessonId ? { checking: undefined } : {}) }
    })
  }

  /** 学习者点了「考我这几处」。题出好以后就清掉。 */
  setChecking(sessionId: string, lessonId: string, pauses: string[]): Promise<CourseView> {
    return this.#patch(sessionId, () => ({ checking: { lessonId, pauses } }))
  }

  /* --------------------------------------------------------- 小测 */

  /** 学习者点过「考我这几处」，写了 `place` 的这一份就只算考那几处的，和这一节的小测分开放。 */
  addQuiz(sessionId: string, { lesson: lessonId, questions }: QuizArgs): Promise<CourseView> {
    return this.#write(async () => {
      const lesson = this.needLesson(sessionId, lessonId)
      const { course } = this.need(sessionId)
      const places = course.checking?.lessonId === lessonId ? course.checking.pauses : []
      const waiting = lesson.quiz !== undefined && !lesson.quiz.done
      const check = places.length > 0 && (waiting || questions.some(({ place }) => place !== undefined))
      if (check) checkPlaces(places.length, questions)
      else if (waiting) throw new CourseError('conflict', `lesson ${lessonId} already has a quiz the learner has not finished; stop and wait`)
      const problems = questions.flatMap(({ options, answer }, i) => (options.includes(answer) ? [] : [`question ${i + 1}: "answer" must be copied exactly from one of its options`]))
      questions.forEach(({ point }, i) => { if (point !== undefined && lesson.points.length > 0 && point > lesson.points.length) problems.push(`question ${i + 1}: this lesson has points 1 to ${lesson.points.length}`) })
      if (problems.length) throw new CourseError('invalid-input', problems.join('; '))
      const no = Math.max(0, ...this.quizzes(sessionId).filter((quiz) => quiz.lessonId === lessonId).map((quiz) => quiz.no)) + 1
      await this.domain.table('quizzes').put(`${lessonKey(sessionId, lessonId)}--q${no}`, {
        v: 1, sessionId, lessonId, no, createdAt: new Date().toISOString(), answers: [],
        questions: questions.map(({ question, options: given, answer, why, point, place }) => {
          const options = shuffled(given)
          return { question, options, right: options.indexOf(answer), why, ...(point === undefined || lesson.points.length === 0 ? {} : { point }), ...(check ? { pause: places[place! - 1]! } : {}) }
        }),
      })
      if (check) await this.domain.table('courses').put(sessionId, { ...course, checking: undefined })
      return this.need(sessionId)
    })
  }

  /** 一题一题答，按顺序来，答过的不能改。 */
  answerQuiz(sessionId: string, lessonId: string, no: number, index: number, choice: number | null): Promise<CourseView> {
    return this.#write(async () => {
      const key = `${lessonKey(sessionId, lessonId)}--q${no}`
      const quiz = this.domain.table('quizzes').get(key)
      const question = quiz?.questions[index]
      if (!quiz || !question) throw new CourseError('not-found', 'no such question')
      if (index !== quiz.answers.length) throw new CourseError('conflict', 'this question is already answered')
      if (choice !== null && choice >= question.options.length) throw new CourseError('invalid-input', 'no such option')
      const answers = [...quiz.answers, choice]
      await this.domain.table('quizzes').put(key, { ...quiz, answers, ...(answers.length === quiz.questions.length ? { answeredAt: new Date().toISOString() } : {}) })
      return this.need(sessionId)
    })
  }
}

export async function openCourseStore(facility: DomainFacility, lectures: ConstructorParameters<typeof CourseStore>[1]): Promise<CourseStore> {
  return new CourseStore(await facility.open(domainDef), lectures)
}
