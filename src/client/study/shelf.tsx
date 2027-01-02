/**
 * 以前学过的：同一门学科收成一条，左边一张封面，右边几行主题，名字、进度、时间上下对齐。
 * 所有主题都在这里，正在学的也在，免得点过一次就换了地方。能按学没学完筛、能搜；每个主题能置顶、改名、收起来。收起来只是不摆在外面，什么都不会删；真要删的先进「最近删除」。
 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useRef, useState } from 'react'

import { isDone } from '../../model/done.js'
import { SUBJECTS } from '../../model/subjects.js'
import type { Subject } from '../../model/subjects.js'
import type { StudyTopic } from '../../model/study.js'
import { useLocale } from '../text.js'
import { Cover, subjectOf } from '../ui/cover.js'
import { Icon } from '../ui/icons.js'
import { loadRecall } from './recall-state.js'
import { GoneRow, RemoveAsk, useDismiss } from './remove.js'
import { arrangeTopic, openTopic } from './state.js'
import { progressText, useStudyText, whenText } from './text.js'
import { Line } from '../ui/words.js'

const MODE_ICONS = { teach: 'board', review: 'quiz', course: 'route' } as const
/** 一张卡先摆这么多行。 */
const ROWS = 4
/** 主题多到这个数，才值得摆一个搜索框。 */
const SEARCH_FROM = 7
type Shown = 'all' | 'open' | 'done' | 'away' | 'gone'

/** 收起来的不再问，改了名的回顾里也跟着改：整理完，回顾要重读一次。 */
const arrange: typeof arrangeTopic = async (sessionId, change) => { await arrangeTopic(sessionId, change); await loadRecall() }

/** 认学科和配封面时，改过名的也看原来的名字。 */
export const nameOf = ({ title, original }: StudyTopic): string => (original === undefined ? title : `${title} ${original}`)
/** 手动选过分类就用选的，不然按标题认。 */
export const topicSubject = (topic: StudyTopic): Subject => topic.subject ?? subjectOf(nameOf(topic))

interface Group { readonly key: Subject | 'pinned'; readonly topics: readonly StudyTopic[] }
/** 置顶的单独一张卡放最前，其余按学科收，最近学过的学科在前。 */
export function groupsOf(topics: readonly StudyTopic[]): Group[] {
  const groups = new Map<Group['key'], StudyTopic[]>()
  for (const topic of [...topics.filter(({ pinned }) => pinned), ...topics.filter(({ pinned }) => !pinned)]) {
    const key = topic.pinned && !topic.deletedAt ? 'pinned' : topicSubject(topic)
    groups.set(key, [...(groups.get(key) ?? []), topic])
  }
  return [...groups].map(([key, list]) => ({ key, topics: list }))
}

/** 一行课程的「…」整理菜单。书架和主页顶部的「接着上次」共用。 */
export function Menu({ topic, onRename }: { readonly topic: StudyTopic; readonly onRename: () => void }): ReactNode {
  const copy = useStudyText()
  const [open, setOpen] = useState<'menu' | 'category' | 'remove' | false>(false)
  const [up, setUp] = useState(false)
  const dismiss = (): void => setOpen(false)
  const root = useDismiss(open !== false, dismiss, cancel)
  function cancel(): void {
    if (root.current?.contains(document.activeElement)) root.current.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus()
    dismiss()
  }
  const toggle = (): void => {
    if (open) return dismiss()
    const rect = root.current?.getBoundingClientRect()
    setUp(rect !== undefined && window.innerHeight - rect.bottom < 280 && rect.top > 280)
    setOpen('menu')
  }
  const item = (icon: 'pin' | 'edit' | 'folder' | 'box', label: string, act: () => void): ReactNode => (
    <button type="button" role="menuitem" className="dt2-btn dt2-btn-quiet" data-dt2-do={icon} onClick={() => { if (icon !== 'folder') dismiss(); act() }}><Icon name={icon} size={16} />{label}</button>
  )
  const autoSubject = subjectOf(nameOf(topic))
  const pickSubject = (subject: Subject | null): void => {
    dismiss()
    void arrangeTopic(topic.sessionId, { subject })
  }
  return (
    <div ref={root} className="dt2-row-menu" data-open={open !== false} data-up={up ? '' : undefined}>
      <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-haspopup="menu" aria-expanded={open !== false} aria-label={copy.arrange(topic.title)} title={copy.arrangeHint} onClick={toggle}><Icon name="more" size={18} /></button>
      {open === 'remove' && <div className="dt2-menu"><RemoveAsk topic={topic} onClose={cancel} /></div>}
      {open === 'category' && (
        <div className="dt2-menu dt2-menu-cats" role="menu" aria-label={copy.category}>
          <button type="button" className="dt2-btn dt2-btn-quiet dt2-menu-back" onClick={() => setOpen('menu')}><Icon name="back" size={14} />{copy.category}</button>
          <button type="button" role="menuitemradio" aria-checked={topic.subject === undefined} className="dt2-btn dt2-btn-quiet" data-dt2-subject-pick="auto" onClick={() => pickSubject(null)}>
            <span className="dt2-menu-check">{topic.subject === undefined && <Icon name="check" size={14} />}</span>
            <span>{copy.categoryAuto} · {copy.subjects[autoSubject]}</span>
          </button>
          {SUBJECTS.map((subject) => (
            <button key={subject} type="button" role="menuitemradio" aria-checked={topic.subject === subject} className="dt2-btn dt2-btn-quiet" data-dt2-subject-pick={subject} onClick={() => pickSubject(subject)}>
              <span className="dt2-menu-check">{topic.subject === subject && <Icon name="check" size={14} />}</span>
              <span>{copy.subjects[subject]}</span>
            </button>
          ))}
        </div>
      )}
      {open === 'menu' && (
        <div className="dt2-menu" role="menu">
          {item('pin', topic.pinned ? copy.unpin : copy.pin, () => { void arrangeTopic(topic.sessionId, { pinned: !topic.pinned }) })}
          {item('edit', copy.rename, onRename)}
          {item('folder', copy.category, () => setOpen('category'))}
          {item('box', topic.away ? copy.putBack : copy.putAway, () => { void arrange(topic.sessionId, { away: !topic.away }) })}
          <button type="button" role="menuitem" className="dt2-btn dt2-btn-quiet" data-dt2-do="trash" onClick={() => setOpen('remove')}><Icon name="trash" size={16} />{copy.removing.yes}…</button>
        </div>
      )}
    </div>
  )
}

