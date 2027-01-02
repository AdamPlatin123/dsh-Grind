/**
 * 备考时手上没有考纲、没有往年卷：点开写清是哪门考试，看过价钱再搜，勾了的才放进来。
 *
 * - 只在「复习备考」里出现。打开、改字都不搜，也不花钱。
 * - 放进来就和自己放的一样，一份一张卡：读得怎么样、为什么没读成，都写在那张卡上。
 * - 教材不搜，列几本核对过出处的，让他自己去下。
 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import { ApiError, request } from '../request.js'
import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import { addWeb, slotsLeft, useTray } from './tray.js'
import { useWebText } from './web-text.js'
import { hostOf, Item } from './web.js'

const WANTS = ['syllabus', 'exam'] as const
type Want = (typeof WANTS)[number]
interface Hit { readonly id: string; readonly as: Want; readonly title: string; readonly url: string; readonly about: string; readonly date?: string | undefined; readonly file: boolean }
interface Gathered { readonly hits: readonly Hit[]; readonly missed: readonly Want[]; readonly picked: boolean }
interface Offer { readonly direct: boolean; readonly queries: readonly string[]; readonly books: readonly { readonly title: string; readonly author: string; readonly url: string; readonly access: string }[] }

const WAIT = 260
/** 搜两次，再等模型挑一遍。 */
const PATIENCE = 100_000

