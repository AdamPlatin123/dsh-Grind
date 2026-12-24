/** 主题里的顶栏：左边回主页，中间换学法，右边只看对话；窗口窄时右边改成在白板和对话之间来回。 */
import type { ReactNode } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { Cover } from '../ui/cover.js'
import { Icon } from '../ui/icons.js'
import { goHome, switchMode } from './state.js'
import { useStudyText } from './text.js'

export type Side = 'board' | 'chat'

export function StudyBar({ topic, mode, single, onReturnToChat }: {
  readonly topic: StudyTopic; readonly mode: StudyMode; readonly onReturnToChat: () => void
  /** 窗口窄、一次只能看一边时：现在看的是哪边，以及怎么换到另一边。 */
  readonly single?: { readonly side: Side; readonly show: (side: Side) => void } | undefined
}): ReactNode {
  const copy = useStudyText()
  const other: Side = single?.side === 'board' ? 'chat' : 'board'
  const option = (value: StudyMode): ReactNode => (
    <button type="button" className="dt2-seg-item" aria-pressed={mode === value} data-dt2-mode={value} onClick={() => switchMode(topic.sessionId, value)}>
      <Icon name={value === 'teach' ? 'board' : 'quiz'} size={16} />{copy.modes[value]}
    </button>
  )
  return (
    <header className="dt2-bar">
      <div className="dt2-bar-left">
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="home" aria-label={copy.home} title={copy.home} onClick={goHome}><Icon name="back" /></button>
        <Cover title={topic.title} />
        <h1 className="dt2-bar-title" title={topic.title}>{topic.title}</h1>
      </div>
      <div className="dt2-seg" role="group" data-at={mode === 'teach' ? 0 : 1} aria-label={copy.switchLabel}>{option('teach')}{option('review')}</div>
      <div className="dt2-bar-right">
        {single
          ? <button type="button" className="dt2-btn" data-dt2-action={`show-${other}`} onClick={() => single.show(other)}><Icon name={other} size={16} />{copy.show[other]}</button>
          : <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="return-chat" onClick={onReturnToChat}><Icon name="chat" size={16} />{copy.returnToChat}</button>}
      </div>
    </header>
  )
}
