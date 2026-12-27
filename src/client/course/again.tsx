/** 听过的课可以从头重讲：说一句想怎么听，以前那一遍留着，随时能回看。改进了讲法以后，以前的课也从这里换成新的讲法。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import { isAgain } from '../../model/course/types.js'
import type { CourseView, LessonView } from '../../model/course/types.js'
import { WANT_MAX } from '../../model/lecture/types.js'
import type { Locale } from '../../model/lecture/types.js'
import { ROUTE_RULES } from '../../model/rules.js'
import { useLocale } from '../text.js'
import { AnswerRow } from '../ui/answer.js'
import { Icon } from '../ui/icons.js'
import { askPlan, keepPlan, openLesson, teachAgain, useCourse } from './state.js'
import { useCourseText } from './text.js'

export const dayText = (day: string, locale: Locale): string => new Date(`${day}T00:00`).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en', { month: 'long', day: 'numeric' })

/** 听过一点就能从头重讲。 */
const canAgain = ({ kind, at, taught, again }: LessonView): boolean => kind === 'lesson' && (at !== undefined || taught || again !== undefined)

function Panel({ lesson, onClose }: { readonly lesson: LessonView; readonly onClose: () => void }): ReactNode {
  const copy = useCourseText().again
  const { busy, reply } = useCourse()
  const [missed, setMissed] = useState(false)
  const working = reply?.tutorRunning === true
  const off = busy || working
  const send = async (want?: string): Promise<void> => { setMissed(false); if (!(await teachAgain(lesson, want))) setMissed(true) }
  return (
    <div className="dt2-again" data-dt2-again-in={lesson.id}>
      <p><b>{copy.title}</b><button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.close} title={copy.close} onClick={onClose}><Icon name="close" size={14} /></button></p>
      <p className="dt2-muted">{lesson.dated && copy.dated}{copy.hint}</p>
      <div className="dt2-more-ways">
        <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-again-way="" disabled={off} onClick={() => { void send() }}>{lesson.dated ? copy.plainNew : copy.plain}</button>
        {copy.ways.map((way) => <button key={way} type="button" className="dt2-chip" data-dt2-again-way={way} disabled={off} onClick={() => { void send(way) }}>{way}</button>)}
      </div>
      <AnswerRow placeholder={copy.own} send={copy.send} maxLength={WANT_MAX} disabled={off} onSend={(text) => send(text)} />
      {working && <p className="dt2-muted" role="status">{copy.busy}</p>}
      {missed && !working && <p className="dt2-error" role="alert">{copy.none}</p>}
    </div>
  )
}

/** 一节课最下面：重讲，和以前那几遍。`row` 是这一节别的按钮。 */
export function Again({ lesson, children }: { readonly lesson: LessonView; readonly children: ReactNode }): ReactNode {
  const copy = useCourseText().again
  const locale = useLocale()
  const { busy } = useCourse()
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="dt2-row">
        {children}
        {canAgain(lesson) && <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-again={lesson.id} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="refresh" size={16} />{isAgain(lesson) ? copy.anew : copy.button}</button>}
      </div>
      {open && <Panel lesson={lesson} onClose={() => setOpen(false)} />}
      {lesson.past && (
        <p className="dt2-lesson-past dt2-muted">{copy.before}{lesson.past.map(({ no, on }) => (
          <button key={no} type="button" className="dt2-btn-link" data-dt2-past={no} disabled={busy} onClick={() => { void openLesson(lesson, 'board', null, no) }}>{copy.look(no, dayText(on, locale))}</button>
        ))}</p>
      )}
    </>
  )
}

/** 路线是照旧规则排的，还有没上的课：问一句，点头了才重排。 */
export const isOldRoute = ({ phase, course: { plan }, lessons }: CourseView): boolean =>
  phase === 'learning' && plan !== undefined && (plan.rules ?? 0) < ROUTE_RULES && lessons.some(({ started }) => !started)
export function OldRoute({ view }: { readonly view: CourseView }): ReactNode {
  const copy = useCourseText().oldRoute
  const { busy, reply } = useCourse()
  const off = busy || reply?.tutorRunning === true
  if (!isOldRoute(view)) return null
  return (
    <section className="dt2-old-route" data-dt2-old-route="">
      <p>{copy.say}</p>
      <div className="dt2-row">
        <button type="button" className="dt2-btn" data-dt2-action="renew-plan" disabled={off} onClick={() => { void askPlan(copy.ask) }}>{copy.go}</button>
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="keep-plan" disabled={busy} onClick={() => { void keepPlan() }}>{copy.keep}</button>
      </div>
    </section>
  )
}
