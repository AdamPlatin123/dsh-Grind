/** 小测：一次一题，答完马上看对错和原因；最后只报答对几题，答错的可以让导师再讲。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { CourseView, LessonView, QuizItem, QuizView } from '../../model/course/types.js'
import { Choice } from '../ui/answer.js'
import { Hero } from '../ui/hero.js'
import { Icon } from '../ui/icons.js'
import { TutorFace } from '../ui/tutor.js'
import { useChoiceKeys, Waiting } from './parts.js'
import { answerQuiz, askAbout, openLesson, requestQuiz, showRoute, showTab, useCourse } from './state.js'
import { useCourseText } from './text.js'
import { Line, Words } from '../ui/words.js'

function Item({ item, at, total, lessonId, no, onPick, onNext }: { readonly item: QuizItem; readonly at: number; readonly total: number; readonly lessonId: string; readonly no: number; readonly onPick: () => void; readonly onNext: () => void }): ReactNode {
  const copy = useCourseText()
  const { busy, error } = useCourse()
  const answered = item.right !== undefined
  const pick = (choice: number | null): void => { onPick(); void answerQuiz(lessonId, no, at, choice) }
  useChoiceKeys(item.options.length, !answered && !busy, pick)
  const right = answered && item.chosen === item.right
  return (
    <div className="dt2-quiz-card" data-dt2-quiz-item={at} data-answered={answered}>
      <div className="dt2-grill-top">
        <span className="dt2-grill-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} data-on={i <= at ? '' : undefined} />)}</span>
        <span>{copy.counter(at + 1, total)}</span>
      </div>
      <h2 className="dt2-grill-q"><Words text={item.question} /></h2>
      <div className="dt2-grill-options">
        {item.options.map((option, i) => (
          <Choice key={option} index={i} chosen={item.chosen === i} disabled={answered || busy} onPick={() => pick(i)} data-mark={!answered ? undefined : i === item.right ? 'right' : i === item.chosen ? 'wrong' : 'rest'}><Words text={option} /></Choice>
        ))}
      </div>
      {!answered && <div className="dt2-grill-foot"><button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="unsure" disabled={busy} onClick={() => pick(null)}>{copy.unsure}</button></div>}
      {answered && (
        <div className="dt2-verdict" data-right={right} role="status">
          <TutorFace size={34} mood={right ? 'talk' : 'calm'} />
          <div>
            <p className="dt2-verdict-title">{right ? copy.right : item.chosen === null ? copy.unsureLine : copy.wrong}</p>
            <Words text={item.why ?? ''} />
          </div>
          <button type="button" className="dt2-btn dt2-btn-accent" autoFocus data-dt2-action="next-question" onClick={onNext}>{at + 1 < total ? copy.nextQuestion : copy.seeResult}</button>
        </div>
      )}
      {error && <p className="dt2-error" role="alert">{copy.failed}</p>}
    </div>
  )
}

/** 答对几题画成一排格子，不算分数、不评级。 */
function Result({ view, lesson, quiz, onChat }: { readonly view: CourseView; readonly lesson: LessonView; readonly quiz: QuizView; readonly onChat: (() => void) | undefined }): ReactNode {
  const copy = useCourseText()
  const { busy, error } = useCourse()
  const next = view.lessons.find(({ id }) => id === view.next)
  const explain = async (item: QuizItem): Promise<void> => {
    const chose = item.chosen === null || item.chosen === undefined ? copy.unsure : item.options[item.chosen] ?? ''
    if (await askAbout(lesson, copy.explainAsk(item.question, chose, item.options[item.right ?? 0] ?? '')) === 'chat') onChat?.()
  }
  const items = [...quiz.items].sort((a, b) => Number(a.chosen === a.right) - Number(b.chosen === b.right))
  return (
    <div className="dt2-cq-result" data-dt2-quiz-result={`${quiz.correct}/${quiz.items.length}`}>
      <header>
        <TutorFace size={56} mood="talk" />
        <h2>{copy.resultTitle(quiz.correct, quiz.items.length)}</h2>
        <span className="dt2-cq-row" aria-hidden="true">{quiz.items.map((item, i) => <i key={i} data-right={item.chosen === item.right} />)}</span>
        <p className="dt2-muted">{quiz.correct === quiz.items.length ? copy.resultAll : copy.resultMore}</p>
        <div className="dt2-row">
          {next && next.id !== lesson.id
            ? <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-action="next-lesson" disabled={busy} onClick={() => { void openLesson(next) }}>{copy.nextLesson(next.title)}<Icon name="forward" /></button>
            : <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" onClick={showRoute}>{copy.toRoute}</button>}
          <button type="button" className="dt2-btn dt2-btn-lg" data-dt2-action="retake" disabled={busy} onClick={() => { void requestQuiz(lesson.id) }}>{copy.retake}</button>
        </div>
        {error && <p className="dt2-error" role="alert">{copy.failed}</p>}
      </header>
      <ul>
        {items.map((item) => {
          const right = item.chosen === item.right
          return (
            <li key={item.question} data-right={right}>
              <Icon name={right ? 'check' : 'close'} size={18} />
              <div>
                <p className="dt2-missed-q"><Words text={item.question} /></p>
                {!right && <p className="dt2-muted"><s>{item.chosen === null || item.chosen === undefined ? copy.unsure : <Line text={item.options[item.chosen] ?? ''} />}</s></p>}
                <p><b><Line text={item.options[item.right ?? 0] ?? ''} /></b></p>
                <p className="dt2-muted"><Line text={item.why ?? ''} /></p>
                {!right && <button type="button" className="dt2-btn-link" data-dt2-action="explain" disabled={busy} onClick={() => { void explain(item) }}><Icon name="hand" size={16} />{copy.explain}</button>}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function Quiz({ view, lesson, onChat }: { readonly view: CourseView; readonly lesson: LessonView; readonly onChat: (() => void) | undefined }): ReactNode {
  const copy = useCourseText()
  const { reply, busy, error } = useCourse()
  const { quiz, kind, taught } = lesson
  const running = reply?.tutorRunning === true
  const [asked, setAsked] = useState<number | null>(null)
  /** 停在哪一份的哪一题。刚答完的那题要停下来看原因，点了才往下走；新的一份从头来。 */
  const [seen, setSeen] = useState<{ readonly no: number; readonly at: number } | null>(null)
  const topic = lesson.title
  // 要了新的一份，还没出来
  const renewing = asked !== null && asked === (quiz?.no ?? 0)
  if (!quiz || (quiz.done && renewing)) {
    if (kind === 'test' || taught || renewing || (running && lesson.started && !lesson.at)) {
      if (kind === 'lesson' && !running && !renewing) {
        return <Hero topic={topic} say={copy.quizNone}><button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-action="ask-quiz" disabled={busy} onClick={() => { setAsked(quiz?.no ?? 0); void requestQuiz(lesson.id) }}>{copy.quizNow}</button></Hero>
      }
      return <Waiting topic={topic} say={copy.quizWriting} hint={kind === 'test' ? copy.testWritingHint : copy.quizWritingHint} onChat={onChat} />
    }
    return (
      <Hero topic={topic} title={copy.quizEarly} say={copy.quizEarlyHint} data-dt2-course="quiz-early">
        <div className="dt2-row">
          <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" onClick={() => showTab('board')}>{copy.backToBoard}</button>
          <button type="button" className="dt2-btn dt2-btn-lg" data-dt2-action="ask-quiz" disabled={busy} onClick={() => { setAsked(0); void requestQuiz(lesson.id) }}>{copy.quizNow}</button>
        </div>
        {error && <p className="dt2-error" role="alert">{copy.failed}</p>}
      </Hero>
    )
  }
  const total = quiz.items.length
  const at = seen?.no === quiz.no ? seen.at : quiz.answered
  const stay = (next: number): void => setSeen({ no: quiz.no, at: next })
  if (at >= total) return <Result view={view} lesson={lesson} quiz={quiz} onChat={onChat} />
  const item = quiz.items[at]!
  return (
    <div className="dt2-cq" data-dt2-course="quiz">
      <Item key={`${quiz.no}:${at}`} item={item} at={at} total={total} lessonId={lesson.id} no={quiz.no} onPick={() => stay(at)} onNext={() => stay(at + 1)} />
    </div>
  )
}
