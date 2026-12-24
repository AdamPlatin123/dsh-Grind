/** 课程路线：一条路，一站一节课。草稿时等学习者点头，上课以后每一站都能回看；随时能改。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import { dayDate, localDay } from '../../model/course/types.js'
import type { CourseView, LessonView } from '../../model/course/types.js'
import { useLocale } from '../text.js'
import { AnswerRow } from '../ui/answer.js'
import { Cover } from '../ui/cover.js'
import { Icon } from '../ui/icons.js'
import { TutorFace } from '../ui/tutor.js'
import { RouteEditor } from './route-edit.js'
import { askPlan, confirmPlan, openLesson, useCourse } from './state.js'
import { lengthText, useCourseText } from './text.js'
import type { CourseCopy } from './text.js'
import { Line } from '../ui/words.js'

/** 上到哪了。只说事实。 */
export function lessonState(copy: CourseCopy, { quiz, taught, at }: LessonView): string {
  if (quiz && quiz.done) return copy.quizResult(quiz.correct, quiz.items.length)
  if (quiz && quiz.answered > 0) return copy.quizOpen(quiz.answered, quiz.items.length)
  if (taught) return copy.taught
  return at ? copy.at(at.part, at.title) : copy.notStarted
}

function Actions({ lesson, main }: { readonly lesson: LessonView; readonly main: boolean }): ReactNode {
  const copy = useCourseText()
  const { busy } = useCourse()
  const { kind, started, taught, done, quiz } = lesson
  const button = (label: string, tab: 'board' | 'quiz', first: boolean): ReactNode => (
    <button type="button" className={first && main ? 'dt2-btn dt2-btn-accent' : 'dt2-btn'} data-dt2-open={`${lesson.id}:${tab}`} disabled={busy} onClick={() => { void openLesson(lesson, tab) }}>{label}</button>
  )
  if (kind === 'test') return <div className="dt2-row">{button(done ? copy.seeQuiz : started ? copy.go : copy.startTest, 'quiz', true)}</div>
  if (!started) return <div className="dt2-row">{button(copy.start, 'board', true)}</div>
  if (!taught) return <div className="dt2-row">{button(copy.go, 'board', true)}</div>
  return <div className="dt2-row">{button(quiz?.done ? copy.seeQuiz : copy.goQuiz, 'quiz', true)}{button(copy.look, 'board', false)}</div>
}

function Stop({ lesson, no, state, open, draft, onToggle }: {
  readonly lesson: LessonView; readonly no: number; readonly state: 'done' | 'now' | 'todo'; readonly open: boolean; readonly draft: boolean; readonly onToggle: () => void
}): ReactNode {
  const copy = useCourseText()
  const test = lesson.kind === 'test'
  return (
    <li className="dt2-stop" data-dt2-lesson={lesson.id} data-state={state} data-open={open}>
      <span className="dt2-stop-dot" aria-hidden="true">{state === 'now' ? <TutorFace size={40} /> : state === 'done' ? <Icon name="check" size={18} /> : test ? <Icon name="quiz" size={18} /> : no}</span>
      <div className="dt2-stop-card">
        <button type="button" className="dt2-stop-head" aria-expanded={open} onClick={onToggle}>
          <span className="dt2-stop-title">{test && <em>{copy.test}</em>}<Line text={lesson.title} /></span>
          <span className="dt2-stop-meta">{lengthText(copy, lesson.minutes)}{!draft && lesson.started && <> · {lessonState(copy, lesson)}</>}</span>
          {(open || draft) && lesson.goal && <span className="dt2-stop-goal"><Line text={lesson.goal} /></span>}
        </button>
        {open && (
          <div className="dt2-stop-more">
            <ul className="dt2-points">{(lesson.points.length ? lesson.points : test ? [copy.testPoints] : []).map((point) => <li key={point}><Line text={point} /></li>)}</ul>
            {!draft && <Actions lesson={lesson} main={state === 'now'} />}
          </div>
        )}
      </div>
    </li>
  )
}

