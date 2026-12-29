/** 课存成文件发给别人；别人发来的课，点头之前问一句底子、把缺的书放进来。 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { asksBackground } from '../../model/course/level.js'
import { nameOfBook, shortName } from '../../model/book/types.js'
import type { CourseView } from '../../model/course/types.js'
import { ACCEPT_BOOKS, putBook } from '../book/tray.js'
import { safeName, saveAs } from '../lecture/share.js'
import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import { findBooks, packed, setLevel, useCourse } from './state.js'
import type { Unused } from './state.js'
import { sharedText } from './shared-text.js'
import { basicsOf } from './text.js'

/** 「发给别人」：先说清楚文件里有什么、没有什么，再存。 */
export function GiveCourse({ view }: { readonly view: CourseView }): ReactNode {
  const copy = sharedText(useLocale())
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | { readonly name: string }>('idle')
  const { course, lessons } = view
  const books = [...(course.books ?? []).map(nameOfBook), ...(course.fromOther?.lacks ?? []).map(({ name }) => name)].map((name) => shortName(name, 40))
  const save = async (): Promise<void> => {
    setState('busy')
    try {
      const file = await packed(course.sessionId)
      const name = copy.fileName(safeName(file.topic))
      saveAs(new Blob([JSON.stringify(file)], { type: 'application/json' }), name)
      setState({ name })
    } catch { setState('failed') }
  }
  return (
    <>
      <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="give-course" aria-expanded={open} title={copy.giveHint} onClick={() => { setOpen(!open); setState('idle') }}><Icon name="send" size={16} />{copy.give}</button>
      {open && (
        <section className="dt2-give" data-dt2-give="">
          <p>{copy.how}</p>
          <p className="dt2-muted">{copy.inside(lessons.length, books)}</p>
          <p className="dt2-muted">{copy.outside}</p>
          <div className="dt2-row">
            <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="save-course" disabled={state === 'busy'} onClick={() => { void save() }}>{state === 'busy' ? copy.saving : copy.save}</button>
            <button type="button" className="dt2-btn dt2-btn-quiet" onClick={() => setOpen(false)}>{copy.close}</button>
            {typeof state === 'object' && <small role="status">{copy.saved(state.name)}</small>}
            {state === 'failed' && <small className="dt2-error" role="alert">{copy.giveFailed}</small>}
          </div>
        </section>
      )}
    </>
  )
}

/** 你的底子：点头之前能改，只问这一句。 */
function Level({ view }: { readonly view: CourseView }): ReactNode {
  const copy = sharedText(useLocale())
  const { busy } = useCourse()
  const { kind, locale, basics } = view.course
  const asked = basicsOf(kind, locale).find(({ question }) => asksBackground(question))
  if (!asked) return null
  const said = basics?.find(({ question }) => question === asked.question)?.answer
  return (
    <section className="dt2-received" data-dt2-received="level">
      <p><b>{copy.level}</b></p>
      <div className="dt2-more-ways">
        {asked.options.map((option) => <button key={option} type="button" className="dt2-chip" data-dt2-level={option} aria-pressed={said === option} disabled={busy} onClick={() => { void setLevel(asked.question, option) }}>{option}</button>)}
      </div>
      <p className="dt2-muted">{copy.levelHint}</p>
    </section>
  )
}

/** 还缺的书。进来时先在以前放过的里找一遍，找着了就不用学习者动手。 */
function Lacking({ view }: { readonly view: CourseView }): ReactNode {
  const copy = sharedText(useLocale())
  const { busy } = useCourse()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [unused, setUnused] = useState<readonly Unused[]>([])
  const input = useRef<HTMLInputElement | null>(null)
  const lacks = view.course.fromOther?.lacks ?? []
  const [sites, books] = [lacks.filter(({ url }) => url !== undefined), lacks.filter(({ url }) => url === undefined)]
  useEffect(() => { if (books.length > 0) void findBooks([]) }, [])
  const put = async (files: readonly File[]): Promise<void> => {
    if (files.length === 0) return
    setState('busy')
    setUnused([])
    try {
      const ids: string[] = []
      for (const file of files) ids.push((await putBook(file)).id)
      setUnused(await findBooks(ids))
      setState('idle')
    } catch { setState('failed') }
  }
  if (lacks.length === 0) return null
  return (
    <section className="dt2-received" data-dt2-received="books">
      {books.length > 0 && (
        <>
          <p><b>{copy.lacks(books.map(({ name }) => shortName(name, 40)))}</b></p>
          <p className="dt2-muted">{books.some(({ article }) => article) ? copy.paperHint : copy.lacksHint}</p>
          {unused.map(({ name, why }) => <p key={name} className="dt2-error" role="alert" data-dt2-unused={why}>{copy.unused[why](shortName(name, 40))}</p>)}
          {state === 'failed' && <p className="dt2-error" role="alert">{copy.putFailed}</p>}
          <input ref={input} type="file" hidden multiple accept={ACCEPT_BOOKS} data-dt2-file="received" onChange={(event) => { const files = [...event.target.files ?? []]; event.target.value = ''; void put(files) }} />
          <button type="button" className="dt2-btn" data-dt2-action="put-received" disabled={busy || state === 'busy'} onClick={() => input.current?.click()}><Icon name="book" size={16} />{state === 'busy' ? copy.putting : copy.put}</button>
        </>
      )}
      {sites.map(({ id, name, url }) => <p key={id} className="dt2-muted">{copy.site}<a href={url} target="_blank" rel="noopener noreferrer">{name}</a></p>)}
    </section>
  )
}

export function Received({ view }: { readonly view: CourseView }): ReactNode {
  if (!view.course.fromOther) return null
  return <>{view.phase === 'draft' && <Level view={view} />}<Lacking view={view} /></>
}
/** 读论文的课，论文还没放进来就先不能开始。 */
export const lacksPaper = ({ course }: CourseView): boolean => course.fromOther?.lacks.some(({ article }) => article) === true
