// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {orderBeats} from '../../src/model/lecture/order.js'
import type {Segment,Step} from '../../src/model/lecture/types.js'
import type {Chalk} from '../../src/model/lecture/chalk/types.js'
import {resistance as r,supplyPart as v} from '../../src/model/lecture/chalk/circuit-values.js'
import {solve} from '../../src/model/lecture/chalk/circuit-solve.js'
import {foldBoard} from '../../src/client/lecture/fold.js'
import {answeredPicture} from '../../src/client/lecture/chalk/answered.js'
import {withholdResult,previewOf} from '../../src/client/lecture/chalk/withheld.js'
import {View} from '../../src/client/lecture/chalk/circuit.js'

const question='开关合上以后，12 欧那条支路的电流是……'
const answer='还是 2 A，一点没变'
const base:Chalk={type:'chalk',domain:'circuit',id:'net',parts:[
  v(24),{...r(12,'R1','P','0'),find:'current'},r(4,'R2','P','M'),r(8,'R3','M','0'),
  {id:'S1',kind:'switch',a:'M',b:'0',closed:false},
]}
function lesson(scene:Chalk,q:string,correct:string,reply?:string|null,instant='',moves:Step[]=[]) {
  const steps:Step[]=[{say:'看原来的接线。',do:scene},...moves,
    {say:q,do:{type:'ask',question:q,options:[correct,'变大','变小'],answer:correct}}]
  const s:Segment={id:'s',sessionId:'test',title:'电路',createdAt:'2026',v:1,kind:'lesson',seq:0,reply,steps}
  const beats=orderBeats(reply===undefined?[s]:[s,{...s,id:'result',seq:1,kind:'answer',anchor:'s:'+(steps.length-1),
    instant:true,steps:[{say:instant}]}],new Map(),new Set())
  return {beat:beats[0]!,after:answeredPicture(foldBoard(beats),1,beats)?.action}
}

it('keeps only the original wiring and givens before an ordinary switch question',()=>{
  const {beat,after}=lesson(base,question,answer)
  expect(after).toBeUndefined()
  const hidden=withholdResult(beat,base,undefined)
  expect(hidden).toBe(true)
  const html=renderToStaticMarkup(<View zh narrow scene={base} hidden={hidden} preview={previewOf(beat,base)}/>)
  expect(html).toContain('12 Ω')
  expect(html).toContain('24 V')
  expect(html).toContain('断开')
  expect(html).not.toMatch(/闭合|data-current|data-split|data-given|\d A\b|ΔV|2 A/)
  expect(withholdResult(lesson(base,'闭合 S1 后，流过 R2 的电流是多少？','6 A').beat,base,undefined)).toBe(true)
})

it('solves the same circuit at the answer for correct, wrong, and skipped responses',()=>{
  for(const reply of [answer,'变小','变大',null]){
    const {after}=lesson(base,question,answer,reply,'它还是 2 A。另一条支路从 2 A 涨到 6 A，电源送出 8 A。')
    expect(after?.focus).toEqual(['R1'])
    expect(after?.parts.at(-1)).toMatchObject({id:'S1',closed:true,a:'M',b:'0'})
    const net=solve(after!)
    expect(net.branch.get('R1')!.i).toBeCloseTo(2)
    expect(net.branch.get('R2')!.i).toBeCloseTo(6)
    expect(net.branch.get('R3')!.i).toBe(0)
    expect(net.branch.get('S1')!.i).toBeCloseTo(6)
    expect(net.branch.get('V1')!.i).toBeCloseTo(-8)
    const html=renderToStaticMarkup(<View zh narrow scene={after!} hidden={false}/>)
    expect(html).toContain('闭合')
    expect(html).toContain('<strong')
    expect(html).toContain('>R1</strong>')
    expect(html).toContain('P → 0 · 2 A')
    expect(html).toContain('data-current="S1"')
    expect(html).not.toContain('data-current="R3"')
  }
  expect(base.parts.at(-1)?.closed).toBe(false)
  expect(solve(base).branch.get('R3')!.i).toBeCloseTo(2)
})

it('keeps the same narrow two-branch wiring in view when the switch closes',()=>{
  const after=lesson(base,question,answer,null).after!
  const draw=(scene:Chalk,hidden:boolean)=>{
    const d=document.createElement('div')
    d.innerHTML=renderToStaticMarkup(<View zh narrow scene={scene} hidden={hidden}/>)
    const svg=d.querySelector('svg')!
    expect(Number(svg.getAttribute('height'))/Number(svg.getAttribute('width'))*360).toBeLessThan(240)
    expect(svg.textContent).toContain('R1 · 12 Ω')
    expect(svg.textContent).toContain('R3 · 8 Ω')
    expect(svg.querySelector('[data-chalk-id=R1] text')!.getAttribute('font-size')).toBe('14')
    return Array.from(svg.querySelectorAll('g[data-chalk-id]'),part=>part.getAttribute('transform'))
  }
  expect(draw(base,true)).toEqual(draw(after,false))
})

it('selects the resistor asked for after a revision, in either switch direction',()=>{
  const change:Step={say:'电源调到 18 V。',do:{type:'revise',target:'net',set:[{id:'V1',value:18}]}}
  const {after}=lesson(base,'闭合 S1 后，R2 的电流会变成多少？','4.5 A',null,'4.5 安。',[change])
  expect(after?.focus).toEqual(['R2'])
  expect(solve(after!).net.target.id).toBe('R2')
  expect(solve(after!).branch.get('R2')!.i).toBeCloseTo(4.5)
  const opened=lesson(after!,'After opening the switch, what is the current in the 8 ohm resistor?','1.5 A',null).after
  expect(opened?.focus).toEqual(['R3'])
  expect(opened?.parts.at(-1)?.closed).toBe(false)
  expect(solve(opened!).branch.get('R3')!.i).toBeCloseTo(1.5)
})

it('does not toggle an ambiguous switch, repair a wrong answer or silently change the problem',()=>{
  for(const q of ['合上开关之前，12 欧支路电流是多少？','闭合 S1 前，12 欧的电流是多少？','闭合 S2 后，12 Ω 支路电流呢？',
    '开关合上后，R2（12 Ω）的电流呢？','合上开关，换成 12 欧后，支路电流呢？','合上开关后，哪条支路电流更大？',
    '开关闭合后，12 欧的电压是多少？','打开再闭合 S1，12 欧电流呢？'])
    expect(lesson(base,q,answer,null).after,q).toBeUndefined()
  expect(lesson(base,question,'变小',null).after).toBeUndefined()
  expect(lesson(base,question,'3 A',null).after).toBeUndefined()
  expect(lesson(base,question,answer,null,'它的电流是 3 安。').after).toBeUndefined()
  const duplicate={...base,parts:[...base.parts,r(12,'R4','0','P')]}
  expect(lesson(duplicate,question,answer,null).after).toBeUndefined()
  const extra={...base,parts:[...base.parts,{id:'S2',kind:'switch',a:'P',b:'M',closed:false}]}
  expect(lesson(extra,question,answer,null).after).toBeUndefined()
  const short={...base,parts:[...base.parts.slice(0,-1),{id:'S1',kind:'switch',a:'P',b:'0',closed:false}]}
  expect(lesson(short,question,answer,null).after).toBeUndefined()
})
