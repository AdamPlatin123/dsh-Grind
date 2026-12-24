/**
 * 工作区布局外壳：全仓只有这里知道方案 A（嵌入对话）和方案 B（镜像右侧栏）。
 *
 * - 方案 A（首选）：插件 `main` 面板。先到主页；进入主题后顶栏带模式开关，左边白板，右边嵌入当前会话
 *   （`embedded-chat.tsx`）。窗口窄时自动切为「白板 / 对话」标签，避免两栏互相挤压。
 * - 方案 B（退路）：右侧栏 tab 渲染同一块白板，对话留在宿主中栏。
 */
import type { PropsRenderSlots, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { StudyMode, StudyTopic } from '../../model/study.js'
import { useBoardSignal } from '../goal-store.js'
import type { HostUiSessionService } from '../host-types.js'
import { StudyBar } from '../study/bar.js'
import { Home } from '../study/home.js'
import type { openableSessions } from '../study/host.js'
import { loadTopic, shownMode, useStudy } from '../study/state.js'
import { StudyBoard } from '../study/study-board.js'
import { STUDY_STYLES } from '../study/styles.js'
import { useStudyText } from '../study/text.js'
import { STYLES } from '../styles.js'
import { useText } from '../text.js'

export { EmbeddedConversation } from './embedded-chat.js'
export const PANEL_ID = 'diagnostic-tutor-board'
export const TAB_ID = 'diagnostic-tutor-mirror'
export const BOARD_SLOT = 'dtutor.board'
export const CHAT_SLOT = 'dtutor.chat'

/** 低于这个宽度就改用标签。白板讲课要画图，需要的地方大一些。 */
const NARROW_WIDTH_PX: Record<StudyMode, number> = { teach: 860, review: 820 }

/** 订阅宿主中栏当前打开的会话 id（给 root 作用域组件使用）。 */
export function useCurrentSessionId(uiSession: unknown): string | undefined {
  const adapter = (uiSession as HostUiSessionService | undefined)?.adapter
  const key = useSyncExternalStore(
    (onChange) => adapter?.current.subscribe(onChange) ?? (() => {}),
    () => adapter?.current.getSnapshot().key,
    () => undefined,
  )
  return typeof key === 'string' && key.length > 0 ? key : undefined
}

function useContainerWidth(ref: { readonly current: HTMLElement | null }): number {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const update = (): void => { setWidth(el.getBoundingClientRect().width) }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

export interface MainPanelProps extends PropsRenderSlots<'dtutor.board' | 'dtutor.chat'> {
  readonly uiSession: unknown
  readonly subscribeBoardFocus?: ((listener: () => void) => () => void) | undefined
  readonly openable?: ReturnType<typeof openableSessions>
  readonly onReturnToChat?: () => void
}

/** 方案 A 主面板：主页，或者当前会话的主题。当前会话不是学习对话时也回主页。 */
export function TutorMainPanel(props: MainPanelProps): ReactNode {
  const copy = useStudyText()
  const study = useStudy()
  const currentId = useCurrentSessionId(props.uiSession)
  const { openable } = props
  useSyncExternalStore((listener) => openable?.subscribe(listener) ?? (() => {}), () => openable?.getSnapshot() ?? '', () => '')
  useEffect(() => { if (currentId) void loadTopic(currentId) }, [currentId])

  const topic = currentId ? study.topics[currentId] : null
  if (study.place === 'study' && currentId && topic === undefined && !study.failed) {
    return <div className="dt2-home" data-dt2-root="loading"><style>{STYLES + STUDY_STYLES}</style><p className="dt2-empty" role="status">{copy.loading}</p></div>
  }
  if (study.place === 'home' || !currentId || !topic) return <Home {...(openable ? { openable: openable.has } : {})} />
  return <Workspace {...props} key={currentId} topic={topic} mode={shownMode(study, currentId) ?? topic.mode} />
}

function Workspace(props: MainPanelProps & { readonly topic: StudyTopic; readonly mode: StudyMode }): ReactNode {
  const { renderSlot, SessionProvider, topic, mode, subscribeBoardFocus, onReturnToChat = () => {} } = props
  const copy = useText()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const width = useContainerWidth(rootRef)
  const narrow = width > 0 && width < NARROW_WIDTH_PX[mode]
  const [activeTab, setActiveTab] = useState<'board' | 'chat'>('board')
  useEffect(() => subscribeBoardFocus?.(() => setActiveTab('board')), [subscribeBoardFocus])

  const tab = (id: 'board' | 'chat', label: string): ReactNode => (
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === id}
      className={activeTab === id ? 'dt2-btn dt2-btn-primary' : 'dt2-btn'}
      onClick={() => setActiveTab(id)}
    >
      {label}
    </button>
  )
  const column = (id: 'board' | 'chat'): string => (narrow && activeTab !== id ? `dt2-${id}-col dt2-hidden` : `dt2-${id}-col`)

  return (
    <div
      ref={rootRef}
      className={narrow ? 'dt2-shell dt2-shell-narrow' : 'dt2-shell'}
      data-dt2-root="embedded"
      data-dt2-shown={mode}
      data-dt2-session={topic.sessionId}
    >
      <style>{STYLES + STUDY_STYLES}</style>
      <StudyBar topic={topic} mode={mode} onReturnToChat={onReturnToChat} />
      {narrow && <div className="dt2-narrow-tabs" role="tablist">{tab('board', copy.tabBoard)}{tab('chat', copy.tabChat)}</div>}
      <div className="dt2-cols">
        <section className={column('board')} data-dt2-board-col="">{renderSlot(BOARD_SLOT, { variant: 'embedded' })}</section>
        <aside className={column('chat')} data-dt2-chat-col="">
          <div className="dt2-chat-head"><span className="dt2-chat-head-title">{copy.chatHeading}</span></div>
          {/* 继承外围当前会话绑定：切勿传 session 属性（SessionProvider 用 Object.hasOwn 判断） */}
          <SessionProvider empty={() => <div className="dt2-chat-body"><p className="dt2-empty" data-dt2-empty="">{copy.noSession}</p></div>}>
            {renderSlot(CHAT_SLOT, {})}
          </SessionProvider>
        </aside>
      </div>
    </div>
  )
}

export interface MirrorTabProps extends PropsRuntime<'sidebar.right.pane.tab'> {
  readonly onOpenEmbedded: () => void
}

/** 方案 B 镜像布局退路：右侧栏 tab 内渲染同一白板，对话留在宿主中栏。 */
export function MirrorTab(props: MirrorTabProps): ReactNode {
  const rev = useBoardSignal(props.sessionId, props.useProjection)
  useEffect(() => { if (rev !== undefined) void loadTopic(props.sessionId) }, [props.sessionId, rev])
  return (
    <div className="dt2-mirror" data-dt2-root="mirror" data-dt2-board-rev={rev} data-dt2-session={props.sessionId}>
      <style>{STYLES}</style>
      <StudyBoard
        sessionId={props.sessionId}
        variant="mirror"
        lectureSignal={props.useProjection?.('wblecture')}
        onOpenEmbedded={props.onOpenEmbedded}
      />
    </div>
  )
}

export function MirrorTabTitle(): ReactNode {
  const copy = useText()
  return <span>{copy.mirrorTabTitle}</span>
}
