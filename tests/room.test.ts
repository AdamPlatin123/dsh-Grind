import type { Context } from '@deepseek-ai/cordis'
import { describe, expect, it, vi } from 'vitest'

import { NoRoomError, openRoom } from '../src/host/room.js'

const services = (extra: Record<string, unknown> = {}) => {
  const create = vi.fn(async (options: { sessionId: string }) => ({ agent: { id: options.sessionId } }))
  const all: Record<string, unknown> = {
    agents: { create },
    workspaceRegistry: { get: (id: string) => (id === 'w1' ? { path: '/work' } : undefined) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm', reasoningEffort: 'high' }) },
    agentPresets: { resolve: async () => ({ id: 'standard' }), mount: vi.fn() },
    ...extra,
  }
  return { create, ctx: { get: (name: string) => all[name] } as unknown as Context }
}

describe('a course has its own conversation', () => {
  it('is marked so the host leaves it out of the sidebar, and carries no parent', async () => {
    const { create, ctx } = services()
    const id = await openRoom(ctx, 'w1')
    expect(id).toMatch(/^session-/)
    expect(create.mock.calls[0]?.[0]).toMatchObject({ sessionId: id, meta: { cwd: '/work', origin: 'side', agentPreset: 'standard' }, agentOptions: { provider: 'p', model: 'm' } })
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('meta.parentSession')
  })
  it('belongs to the host, so stopping the plugin for an update does not take it away', async () => {
    const own = services()
    const root = services()
    const id = await openRoom(Object.assign(own.ctx, { [Symbol.for('cordis.root')]: root.ctx }), 'w1')
    expect(root.create.mock.calls[0]?.[0]).toMatchObject({ sessionId: id })
    expect(own.create).not.toHaveBeenCalled()
  })
  it('asks a 0.4 host for the main folder of the workspace environment', async () => {
    const mainDirectory = vi.fn((id: string) => `/env/${id}`)
    const { create, ctx } = services({ workspaceRegistry: { get: (id: string) => (id === 'w1' ? { defaultEnvironmentId: 'e1' } : undefined), environments: { mainDirectory } } })
    await openRoom(ctx, 'w1')
    expect(create.mock.calls[0]?.[0]).toMatchObject({ meta: { cwd: '/env/e1', origin: 'side' } })
    await expect(openRoom(ctx, 'gone')).rejects.toThrow(NoRoomError)
    expect(mainDirectory).toHaveBeenCalledOnce()
  })
  it('works without presets, and says so when the host cannot do it', async () => {
    const { create, ctx } = services({ agentPresets: undefined })
    await openRoom(ctx, 'w1')
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('meta.agentPreset')
    await expect(openRoom(ctx, 'gone')).rejects.toThrow(NoRoomError)
    await expect(openRoom(services({ agentDefaultModel: undefined }).ctx, 'w1')).rejects.toThrow(NoRoomError)
  })
})
