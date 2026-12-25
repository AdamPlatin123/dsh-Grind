/** 路线的主体：一个单元一张卡，卡里是一条路；点开一站，看它讲哪几个知识点、每个走到哪了。也能换成一份从头列到尾的目录。 */
import type { ReactNode } from 'react'

import type { CourseExam } from '../../model/book/exam.js'
import { pageName, shortName } from '../../model/book/types.js'
import type { CourseBook } from '../../model/book/types.js'
import { lessonKey, midQuiz } from '../../model/course/types.js'
import type { LessonView, PointView } from '../../model/course/types.js'
import { unitsOf } from '../../model/course/units.js'
import type { Unit } from '../../model/course/units.js'
import { useBookText } from '../book/text.js'
import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import type { IconName } from '../ui/icons.js'
import { Line } from '../ui/words.js'
import { ShareButton } from '../lecture/share.js'
import { PausedAt } from './check.js'
import { AskedBefore } from './from-exam.js'
import { openLesson, useCourse } from './state.js'
import { lengthText, useCourseText } from './text.js'
import type { CourseCopy } from './text.js'
import { Pips, pointState, Track } from './track.js'
import type { PointState, StopState } from './track.js'

/** 上到哪了。只说事实。 */
export function lessonState(copy: CourseCopy, { quiz, taught, at }: LessonView): string {
  if (quiz && quiz.done) return copy.quizResult(quiz.correct, quiz.items.length)
  if (quiz && quiz.answered > 0) return copy.quizOpen(quiz.answered, quiz.items.length)
  if (taught) return copy.taught
  return at ? copy.at(at.part, at.title) : copy.notStarted
}

/** 这一节现在该做什么。`only` 时只给最要紧的那一个，带上课的名字，放在页面最上面。 */
export function Actions({ lesson, main, only }: { readonly lesson: LessonView; readonly main: boolean; readonly only?: string }): ReactNode {
  const copy = useCourseText()
  const { busy } = useCourse()
  const { kind, started, taught, done, quiz } = lesson
  const button = (label: string, tab: 'board' | 'quiz', first: boolean): ReactNode => (
    <button type="button" className={first && main ? 'dt2-btn dt2-btn-accent' : 'dt2-btn'} data-dt2-open={`${lesson.id}:${tab}`} disabled={busy} onClick={() => { void openLesson(lesson, tab) }}>{only && first ? copy.goOn(label, only) : label}</button>
  )
  if (kind === 'test') return button(done ? copy.seeQuiz : started ? copy.go : copy.startTest, 'quiz', true)
  if (!started) return button(copy.start, 'board', true)
  if (midQuiz(lesson)) return <>{button(copy.goOnQuiz, 'quiz', true)}{only === undefined && button(taught ? copy.look : copy.backToBoard, 'board', false)}</>
  if (!taught) return button(copy.go, 'board', true)
  return <>{button(quiz?.done ? copy.seeQuiz : copy.goQuiz, 'quiz', true)}{only === undefined && button(copy.look, 'board', false)}</>
}

const MARKS: Record<PointState, IconName | null> = { none: null, heard: 'sound', right: 'check', missed: 'refresh' }
/** 讲过的才能跳回去。备好了还没听到的，从「接着上」进去。 */
function Points({ lesson, draft }: { readonly lesson: LessonView; readonly draft: boolean }): ReactNode {
  const copy = useCourseText()
  const { busy } = useCourse()
  const row = (point: string, mark: PointView): ReactNode => {
    const state = pointState(mark)
    const icon = MARKS[state]
    return (
      <li key={point} data-point={state}>
        <span className="dt2-point-dot" aria-hidden="true">{icon && <Icon name={icon} size={13} />}</span>
        <span><Line text={point} /></span>
        {!draft && lesson.kind === 'lesson' && <small>{mark.asked > 0 ? copy.pointScore(mark.right, mark.asked) : copy.pointStates[state]}</small>}
        {mark.part !== undefined && state !== 'none' && <button type="button" className="dt2-btn-link" data-dt2-part={mark.part} disabled={busy} onClick={() => { void openLesson(lesson, 'board', mark.part) }}>{copy.toPart}</button>}
      </li>
    )
  }
  if (lesson.points.length === 0) return lesson.kind === 'test' ? <p className="dt2-muted">{copy.testPoints}</p> : null
  return <ul className="dt2-points">{lesson.points.map((point, i) => row(point, lesson.marks[i]!))}</ul>
}