/** `shown`：换成别的学法时先藏起来，搜到的还留着。`onTake`：放进来了，把写的那句也告诉主页。 */
export function MaterialFinder({ shown, topic, onTake }: { readonly shown: boolean; readonly topic: string; readonly onTake?: (words: string) => void }): ReactNode {
  const web = useWebText()
  const copy = web.find
  const locale = useLocale()
  const tray = useTray()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState<string | undefined>(undefined)
  const [offered, setOffered] = useState<{ readonly key: string; readonly offer: Offer }>()
  const [found, setFound] = useState<{ readonly key: string; readonly all: Gathered }>()
  const [ticked, setTicked] = useState<readonly string[]>([])
  const [state, setState] = useState<'idle' | 'busy' | string>('idle')
  const text = typed ?? topic.slice(0, 60)
  const key = `${locale} ${text.trim()}`
  const on = shown && open
  useEffect(() => {
    if (!on) return undefined
    let live = true
    const timer = setTimeout(() => {
      request<Offer>(`/materials?locale=${locale}&words=${encodeURIComponent(text.trim())}`, undefined, 'web').then((offer) => { if (live) setOffered({ key, offer }) }, () => { if (live) setOffered(undefined) })
    }, WAIT)
    return () => { live = false; clearTimeout(timer) }
  }, [on, key])
  if (!shown) return null
  // 字一改，上一句的价钱和结果马上不算数
  const offer = offered?.key === key ? offered.offer : undefined
  const all = found?.key === key ? found.all : undefined
  const there = (url: string): boolean => tray.papers.some((paper) => paper.trouble === undefined && paper.link === url)
  const chosen = all?.hits.filter(({ id, url }) => ticked.includes(id) && !there(url)) ?? []
  const full = chosen.length >= slotsLeft(tray)
  const search = async (): Promise<void> => {
    if (!offer?.direct || offer.queries.length === 0 || state === 'busy') return
    setState('busy')
    try {
      const got = await request<Gathered>('/materials', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ words: text.trim(), locale }), patience: PATIENCE }, 'web')
      setFound({ key, all: got })
      setState('idle')
    } catch (error) { setState((error instanceof ApiError && error.code) || 'ds-failed') }
  }
  const add = (): void => {
    for (const { title, url, id, as } of chosen) addWeb(title, url, { hit: id, as })
    setTicked([])
    setOpen(false)
    onTake?.(text.trim())
  }
  const row = (hit: Hit): ReactNode => {
    const { id, as, title, url, about, date, file } = hit
    const facts = [hostOf(url), date, file && 'PDF'].filter(Boolean).join(' · ')
    if (as === 'exam' && !file) return <Item key={id} title={title} facts={facts} about={copy.page} url={url} />
    const had = there(url)
    const on = had || chosen.includes(hit)
    return (
      <li key={id} className="dt2-web-item">
        <label className="dt2-toc-row" data-ticked={on ? 'all' : 'none'} data-disabled={had || (!on && full) ? '' : undefined}>
          <input type="checkbox" checked={on} disabled={had || (!on && full)} aria-label={title} data-dt2-find={id} onChange={() => setTicked(on ? ticked.filter((one) => one !== id) : [...ticked, id])} />
          <i className="dt2-toc-box" aria-hidden="true">{on && <Icon name="check" size={13} />}</i>
          <div><b>{title}</b><small>{facts}</small>{about && <p>{about}</p>}</div>
        </label>
        <span>{had && <small>{web.taken}</small>}<a href={url} target="_blank" rel="noopener noreferrer">{web.look} ↗</a></span>
      </li>
    )
  }
  return (
    <div className="dt2-web" data-open={open || undefined}>
      <div className="dt2-papers-put"><button type="button" className="dt2-btn dt2-btn-quiet" aria-expanded={open} data-dt2-action="find-open" onClick={() => setOpen(!open)}><Icon name="search" size={18} />{copy.open}</button></div>
      {open && (
        <div className="dt2-web-panel" data-dt2-find-panel="">
          <small>{copy.lead}</small>
          <div className="dt2-web-ask">
            <input className="dt2-input" type="text" inputMode="search" maxLength={120} aria-label={copy.ask} placeholder={copy.ask} value={text} data-dt2-input="find"
              onChange={(event) => { setTyped(event.target.value); if (state !== 'busy') setState('idle') }}
              // 这一块在主页的表单里，回车不能把课开了；也不替他花钱，要点了才搜
              onKeyDown={(event) => { if (event.key !== 'Enter' || event.nativeEvent.isComposing) return; event.preventDefault(); event.stopPropagation() }} />
          </div>
          {offer && offer.queries.length > 0 && (offer.direct ? (
            <div className="dt2-web-paid">
              <button type="button" className="dt2-btn" data-dt2-action="find-search" disabled={state === 'busy' || all?.missed.length === 0} onClick={() => void search()}><Icon name="search" size={16} />{state === 'busy' ? copy.searching : copy.search}</button>
              <p data-dt2-cost=""><b>{copy.cost}</b> {copy.sends} {offer.queries.map((query, i) => <span key={query}>{i > 0 && ' / '}<bdi>{query}</bdi></span>)}</p>
            </div>
          ) : <small>{web.offline}</small>)}
          {state !== 'idle' && state !== 'busy' && <p className="dt2-error" role="alert">{state === 'ds-refused' ? web.refused : web.trouble[state] ?? web.trouble['ds-failed']}</p>}
          {all && !all.picked && <small role="status">{copy.unpicked}</small>}
          {all && WANTS.map((as) => {
            const hits = all.hits.filter((hit) => hit.as === as)
            return (
              <section key={as} aria-live="polite" data-dt2-found={as}>
                <h4>{copy.kinds[as]}</h4>
                {hits.length > 0 ? <ul>{hits.map(row)}</ul> : <small>{all.missed.includes(as) ? copy.missed[as] : copy.none[as]}</small>}
              </section>
            )
          })}
          {all && all.hits.some(({ as, file }) => as === 'syllabus' || file) && <div className="dt2-folder-actions"><button type="button" className="dt2-btn dt2-btn-tint" data-dt2-action="find-add" disabled={chosen.length === 0} onClick={add}>{copy.add(chosen.length)}</button>{full && <small>{copy.full}</small>}</div>}
          {offer && offer.books.length > 0 && (
            <section>
              <h4>{copy.books}<small>{copy.checked}</small></h4>
              <ul>{offer.books.map(({ title, author, url, access }) => <Item key={url} title={title} facts={[author, copy.access[access]].filter(Boolean).join(' · ')} url={url} />)}</ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