/** 答错的题收在一起，考前翻一遍正好。 */
function Missed({ lessons }: { readonly lessons: readonly LessonView[] }): ReactNode {
  const copy = useCourseText()
  const missed = lessons.flatMap((lesson, at) => (lesson.quiz?.items ?? []).flatMap((item, i) =>
    (item.right === undefined || item.chosen === item.right ? [] : [{ lesson, no: at + 1, item, key: `${lesson.id}:${i}` }])))
  if (missed.length === 0) return null
  return (
    <details className="dt2-missed" data-dt2-missed={missed.length}>
      <summary><Icon name="refresh" size={16} />{copy.wrongTitle(missed.length)}</summary>
      <p className="dt2-muted">{copy.wrongHint}</p>
      <ul>
        {missed.map(({ lesson, no, item, key }) => (
          <li key={key}>
            <p className="dt2-missed-q"><Line text={item.question} /></p>
            <p><b><Line text={item.options[item.right ?? 0] ?? ''} /></b></p>
            <p className="dt2-muted"><Line text={item.why ?? ''} /></p>
            <button type="button" className="dt2-btn-link" onClick={() => { void openLesson(lesson, 'quiz') }}>{copy.fromLesson(no)} · {lesson.title}</button>
          </li>
        ))}
      </ul>
    </details>
  )
}

/** 第几天是几号。没点头之前先按今天算第一天。 */
function useDayName(startOn: string | undefined): (day: number) => string {
  const copy = useCourseText()
  const locale = useLocale()
  const today = localDay()
  return (day) => {
    const date = dayDate(startOn ?? today, day)
    const name = date === today ? copy.today : date === dayDate(today, 2) ? copy.tomorrow
      : new Date(`${date}T00:00`).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en', { month: 'long', day: 'numeric' })
    return `${copy.day(day)} · ${name}`
  }
}

export function Route({ view, onHome }: { readonly view: CourseView; readonly onHome: () => void }): ReactNode {
  const copy = useCourseText()
  const { reply, busy, error } = useCourse()
  const { course, lessons, phase, next } = view
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const dayName = useDayName(course.startOn)
  const plan = course.plan!
  const draft = phase === 'draft'
  const changing = reply?.tutorRunning === true
  const shown = open ?? (draft ? null : next)
  const tested = lessons.flatMap(({ quiz }) => (quiz?.done ? [quiz] : []))
  const days = [...new Set(lessons.map(({ day }) => day))]
  if (editing) return <RouteEditor plan={plan} lessons={lessons} dayName={dayName} onClose={() => setEditing(false)} />
  return (
    <div className="dt2-route" data-dt2-course={phase}>
      <header className="dt2-route-head">
        <Cover title={course.topic} draw />
        <div>
          <p className="dt2-route-kind">{copy.routeName[course.kind]}</p>
          <h1>{phase === 'finished' ? copy.finishedTitle : draft ? copy.draftTitle : course.topic}</h1>
          <p className="dt2-muted">{phase === 'finished'
            ? copy.finishedFacts(lessons.length, tested.reduce((sum, { correct }) => sum + correct, 0), tested.reduce((sum, { items }) => sum + items.length, 0))
            : copy.facts(lessons.length, lengthText(copy, lessons.reduce((sum, { minutes }) => sum + minutes, 0)))}</p>
        </div>
      </header>
      <p className="dt2-route-note"><TutorFace size={34} mood={changing ? 'think' : 'calm'} /><span>{changing && !lessons.some(({ started }) => started) ? copy.changing : <Line text={plan.note} />}</span></p>
      <ol className="dt2-path">
        {days.map((day) => (
          <li key={day} className="dt2-day">
            <h2>{dayName(day)}</h2>
            <ol>
              {lessons.map((lesson, i) => lesson.day === day && (
                <Stop key={lesson.id} lesson={lesson} no={i + 1} draft={draft} state={lesson.done ? 'done' : lesson.id === next && !draft ? 'now' : 'todo'} open={shown === lesson.id} onToggle={() => setOpen(shown === lesson.id ? '' : lesson.id)} />
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <Missed lessons={lessons} />
      <footer className={draft ? 'dt2-route-foot dt2-route-foot-draft' : 'dt2-route-foot'}>
        {error && <p className="dt2-error" role="alert">{error === 'conflict' ? copy.conflict : copy.failed}</p>}
        {draft && <p className="dt2-muted">{copy.draftHint}</p>}
        <AnswerRow key={plan.rev} placeholder={copy.askChange} send={copy.askChangeSend} maxLength={500} disabled={busy || changing} onSend={async (text) => { await askPlan(text) }} />
        <div className="dt2-row">
          <button type="button" className="dt2-btn" data-dt2-action="edit-plan" disabled={busy || changing} onClick={() => setEditing(true)}><Icon name="edit" size={16} />{copy.edit}</button>
          {draft && <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-action="confirm-plan" disabled={busy || changing} onClick={() => { void confirmPlan(plan.rev) }}>{changing ? copy.changing : copy.confirm}</button>}
          {phase === 'finished' && <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" onClick={onHome}>{copy.another}</button>}
        </div>
      </footer>
    </div>
  )
}
