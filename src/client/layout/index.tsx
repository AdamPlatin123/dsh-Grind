/**
 * 工作区布局外壳：全仓只有这里知道方案 A（嵌入对话）和方案 B（镜像右侧栏）。
 *
 * - 方案 A（首选）：插件 `main` 面板左白板、右边通过 `SessionProvider` +
 *   `renderFactorySlot('conversation.content', { variant: 'embedded', ... })` 嵌入当前会话。
 *   窄窗口（< 820px）下自动切为「白板 / 对话」标签切换，避免两栏互相挤压。
 * - 方案 B（退路）：右侧栏 tab 渲染同一个 `BoardView`，对话留在宿主中栏。
 */
import type {
  FactoryLocalComponentPropsOf,
  PropsRenderFactories,
  PropsRenderSlots,
  PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { useBoardSignal, useGoalState } from '../goal-store.js'
import type { HostUiSessionService } from '../host-types.js'
import { STYLES } from '../styles.js'
import { useText } from '../text.js'
import { BoardView } from '../views/board.js'

export const PANEL_ID = 'diagnostic-tutor-board'
export const TAB_ID = 'diagnostic-tutor-mirror'
export const BOARD_SLOT = 'dtutor.board'
export const CHAT_SLOT = 'dtutor.chat'

const NARROW_WIDTH_PX = 820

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

function useContainerNarrow(ref: { readonly current: HTMLElement | null }): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const update = (): void => {
      const width = el.getBoundingClientRect().width
      setNarrow(width > 0 && width < NARROW_WIDTH_PX)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return narrow
}

/** conversation.content 的 views 局部插槽：固定显示 Chat 视图（照 t9 实验）。 */
function FixedChatView(props: FactoryLocalComponentPropsOf<'conversation.content', 'views'>): ReactNode {
  return <>{props.renderSlot('conversation.session', { view: 'chat' })}</>
}

/** 嵌入对话子插槽组件（session 作用域）。 */
export function EmbeddedConversation(
  props: PropsRuntime<'dtutor.chat'> & PropsRenderFactories,
): ReactNode {
  const { sessionId, useSession, useConversation, useSessions, renderFactorySlot } = props
  const rev = useBoardSignal(sessionId, props.useProjection)
  const session = useSession ? useSession((value) => value) : {}
  const conversation = useConversation ? useConversation((value) => value) : {}
  const summaryBlank = useSessions
    ? useSessions((state) => state.byId[sessionId]?.blank)
    : undefined

  const activeTargets = conversation.activeTargets ? conversation.activeTargets.size : 0
  const active = activeTargets > 0 || (!session.blank && !session.awaitingFirstTurn) || Boolean(session.running)
  const shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
  const settling = shellPhase === 'blank' && session.openState === 'loading' && summaryBlank !== true
  const hero = shellPhase === 'blank' && (session.openState === 'open' || summaryBlank === true)
  const phase = settling ? 'settling' : hero ? 'hero' : 'active'

  return (
    <div className="dt2-chat-body" data-dt2-board-rev={rev}>
      {renderFactorySlot('conversation.content', { variant: 'embedded', phase, hero }, { slots: { views: FixedChatView } })}
    </div>
  )
}

export interface MainPanelShellProps extends PropsRenderSlots<'dtutor.board' | 'dtutor.chat'> {
  readonly uiSession: unknown
  readonly subscribeBoardFocus?: ((listener: () => void) => () => void) | undefined
}

/** 方案 A 主面板外壳：左白板、右嵌入当前会话对话，窄屏自动切标签。 */
export function TutorMainPanel(props: MainPanelShellProps): ReactNode {
  const { renderSlot, SessionProvider, uiSession } = props
  const copy = useText()
  const currentId = useCurrentSessionId(uiSession)
  const goalState = useGoalState(currentId)
  const goalTitle = goalState.view?.goal.text.trim()
  const shortSessionId = currentId ? currentId.replace(/^session-/, '').slice(0, 8) : ''
  const chatSubtitle = goalTitle || shortSessionId
  const rootRef = useRef<HTMLDivElement | null>(null)
  const narrow = useContainerNarrow(rootRef)
  const [activeTab, setActiveTab] = useState<'board' | 'chat'>('board')
  useEffect(() => props.subscribeBoardFocus?.(() => setActiveTab('board')), [props.subscribeBoardFocus])

  const renderNoSession = (): ReactNode => (
    <div className="dt2-chat-body"><p className="dt2-empty" data-dt2-empty="">{copy.noSession}</p></div>
  )

  return (
    <div
      ref={rootRef}
      className={narrow ? 'dt2-shell dt2-shell-narrow' : 'dt2-shell'}
      data-dt2-root="embedded"
      data-dt2-session={currentId ?? ''}
    >
      <style>{STYLES}</style>
      {narrow && (
        <div className="dt2-narrow-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'board'}
            className={activeTab === 'board' ? 'dt2-btn dt2-btn-primary' : 'dt2-btn'}
            onClick={() => setActiveTab('board')}
          >
            {copy.tabBoard}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chat'}
            className={activeTab === 'chat' ? 'dt2-btn dt2-btn-primary' : 'dt2-btn'}
            onClick={() => setActiveTab('chat')}
          >
            {copy.tabChat}
          </button>
        </div>
      )}
      <section
        className={narrow && activeTab !== 'board' ? 'dt2-board-col dt2-hidden' : 'dt2-board-col'}
        data-dt2-board-col=""
      >
        {renderSlot(BOARD_SLOT, { variant: 'embedded' })}
      </section>
      <aside
        className={narrow && activeTab !== 'chat' ? 'dt2-chat-col dt2-hidden' : 'dt2-chat-col'}
        data-dt2-chat-col=""
      >
        <div className="dt2-chat-head">
          <span className="dt2-chat-head-title">{copy.chatHeading}</span>
          {chatSubtitle && <span>· {chatSubtitle}</span>}
        </div>
        {/* 继承外围当前会话绑定：切勿传 session 属性（SessionProvider 用 Object.hasOwn 判断） */}
        <SessionProvider empty={renderNoSession}>
          {renderSlot(CHAT_SLOT, {})}
        </SessionProvider>
      </aside>
    </div>
  )
}

export interface MirrorTabProps extends PropsRuntime<'sidebar.right.pane.tab'> {
  readonly onOpenEmbedded: () => void
}

/** 方案 B 镜像布局退路：右侧栏 tab 内渲染同一白板，对话留在宿主中栏。 */
export function MirrorTab(props: MirrorTabProps): ReactNode {
  const rev = useBoardSignal(props.sessionId, props.useProjection)
  return (
    <div className="dt2-mirror" data-dt2-root="mirror" data-dt2-board-rev={rev} data-dt2-session={props.sessionId}>
      <style>{STYLES}</style>
      <BoardView
        sessionId={props.sessionId}
        variant="mirror"
        onOpenEmbedded={props.onOpenEmbedded}
      />
    </div>
  )
}

export function MirrorTabTitle(): ReactNode {
  const copy = useText()
  return <span>{copy.mirrorTabTitle}</span>
}
