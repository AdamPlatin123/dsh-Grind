/**
 * dsh-diagnostic-tutor v2 — 浏览器端入口。
 *
 * 宿主纪律：
 *   1. 只用具名导出（不用默认导出）。
 *   2. 所有 `@deepseek-ai/*` 仅用 `import type`，绝不拉入第二份宿主运行时。
 *   3. 注册：左栏图标 `sidebar.panellist`、`main` 主面板（方案 A 嵌入布局）、
 *      右侧栏 tab（方案 B 镜像退路）、`tool.call.toolview`（`tutor_ask` / `tutor_judge` / `tutor_blueprint`）。
 */
import type { Context } from '@deepseek-ai/cordis'
import type { PropsRenderSlots, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { ReactNode } from 'react'

import type {} from './host-types.js'
import {
  BOARD_SLOT,
  CHAT_SLOT,
  EmbeddedConversation,
  MirrorTab,
  MirrorTabTitle,
  PANEL_ID,
  TAB_ID,
  TutorMainPanel,
} from './layout/index.js'
import { bindHostLocale, getText } from './text.js'
import { BoardView } from './views/board.js'
import { mountQuestionRow } from './views/question-row.js'
import { TutorAskToolView, TutorBlueprintToolView, TutorJudgeToolView } from './views/toolviews.js'

export const name = 'diagnostic-tutor-client'
export const inject = ['slots', 'layout', 'sidebarRightTabs', 'uiSession']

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

export function apply(ctx: Context): void {
  const layout = ctx.get('layout')
  const uiSession = ctx.get('uiSession')

  // 界面语言跟随宿主 ctx.locale
  ctx.effect(() =>
    bindHostLocale({
      get: (serviceName) => ctx.get(serviceName as never),
      on: (event, listener) =>
        (ctx.on as unknown as (e: string, fn: (p?: { readonly active?: string }) => void) => () => void)(
          event,
          listener,
        ),
    }),
  )

  type PanelRef = Parameters<NonNullable<typeof layout>['selectPanel']>[0]
  const panelRef = PANEL_ID as unknown as NonNullable<PanelRef>

  const openEmbeddedPanel = (): void => {
    layout?.selectPanel(panelRef)
  }

  const returnToHostChat = (): void => {
    layout?.selectPanel(null)
  }

  const openMirrorTab = (attempt = 0): void => {
    if (attempt === 0) layout?.selectPanel(null)
    const sidebarRight = ctx.get('sidebarRight')
    if (!sidebarRight) return
    try {
      sidebarRight.openTab(TAB_ID)
    } catch {
      if (attempt < 8) setTimeout(() => openMirrorTab(attempt + 1), 300)
    }
  }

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
          return <TutorMainPanel {...props} uiSession={uiSession} />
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
              onOpenMirror={() => openMirrorTab(0)}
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

  // 对话流内的导师工具卡片（嵌入对话与宿主原对话共用）；大纲卡片的「在白板查看」打开方案 A 主面板
  ctx.effect(() =>
    ctx.slots.inject('tool.call.toolview', () => [
      ctx.slots.register({ name: 'tool.call.toolview', key: 'tutor_ask' }, TutorAskToolView),
      ctx.slots.register({ name: 'tool.call.toolview', key: 'tutor_judge' }, TutorJudgeToolView),
      ctx.slots.register(
        { name: 'tool.call.toolview', key: 'tutor_blueprint' },
        function BoundBlueprintToolView(props: PropsRuntime<'tool.call.toolview'>): ReactNode {
          return <TutorBlueprintToolView {...props} onOpenBoard={openEmbeddedPanel} />
        },
      ),
    ]),
  )

  // 方案 D：可选挂接 uiConversation，将问题卡片提升为不被回合折叠的 turn 级对话行
  mountQuestionRow(ctx)
}
