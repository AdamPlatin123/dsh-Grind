/**
 * 宿主 rc.5 未进入本包 devDependencies 的客户端类型最小声明。
 *
 * 仅声明 M0 实际用到的字段，不引入新依赖；全部来源已在 rc.5 app.asar 核对：
 * - dsh-client-ui-conversation (`conversation.content`, `inputActions`, `useConversation`):
 *     rc.5 asar:531319-531337, 532581-532610, 533598-533635, 714580-714605
 * - dsh-client-ui-tool (`tool.call.toolview`):
 *     rc.5 asar:722491-722503, 775447-775451; dsh-client-ui-tool/src/client/apply.ts:42
 * - dsh-api-session-controller (`sessions.list`, `sessions.retain`, `useSessions`):
 *     rc.5 asar:411819, 411999-412024
 * - dsh-client-ui-workspace (`uiWorkspace.openWorkspace`, `uiWorkspace.openSession`):
 *     rc.5 asar:752354-752382
 * - dsh-client-ui-session (`uiSession.adapter.current`, `useSession`):
 *     rc.5 asar:596346-596360, 611316-611325, 611610-611625
 * - dsh-client-locale (`locale.getLocale().active`, `locale/change`):
 *     rc.5 asar:478021-478044, 478152
 */
import type {} from '@deepseek-ai/dsh-client-ui-slots'

export interface HostInputActions {
  setDraft?(text: string): void
  insertText?(text: string): void
  submit?(): void
}

export type UseBoardProjection = (key: 'dtutor' | 'wblecture') => number | undefined

export interface HostSessionSnapshot {
  readonly blank?: boolean
  readonly awaitingFirstTurn?: boolean
  readonly running?: boolean
  readonly promptAttempted?: boolean
  readonly openState?: string
}

export interface HostConversationSnapshot {
  readonly activeTargets?: ReadonlySet<unknown>
}

export interface HostSessionSummary {
  readonly id?: string
  readonly blank?: boolean
  readonly title?: string
}

export interface HostSessionsSnapshot {
  readonly ids: readonly string[]
  readonly byId: Readonly<Record<string, HostSessionSummary | undefined>>
}

export interface HostScopeAdapter {
  readonly current: {
    getSnapshot(): { readonly key?: string | undefined }
    subscribe(listener: () => void): () => void
  }
}

export interface HostUiSessionService {
  readonly adapter?: HostScopeAdapter
}

export interface HostLocaleService {
  getLocale?(): { readonly active?: string }
}

export interface HostUiWorkspaceService {
  openSession?(sessionId: string): void
  openWorkspace?(workspaceId: string, beforeOpen?: (sessionId: string) => void): Promise<void>
}

interface ChatNodeLike { readonly kind?: string; readonly data?: unknown }
/** 宿主对话快照里，这里用得到的那一小块（rc.5 `ChatSnapshot`）。 */
export interface ChatSnapshotLike { readonly order?: readonly string[]; readonly nodes?: { get(key: string): ChatNodeLike | undefined } }

/** 白板子插槽的 owner 属性。 */
export interface BoardSlotOwnerProps {
  readonly variant?: 'embedded' | 'mirror'
}

/**
 * `tool.call.toolview` 收到的数据形态（rc.5 asar:722491-722503, 775447-775451）。
 * 不同宿主阶段（preparing / start / result）可能携带不同字段名，留作只读宽松结构由解析函数收窄。
 */
export interface ToolViewOwnerProps {
  readonly [key: string]: unknown
}

/** 对话事件引擎（`uiConversation.events`）最小本地类型（rc.5 `dsh-client-ui-conversation`）。 */
export interface ConversationEventLike {
  readonly type: string
  readonly seq?: number
  readonly data?: Record<string, unknown>
}
export interface ConversationMatchResult { readonly id: string; readonly role: 'start' | 'update' }
export interface ConversationMatch {
  readonly event: ConversationEventLike
  readonly role: 'start' | 'update'
  readonly location: unknown
}
export interface ConversationViewNode {
  readonly key: string; readonly kind: string; readonly id: string; readonly target: string
  readonly anchorSeq?: number; readonly location?: unknown
  readonly groupTree?: string; readonly visibility?: 'visible' | 'hidden'
  readonly data: unknown
}
export interface ConversationNodeContext<State = unknown> {
  readonly key: string; readonly kind: string; readonly id: string
  readonly matches: readonly ConversationMatch[]
  readonly start: ConversationMatch | undefined
  readonly state: State | undefined
  readonly current: ReadonlyMap<string, ConversationViewNode | null>
}
export interface ConversationNodeDefinition<State = unknown> {
  readonly kind: string
  readonly target?: string
  match(event: ConversationEventLike): ConversationMatchResult | null
  start(context: ConversationNodeContext<State>, match: ConversationMatch, reader: unknown): State
  update(context: ConversationNodeContext<State> & { readonly state: State }, match: ConversationMatch): State
  buildViewNode?(context: ConversationNodeContext<State>): ConversationViewNode | null
}
export interface HostUiConversationService {
  readonly events?: { register<State>(definition: ConversationNodeDefinition<State>): () => void }
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    uiSession?: HostUiSessionService
    locale?: HostLocaleService
    uiWorkspace?: HostUiWorkspaceService
    uiConversation?: HostUiConversationService
  }
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface SlotMap {
    'dtutor.board': {
      kind: 'single'
      scope: 'session-maybe'
      owner: BoardSlotOwnerProps
    }
    'dtutor.chat': {
      kind: 'single'
      scope: 'session'
    }
    'conversation.session': {
      kind: 'single'
      scope: 'session'
      owner: { view?: string }
    }
    /** 宿主对话页顶栏最左边的空位（rc.5 `ConversationHeader`），没有别的插件占着。 */
    'conversation.header.leading': {
      kind: 'single'
      scope: 'root'
    }
    /** 每段回答下面的一排小图标（rc.5 `TurnTailNodeView`）。 */
    'conversation.chat.assistant-actions': { kind: 'list'; scope: 'session'; owner: { readonly messageId: string } }
    /** 右侧栏文件预览的顶栏（rc.5 `TextPreview`）。 */
    'sidebar.right.tab.document.actions': { kind: 'list'; scope: 'session'; owner: { readonly absolutePath: string } }
    'tool.call.toolview': {
      kind: 'keyed'
      scope: 'session'
      owner: ToolViewOwnerProps
    }
    'conversation.chat.node': {
      kind: 'keyed'
      scope: 'session'
      owner: { readonly node: ConversationViewNode }
    }
  }

  interface SlotFactoryMap {
    'conversation.content': {
      scope: 'session-maybe'
      props: {
        variant: 'main' | 'embedded'
        phase: string
        hero: boolean
      }
      children: {
        'conversation.session': {
          kind: 'single'
          scope: 'session'
        }
      }
      slots: {
        views: {
          scope: 'session'
        }
      }
    }
  }

  interface SessionStandardProps {
    sessionId: string
    useProjection?: UseBoardProjection
    inputActions?: HostInputActions
    useSession?: <T>(selector: (value: HostSessionSnapshot) => T) => T
    useConversation?: <T>(selector: (value: HostConversationSnapshot) => T) => T
    useChat?: <T>(selector: (value: ChatSnapshotLike) => T) => T
  }

  interface SessionMaybeStandardProps {
    sessionId?: string
    useProjection?: UseBoardProjection
    inputActions?: HostInputActions
  }

  interface GlobalStandardProps {
    useSessions?: <T>(selector: (state: HostSessionsSnapshot) => T) => T
  }
}
