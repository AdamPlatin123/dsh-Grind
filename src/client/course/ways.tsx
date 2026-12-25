/** 换讲法、换学法：课程页和白板的设置里都是它。点一下就换，不打断正在讲的。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import { waysOf } from '../../model/course/types.js'
import type { Course } from '../../model/course/types.js'
import { useLocale } from '../text.js'
import { AnswerRow } from '../ui/answer.js'
import { Icon } from '../ui/icons.js'
import { chooseWay, useCourse } from './state.js'
import { useCourseText } from './text.js'
import { AXES, isKnown, wayHint, WAYS, waysCopy } from './ways-text.js'
import type { Axis } from './ways-text.js'

function AxisRow({ axis, now }: { readonly axis: Axis; readonly now: string | undefined }): ReactNode {
  const locale = useLocale()
  const copy = waysCopy(locale)
  const { label, names, ownPlaceholder } = copy[axis]
  const { busy } = useCourse()
  const [writing, setWriting] = useState(false)
  const own = now !== undefined && !isKnown(axis, now)
  const pick = (next: string | null): void => { setWriting(false); if (next !== (now ?? null)) void chooseWay(axis, next) }
  const chip = (id: string, name: string, on: boolean, onClick: () => void): ReactNode => (
    <button key={id} type="button" className="dt2-way" aria-pressed={on} disabled={busy} data-dt2-way={id} onClick={onClick}>{on && <Icon name="check" size={14} />}{name}</button>
  )
  return (
    <div className="dt2-ways-axis" role="group" aria-label={label} data-dt2-ways={axis} data-now={own ? 'own' : now ?? 'leave'}>
      <b>{label}</b>
      <div>
        <div className="dt2-ways-row">
          {WAYS[axis].map((id) => chip(id, (names as Record<string, string>)[id] ?? id, !writing && now === id, () => pick(id)))}
          {chip('leave', copy.leave, !writing && now === undefined, () => pick(null))}
          {chip('own', copy.own, writing || own, () => setWriting(true))}
        </div>
        {writing
          ? <AnswerRow autoFocus placeholder={ownPlaceholder} send={copy.ownSend} maxLength={300} disabled={busy} onSend={(text) => pick(text)} />
          : <p className="dt2-muted">{wayHint(axis, now, locale)}</p>}
      </div>
    </div>
  )
}

export function Ways({ course }: { readonly course: Pick<Course, 'way' | 'learn'> }): ReactNode {
  const { failed } = useCourseText()
  const { error } = useCourse()
  const now = waysOf(course)
  return (
    <div className="dt2-ways">
      {AXES.map((axis) => <AxisRow key={axis} axis={axis} now={now[axis]} />)}
      <small className="dt2-muted">{waysCopy(useLocale()).later}</small>
      {error && <p className="dt2-error" role="alert">{failed}</p>}
    </div>
  )
}
