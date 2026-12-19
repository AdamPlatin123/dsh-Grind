/**
 * 工作区插槽注册（从 `client/index.tsx` 拆出，使入口保持简短清晰）：
 * 左栏图标 `sidebar.panellist`、方案 A 主面板 `main`（左白板 + 右嵌入对话）、
 * 以及方案 B 右侧栏镜像 tab（`sidebarRightTabs` + `sidebar.right.pane.tab*`）。
 */
import type { Context } from '@deepseek-ai/cordis'
import type { PropsRenderSlots, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { ReactNode } from 'react'

import type {} from '../host-types.js'
import { getText } from '../text.js'
import { BoardView } from '../views/board.js'
import {
  BOARD_SLOT,
  CHAT_SLOT,
  EmbeddedConversation,
  MirrorTab,
  MirrorTabTitle,
  PANEL_ID,
  TAB_ID,
  TutorMainPanel,
} from './index.js'

export interface WorkspaceActions {
  readonly openEmbeddedPanel: () => void
  readonly returnToHostChat: () => void
  readonly openMirrorTab: () => void
  readonly subscribeBoardFocus?: ((listener: () => void) => () => void) | undefined
}

function PanelIcon({ size, active }: { readonly size: number; readonly active: boolean }): ReactNode {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.6 : 1.3}
      aria-hidden="true"
    >
      <rect x="1.5" y="2.5" width="8" height="11" rx="1.5" />
      <rect x="10.5" y="2.5" width="4" height="11" rx="1.2" />
    </svg>
  )
}

export function registerWorkspaceSlots(ctx: Context, actions: WorkspaceActions): void {
  const uiSession = ctx.get('uiSession')
  const { openEmbeddedPanel, returnToHostChat, openMirrorTab, subscribeBoardFocus } = actions

  // 方案 B：右侧栏镜像 tab 类型（先注册类型，再注册 body 和 title）
  ctx.effect(() =>
    ctx.sidebarRightTabs.register({
      id: TAB_ID,
      kind: TAB_ID,
      title: () => getText().mirrorTabTitle,
      priority: 'extension',
    }),
  )

  // 左栏入口图标（点击打开方案 A 主面板）
  ctx.effect(() =>
    ctx.slots.inject('sidebar.panellist', () =>
      ctx.slots.register(
        {
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 42,
          label: () => getText().panelLabel,
        },
        PanelIcon,
      ),
    ),
  )

  // 方案 A：main 主面板（左白板 + 右嵌入当前会话）
  ctx.effect(() =>
    ctx.slots.inject('main', () =>
      ctx.slots.register(
        {
          name: 'main',
          key: PANEL_ID,
          children: {
            [BOARD_SLOT]: { kind: 'single', scope: 'session-maybe' },
            [CHAT_SLOT]: { kind: 'single', scope: 'session' },
          },
        },
        function BoundMainPanel(props: PropsRenderSlots<'dtutor.board' | 'dtutor.chat'>): ReactNode {
          return <TutorMainPanel {...props} uiSession={uiSession} subscribeBoardFocus={subscribeBoardFocus} />
        },
      ),
    ),
  )

  ctx.effect(() =>
    ctx.slots.inject(BOARD_SLOT, () =>
      ctx.slots.register(
        { name: BOARD_SLOT },
        function BoundBoardSlot(props: PropsRuntime<'dtutor.board'>): ReactNode {
          return (
            <BoardView
              sessionId={props.sessionId}
              variant={props.variant ?? 'embedded'}
              onReturnToChat={returnToHostChat}
              onOpenMirror={openMirrorTab}
            />
          )
        },
      ),
    ),
  )

  ctx.effect(() =>
    ctx.slots.inject(CHAT_SLOT, () =>
      ctx.slots.register({ name: CHAT_SLOT }, EmbeddedConversation),
    ),
  )

  // 方案 B：右侧栏镜像 tab body / title
  ctx.effect(() =>
    ctx.slots.inject('sidebar.right.pane.tab', () =>
      ctx.slots.register(
        { name: 'sidebar.right.pane.tab', key: TAB_ID },
        function BoundMirrorTab(props: PropsRuntime<'sidebar.right.pane.tab'>): ReactNode {
          return <MirrorTab {...props} onOpenEmbedded={openEmbeddedPanel} />
        },
      ),
    ),
  )

  ctx.effect(() =>
    ctx.slots.inject('sidebar.right.pane.tab.title', () =>
      ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, MirrorTabTitle),
    ),
  )
}
