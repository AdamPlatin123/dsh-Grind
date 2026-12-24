/** 主题里的顶栏：左边回上一层，中间换着看，右边收起或打开对话；窗口窄时右边改成在白板和对话之间来回。 */
import type { ReactNode } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { showRoute, showTab, useCourse } from '../course/state.js'
import { useCourseText } from '../course/text.js'
import { Cover } from '../ui/cover.js'
import { Icon } from '../ui/icons.js'
import type { IconName } from '../ui/icons.js'
import { chatOpenIn, goHome, setChatOpen, showSide, switchMode, useStudy } from './state.js'
import { useStudyText } from './text.js'

interface Option { readonly key: string; readonly icon: IconName; readonly label: string; readonly on: boolean; readonly go: () => void }

/** `narrow`：窗口窄，一次只看一边。 */
export function StudyBar({ topic, mode, narrow }: { readonly topic: StudyTopic; readonly mode: StudyMode; readonly narrow: boolean }): ReactNode {
  const copy = useStudyText()
  const course = useCourseText()
  const study = useStudy()
  const { reply, lesson: open, tab, sessionId, notes } = useCourse()
  const { side } = study
  const chatOpen = chatOpenIn(study, mode)
  const other = side === 'board' ? 'chat' : 'board'
  const lessons = topic.course && sessionId === topic.sessionId ? reply?.view?.lessons ?? [] : []
  const at = lessons.findIndex(({ id }) => id === open)
  const lesson = lessons[at]
  const title = lesson ? course.lessonName(at + 1, lesson.title) : topic.title
  const inside = lesson !== undefined || (notes && lessons.length > 0)
  const back = inside ? { label: course.back, go: showRoute } : { label: copy.home, go: goHome }
  // 一节课里是「听课」和「小测」；更早的主题是「教学」和「复习考试」；课程路线上没有可换的
  const options: readonly Option[] = topic.course
    ? lesson?.kind === 'lesson' ? (['board', 'quiz'] as const).map((key) => ({ key, icon: key, label: course.tabs[key], on: tab === key, go: () => showTab(key) })) : []
    : (['teach', 'review'] as const).map((key) => ({ key, icon: key === 'teach' ? 'board' : 'quiz', label: copy.modes[key], on: mode === key, go: () => switchMode(topic.sessionId, key) }))
  return (
    <header className="dt2-bar">
      <div className="dt2-bar-left">
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action={inside ? 'route' : 'home'} aria-label={back.label} title={back.label} onClick={back.go}><Icon name="back" /></button>
        <Cover title={topic.original ?? topic.title} />
        <h1 className="dt2-bar-title" title={title}>{title}</h1>
      </div>
      {options.length > 0 ? (
        <div className="dt2-seg" role="group" data-at={options.findIndex(({ on }) => on)} aria-label={lesson ? course.tabsLabel : copy.switchLabel}>
          {options.map(({ key, icon, label, on, go }) => <button key={key} type="button" className="dt2-seg-item" aria-pressed={on} data-dt2-mode={key} onClick={go}><Icon name={icon} size={16} />{label}</button>)}
        </div>
      ) : <span />}
      <div className="dt2-bar-right">
        {narrow
          ? <button type="button" className="dt2-btn" data-dt2-action={`show-${other}`} onClick={() => showSide(other)}><Icon name={other} size={16} />{copy.show[other]}</button>
          : <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="toggle-chat" aria-expanded={chatOpen} onClick={() => setChatOpen(!chatOpen)}><Icon name="chat" size={16} />{chatOpen ? copy.closeChat : copy.openChat}</button>}
      </div>
    </header>
  )
}
