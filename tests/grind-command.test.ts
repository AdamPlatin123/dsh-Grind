import { beforeEach, describe, expect, it } from 'vitest'

import { clearGrindIntakes, parseGrind, registerGrindCommand, takeGrindIntake } from '../src/host/grind-command.js'

interface Definition {
  readonly name: string
  readonly description: string
  readonly input: { readonly hint: string }
  readonly recordInput: boolean
  readonly handler: (invocation: { readonly rawInput: string; readonly agent: { readonly id: string } }) => { readonly kind: 'success' | 'error'; readonly text: string }
}

function command(): Definition {
  let captured: Definition | undefined
  const commands = { register: (definition: Definition): () => void => { captured = definition; return () => {} } }
  const scope = { get: () => commands, effect: (fn: () => () => void): void => { fn() } }
  const ctx = { inject: (_deps: unknown, fn: (target: typeof scope) => void): void => { fn(scope) } }
  registerGrindCommand(ctx as never)
  if (!captured) throw new Error('command was not registered')
  return captured
}

const call = (definition: Definition, id: string, rawInput: string) => definition.handler({ rawInput, agent: { id } })

beforeEach(() => { clearGrindIntakes() })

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

describe('/grind 命令只暂存预填意图，不创建课程', () => {
  it('注册为带输入提示的宿主命令，且不把原话再记进命令日志', () => {
    const definition = command()
    expect(definition.name).toBe('grind')
    expect(definition.input.hint).toContain('科目与要求')
    expect(definition.recordInput).toBe(false)
  })

  it('合法输入按对话暂存，领取一次就清掉；回执不回显原话', () => {
    const definition = command()
    const result = call(definition, 's1', ' 植物学，我零基础，想这周每天学半小时 ')
    expect(result.kind).toBe('success')
    expect(result.text).not.toContain('零基础')
    expect(takeGrindIntake('s1')).toEqual({ topic: '植物学', brief: '植物学，我零基础，想这周每天学半小时' })
    expect(takeGrindIntake('s1')).toBeUndefined()

    call(definition, 's1', '化学')
    call(definition, 's2', '物理')
    expect(takeGrindIntake('s2')).toEqual({ topic: '物理', brief: '物理' })
    expect(takeGrindIntake('s1')).toEqual({ topic: '化学', brief: '化学' })
  })

  it('空参数和超长输入只报错，不留下待领取的意图', () => {
    const definition = command()
    expect(call(definition, 's1', '  ')).toMatchObject({ kind: 'error' })
    expect(call(definition, 's1', '植物学' + '要求'.repeat(200))).toMatchObject({ kind: 'error' })
    expect(takeGrindIntake('s1')).toBeUndefined()
  })
})
