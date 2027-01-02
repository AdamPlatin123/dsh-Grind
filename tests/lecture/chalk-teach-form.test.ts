import { describe, expect, it } from 'vitest'
import { assertObjectJsonSchema, parameterSchemaSpecToJsonSchema, projectToolSchema, validateJsonSchemaValue } from '@deepseek-ai/dsh-tools'
import type { ParameterSchemaSpec } from '@deepseek-ai/dsh-tools'
import { teachParameters } from '../../src/host/lecture/teach-form.js'
import { expected, toSpec } from '../../src/host/lecture/tool-spec.js'
import { unpackDraft } from '../../src/host/lecture/unpack.js'
import { TeachArgsSchema } from '../../src/model/lecture/schema.js'
import { checkSteps } from '../../src/model/lecture/check.js'

function declared() {
  const { parameters } = projectToolSchema({
    name: 'whiteboard_teach', description: '', parameters: teachParameters(),
    output: { schema: {}, render: () => [] }, execute: async () => null,
  }, true)
  assertObjectJsonSchema(parameters)
  return parameters
}

describe('whiteboard_teach as projected by DSH', () => {
  it('keeps the previous wire constraints and all actions, with one small syntax guide', () => {
    const form = declared()
    const baseline = parameterSchemaSpecToJsonSchema((expected(expected(toSpec(TeachArgsSchema), 'card', 'see'), 'card', 'needs') as { properties: ParameterSchemaSpec }).properties)
    const bare = JSON.stringify(form, (key, value) => key === 'description' || key === 'examples' ? undefined : value)
    const previous=JSON.parse(bare)
    const {repair}=previous.properties
    delete previous.properties.repair
    for(const action of previous.properties.steps.items.properties.do.oneOf){
      // 选错再练那一栏收的时候放宽，给导师看的写全
      if(action.properties.type.const==='ask'){
        expect(Object.keys(action.properties.fixes.items.properties)).toEqual(['for','follow'])
        expect(Object.keys(action.properties.fixes.items.properties.follow.properties)).toEqual(['question','options','answer','replies'])
        action.properties.fixes.items.properties={}
      }
      if(!['chalk','revise'].includes(action.properties.type.const))continue
      expect(action.properties.at.oneOf[1]).toEqual({type:'string'})
      action.properties.at=action.properties.at.oneOf[0]
    }
    expect(previous).toEqual(baseline)
    expect(repair).toEqual({type:'string'})
    expect(form.required).not.toContain('repair')
    expect(JSON.stringify(form).length - bare.length).toBeLessThan(3200)
    const steps = form.properties!.steps!.items!.properties!
    expect(form.properties!.kind!.description).toContain('answer')
    expect(form.properties!.covers!.description).toContain('1-based')
    expect(steps.say!.description).toContain('400')
    expect(steps.do!.description).toContain('do.type')
    const action = (name: string) => steps.do!.oneOf!.find(a => a.properties?.type?.const === name)!.properties!
    for (const field of [action('chalk').parts, action('revise').add, action('revise').set]) {
      expect(field!.description).toContain('number[] or string[]')
      expect(field!.items!.additionalProperties).toBe(true)
    }
    expect(action('revise').target!.description).toContain('board id')
    expect(action('fill').col!.description).toContain('1-based')
    expect(action('ask').question!.description).toContain('final step')
  })

  it('advertises a runnable sequence with real part edits and a separate question', () => {
    const form = declared()
    const examples = form.properties!.steps!.examples
    if (!Array.isArray(examples)) throw new Error('Missing steps example')
    const draft = { kind: 'lesson', title: 'Connections', steps: examples[0] }
    expect(validateJsonSchemaValue(form, draft)).toEqual([])
    const { steps } = TeachArgsSchema.parse(draft)
    expect(steps.map(s => s.do?.type)).toEqual(['chalk', 'revise', 'revise', 'ask'])
    expect(checkSteps({ kind: 'lesson', steps, onBoard: new Map(), checkTex: () => null })).toEqual([])
  })

  it('allows a recoverable nested board action to reach the host but refuses arbitrary nested data there', () => {
    const part = { id: 't', kind: 'table', rows: [['x', 'y'], ['1', '2']] }
    const draft = { kind: 'lesson', title: '数表', steps: [
      { say: '看一组数。', do: { type: 'chalk', id: 'frame', domain: 'math', parts: [part] } },
    ] }
    expect(validateJsonSchemaValue(declared(), draft)).toEqual([])
    expect(TeachArgsSchema.safeParse(draft).success).toBe(false)
    expect(TeachArgsSchema.parse(unpackDraft(draft)).steps[0]!.do?.type).toBe('table')
    const bad = { ...draft, steps: [{ say: '其它。', do: { ...draft.steps[0]!.do, parts: [{ ...part, extra: {} }] } }] }
    expect(TeachArgsSchema.safeParse(unpackDraft(bad)).success).toBe(false)
  })
})

import { mendAction } from '../../src/host/lecture/mend.js'
import { resolveEdits } from '../../src/host/lecture/board-references.js'
import type { Action, Chalk, Schematic, Step } from '../../src/model/lecture/types.js'

