/** 主页：接着上次学，或者说一个新主题；以前学过的摆在下面。每次只有一个蓝色按钮，指着最该做的那件事。 */
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { STYLES } from '../styles.js'
import { useLocale, useText } from '../text.js'
import { Cover, paletteOf } from '../ui/cover.js'
import { Icon, Orb } from '../ui/icons.js'
import { editDraft, homeShown, loadTopics, openTopic, startTopic, useStudy } from './state.js'
import type { Draft } from './state.js'
import { STUDY_STYLES } from './styles.js'
import { progressText, resumeText, useStudyText, whenText } from './text.js'

const MODES: readonly StudyMode[] = ['teach', 'review']
const MODE_ICONS = { teach: 'board', review: 'quiz' } as const
const SHOWN = 6

function TextField({ name, label, placeholder, max = 500 }: { readonly name: Exclude<keyof Draft, 'mode' | 'topic'>; readonly label: string; readonly placeholder: string; readonly max?: number }): ReactNode {
  const { draft, starting } = useStudy()
  return (
    <label className="dt2-home-field">
      {label}
      <input className="dt2-input" name={name} value={draft[name]} placeholder={placeholder} maxLength={max} disabled={starting} onChange={(event) => editDraft({ [name]: event.target.value })} />
    </label>
  )
}