export function RenameInput({ topic, onClose }: { readonly topic: StudyTopic; readonly onClose: () => void }): ReactNode {
  const copy = useStudyText()
  const settled = useRef(false)
  const finish = (commit: boolean, title = ''): void => {
    if (settled.current) return
    settled.current = true
    onClose()
    // 清空就是用回原来的名字
    if (commit && title.trim() !== topic.title) void arrange(topic.sessionId, { title: title.trim() || null })
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter') { event.preventDefault(); finish(true, event.currentTarget.value) }
    if (event.key === 'Escape') { event.preventDefault(); finish(false) }
  }
  return <input className="dt2-input" autoFocus aria-label={copy.rename} maxLength={120} defaultValue={topic.title} placeholder={topic.original} onKeyDown={onKeyDown} onBlur={(event) => finish(true, event.currentTarget.value)} />
}

function Row({ topic }: { readonly topic: StudyTopic }): ReactNode {
  const copy = useStudyText()
  const locale = useLocale()
  const [naming, setNaming] = useState(false)
  const { course } = topic
  if (naming) return <li className="dt2-topic"><RenameInput topic={topic} onClose={() => setNaming(false)} /></li>
  return (
    <li className="dt2-topic" data-done={isDone(topic) ? '' : undefined}>
      <button type="button" className="dt2-topic-open" data-dt2-topic={topic.sessionId} onClick={() => openTopic(topic.sessionId)}>
        <Icon name={isDone(topic) ? 'check' : MODE_ICONS[topic.mode]} size={16} />
        <span className="dt2-topic-title"><Line text={topic.title} /></span>
        {course && course.phase === 'learning' && course.total <= 40 && <span className="dt2-topic-steps" aria-hidden="true">{Array.from({ length: course.total }, (_, i) => <i key={i} data-on={i < course.done ? '' : undefined} />)}</span>}
        <span className="dt2-topic-at">{progressText(copy, topic)}</span>
        <time dateTime={topic.lastAt}>{whenText(copy, locale, topic.lastAt)}</time>
      </button>
      <div className="dt2-topic-actions">
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon dt2-topic-edit" data-dt2-action="rename" aria-label={copy.rename} title={copy.rename} onClick={() => setNaming(true)}><Icon name="edit" size={16} /></button>
        <Menu topic={topic} onRename={() => setNaming(true)} />
      </div>
    </li>
  )
}

