/** 主页：接着上次学，或者说一个新主题；以前学过的摆在下面。每次只有一个蓝色按钮，指着最该做的那件事。 */
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { BOARD_STYLES } from '../lecture/styles.js'
import { STYLES } from '../styles.js'
import { useLocale, useText } from '../text.js'
import { Cover, paletteOf } from '../ui/cover.js'
import { Icon } from '../ui/icons.js'
import { TutorFigure } from '../ui/tutor.js'
import { SampleCard } from './sample-lesson.js'
import { editDraft, homeShown, loadTopics, openSample, openTopic, startIdea, startTopic, useStudy } from './state.js'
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

/**
 * 三个现成的说法，点一下就当是填了「已经会什么」；再点一下取消。不选也能开始。
 * 写了主题才露面，但位置一直留着：不然一打字，下面的「开始」就会往下跳，手快的人会点空。
 */
function Levels({ shown }: { readonly shown: boolean }): ReactNode {
  const copy = useStudyText()
  const { draft, starting } = useStudy()
  return (
    <div className="dt2-levels" data-shown={shown} role="group" aria-label={copy.levelLabel}>
      <span>{copy.levelLabel}</span>
      {copy.levels.map((level) => {
        const on = draft.background === level
        return <button key={level} type="button" className="dt2-chip" aria-pressed={on} disabled={starting} onClick={() => editDraft({ background: on ? '' : level })}>{on && <Icon name="check" size={14} />}{level}</button>
      })}
    </div>
  )
}

/** 说一个主题就能开始。基础点一下就选好；想多说的收在「多说两句」里。 */
function Composer({ first }: { readonly first: boolean }): ReactNode {
  const copy = useStudyText()
  const tutor = useText()
  const { draft, starting, startError } = useStudy()
  const [more, setMore] = useState(() => Boolean(draft.purpose || draft.targetLevel || draft.timeBudget || (draft.background && !copy.levels.includes(draft.background))))
  const ready = draft.topic.trim() !== ''
  const submit = (event: FormEvent): void => { event.preventDefault(); void startTopic() }
  const onKeyDown = (event: KeyboardEvent): void => {
    // 输入法选字时的回车不算提交
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    void startTopic()
  }
  return (
    <section className="dt2-home-new">
      {first ? (
        <div className="dt2-home-hello">
          <TutorFigure />
          <div>
            <h1 className="dt2-home-title">{copy.hello}</h1>
            <p className="dt2-home-sub">{copy.helloHint}</p>
          </div>
        </div>
      ) : <h2 className="dt2-home-h">{copy.newHeading}</h2>}
      <form className="dt2-composer" data-dt2-form="new-topic" data-ready={ready} onSubmit={submit}>
        <div className="dt2-composer-ask">
          <textarea className="dt2-composer-text" name="topic" rows={1} aria-label={copy.topic} value={draft.topic} placeholder={copy.topicPlaceholder} maxLength={300} disabled={starting} onChange={(event) => editDraft({ topic: event.target.value.replace(/\n/g, ' ') })} onKeyDown={onKeyDown} />
          {!more && <Levels shown={ready} />}
        </div>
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
      {first && <SampleCard quiet={ready} />}
      {first && (
        <div className="dt2-ideas" role="group" aria-label={copy.ideasLabel[draft.mode]}>
          <p className="dt2-ideas-h">{copy.ideasLabel[draft.mode]}</p>
          {copy.ideas.map((topic, i) => (
            <button key={topic} type="button" className="dt2-idea" style={{ '--n': i } as Record<string, number>} disabled={starting} onClick={() => { void startIdea(topic) }}>
              <Cover title={topic} draw /><span>{starting && draft.topic === topic ? copy.starting : topic}</span>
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
      <style>{STYLES + BOARD_STYLES + STUDY_STYLES}</style>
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
        {latest && <button type="button" className="dt2-btn dt2-btn-quiet dt2-home-sample" data-dt2-action="sample" onClick={openSample}><Icon name="play" size={16} />{copy.sampleAgain}</button>}
        {/* 画是二次创作，授权要求写上原作者 */}
        <p className="dt2-home-credit">{copy.artCredit}</p>
      </div>
    </div>
  )
}
