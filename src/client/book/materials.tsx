/** 主页资料区：没资料或少关键资料时，可联网找公开考纲、往年试卷和教材；先确认，再筛选，最后才入库。 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { Book } from '../../model/book/types.js'
import type { MaterialGap } from '../../model/book/materials.js'
import type { CourseKind } from '../../model/course/types.js'
import { ApiError, request } from '../request.js'
import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import { loadKept, takeKept } from './tray.js'
import { useWebText } from './web-text.js'

export type MaterialCategory = MaterialGap
interface Suggestion {
  readonly url: string; readonly title: string; readonly host: string; readonly date?: string | undefined
  readonly category: MaterialCategory; readonly format: 'web' | 'pdf'; readonly authority: 'high' | 'medium' | 'low'; readonly reason: string
}
interface SearchReply { readonly ok: true; readonly queries: readonly { readonly category: MaterialCategory; readonly query: string }[]; readonly suggestions: readonly Suggestion[] }
interface AddReply { readonly ok: true; readonly added: readonly { readonly book: Book; readonly url: string; readonly category: MaterialCategory }[]; readonly failed: readonly { readonly url: string; readonly title: string; readonly message: string }[] }
const ALL: readonly MaterialCategory[] = ['syllabus', 'exam', 'book']
const messageOf = (error: unknown): string => (error instanceof ApiError || error instanceof Error ? error.message : String(error))

export function MaterialFinder({ topic, kind, gaps }: { readonly topic: string; readonly kind: CourseKind; readonly gaps: readonly MaterialCategory[] }): ReactNode {
  const copy = useWebText()
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const [categories, setCategories] = useState<readonly MaterialCategory[]>(() => (gaps.length > 0 ? gaps : ALL))
  const [state, setState] = useState<'idle' | 'searching' | 'adding'>('idle')
  const [queries, setQueries] = useState<readonly { readonly category: MaterialCategory; readonly query: string }[]>([])
  const [suggestions, setSuggestions] = useState<readonly Suggestion[]>([])
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set())
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!open) setCategories(gaps.length > 0 ? gaps : ALL)
  }, [open, gaps.join(',')])

  const names = (list: readonly MaterialCategory[]): string => list.map((category) => copy.materialsCategory[category]).join(locale === 'zh' ? '、' : ', ')
  const allowed = (one: Suggestion, current: ReadonlySet<string>): boolean => {
    if (current.size >= 6) return false
    return suggestions.filter((candidate) => candidate.category === one.category && (current.has(candidate.url) || candidate.url === one.url)).length <= 3
  }
  const toggle = (one: Suggestion): void => setSelected((current) => {
    const next = new Set(current)
    if (next.has(one.url)) next.delete(one.url)
    else if (allowed(one, next)) next.add(one.url)
    return next
  })
  const search = async (): Promise<void> => {
    if (topic.trim() === '' || categories.length === 0 || state !== 'idle') return
    setState('searching'); setError(null); setNotice(null); setSuggestions([]); setSelected(new Set()); setQueries([])
    try {
      const reply = await request<SearchReply>('/materials/search', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ words: topic.trim(), locale, kind, categories }), patience: 180_000,
      }, 'web')
      setQueries(reply.queries)
      setSuggestions(reply.suggestions)
      if (reply.suggestions.length === 0) setNotice(copy.materialsNone)
      setState('idle')
    } catch (caught) {
      setError(messageOf(caught)); setState('idle')
    }
  }
  const add = async (): Promise<void> => {
    if (selected.size === 0 || state !== 'idle') return
    const items = suggestions.filter((one) => selected.has(one.url)).map(({ url, title, category, format }) => ({ url, title, category, format }))
    setState('adding'); setError(null); setNotice(null)
    try {
      const reply = await request<AddReply>('/materials/add', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items }), patience: 360_000,
      }, 'web')
      for (const one of reply.added) takeKept(one.book)
      if (reply.added.length > 0) {
        void loadKept()
        setNotice(copy.materialsAdded(reply.added.length))
        setSuggestions([]); setSelected(new Set())
      }
      if (reply.failed.length > 0) setError(copy.materialsFailed(reply.failed.map((one) => `${one.title}：${one.message}`).join(locale === 'zh' ? '；' : '; ')))
      if (reply.failed.length === 0) { setOpen(false); setQueries([]) }
      setState('idle')
    } catch (caught) {
      setError(messageOf(caught)); setState('idle')
    }
  }
  const ordered = ALL.filter((category) => suggestions.some((one) => one.category === category))
  return (
    <div className="dt2-web" data-dt2-materials="">
      {gaps.length > 0 && !open && <p className="dt2-papers-note" role="status">{copy.materialsGap(names(gaps))}</p>}
      <div className="dt2-papers-put">
        {notice && !open && <span className="dt2-muted" role="status">{notice}</span>}
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="find-materials" aria-expanded={open} onClick={() => { setError(null); setOpen(!open) }}>
          <Icon name="globe" size={18} />{copy.materialsOpen}
        </button>
      </div>
      {open && (
        <div className="dt2-web-panel" data-dt2-web-materials-panel="">
          <p>{copy.materialsConsent(categories.length, names(categories))}</p>
          <p className="dt2-muted">{copy.materialsCheck}</p>
          <div className="dt2-row">
            {ALL.map((category) => (
              <label key={category} className="dt2-row" style={{ gap: 4 }}>
                <input type="checkbox" checked={categories.includes(category)} disabled={state !== 'idle'} onChange={(event) => setCategories((current) => event.target.checked ? [...current, category] : current.filter((one) => one !== category))} />
                {copy.materialsCategory[category]}
              </label>
            ))}
          </div>
          {topic.trim() === '' && <p className="dt2-muted" role="note">{copy.materialsNoTopic}</p>}
          {error && <p className="dt2-error" role="alert">{error}</p>}
          <div className="dt2-row">
            <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="search-materials" disabled={state !== 'idle' || topic.trim() === '' || categories.length === 0} onClick={() => { void search() }}>
              {state === 'searching' ? copy.materialsSearching : copy.materialsSearch}
            </button>
            <button type="button" className="dt2-btn dt2-btn-quiet" disabled={state !== 'idle'} onClick={() => setOpen(false)}>{copy.materialsClose}</button>
          </div>
          {queries.length > 0 && <p className="dt2-muted">{copy.materialsQueries}{queries.map(({ query }) => query).join(locale === 'zh' ? '；' : '; ')}</p>}
          {suggestions.length > 0 && (
            <section>
              <h4>{copy.materialsSelect}</h4>
              {ordered.map((category) => (
                <div key={category}>
                  <p><b>{copy.materialsCategory[category]}</b></p>
                  <ul>
                    {suggestions.filter((one) => one.category === category).map((one) => (
                      <li key={one.url} className="dt2-web-item" data-material-url={one.url}>
                        <div>
                          <label style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                            <input type="checkbox" checked={selected.has(one.url)} disabled={state !== 'idle'} onChange={() => toggle(one)} />
                            <b><a href={one.url} target="_blank" rel="noopener noreferrer">{one.title}</a></b>
                          </label>
                          <small>{one.host}{one.date ? ` · ${one.date}` : ''} · {copy.materialsFormat[one.format]} · {copy.materialsCategory[one.category]} · {copy.materialsAuthority[one.authority]}</small>
                          <p>{copy.materialsReason}：{one.reason}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="dt2-row">
                <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="add-materials" disabled={state !== 'idle' || selected.size === 0} onClick={() => { void add() }}>
                  {state === 'adding' ? copy.materialsAdding : copy.materialsAdd(selected.size)}
                </button>
              </div>
            </section>
          )}
          {notice && open && <p className="dt2-muted" role="status">{notice}</p>}
        </div>
      )}
    </div>
  )
}
