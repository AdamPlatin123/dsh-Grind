/** 换一种听法：课程页和白板的设置里都是它。点一下就换，不打断正在讲的。 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import { isTeachWay, TEACH_WAYS } from '../../model/lecture/types.js'
import { useLocale } from '../text.js'
import { AnswerRow } from '../ui/answer.js'
import { Icon } from '../ui/icons.js'
import { chooseWay, useCourse } from './state.js'
import { useCourseText } from './text.js'
import { waysCopy } from './ways-text.js'

export function Ways({ way }: { readonly way: string | undefined }): ReactNode {
  const copy = waysCopy(useLocale())
  const { failed } = useCourseText()
  const { busy, error } = useCourse()
  const [writing, setWriting] = useState(false)
  const own = way !== undefined && !isTeachWay(way)
  const pick = (next: string | null): void => { setWriting(false); if (next !== (way ?? null)) void chooseWay(next) }
  const chip = (id: string, name: string, on: boolean, onClick: () => void): ReactNode => (
    <button key={id} type="button" className="dt2-way" aria-pressed={on} disabled={busy} data-dt2-way={id} onClick={onClick}>{on && <Icon name="check" size={14} />}{name}</button>
  )
  return (
    <div className="dt2-ways" role="group" aria-label={copy.label} data-dt2-ways={own ? 'own' : way ?? 'leave'}>
      <div className="dt2-ways-row">
        {TEACH_WAYS.map((id) => chip(id, copy.names[id], !writing && way === id, () => pick(id)))}
        {chip('leave', copy.leave, !writing && way === undefined, () => pick(null))}
        {chip('own', copy.own, writing || own, () => setWriting(true))}
      </div>
      {writing
        ? <AnswerRow autoFocus placeholder={copy.ownPlaceholder} send={copy.ownSend} maxLength={300} disabled={busy} onSend={(text) => pick(text)} />
        : <p className="dt2-muted">{isTeachWay(way) ? copy.hints[way] : own ? `「${way}」` : copy.leaveHint}<small>{copy.later}</small></p>}
      {error && <p className="dt2-error" role="alert">{failed}</p>}
    </div>
  )
}
