import type { Context } from '@deepseek-ai/cordis'
import { describe, expect, it, vi } from 'vitest'

import { NoRoomError, openRoom, workspaceDirectory } from '../src/host/room.js'

const services = (extra: Record<string, unknown> = {}) => {
  const select = vi.fn()
  const create = vi.fn(async (options: { sessionId: string }) => ({ agent: { id: options.sessionId, model: { select } } }))
  const all: Record<string, unknown> = {
    agents: { create },
    workspaceRegistry: { get: (id: string) => (id === 'w1' ? { path: '/work' } : undefined) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm', reasoningEffort: 'high' }) },
    agentPresets: { resolve: async () => ({ id: 'standard' }), mount: vi.fn() },
    ...extra,
  }
  return { create, select, ctx: { get: (name: string) => all[name] } as unknown as Context }
}

describe('a course has its own conversation', () => {
  it('is marked so the host leaves it out of the sidebar, and carries no parent', async () => {
    const { create, select, ctx } = services()
    const id = await openRoom(ctx, 'w1')
    expect(id).toMatch(/^session-/)
    expect(create.mock.calls[0]?.[0]).toMatchObject({ sessionId: id, meta: { cwd: '/work', origin: 'side', agentPreset: 'standard' }, agentOptions: { provider: 'p', model: 'm', reasoningEffort: 'high' } })
    // 跟着 DSH 的不另外记，还没开讲时 DSH 换了默认，它也跟着换
    expect(select).not.toHaveBeenCalled()
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('meta.parentSession')
  })
  it('belongs to the host, so stopping the plugin for an update does not take it away', async () => {
    const own = services()
    const root = services()
    const id = await openRoom(Object.assign(own.ctx, { [Symbol.for('cordis.root')]: root.ctx }), 'w1')
    expect(root.create.mock.calls[0]?.[0]).toMatchObject({ sessionId: id })
    expect(own.create).not.toHaveBeenCalled()
  })
  it('uses the model chosen for DSH-Grind, and writes it into the conversation', async () => {
    const { create, select, ctx } = services()
    const own = { provider: 'q', model: 'n', reasoningEffort: 'max' }
    await openRoom(ctx, 'w1', own)
    expect(create.mock.calls[0]?.[0]).toMatchObject({ agentOptions: own })
    expect(select).toHaveBeenCalledWith(own)
    await openRoom(ctx, 'w1', { provider: 'q', model: 'n' })
    // 没选档位就让模型用自己的默认，不把 DSH 那一档带过来
    expect(create.mock.calls[1]?.[0]).not.toHaveProperty('agentOptions.reasoningEffort')
  })
  it('asks a 0.4 host for the main folder of the workspace environment', async () => {
    const mainDirectory = vi.fn((id: string) => `/env/${id}`)
    const { create, ctx } = services({ workspaceRegistry: { get: (id: string) => (id === 'w1' ? { defaultEnvironmentId: 'e1' } : undefined), environments: { mainDirectory } } })
    await openRoom(ctx, 'w1')
    expect(create.mock.calls[0]?.[0]).toMatchObject({ meta: { cwd: '/env/e1', origin: 'side' } })
    await expect(openRoom(ctx, 'gone')).rejects.toThrow(NoRoomError)
    expect(mainDirectory).toHaveBeenCalledOnce()
  })
  it('resolves a workspace folder for listing with the same rules as opening a room', () => {
    const mainDirectory = vi.fn((id: string) => `/env/${id}`)
    const { ctx } = services({ workspaceRegistry: { get: (id: string) => id === 'w1' ? { path: '/work' } : id === 'w2' ? { defaultEnvironmentId: 'e1' } : undefined, environments: { mainDirectory } } })
    expect(workspaceDirectory(ctx, 'w2')).toBe('/env/e1')
    expect(workspaceDirectory(ctx, 'w1')).toBe('/work')
    expect(workspaceDirectory(ctx, 'gone')).toBeUndefined()
    expect(mainDirectory.mock.calls).toEqual([['e1']])
  })
  it('teaches in a mode where the tutor can call its tools, whatever DSH defaults to', async () => {
    const used = async (usual: string, has: readonly string[] = ['standard']) => {
      const mount = vi.fn()
      const resolve = async (id = usual) => { if (id !== usual && !has.includes(id)) throw new Error('agent-preset/not-found'); return { id } }
      const { create, ctx } = services({ agentPresets: { resolve, mount } })
      await openRoom(ctx, 'w1')
      const { meta, setup } = create.mock.calls[0]![0] as unknown as { meta: { agentPreset: string }; setup: (ctx: unknown) => Promise<void> }
      return { preset: meta.agentPreset, setup, mount }
    }
    // 0.4.1 的默认是智能体模式，只让导师写程序去调工具；聊天模式只留联网工具
    expect((await used('ptc')).preset).toBe('standard')
    expect((await used('chat')).preset).toBe('standard')
    // 学习者自己配的照他的；以后没有传统模式了，也还开得了课
    expect((await used('my-own')).preset).toBe('my-own')
    expect((await used('ptc', [])).preset).toBe('ptc')
  })
  it('works without presets, and says so when the host cannot do it', async () => {
    const { create, ctx } = services({ agentPresets: undefined })
    await openRoom(ctx, 'w1')
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('meta.agentPreset')
    await expect(openRoom(ctx, 'gone')).rejects.toThrow(NoRoomError)
    await expect(openRoom(services({ agentDefaultModel: undefined }).ctx, 'w1')).rejects.toThrow(NoRoomError)
  })
})