/** 照着学习者自己的哪本书、第几页讲。 */
function FromBook({ lesson: { pages }, books }: { readonly lesson: LessonView; readonly books: readonly CourseBook[] }): ReactNode {
  const copy = useBookText()
  const locale = useLocale()
  const book = pages && books.find(({ id }) => id === pages.book)
  if (!pages || !book) return null
  return <p className="dt2-lesson-book" data-dt2-pages={`${pages.from}-${pages.to}`}><Icon name="book" size={16} />{copy.fromBook}{locale === 'zh' ? `《${shortName(book.name)}》` : ` ${shortName(book.name)}, `}{pageName(book, pages.from, pages.to, locale)}</p>
}

export interface UnitsProps {
  readonly exam?: CourseExam | undefined
  readonly books?: readonly CourseBook[] | undefined
  readonly lessons: readonly LessonView[]
  readonly next: string | null
  readonly draft: boolean
  readonly list: boolean
  readonly open: string | null
  readonly today: number | undefined
  readonly dayName: (day: number) => string
  readonly onOpen: (id: string) => void
}

export function Units({ exam, books = [], lessons, next, draft, list, open, today, dayName, onOpen }: UnitsProps): ReactNode {
  const copy = useCourseText()
  const { sessionId } = useCourse()
  const units = unitsOf(lessons)
  const stateOf = (lesson: LessonView): StopState => (lesson.done ? 'done' : lesson.id === next && !draft ? 'now' : 'todo')
  const lessonNo = (lesson: LessonView): number => lessons.indexOf(lesson) + 1
  const detail = (lesson: LessonView): ReactNode => (
    <article key={lesson.id} className="dt2-lesson" data-dt2-detail={lesson.id} data-state={stateOf(lesson)}>
      <header>
        <h3>{lesson.kind === 'test' ? <em>{copy.test}</em> : <span>{copy.fromLesson(lessonNo(lesson))}</span>}<Line text={lesson.title} /></h3>
        <p className="dt2-muted">{dayName(lesson.day)} · {lengthText(copy, lesson.minutes)}{!draft && <> · {lessonState(copy, lesson)}</>}</p>
      </header>
      <FromBook lesson={lesson} books={books} />
      <AskedBefore lesson={lesson} exam={exam} />
      {lesson.goal && <p className="dt2-lesson-goal"><Line text={lesson.goal} /></p>}
      <Points lesson={lesson} draft={draft} />
      <PausedAt lesson={lesson} />
      {!draft && <div className="dt2-row"><Actions lesson={lesson} main={false} />{lesson.kind === 'lesson' && lesson.taught && sessionId && <ShareButton lessonKey={lessonKey(sessionId, lesson.id)} title={lesson.title} />}</div>}
    </article>
  )
  const facts = ({ lessons: own }: Unit<LessonView>): string => {
    const done = own.filter((lesson) => lesson.done).length
    const points = own.reduce((sum, lesson) => sum + (lesson.kind === 'lesson' ? lesson.points.length : 0), 0)
    return [draft || done === 0 ? copy.unitSize(own.length, points) : copy.unitDone(done, own.length), lengthText(copy, own.reduce((sum, { minutes }) => sum + minutes, 0))].join(' · ')
  }
  return (
    <ol className="dt2-units" data-view={list ? 'list' : 'map'}>
      {units.map((unit, u) => {
        const chosen = unit.lessons.find(({ id }) => id === open)
        return (
          <li key={unit.from} className={`dt2-unit dt2-unit-${u % 4}`} data-done={unit.lessons.every(({ done }) => done) ? '' : undefined}>
            {units.length > 1 && (
              <header className="dt2-unit-head">
                <b aria-hidden="true">{u + 1}</b>
                <div><p>{copy.unit(u + 1)}</p><h2>{unit.name ?? unit.lessons[0]!.title}</h2></div>
                <small>{facts(unit)}</small>
              </header>
            )}
            {list ? <div className="dt2-unit-list">{unit.lessons.map(detail)}</div> : (
              <>
                <Track open={open} onOpen={onOpen} stops={unit.lessons.map((lesson) => ({ lesson, no: lessonNo(lesson), state: stateOf(lesson), today: !draft && !lesson.done && lesson.day === today }))} />
                {chosen && detail(chosen)}
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** 小点是什么意思。还没有任何进展时不用讲。 */
export function Legend({ lessons }: { readonly lessons: readonly LessonView[] }): ReactNode {
  const copy = useCourseText()
  if (!lessons.some(({ marks }) => marks.some((mark) => pointState(mark) !== 'none'))) return null
  const sample = (state: PointState): PointView => ({ heard: state !== 'none', asked: state === 'right' || state === 'missed' ? 1 : 0, right: state === 'right' ? 1 : 0, missed: state === 'missed' })
  return <p className="dt2-legend"><span>{copy.legend}</span>{(['none', 'heard', 'right', 'missed'] as const).map((state) => <span key={state}><Pips marks={[sample(state)]} />{copy.pointStates[state]}</span>)}</p>
}
