/** 主题里的顶栏：回主页、主题名、模式开关、回宿主原来的对话页。 */
import type { ReactNode } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { goHome, switchMode } from './state.js'
import { useStudyText } from './text.js'

export function StudyBar({ topic, mode, onReturnToChat }: { readonly topic: StudyTopic; readonly mode: StudyMode; readonly onReturnToChat: () => void }): ReactNode {
  const copy = useStudyText()
  const option = (value: StudyMode): ReactNode => (
    <button type="button" className="dt2-switch-btn" aria-pressed={mode === value} data-dt2-mode={value} onClick={() => switchMode(topic.sessionId, value)}>{copy.modes[value]}</button>
  )
  return (
    <header className="dt2-bar">
      <button type="button" className="dt2-btn" data-dt2-action="home" onClick={goHome}>{copy.home}</button>
      <h1 className="dt2-bar-title" title={topic.title}>{topic.title}</h1>
      <div className="dt2-switch" role="group" aria-label={copy.switchLabel}>{option('teach')}{option('review')}</div>
      <button type="button" className="dt2-btn" data-dt2-action="return-chat" onClick={onReturnToChat}>{copy.returnToChat}</button>
    </header>
  )
}
