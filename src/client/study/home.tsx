/** 主页只做三件事：接着上次学、开始新的主题、打开以前学过的。 */
import type { FormEvent, ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { STYLES } from '../styles.js'
import { useLocale, useText } from '../text.js'
import { editDraft, homeShown, loadTopics, openTopic, startTopic, useStudy } from './state.js'
import type { Draft } from './state.js'
import { STUDY_STYLES } from './styles.js'
import { progressText, useStudyText, whenText } from './text.js'

const MODES: readonly StudyMode[] = ['teach', 'review']
const SHOWN = 8

function TextField({ name, label, placeholder, max = 500 }: { readonly name: Exclude<keyof Draft, 'mode'>; readonly label: string; readonly placeholder: string; readonly max?: number }): ReactNode {
  const { draft, starting } = useStudy()
  return (
    <label className="dt2-home-field">
      {label}
      <input className="dt2-home-input" name={name} value={draft[name]} placeholder={placeholder} maxLength={max} disabled={starting} onChange={(event) => editDraft({ [name]: event.target.value })} />
    </label>
  )
}

function NewTopic(): ReactNode {
  const copy = useStudyText()
  const tutor = useText()
  const { draft, starting, startError } = useStudy()
  const submit = (event: FormEvent): void => { event.preventDefault(); void startTopic() }
  return (
    <section>
      <h2 className="dt2-home-h">{copy.newHeading}</h2>
      <form className="dt2-home-form" data-dt2-form="new-topic" onSubmit={submit}>
        <TextField name="topic" label={copy.topic} placeholder={copy.topicPlaceholder} max={300} />
        <TextField name="background" label={copy.background} placeholder={copy.backgroundPlaceholder} />
        <fieldset className="dt2-home-modes" aria-label={copy.switchLabel} disabled={starting}>
          {MODES.map((mode) => (
            <label key={mode} className="dt2-home-mode">
              <input type="radio" name="mode" value={mode} checked={draft.mode === mode} onChange={() => editDraft({ mode })} />
              <b>{copy.modes[mode]}</b>
              <span>{copy.modeHints[mode]}</span>
            </label>
          ))}
        </fieldset>
        {draft.mode === 'review' && (
          <details className="dt2-home-more">
            <summary>{copy.more}</summary>
            <div>
              <TextField name="purpose" label={tutor.purposeLabel} placeholder={tutor.purposePlaceholder} />
              <TextField name="targetLevel" label={tutor.targetLevelLabel} placeholder={tutor.targetLevelPlaceholder} />
              <TextField name="timeBudget" label={tutor.timeBudgetLabel} placeholder={tutor.timeBudgetPlaceholder} />
            </div>
          </details>
        )}
        {startError !== null && <p className="dt2-error" role="alert">{startError === 'no-workspace' ? copy.noWorkspace : copy.startFailed}</p>}
        <div className="dt2-home-submit">
          <button type="submit" className="dt2-btn dt2-btn-accent" data-dt2-action="start-topic" disabled={starting || !draft.topic.trim()}>{starting ? copy.starting : copy.start}</button>
        </div>
      </form>
    </section>
  )
}

function Past({ topics }: { readonly topics: readonly StudyTopic[] }): ReactNode {
  const copy = useStudyText()
  const locale = useLocale()
  const [all, setAll] = useState(false)
  return (
    <section>
      <h2 className="dt2-home-h">{copy.pastHeading}</h2>
      <ul className="dt2-home-list">
        {(all ? topics : topics.slice(0, SHOWN)).map((topic) => (
          <li key={topic.sessionId}>
            <button type="button" className="dt2-home-row" data-dt2-topic={topic.sessionId} onClick={() => openTopic(topic.sessionId)}>
              <span className="dt2-home-row-title">{topic.title}</span>
              <span className="dt2-home-meta">{whenText(copy, locale, topic.lastAt)}</span>
              <span className="dt2-home-meta">{copy.modes[topic.mode]} · {progressText(copy, topic)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!all && topics.length > SHOWN && <button type="button" className="dt2-btn dt2-home-all" onClick={() => setAll(true)}>{copy.showAll(topics.length)}</button>}
    </section>
  )
}

/** `openable`：对话还在不在。归档或删掉的打不开，不列出来。 */
export function Home({ openable = () => true }: { readonly openable?: (sessionId: string) => boolean }): ReactNode {
  const copy = useStudyText()
  const locale = useLocale()
  const { topics, order, failed } = useStudy()
  useEffect(() => { void loadTopics(); return homeShown() }, [])

  const [latest, ...past] = (order ?? []).filter(openable).flatMap((id) => topics[id] ?? [])
  return (
    <div className="dt2-home" data-dt2-root="home">
      <style>{STYLES + STUDY_STYLES}</style>
      <div className="dt2-home-body">
        <h1 className="dt2-home-title">{copy.homeTitle}</h1>
        {failed && (
          <div className="dt2-row" role="alert">
            <span>{copy.loadFailed}</span>
            <button type="button" className="dt2-btn" onClick={() => { void loadTopics() }}>{copy.retry}</button>
          </div>
        )}
        {latest && (
          <section>
            <h2 className="dt2-home-h">{copy.resumeHeading}</h2>
            <div className="dt2-home-resume">
              <div>
                <p className="dt2-home-name">{latest.title}</p>
                <p className="dt2-home-meta">{copy.modes[latest.mode]} · {progressText(copy, latest)} · {whenText(copy, locale, latest.lastAt)}</p>
              </div>
              <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="resume" onClick={() => openTopic(latest.sessionId)}>{copy.resume}</button>
            </div>
          </section>
        )}
        {/* 读到有没有旧主题之前先不画，免得表单出现后又被顶下去 */}
        {(order !== null || failed) && <NewTopic />}
        {past.length > 0 && <Past topics={past} />}
      </div>
    </div>
  )
}
