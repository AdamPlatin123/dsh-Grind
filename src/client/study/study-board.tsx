/** 一个对话的白板区：教学模式是白板讲课，其余是诊断白板。主面板和右侧栏共用。 */
import type { ReactNode } from 'react'
import { useEffect, useMemo } from 'react'

import { httpApi } from '../lecture/api.js'
import { STYLES as LECTURE_STYLES } from '../lecture/styles.js'
import { Stage } from '../lecture/views/stage.js'
import { BoardView } from '../views/board.js'
import type { BoardViewProps } from '../views/board.js'
import { goHome, loadTopic, shownMode, switchMode, topicStarted, useStudy } from './state.js'

export interface StudyBoardProps extends BoardViewProps {
  /** 宿主推来的讲课进度信号，变了就重新读白板。 */
  readonly lectureSignal?: number | undefined
}

export function StudyBoard({ lectureSignal, ...props }: StudyBoardProps): ReactNode {
  const { sessionId } = props
  const study = useStudy()
  const topic = sessionId ? study.topics[sessionId] : null
  const api = useMemo(() => (sessionId ? httpApi(sessionId) : undefined), [sessionId])
  useEffect(() => { if (sessionId && topic === undefined) void loadTopic(sessionId) }, [sessionId, topic])

  if (!sessionId || !api || shownMode(study, sessionId) !== 'teach') return <BoardView {...props} />
  return (
    <div className="dt2-wb-root" data-dt2-wb-root="" data-dt2-wb-session={sessionId}>
      <style>{LECTURE_STYLES}</style>
      <Stage
        key={sessionId} api={api} signal={lectureSignal}
        prefill={topic ? { topic: topic.title, background: topic.background ?? '' } : undefined}
        onStarted={() => { void topicStarted(sessionId) }}
        onReview={() => switchMode(sessionId, 'review')} onHome={goHome}
      />
    </div>
  )
}
