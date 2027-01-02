/** 单独给 DSH-Grind 选模型：存下来、开课时用上、用不了时说清楚。DSH 的模型服务是假的。 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'

import { boot } from './boot.js'

const EFFORTS = [{ id: 'off', name: 'Off' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }]
const PRO = { provider: 'kimi', model: 'k3', reasoningEffort: 'max' }

async function start(dir?: string) {
  const it = await boot(dir === undefined ? {} : { dir })
  const providers = [{ id: 'deepseek-official', name: 'DeepSeek' }, { id: 'kimi', name: 'Kimi' }, { id: 'down', name: 'Down' }]
  const catalog: Record<string, { id: string; name: string }[]> = { 'deepseek-official': [{ id: 'flash', name: 'Flash' }], kimi: [{ id: 'k3', name: 'Kimi K3' }, { id: 'plain', name: 'Plain' }] }
  const resolveModelInfo = vi.fn(async (_: string, id: string) => ({ ...(id === 'plain' ? {} : { reasoning: { efforts: EFFORTS, defaultEffort: 'high' } }) }))
  const listModels = vi.fn(async (provider: string) => { const models = catalog[provider]; if (!models) throw new Error('no answer'); return models })
  it.ctx.provide('llm' as never, {
    listProviders: () => providers, listModels,
    resolveModelInfo,
  } as never)
  it.ctx.provide('agentDefaultModel' as never, { currentSelection: () => ({ provider: 'deepseek-official', model: 'flash', reasoningEffort: 'high' }) } as never)
  it.ctx.provide('workspaceRegistry' as never, { get: () => ({ path: '/work' }), archivedSessionIds: [] } as never)
  const select = vi.fn()
  const create = vi.spyOn(it.ctx.get('agents')!, 'create').mockImplementation((async ({ sessionId }: { sessionId: string }) => ({ agent: { id: sessionId, model: { select } } })) as never)
  const room = () => it.call('/diagnostic-tutor/study/room', { workspaceId: 'w' })
  return { ...it, providers, catalog, listModels, resolveModelInfo, select, create, room, model: (body?: unknown) => it.call('/diagnostic-tutor/study/model', body), choices: () => it.call('/diagnostic-tutor/study/model/choices') }
}

it('没选过就跟着 DSH；选过的，以后新开的课都用它，重开 DSH 也还在', async () => {
  const first = await start()
  expect((await first.model()).body.own).toBeNull()
  await first.room()
  expect(first.create.mock.lastCall![0]).toMatchObject({ agentOptions: { provider: 'deepseek-official', model: 'flash', reasoningEffort: 'high' } })
  expect(first.select).not.toHaveBeenCalled()

  expect((await first.model({ own: PRO })).body.own).toEqual({ ...PRO, name: 'Kimi K3', effortName: 'Max' })
  await first.room()
  expect(first.create.mock.lastCall![0]).toMatchObject({ agentOptions: PRO })
  expect(first.select).toHaveBeenCalledWith(PRO)
  expect(await readFile(join(first.root, 'diagnostic-tutor', 'model.json'), 'utf8')).toContain('k3')
  await first.stop()

  const again = await start(first.root)
  // 主页一打开就要名字，不为这个去问每一家
  expect((await again.model()).body.own).toMatchObject({ name: 'Kimi K3' })
  expect(again.listModels).not.toHaveBeenCalled()
  await again.model({ own: null })
  await again.room()
  expect(again.create.mock.lastCall![0]).toMatchObject({ agentOptions: { model: 'flash' } })
})

it('列出每家的模型和档位；有一家没回话，别家照常', async () => {
  const { choices } = await start()
  expect((await choices()).body).toMatchObject({
    own: null, gone: false, dsh: { name: 'flash' },
    groups: [
      // DSH 自己的选择框不给这一家列「不思考」，这里也不列
      { id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'flash', name: 'Flash', efforts: [{ id: 'high', name: 'High' }, { id: 'max', name: 'Max' }] }] },
      { id: 'kimi', name: 'Kimi', models: [{ id: 'k3', efforts: EFFORTS }, { id: 'plain', efforts: [] }] },
    ],
  })
})

it('选过的用不了了：不开课，也不悄悄换成 DSH 的；清单一时问不到不算用不了', async () => {
  const { model, choices, room, create, providers, catalog } = await start()
  await model({ own: PRO })
  const kimi = catalog.kimi!
  delete catalog.kimi
  expect((await room()).status).toBe(200)
  create.mockClear()

  catalog.kimi = kimi.slice(1)
  expect((await choices()).body.gone).toBe(true)
  expect(await room()).toMatchObject({ status: 503, body: { error: { code: 'model-gone' } } })
  catalog.kimi = kimi
  providers.splice(1, 1)
  expect(await room()).toMatchObject({ status: 503, body: { error: { code: 'model-gone' } } })
  expect(create).not.toHaveBeenCalled()
  await model({ own: null })
  expect((await room()).status).toBe(200)
})

it('排课备课和平时回答各选一档：一起存，新开的课只带排课备课那一档；没有的档位存不进去', async () => {
  const it = await start()
  const both = { ...PRO, answerEffort: 'high' }
  expect((await it.model({ own: both })).body.own).toEqual({ ...both, name: 'Kimi K3', effortName: 'Max', answerName: 'High' })
  await it.room()
  expect(it.select).toHaveBeenLastCalledWith(PRO)
  expect((await it.model({ own: { ...PRO, answerEffort: 'ultra' } })).status).toBe(409)
  await it.stop()
  expect((await (await start(it.root)).model()).body.own).toMatchObject(both)
})

it('没有的模型、没有的档位存不进去，原来选的还在；存坏了的当没选过', async () => {
  const { model, root, stop } = await start()
  await model({ own: PRO })
  expect((await model({ own: { provider: 'kimi', model: 'nope' } })).status).toBe(409)
  expect((await model({ own: { ...PRO, reasoningEffort: 'ultra' } })).status).toBe(409)
  expect((await model({ own: { provider: 'kimi' } })).status).toBe(400)
  expect((await model({})).status).toBe(400)
  expect((await model()).body.own).toMatchObject(PRO)
  await stop()
  await writeFile(join(root, 'diagnostic-tutor', 'model.json'), '{"provider":')
  expect((await (await start(root)).model()).body.own).toBeNull()
})

it('同一次打开选择框时，列表、默认模型和已选模型共用同一份清单快照', async () => {
  const { model, choices, listModels, resolveModelInfo } = await start()
  await model({ own: PRO })
  let listReads = 0
  listModels.mockImplementation(async (provider) => {
    if (provider !== PRO.provider) return provider === 'deepseek-official' ? [{ id: 'flash', name: 'Flash' }] : []
    listReads += 1
    return listReads === 1 ? [{ id: 'k3', name: 'Kimi K3' }] : [{ id: 'plain', name: 'Plain' }]
  })
  let infoReads = 0
  resolveModelInfo.mockImplementation(async (provider, id) => {
    if (provider !== PRO.provider || id !== PRO.model) return { name: id === 'flash' ? 'Flash' : undefined }
    const effort = ++infoReads === 1 ? 'max' : 'off'
    return { reasoning: { efforts: [{ id: effort, name: effort }], defaultEffort: effort } }
  })
  const first = (await choices()).body
  expect(first).toMatchObject({ gone: false, dsh: { name: 'Flash' }, groups: [{ id: 'deepseek-official' }, { id: 'kimi', models: [{ id: 'k3', efforts: [{ id: 'max' }] }] }] })
  expect([listReads, infoReads]).toEqual([1, 1])
  expect(resolveModelInfo.mock.calls.filter(([p, id]) => p === 'deepseek-official' && id === 'flash')).toHaveLength(1)
  expect((await choices()).body.gone).toBe(true)
  expect(listReads).toBe(2)
})

it('保存带平时回答档位的模型时，两档只查一次清单与档位且同步异常不外泄', async () => {
  const { model, choices, listModels, resolveModelInfo } = await start()
  let listReads = 0
  let infoReads = 0
  listModels.mockImplementation(async (provider) => {
    if (provider !== PRO.provider) throw new Error('down')
    return ++listReads === 1 ? [{ id: 'k3', name: 'Kimi K3' }] : []
  })
  resolveModelInfo.mockImplementation(async (provider, id) => {
    if (provider !== PRO.provider || id !== PRO.model) return {}
    return ++infoReads === 1
      ? { reasoning: { efforts: [{ id: 'max', name: 'Max' }, { id: 'high', name: 'High' }], defaultEffort: 'high' } }
      : { reasoning: { efforts: [{ id: 'off', name: 'Off' }], defaultEffort: 'off' } }
  })
  const saved = await model({ own: { ...PRO, answerEffort: 'high' } })
  expect(saved.status).toBe(200)
  expect(saved.body.own).toMatchObject({ ...PRO, answerEffort: 'high', effortName: 'Max', answerName: 'High' })
  expect([listReads, infoReads]).toEqual([1, 1])

  listModels.mockImplementation(() => { throw new Error('sync list error') })
  resolveModelInfo.mockImplementation(() => { throw new Error('sync info error') })
  expect((await choices()).body).toMatchObject({ gone: false, groups: [] })
  expect((await model({ own: PRO })).status).toBe(200)
})

it('模型信息超时落在晚到的窗口里时，列表展示与已选判定仍保持同一超时边界', async () => {
  vi.useFakeTimers()
  try {
    const { model, choices, listModels, resolveModelInfo } = await start()
    await model({ own: PRO })
    listModels.mockImplementation((provider) => new Promise((resolve) => {
      setTimeout(() => resolve(provider === PRO.provider ? [{ id: 'k3', name: 'Kimi K3' }] : []), 1000)
    }))
    resolveModelInfo.mockImplementation((provider, id) => new Promise((resolve) => {
      setTimeout(() => resolve(provider === PRO.provider && id === PRO.model
        ? { reasoning: { efforts: [{ id: 'low', name: 'Low' }], defaultEffort: 'low' } }
        : {}), 4300)
    }))
    const pending = choices()
    await vi.advanceTimersByTimeAsync(5000)
    const body = (await pending).body
    expect(body.gone).toBe(false)
    expect(body.groups).toEqual([{ id: 'kimi', name: 'Kimi', models: [{ id: 'k3', name: 'Kimi K3', efforts: [] }] }])

    // 两档共用单次超时结果；信息超时不可用时沿用原有宽容策略，不再二次查询
    listModels.mockImplementation(async (provider) => (provider === PRO.provider ? [{ id: 'k3', name: 'Kimi K3' }] : []))
    let infoCalls = 0
    resolveModelInfo.mockImplementation(() => {
      infoCalls += 1
      return new Promise((resolve) => {
        setTimeout(() => resolve({ reasoning: { efforts: [{ id: 'low', name: 'Low' }], defaultEffort: 'low' } }), 4300)
      })
    })
    const saving = model({ own: { provider: 'kimi', model: 'k3', reasoningEffort: 'invalid', answerEffort: 'low' } })
    await vi.advanceTimersByTimeAsync(5000)
    const saved = await saving
    expect(saved.status).toBe(200)
    expect(saved.body.own).toMatchObject({ effortName: 'invalid', answerName: 'low' })
    expect(infoCalls).toBe(1)
  } finally {
    vi.useRealTimers()
  }
})
