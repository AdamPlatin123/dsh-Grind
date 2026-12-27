/** 课程和小测的存储。写操作排队执行，不会互相覆盖；能不能写都在这里查。 */
import { randomUUID } from 'node:crypto'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain, DomainFacility } from '@deepseek-ai/dsh-storage-domain'

import { addLessons } from '../../model/course/add.js'
import { courseView } from '../../model/course/guide.js'
import { CourseSchema, MAX_LESSONS, MAX_ROUNDS, QuizSchema } from '../../model/course/schema.js'
import type { LessonEdit, PlanArgs, QuizArgs } from '../../model/course/schema.js'
import { forNewcomer, isNewcomer, lessonKey, waysOf } from '../../model/course/types.js'
import { pilesOf, questionOf } from '../../model/book/exam.js'
import type { CourseExam } from '../../model/book/exam.js'
import { draftOf } from '../../model/book/pick.js'
import { moved } from '../../model/book/sort.js'
import { mergeSpans, within } from '../../model/book/types.js'
import type { DraftBook } from '../../model/book/textbook.js'
import type { CourseBook } from '../../model/book/types.js'
import type { Course, CourseKind, CourseSource, CourseView, LessonView, PlanLesson, Quiz, Told } from '../../model/course/types.js'
import { tidyUnits, UNIT_FREE } from '../../model/course/units.js'
import type { LectureView, Locale } from '../../model/lecture/types.js'
import { ROUTE_RULES } from '../../model/rules.js'

