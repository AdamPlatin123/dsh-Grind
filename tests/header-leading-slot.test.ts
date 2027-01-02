// @vitest-environment jsdom
/**
 * `conversation.header.leading` 是单例槽：其他插件（如 dsh-unlag）可能在默认 priority 0
 * 注册。Grind 必须用非 0 的 priority 才能完成注册，否则后注册会抛错并被 Cordis 回滚整个 fiber。
 */
import type { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it } from 'vitest'

import { type WorkspaceActions, registerWorkspaceSlots } from '../src/client/layout/slots.js'

interface SlotEntryOptions {
  readonly name?: string
  readonly priority?: number
  readonly registrant?: string
}

interface RegisteredSlotEntry {
  readonly options: SlotEntryOptions
}

interface SlotCoreLike {
  register(options: never, component: never): () => void
  entries(key: string): readonly RegisteredSlotEntry[]
  entriesOfSlot(key: string): readonly RegisteredSlotEntry[]
}

interface SlotCoreModule {
  readonly SlotCore: new () => SlotCoreLike
}

interface SlotBundleRegistration {
  readonly id: string
  readonly factory: (req: (spec: string) => unknown) => unknown
}

/** 真实 SlotCore 只在 `dsh-client-ui-slots/client` 的浏览器 bundle 工厂里导出；先截住工厂再取类。 */
async function loadSlotCore(): Promise<SlotCoreModule> {
  const holder = window as unknown as {
    __ModuleLoader__?: { load(registration: SlotBundleRegistration): void }
  }
  const capture: { registration?: SlotBundleRegistration } = {}
  holder.__ModuleLoader__ = {
    load(registration) {
      capture.registration = registration
    },
  }
  await import('@deepseek-ai/dsh-client-ui-slots/client')
  const registration = capture.registration
  expect(registration?.id).toBe('@deepseek-ai/dsh-client-ui-slots')
  const loaded = registration?.factory(() => ({})) as SlotCoreModule | undefined
  expect(typeof loaded?.SlotCore).toBe('function')
  if (loaded === undefined) throw new Error('SlotCore was not loaded')
  return loaded
}

const disposers: Array<() => void> = []
afterEach(() => {
  for (const dispose of disposers.splice(0).reverse()) dispose()
})

describe('conversation.header.leading registration', () => {
  it('uses priority 10 so a plugin registered at the default priority 0 does not make Grind throw', async () => {
    const { SlotCore } = await loadSlotCore()
    const core = new SlotCore()
    // 真实 SlotCore 要求槽位先由父条目的 children 表声明。
    disposers.push(
      core.register(
        { name: 'root', children: { 'conversation.header.leading': { kind: 'single', scope: 'root' } } } as never,
        (() => null) as never,
      ),
    )
    // 模拟 dsh-unlag 先在默认 priority 0 占住这个单例槽。
    disposers.push(
      core.register(
        { name: 'conversation.header.leading', priority: 0, registrant: 'dsh-unlag' } as never,
        (() => null) as never,
      ),
    )
    // 对照组：默认 priority 0 的第二次注册确实会抛错（修复前的行为）。
    expect(() =>
      core.register({ name: 'conversation.header.leading' } as never, (() => null) as never),
    ).toThrow(/already has a registration at priority 0/)

    const headerRegistrations: Array<{ readonly name: string; readonly priority?: number }> = []
    const ctx = {
      get: () => undefined,
      effect: (fn: () => void | (() => void) | Array<() => void>) => {
        const result = fn()
        if (typeof result === 'function') disposers.push(result)
        else if (Array.isArray(result)) disposers.push(...result)
      },
      sidebarRightTabs: { register: () => () => {} },
      slots: {
        inject: (_name: string, fn: () => (() => void) | Array<() => void>) => {
          const result = fn()
          return typeof result === 'function' ? result : () => {
            for (const dispose of result) dispose()
          }
        },
        register: (options: { readonly name: string; readonly priority?: number }, component: unknown) => {
          if (options.name !== 'conversation.header.leading') return () => {}
          headerRegistrations.push(options)
          return core.register(options as never, component as never)
        },
      },
    } as unknown as Context

    const actions = {
      openEmbeddedPanel: () => {},
      window: {},
      openable: { has: () => false },
      subscribeBoardFocus: () => () => {},
    } as unknown as WorkspaceActions

    expect(() => registerWorkspaceSlots(ctx, actions)).not.toThrow()

    expect(headerRegistrations).toHaveLength(1)
    expect(headerRegistrations[0]).toEqual({ name: 'conversation.header.leading', priority: 10 })
    const entries = core.entries('conversation.header.leading')
    expect(entries.map(entry => entry.options.priority ?? 0)).toEqual([0, 10])
    // 单例槽最低 priority 渲染：dsh-unlag 的 0 在前，Grind 的 10 错开优先级而不抛错。
    expect(core.entriesOfSlot('conversation.header.leading').map(entry => entry.options.priority ?? 0)).toEqual([0])
  })
})
