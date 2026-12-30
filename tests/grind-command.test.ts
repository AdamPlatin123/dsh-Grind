import { describe, expect, it, vi } from 'vitest'

import { parseGrind, startGrindIntake } from '../src/host/grind-command.js'

describe('/grind 只读用户主动写的科目与要求', () => {
  it('保留原话和要求，取第一句当课程记录名', () => {
    expect(parseGrind('  植物学，我零基础，想这周每天学半小时；重点认校园植物  ')).toEqual({ ok: true, brief: '植物学，我零基础，想这周每天学半小时；重点认校园植物', topic: '植物学' })
    expect(parseGrind('Linear algebra: prove things, not just calculate')).toMatchObject({ ok: true, topic: 'Linear algebra: prove things' })
    expect(parseGrind('　植物学\n老师讲课快，想周末补一遍')).toEqual({ ok: true, brief: '植物学\n老师讲课快，想周末补一遍', topic: '植物学' })
  })
  it('空白和过长都给明确错误，不截断成半句', () => {
    expect(parseGrind('   \n')).toMatchObject({ ok: false })
    const long = '植物学' + '要求'.repeat(200)
    expect(parseGrind(long)).toEqual({ ok: false, text: '主题和要求最多 300 字，请精简后再发。' })
  })
})

function fixture(options: { has?: boolean; active?: string | undefined; live?: boolean; prompted?: boolean } = {}) {
  const start = vi.fn(async () => ({}))
  const erase = vi.fn(async () => {})
  const wake = vi.fn((_sessionId: string, _text: string) => ({ prompted: options.prompted !== false }))
  const ctx = { get: (name: string) => name === 'agents' ? { get: () => options.live === false ? undefined : {} } : undefined } as never
  const side = { store: { has: () => options.has === true, start, erase }, wake } as never
  return { ctx, intake: { side, active: () => options.active }, start, erase, wake }
}

describe('在当前对话进入已有摸底流程，不自动覆盖或留空课', () => {
  it('成功：写 brief，发首轮导师消息，由现有学习状态进入课程', async () => {
    const f = fixture()
    const result = await startGrindIntake(f.ctx, f.intake, 's1', '植物学，零基础，想这周每天学半小时')
    expect(result.kind).toBe('success')
    expect(f.start).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 's1', kind: 'long', topic: '植物学', brief: '植物学，零基础，想这周每天学半小时', locale: 'zh' }))
    expect(f.wake).toHaveBeenCalledWith('s1', expect.stringContaining('植物学，零基础，想这周每天学半小时'))
    expect(f.wake.mock.calls[0]![1]).toContain('先出几道选择题')
  })
  it('已有课程或别的模式：拒绝且什么都不改', async () => {
    const has = fixture({ has: true }); expect((await startGrindIntake(has.ctx, has.intake, 's1', '植物学')).kind).toBe('error'); expect(has.start).not.toHaveBeenCalled(); expect(has.wake).not.toHaveBeenCalled()
    const busy = fixture({ active: 'teach' }); expect((await startGrindIntake(busy.ctx, busy.intake, 's1', '植物学')).kind).toBe('error'); expect(busy.start).not.toHaveBeenCalled(); expect(busy.wake).not.toHaveBeenCalled()
  })
  it('没有活着的 agent 不创建；唤醒失败就回滚新课程记录', async () => {
    const off = fixture({ live: false }); expect((await startGrindIntake(off.ctx, off.intake, 's1', '植物学')).kind).toBe('error'); expect(off.start).not.toHaveBeenCalled()
    const bad = fixture({ prompted: false }); expect((await startGrindIntake(bad.ctx, bad.intake, 's1', '植物学')).kind).toBe('error'); expect(bad.start).toHaveBeenCalledTimes(1); expect(bad.erase).toHaveBeenCalledWith('s1')
  })
  it('空参数不创建任何东西', async () => {
    const f = fixture(); expect((await startGrindIntake(f.ctx, f.intake, 's1', '  ')).kind).toBe('error'); expect(f.start).not.toHaveBeenCalled(); expect(f.wake).not.toHaveBeenCalled()
  })
})
