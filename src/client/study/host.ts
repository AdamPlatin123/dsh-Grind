/**
 * 用宿主的公开服务新建、打开对话。
 *
 * 宿主切换对话时会把主区换回普通对话页（rc.5 `uiWorkspace.replaceMain` → `layout.selectPanel(null)`），
 * 所以每次切完都要再把学习面板请回来。
 */
import type { Context } from '@deepseek-ai/cordis'

import type { HostSessionSummary, HostUiSessionService } from '../host-types.js'
import { post } from '../request.js'
import { NoWorkspaceError } from './state.js'
import type { StudyHost } from './state.js'

interface Snapshot<T> { getSnapshot(): T; subscribe(listener: () => void): () => void }
export interface HostWorkspaces {
  readonly list: Snapshot<{ readonly phase?: string; readonly items: readonly { readonly workspaceId: string; readonly sessionIds: readonly string[] }[]; readonly archivedSessionIds: readonly string[] }>
}
export interface HostSessions {
  readonly list: Snapshot<{ readonly phase?: string; readonly byId: Readonly<Record<string, HostSessionSummary | undefined>> }>
  /** 不指明现成的空白对话，宿主就一定新建一个（rc.5 `ISessions.create`）。 */
  create?(options: { readonly workspaceId: string }): Promise<string>
}

// 这两个服务没有公开的浏览器端类型；`sessions` 在宿主端还有一个同名但不同的服务，所以不写进全局类型
const sessionList = (ctx: Context): HostSessions['list'] | undefined => (ctx.get('sessions') as unknown as HostSessions | undefined)?.list
const workspaceList = (ctx: Context): HostWorkspaces['list'] | undefined => (ctx.get('workspaces' as never) as HostWorkspaces | undefined)?.list

/** 全新安装时，宿主要先建好默认工作区，比页面出现晚一点。 */
const READY_LIMIT_MS = 4000

export function createStudyHost(ctx: Context, showPanel: () => void): StudyHost {
  /** 宿主端建的对话，通知比回话晚到一步；列表里还没有就切过去，宿主会报错（rc.5 `sessions.retain`）。 */
  const listed = (sessionId: string): Promise<void> => new Promise((resolve, reject) => {
    const list = sessionList(ctx)
    const here = (): boolean => list?.getSnapshot().byId[sessionId] !== undefined
    if (!list || here()) return resolve()
    const stop = list.subscribe(() => { if (here()) { clearTimeout(timer); stop(); resolve() } })
    const timer = setTimeout(() => { stop(); reject(new Error('the new conversation never showed up')) }, READY_LIMIT_MS)
  })
  const currentSession = (): string | undefined =>
    (ctx.get('uiSession') as HostUiSessionService | undefined)?.adapter?.current.getSnapshot().key || undefined
  return {
    currentSession,
    showPanel,
    isBlank: (sessionId) => sessionList(ctx)?.getSnapshot().byId[sessionId]?.blank === true,
    canOpen: openableSessions(ctx).has,
    openSession: (sessionId) => ctx.get('uiWorkspace')?.openSession?.(sessionId),
    ready: () => new Promise((resolve) => {
      const lists = [workspaceList(ctx), sessionList(ctx)]
      const finish = (): void => { clearTimeout(timer); for (const stop of stops) stop?.(); resolve() }
      const look = (): void => {
        if (lists.every((list) => list?.getSnapshot().phase === 'ready') && workspaceList(ctx)?.getSnapshot().items.length) finish()
      }
      const timer = setTimeout(finish, READY_LIMIT_MS)
      const stops = lists.map((list) => list?.subscribe(look))
      look()
    }),
    newSession: async () => {
      const items = workspaceList(ctx)?.getSnapshot().items ?? []
      const current = currentSession()
      const workspace = items.find(({ sessionIds }) => current !== undefined && sessionIds.includes(current)) ?? items[0]
      if (!workspace) throw new NoWorkspaceError('open a workspace first')
      // 课有自己的对话，左栏里不出现。这一版宿主给不了，才退回到新建一个普通对话
      const own = await post<{ sessionId?: string }>('/room', { workspaceId: workspace.workspaceId }, 'study').catch(() => undefined)
      if (own?.sessionId) { await listed(own.sessionId); return own.sessionId }
      // 宿主自己的「新对话」（`openWorkspace`）会先找现成的空白对话来用，所以直接建
      const sessions = ctx.get('sessions') as unknown as HostSessions | undefined
      if (!sessions?.create) throw new Error('this host cannot create a conversation')
      return sessions.create({ workspaceId: workspace.workspaceId })
    },
  }
}

/** 对话已经归档或删除的主题打不开，主页不列。对话列表还没读到时先当都在。 */
export function openableSessions(ctx: Context): Snapshot<string> & { has(sessionId: string): boolean } {
  const has = (sessionId: string): boolean => {
    const sessions = sessionList(ctx)?.getSnapshot()
    if (sessions?.phase !== 'ready') return true
    return sessions.byId[sessionId] !== undefined && workspaceList(ctx)?.getSnapshot().archivedSessionIds.includes(sessionId) !== true
  }
  return {
    has,
    subscribe: (listener) => {
      const stops = [sessionList(ctx)?.subscribe(listener), workspaceList(ctx)?.subscribe(listener)]
      return () => { for (const stop of stops) stop?.() }
    },
    // 只在对话增减、归档时变化，免得别的对话一动主页就重画
    getSnapshot: () => {
      const sessions = sessionList(ctx)?.getSnapshot()
      return `${sessions?.phase ?? ''}|${Object.keys(sessions?.byId ?? {}).length}|${workspaceList(ctx)?.getSnapshot().archivedSessionIds.length ?? 0}`
    },
  }
}