it('现场电路只合并相同量同单位的重复标注。不同单位、冲突和备注留给原校验',()=>{
  const power={kind:'source',id:'V',a:'p',b:'0',value:24,note:'24 V'}
  const load={kind:'lamp',id:'L',a:'p',b:'0',value:8,note:'8.0 Ω'}
  const branch={kind:'resistor',id:'R',a:'p',b:'0',value:3,note:'3 Ω'}
  const raw:Chalk={type:'chalk',domain:'circuit',id:'net',parts:[power,load]}
  const change={type:'revise' as const,target:raw.id,add:[branch]}
  const run=(...acts:Action[])=>resolveEdits(acts.map(a=>({say:'看这条支路。',do:a})),new Map(),new Set())
  const normal=run(raw,change)
  expect(normal.details).toHaveLength(2)
  expect(JSON.stringify(normal.steps)).not.toContain('"note"')
  expect(normal.steps[1]?.do).toMatchObject({add:[{id:'R',value:3}]})
  expect(load.note).toBe('8.0 Ω')
  for(const note of ['8 V','80 Ω','8 kΩ','8 Ω 开关断开','约 8 Ω','灯泡']){
    const conflict={...raw,parts:[{...load,note}]}
    expect(run(conflict).steps[0]?.do).toBe(conflict)
  }
  expect(run({...raw,domain:'graph'}).details).toEqual([])
})

it('edits exact visible parts, never an invented target, a reserved ID, or the first of two matches',()=>{
  const g:Chalk={type:'chalk',domain:'graph',id:'town',parts:[
    {kind:'vertex',id:'N'},{kind:'vertex',id:'S'},{kind:'edge',id:'road',from:'N',to:'S',weight:7},
  ]}
  const steps:Step[]=[{say:'路程缩短。',do:{type:'revise',target:'road',set:[{id:'road',kind:'edge',weight:5}]}}]
  const run=(boards:Chalk[],ids:string[]=[])=>resolveEdits(steps,new Map(boards.map(a=>[a.id,a])),new Set(ids))
  expect(run([g]).steps[0]?.do).toEqual({type:'revise',target:'town',set:[{id:'road',weight:5}]})
  expect(run([g,{...g,id:'other'}]).details).toEqual([])
  expect(run([g],['road']).details).toEqual([])
  expect(run([]).details).toEqual([])
  expect(steps[0]?.do).toMatchObject({target:'road',set:[{kind:'edge'}]})
  expect(g.parts[2]?.weight).toBe(7)
  expect(mendAction({type:'revise',id:'town',set:{road:{weight:3.75}}})).toEqual(
    {type:'revise',target:'town',set:[{id:'road',weight:3.75}]})
  expect(mendAction({type:'chalk',id:'g',domain:'graph',parts:[{type:'vertex',id:'000'}]}))
    .toMatchObject({parts:[{kind:'vertex',id:'000'}]})
})

it('resolves a pointer to a visible circuit part across spellings without translating edits or guessing', () => {
  const drawing: Schematic = { type: 'schematic', id: 'd', circuit: { parts: [
    { kind: 'source', id: 'E', a: 'A1', b: 'A3', value: 8 },
    { kind: 'resistor', id: 'R', a: 'B1', b: 'B3', value: 20 },
  ], wires: ['A1-B1', 'A3-B3'] } }
  const scene: Chalk = { type: 'chalk', domain: 'circuit', id: 'd', parts: drawing.circuit.parts.map(p => ({ ...p, a: 'P', b: '0' })) }
  const focus = { type: 'revise' as const, target: 'd', focus: ['R'] }
  const trace = { type: 'rewire' as const, target: 'd', trace: 'R' }
  const run = (...actions: Action[]) => resolveEdits(actions.map(a => ({ say: '看这只电阻。', do: a })), new Map(), new Set())
  expect(run(drawing, focus).steps[1]?.do).toEqual(trace)
  expect(run(scene, trace).steps[1]?.do).toEqual(focus)
  expect(run(drawing, focus).details).toHaveLength(1)
  expect(run(drawing, { type: 'cross', target: 'd' }, focus).details).toEqual([])
  expect(run(focus, drawing).details).toEqual([])
  for (const a of [{ ...focus, set: [{ id:'R', value:30 }] }, { ...focus, focus:['E','R'] }, { ...focus, focus:['unknown'] }])
    expect(run(drawing, a).steps[1]?.do).toBe(a)
  expect(run(scene, { ...trace, change: { id:'R', value:30 } }).details).toEqual([])
  expect(run({ ...scene, domain: 'graph' }, trace).details).toEqual([])
})

it('断支路时，不把上一步的焦点带到讲另一只电阻的那一步', () => {
  const original: Chalk = { type: 'chalk', domain: 'circuit', id: 'd', focus:['R1'], parts:[
    {kind:'source',id:'V',a:'a',b:'0',value:18},
    {kind:'resistor',id:'R1',a:'a',b:'m',value:1},
    {kind:'resistor',id:'R2',a:'m',b:'0',value:6},
    {kind:'resistor',id:'R3',a:'m',b:'0',value:9},
  ]}
  const change={type:'revise' as const,target:'d',drop:['R2']}
  const solve=(say:string,a:Action=change)=>resolveEdits([{say,do:a}],new Map([['d',original]]),new Set()).steps[0]!.do
  expect(solve('9 欧里的电流比刚才大。')).toEqual({...change,focus:['R3']})
  expect(solve('去掉 6 欧以后。')).toBe(change)
  expect(solve('9 欧里的电流比刚才大。',{...change,focus:[]})).toEqual({...change,focus:[]})
  expect(original.focus).toEqual(['R1'])
})