function Binder({ group: { key, topics }, expanded = false }: { readonly group: Group; readonly expanded?: boolean }): ReactNode {
  const copy = useStudyText()
  const [all, setAll] = useState(false)
  const rows = expanded || all || topics.length <= ROWS + 1 ? topics : topics.slice(0, ROWS)
  return (
    <article className="dt2-binder" data-dt2-subject={key}>
      <Cover title={nameOf(topics[0]!)} subject={key === 'pinned' ? undefined : key} />
      <header>
        <h3>{key === 'pinned' ? copy.pinned : copy.subjects[key]}</h3>
        {topics.length > 1 && <small>{copy.topicCount(topics.length)}</small>}
      </header>
      <ul>{rows.map((topic) => (topic.deletedAt ? <GoneRow key={topic.sessionId} topic={topic} /> : <Row key={topic.sessionId} topic={topic} />))}</ul>
      {rows.length < topics.length && <button type="button" className="dt2-btn dt2-btn-quiet dt2-binder-all" onClick={() => setAll(true)}><Icon name="down" size={16} />{copy.showMore(topics.length - rows.length)}</button>}
    </article>
  )
}

export function Shelf({ topics }: { readonly topics: readonly StudyTopic[] }): ReactNode {
  const copy = useStudyText()
  const [chosen, setChosen] = useState<Shown>()
  const [chosenTab, setChosenTab] = useState<'all' | Group['key']>('all')
  const [query, setQuery] = useState('')
  const here = topics.filter(({ deletedAt }) => !deletedAt)
  const out = here.filter(({ away }) => !away)
  const lists: Record<Shown, readonly StudyTopic[]> = { all: out, open: out.filter((topic) => !isDone(topic)), done: out.filter(isDone), away: here.filter(({ away }) => away), gone: topics.filter(({ deletedAt }) => deletedAt) }
  const kinds = (['all', 'open', 'done', 'away', 'gone'] as const).filter((kind) => kind === 'all' || (lists[kind].length > 0 && (kind === 'gone' || kind === 'away' || lists[kind].length < here.length)))
  // 没有留在外面的课时，先显示收起来的，方便放回来。
  const fallback = out.length === 0 && lists.away.length > 0 ? 'away' : 'all'
  const shown = chosen && kinds.includes(chosen) ? chosen : fallback
  const words = query.trim().toLowerCase()
  const found = lists[shown].filter((topic) => nameOf(topic).toLowerCase().includes(words))
  const groups = groupsOf(found)
  const tabs: readonly { readonly key: 'all' | Group['key']; readonly label: string; readonly count: number }[] = [
    { key: 'all', label: copy.categoryAll, count: found.length },
    ...groups.map(({ key, topics: list }) => ({ key, label: key === 'pinned' ? copy.pinned : copy.subjects[key], count: list.length })),
  ]
  const tab = shown !== 'gone' && chosenTab !== 'all' && groups.some(({ key }) => key === chosenTab) ? chosenTab : 'all'
  const visible = tab === 'all' ? groups : groups.filter(({ key }) => key === tab)
  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const index = tabs.findIndex(({ key }) => key === tab)
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
    if (!next) return
    event.preventDefault()
    setChosenTab(next.key)
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-dt2-tab="${next.key}"]`)?.focus()
  }
  return (
    <section className="dt2-shelf" data-dt2-shelf={shown}>
      <header className="dt2-shelf-head">
        <h2 className="dt2-home-h">{copy.pastHeading}</h2>
        {kinds.length > 1 && (
          <div className="dt2-shelf-kinds" role="group" aria-label={copy.shelfFilter}>
            {kinds.map((kind) => <button key={kind} type="button" className="dt2-kind-chip" aria-pressed={shown === kind} data-dt2-kind={kind} onClick={() => setChosen(kind)}>{copy.shelfKinds[kind]}<small>{lists[kind].length}</small></button>)}
          </div>
        )}
        {(here.length >= SEARCH_FROM || query !== '') && <label className="dt2-search"><Icon name="search" size={16} /><input type="search" className="dt2-input" placeholder={copy.search} aria-label={copy.search} value={query} onChange={(event) => setQuery(event.target.value)} /></label>}
      </header>
      {shown !== 'gone' && groups.length > 1 && (
        <div className="dt2-shelf-tabs" role="tablist" aria-label={copy.categories} onKeyDown={onTabKeyDown}>
          {tabs.map(({ key, label, count }) => (
            <button key={key} type="button" role="tab" className="dt2-shelf-tab" aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} data-dt2-tab={key} onClick={() => setChosenTab(key)}>
              {label}<small>{count}</small>
            </button>
          ))}
        </div>
      )}
      {shown === 'gone' && <p className="dt2-muted dt2-shelf-note">{copy.removing.binNote}</p>}
      {found.length === 0
        ? <p className="dt2-muted">{words ? copy.notFound(query.trim()) : here.length === 0 ? copy.removing.empty : copy.allAway}</p>
        : <div className="dt2-binders">{visible.map((group) => <Binder key={group.key} group={group} expanded={tab !== 'all'} />)}</div>}
    </section>
  )
}