import { searchFor } from '../textbooks/search.js'
import type { Outcome } from '../textbooks/search.js'
import { topics } from '../textbooks/topics.js'
import { recommend, wantsBooks } from '../textbooks/catalog.js'
import { carryRows } from '../carry.js'
import type { Carried } from '../carry.js'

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
function checkPages(books: readonly CourseBook[] | undefined, lessons: PlanArgs['lessons'], lookup: boolean): void {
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
function checkTopics(exam: CourseExam | undefined, lessons: PlanArgs['lessons'], kept: readonly PlanLesson[]): void {
  const used = lessons.flatMap(({ exam: own = [] }) => own)
  if (!exam) { if (used.length > 0) throw new CourseError('invalid-input', 'the learner brought no past papers, so leave out "exam"'); return }
  const problems = lessons.flatMap(({ exam: own = [] }, i) => own.filter((id) => !exam.picked?.includes(id)).map((id) => `lesson ${i + 1}: ${exam.topics?.some((topic) => topic.id === id) ? `the learner left topic ${id} out. If their latest message asks for it, tell them to tick it on the page of topics first` : `no topic "${id}"`}`))
  const left = pilesOf(exam).flatMap(({ picked, topic: { id } }) => (picked && !used.includes(id) && !kept.some((lesson) => lesson.exam?.includes(id)) ? [id] : []))
  if (left.length > 0) problems.push(`no lesson covers ${left.map((id) => `${id} (${exam.topics?.find((topic) => topic.id === id)?.name})`).join(', ')}; the learner chose every one of them. Say with "exam" which topics a lesson covers; one lesson may cover several`)
  if (problems.length > 0) throw new CourseError('invalid-input', problems.join('; '))
}

export class CourseStore {
  #queue: Promise<unknown> = Promise.resolve()
  constructor(private readonly domain: Domain<typeof domainDef>, private readonly lectures: { tellings(id: string): LectureView[] } | undefined) {}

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

  /** 整门课真的删掉，连同小测。课最后删，中途断了下次还找得到。 */
  erase(sessionId: string): Promise<void> {
    return this.#write(async () => {
      await this.domain.table('quizzes').deleteMany([...this.domain.table('quizzes').entries()].flatMap(([key, quiz]) => (quiz.sessionId === sessionId ? [key] : [])))
      await this.domain.table('courses').delete(sessionId)
    })
  }

  /** 整门课照抄到另一个对话名下，返回抄了什么。 */
  carry(from: string, to: string): Promise<Carried> {
    return this.#write(async () => ({ courses: await carryRows(this.domain.table('courses'), from, to), quizzes: await carryRows(this.domain.table('quizzes'), from, to) }))
  }

  view(sessionId: string): CourseView | undefined {
    const course = this.domain.table('courses').get(sessionId)
    if (!course) return undefined
    const found = new Map<string, LectureView[]>()
    const tellings = (id: string): LectureView[] => { const all = found.get(id) ?? this.lectures?.tellings(lessonKey(sessionId, id)) ?? []; found.set(id, all); return all }
    return courseView({ course, quizzes: this.quizzes(sessionId), lectureOf: (id) => tellings(id).at(-1), pastOf: (id) => tellings(id).slice(0, -1) })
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

  start(input: { textbooks?: boolean | undefined; sessionId: string; kind: CourseKind; topic: string; locale: Locale; source?: CourseSource | undefined; books?: CourseBook[] | undefined; exam?: CourseExam | undefined }): Promise<CourseView> {
    return this.#write(async () => {
      if (this.has(input.sessionId)) throw new CourseError('conflict', 'this conversation already has a course')
      const { textbooks, ...rest } = input
      const offer = textbooks && !input.books?.length && !input.exam && input.kind !== 'paper' && !input.source
      await this.domain.table('courses').put(input.sessionId, { v: 1, ...rest, ...(offer ? { textbooks: { step: 'ask' as const } } : {}), createdAt: new Date().toISOString(), rounds: [], lastLesson: 0 })
      return this.need(input.sessionId)
    })
  }

  #patch(sessionId: string, change: (view: CourseView) => Partial<Course>): Promise<CourseView> {
    return this.#write(async () => {
      const view = this.need(sessionId)
      const next = { ...view.course, ...change(view) }
      if (next.textbooks?.step === 'ask' && next.basics && (next.rounds.length || isNewcomer(next)) &&
          next.rounds.every(({ answers }) => answers) && wantsBooks(next)) next.textbooks = recommend(next)
      await this.domain.table('courses').put(sessionId, next)
      return this.need(sessionId)
    })
  }

  saveDraft(sessionId: string, draft: DraftBook[]): Promise<CourseView> {
    return this.#patch(sessionId, ({ course: { textbooks }, phase }) => {
      if (phase !== 'textbooks' || !textbooks || textbooks.step === 'ask') throw new CourseError('conflict', 'the learner is not choosing books')
      return { textbooks: { ...textbooks, draft } }
    })
  }

  chooseBooks(sessionId: string, choice: 'own' | 'find' | 'use' | 'skip' | 'revise', books?: CourseBook[], topic?: string): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, phase }) => {
      if (choice === 'revise') {
        const selection = course.textbooks
        if (phase !== 'planning' || selection?.step !== 'use' || course.plan || !course.books) throw new CourseError('conflict', 'the selection is closed')
        return { books: undefined, textbooks: { ...selection, step: selection.cards ? 'find' : 'own', draft: course.books.map(draftOf), read: undefined } }
      }
      if (phase !== 'textbooks' || !course.textbooks || course.books || course.exam || course.plan || course.confirmedAt) throw new CourseError('conflict', 'the learner is not choosing books')
      if (choice === 'find' && !course.textbooks.topic && topic && Object.hasOwn(topics, topic)) return { textbooks: { ...recommend(course, topic), draft: course.textbooks.draft } }
      if (choice === 'find' && !course.textbooks.cards) return { textbooks: { ...recommend(course), draft: course.textbooks.draft } }
      if (choice === 'use' && !books?.length) throw new CourseError('invalid-input', 'choose chapters first')
      return { textbooks: { ...course.textbooks, step: choice, draft: choice === 'own' || choice === 'find' ? course.textbooks.draft : undefined }, ...(choice === 'use' ? { books } : {}) }
    })
  }

  /** 补书后的第一条路线必须先读过实页。记编号，不额外保存书中文字。 */
  async recordReading(sessionId: string, id: string): Promise<void> {
    const own = this.view(sessionId)?.course
    if (own?.textbooks?.step !== 'use' || own.plan || own.textbooks.read?.includes(id)) return
    await this.#patch(sessionId, ({ course }) => {
      const selection = course.textbooks
      if (selection?.step !== 'use' || course.plan || !course.books?.some((book) => book.id === id)) return {}
      return { textbooks: { ...selection, read: [...new Set([...(selection.read ?? []), id])] } }
    })
  }

  /** 请求之前先在磁盘记一笔，重复点击、重启都不重复扣搜索额度。 */
  searchBooks(sessionId: string, result?: Outcome): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, phase }) => {
      const choice = course.textbooks
      if (phase !== 'textbooks' || !choice || !searchFor(course) || choice.search !== (result ? 'pending' : undefined)) {
        throw new CourseError('conflict', 'search already used or no longer needed')
      }
      if (!result) return { textbooks: { ...choice, search: 'pending' } }
      return { textbooks: { ...choice, search: result.status, cards: [...choice.cards ?? [], ...result.books].slice(0, 3) } }
    })
  }

  setBasics(sessionId: string, basics: Told[], ways: { way?: string | undefined; learn?: string | undefined } = {}): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => {
      if (course.basics) throw new CourseError('conflict', 'these questions are already answered')
      // 导师的题是同时在写的，写的时候还不知道人家学没学过
      const rounds = isNewcomer({ ...course, basics }) ? course.rounds.flatMap((round) => { const questions = round.answers ? round.questions : forNewcomer(round.questions); return questions.length > 0 ? [{ ...round, questions }] : [] }) : course.rounds
      return { basics, rounds, ...(ways.way === undefined ? {} : { way: ways.way }), ...(ways.learn === undefined ? {} : { learn: ways.learn }) }
    })
  }
  /** 换讲法、换学法，给了哪个换哪个。从导师写的下一段开始算，讲过的不动。 */
  setWay(sessionId: string, change: { way?: string | undefined; learn?: string | undefined }): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => ({ ...waysOf(course), ...change }))
  }

  ask(sessionId: string, questions: Course['rounds'][number]['questions']): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, phase, asking }) => {
      if (phase !== 'asking' && phase !== 'planning') throw new CourseError('conflict', 'the route already exists; do not ask intake questions now')
      if (asking) throw new CourseError('conflict', 'your earlier questions are still waiting for answers; stop and wait')
      if (course.exam && !course.exam.picked) throw new CourseError('conflict', course.exam.topics ? 'the learner is choosing from the topics; stop and wait' : 'sort the questions of the past papers with course_topics first; the learner answers by choosing from the topics')
      if (course.rounds.length >= MAX_ROUNDS) throw new CourseError('conflict', `you have already asked ${MAX_ROUNDS} times; plan the route with what you know`)
      const fit = isNewcomer(course) ? forNewcomer(questions) : questions
      if (fit.length === 0) throw new CourseError('conflict', 'nothing was shown: the learner says they have never learned this, so do not ask what they know. Plan the route now, from the very first step')
      return { rounds: [...course.rounds, { id: `r-${randomUUID().slice(0, 8)}`, askedAt: new Date().toISOString(), questions: fit }] }
    })
  }

  /* --------------------------------------------------------- 往年卷子 */

  /** 题按考点分好了。学习者挑之前可以重分；挑过以后就照他挑的来。 */
  setExam(sessionId: string, exam: CourseExam): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => {
      if (!course.exam) throw new CourseError('conflict', 'the learner brought no past papers')
      if (course.exam.picked) throw new CourseError('conflict', 'the learner has already chosen from the topics; they can move a question themselves')
      return { exam }
    })
  }
  /** 学习者说这题放错了。 */
  moveQuestion(sessionId: string, id: string, from: string | undefined, to: string | undefined): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => {
      const exam = course.exam && moved(course.exam, id, from, to)
      if (!exam) throw new CourseError('invalid-input', 'no such question or topic')
      return { exam }
    })
  }
  /** 学习者挑好要复习哪几摞。排好课以后也能重新挑。 */
  pickTopics(sessionId: string, picked: readonly string[]): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, phase }) => {
      if (phase === 'asking' || !course.exam?.topics) throw new CourseError('conflict', 'there is nothing to choose from now')
      const known = pilesOf(course.exam).map(({ topic }) => topic.id)
      const own = known.filter((id) => picked.includes(id))
      if (own.length === 0) throw new CourseError('invalid-input', 'choose at least one topic')
      return { exam: { ...course.exam, picked: own } }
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

  /** 导师排课。已经开始过的课原样留着，只换还没开始的。写了加在哪，就只加这几节，别的都不动。 */
  setPlan(sessionId: string, { note, lessons, after, instead_of: insteadOf }: PlanArgs): Promise<CourseView> {
    return this.#patch(sessionId, ({ course, asking, lessons: now, phase }) => {
      if (phase === 'textbooks') throw new CourseError('conflict', 'the learner is choosing a textbook; stop and wait')
      if (!course.basics || asking) throw new CourseError('conflict', 'the learner has not finished answering; stop and wait')
      if (course.exam && !course.exam.picked) throw new CourseError('conflict', 'the learner has not chosen what to review yet; stop and wait')
      const started = new Set(now.flatMap(({ id, started: begun }) => (begun ? [id] : [])))
      const adding = after !== undefined || insteadOf !== undefined
      if (adding && !course.plan) throw new CourseError('conflict', 'there is no route yet, so leave out "after" and "instead_of" and send all of it')
      const kept = (course.plan?.lessons ?? []).filter(({ id }) => (adding ? !insteadOf?.includes(id) : started.has(id)))
      if (kept.length + lessons.length > MAX_LESSONS) throw new CourseError('invalid-input', `at most ${MAX_LESSONS} lessons in all`)
      const loose = adding ? -1 : lessons.findIndex(({ unit }) => !unit)
      if (kept.length + lessons.length > UNIT_FREE && loose >= 0) throw new CourseError('invalid-input', `lesson ${loose + 1} has no unit. With more than ${UNIT_FREE} lessons, group them: give every lesson the name of its unit`)
      if (course.textbooks?.step === 'use' && !adding && lessons.some((lesson) => lesson.kind !== 'test' && !lesson.pages)) {
        throw new CourseError('invalid-input', 'give the selected sheets in "pages" for each lesson')
      }
      checkPages(course.books, lessons, adding || course.exam !== undefined || course.books?.some(({ article }) => article) === true)
      if (!course.plan && course.textbooks?.step === 'use') {
        const missing = course.books?.find(({ id }) => !course.textbooks?.read?.includes(id))
        if (missing) throw new CourseError('conflict', 'Read the chosen pages with book_read first. No readable text or image yet for ' + missing.id)
      }
      checkTopics(course.exam, lessons, kept)
      let last = course.lastLesson
      const rev = (course.plan?.rev ?? 0) + 1
      if (adding) {
        const route = addLessons(course.plan!.lessons, started, lessons.map((lesson) => ({ id: `l${(last += 1)}`, ...lesson })), { after, insteadOf }, course.kind === 'review')
        if (typeof route === 'string') throw new CourseError('invalid-input', route)
        return { plan: { rev, note, lessons: route, by: 'tutor', rules: course.plan!.rules }, lastLesson: last }
      }
      // 新课排在上过的课后面，日子也不会跑到前面去
      const floor = Math.max(1, ...kept.map(({ day }) => day))
      const added = inOrder(lessons.map((lesson) => ({ id: `l${(last += 1)}`, ...lesson, day: Math.max(floor, lesson.day) })))
      return { plan: { rev, note, lessons: tidyUnits([...kept, ...added]), by: 'tutor', rules: ROUTE_RULES }, lastLesson: last }
    })
  }
  /** 排课的规则改过了，学习者说没上的课不用重排：以后不再问。 */
  keepPlan(sessionId: string): Promise<CourseView> {
    return this.#patch(sessionId, ({ course }) => {
      if (!course.plan) throw new CourseError('conflict', 'there is no route yet')
      return { plan: { ...course.plan, rules: ROUTE_RULES } }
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
        return { ...edit, id: id ?? `l${(last += 1)}`, kind: before?.kind ?? edit.kind, ...(before?.pages ? { pages: before.pages } : {}), ...(before?.exam ? { exam: before.exam } : {}) }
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

  /** `again`：从头重讲，刚才说要考的那几处也先放下。 */
  open(sessionId: string, lessonId: string, again = false): Promise<CourseView> {
    this.needLesson(sessionId, lessonId)
    return this.#patch(sessionId, ({ course }) => {
      if (course.confirmedAt === undefined) throw new CourseError('conflict', 'confirm the route first')
      // 去上别的课了，刚才说要考的那几处就先放下
      return { open: lessonId, ...(course.checking && (again || course.checking.lessonId !== lessonId) ? { checking: undefined } : {}) }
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
      questions.forEach(({ like }, i) => { if (like !== undefined && !(course.exam && questionOf(course.exam, like))) problems.push(`question ${i + 1}: no question "${like}" in the past papers`) })
      if (problems.length) throw new CourseError('invalid-input', problems.join('; '))
      const no = Math.max(0, ...this.quizzes(sessionId).filter((quiz) => quiz.lessonId === lessonId).map((quiz) => quiz.no)) + 1
      await this.domain.table('quizzes').put(`${lessonKey(sessionId, lessonId)}--q${no}`, {
        v: 1, sessionId, lessonId, no, createdAt: new Date().toISOString(), answers: [],
        questions: questions.map(({ question, options: given, answer, why, point, place, like }) => {
          const options = shuffled(given)
          return { question, options, right: options.indexOf(answer), why, ...(point === undefined || lesson.points.length === 0 ? {} : { point }), ...(check ? { pause: places[place! - 1]! } : {}), ...(like === undefined ? {} : { like }) }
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