/** 说一个主题就能开始。背景这些不填也行，收在「多说两句」里。 */
function Composer({ first }: { readonly first: boolean }): ReactNode {
  const copy = useStudyText()
  const tutor = useText()
  const { draft, starting, startError } = useStudy()
  const box = useRef<HTMLTextAreaElement | null>(null)
  const [more, setMore] = useState(() => Boolean(draft.background || draft.purpose || draft.targetLevel || draft.timeBudget))
  const ready = draft.topic.trim() !== ''
  const submit = (event: FormEvent): void => { event.preventDefault(); void startTopic() }
  const onKeyDown = (event: KeyboardEvent): void => {
    // 输入法选字时的回车不算提交
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    void startTopic()
  }
  const idea = (topic: string): void => { editDraft({ topic }); box.current?.focus() }
  return (
    <section className="dt2-home-new">
      {first ? (
        <div className="dt2-home-hello">
          <Orb size={52} />
          <h1 className="dt2-home-title">{copy.hello}</h1>
          <p className="dt2-home-sub">{copy.helloHint}</p>
        </div>
      ) : <h2 className="dt2-home-h">{copy.newHeading}</h2>}
      <form className="dt2-composer" data-dt2-form="new-topic" data-ready={ready} onSubmit={submit}>
        <textarea ref={box} className="dt2-composer-text" name="topic" rows={1} aria-label={copy.topic} value={draft.topic} placeholder={copy.topicPlaceholder} maxLength={300} disabled={starting} onChange={(event) => editDraft({ topic: event.target.value.replace(/\n/g, ' ') })} onKeyDown={onKeyDown} />
        {more && (
          <div className="dt2-composer-more">
            <TextField name="background" label={copy.background} placeholder={copy.backgroundPlaceholder} />
            {draft.mode === 'review' && <>
              <TextField name="purpose" label={tutor.purposeLabel} placeholder={tutor.purposePlaceholder} />
              <TextField name="targetLevel" label={tutor.targetLevelLabel} placeholder={tutor.targetLevelPlaceholder} />
              <TextField name="timeBudget" label={tutor.timeBudgetLabel} placeholder={tutor.timeBudgetPlaceholder} />
            </>}
          </div>
        )}
        <div className="dt2-composer-bar">
          <fieldset className="dt2-seg" data-at={MODES.indexOf(draft.mode)} aria-label={copy.switchLabel} disabled={starting}>
            {MODES.map((mode) => (
              <label key={mode} className="dt2-seg-item">
                <input type="radio" name="mode" value={mode} checked={draft.mode === mode} onChange={() => editDraft({ mode })} />
                <Icon name={MODE_ICONS[mode]} size={16} />{copy.modes[mode]}
              </label>
            ))}
          </fieldset>
          <button type="button" className="dt2-btn dt2-btn-quiet" aria-expanded={more} onClick={() => setMore(!more)}>{!more && <Icon name="plus" size={16} />}{more ? copy.less : copy.more}</button>
          <button type="submit" className={ready ? 'dt2-btn dt2-btn-accent dt2-composer-go' : 'dt2-btn dt2-composer-go'} data-dt2-action="start-topic" disabled={starting || !ready}>{starting ? copy.starting : copy.start}</button>
        </div>
      </form>
      <p className="dt2-composer-hint" key={draft.mode}>{copy.modeHints[draft.mode]}</p>
      {startError !== null && <p className="dt2-error" role="alert">{startError === 'no-workspace' ? copy.noWorkspace : copy.startFailed}</p>}
      {first && (
        <div className="dt2-ideas" role="group" aria-label={copy.ideasLabel}>
          <p className="dt2-ideas-h">{copy.ideasLabel}</p>
          {copy.ideas.map((topic, i) => (
            <button key={topic} type="button" className="dt2-idea" style={{ '--n': i } as Record<string, number>} disabled={starting} onClick={() => idea(topic)}>
              <Cover title={topic} draw /><span>{topic}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function Resume({ topic }: { readonly topic: StudyTopic }): ReactNode {
  const copy = useStudyText()
  const locale = useLocale()
  return (
    <section className={`dt2-resume dt2-art-${paletteOf(topic.title)}`}>
      <Cover title={topic.title} draw className="dt2-resume-art" />
      <div className="dt2-resume-body">
        <p className="dt2-resume-when">{copy.lastTime(whenText(copy, locale, topic.lastAt))}</p>
        <h1 className="dt2-resume-title">{topic.title}</h1>
        <p className="dt2-resume-at"><Icon name={MODE_ICONS[topic.mode]} size={16} />{progressText(copy, topic)}</p>
        <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-action="resume" onClick={() => openTopic(topic.sessionId)}>{resumeText(copy, topic)}</button>
      </div>
    </section>
  )
}

function Shelf({ topics }: { readonly topics: readonly StudyTopic[] }): ReactNode {
  const copy = useStudyText()
  const locale = useLocale()
  const [all, setAll] = useState(false)
  return (
    <section>
      <h2 className="dt2-home-h">{copy.pastHeading}</h2>
      <ul className="dt2-shelf">
        {(all ? topics : topics.slice(0, SHOWN)).map((topic) => (
          <li key={topic.sessionId}>
            <button type="button" className="dt2-book" data-dt2-topic={topic.sessionId} onClick={() => openTopic(topic.sessionId)}>
              <Cover title={topic.title} />
              <span className="dt2-book-title">{topic.title}</span>
              <span className="dt2-book-meta"><Icon name={MODE_ICONS[topic.mode]} size={14} /><span>{progressText(copy, topic)}</span></span>
              <span className="dt2-book-meta dt2-book-when">{whenText(copy, locale, topic.lastAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!all && topics.length > SHOWN && <button type="button" className="dt2-btn dt2-shelf-all" onClick={() => setAll(true)}>{copy.showAll(topics.length)}</button>}
    </section>
  )
}

/** `openable`：对话还在不在。归档或删掉的打不开，不列出来。 */
export function Home({ openable = () => true }: { readonly openable?: (sessionId: string) => boolean }): ReactNode {
  const copy = useStudyText()
  const { topics, order, failed } = useStudy()
  useEffect(() => { void loadTopics(); return homeShown() }, [])

  const [latest, ...past] = (order ?? []).filter(openable).flatMap((id) => topics[id] ?? [])
  return (
    <div className="dt2-home" data-dt2-root="home">
      <style>{STYLES + STUDY_STYLES}</style>
      <div className="dt2-home-body" data-first={latest === undefined}>
        {failed && (
          <div className="dt2-home-failed" role="alert">
            <span>{copy.loadFailed}</span>
            <button type="button" className="dt2-btn" onClick={() => { void loadTopics() }}>{copy.retry}</button>
          </div>
        )}
        {latest && <Resume topic={latest} />}
        {/* 读到有没有旧主题之前先不画，免得表单出现后又被顶下去 */}
        {(order !== null || failed) && <Composer first={latest === undefined} />}
        {past.length > 0 && <Shelf topics={past} />}
      </div>
    </div>
  )
}
