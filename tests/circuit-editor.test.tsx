// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect,it } from 'vitest'
import { branch, bridge, bulbs, crossed, meters } from '../tools/lessons/circuit/plans.js'
import { setLocale } from '../src/client/text.js'
import { QuestionCard } from '../src/client/course/question-card.js'
import { QuestionFigure } from '../src/client/circuit/question.js'
import { addMeter,amend,connect,detach,moveMeter } from '../src/client/circuit/connect.js'
import type { Change } from '../src/client/circuit/connect.js'
import { solveDC } from '../src/model/circuit/solve.js'
import { reading } from '../src/model/circuit/steps.js'
import type { Circuit } from '../src/model/circuit/plan.js'

function edited(x:Change){
  if(!x.ok)throw Error(x.issue[0])
  return x.circuit
}
function dc(d:Circuit){
  const s=solveDC(d)
  if(!s.ok)throw Error(s.issue[0])
  return s
}
it('答案不可从题图、标题、无障碍描述或圈选文本偷看。旧文字卡照常可答',()=>{
  const base={options:['大于','等于'],question:'比较读数。'}
  const props={at:0,total:3,busy:false,failed:false,onPick:()=>{},onNext:()=>{}}
  const plain=renderToStaticMarkup(<QuestionCard item={base} {...props}/>)
  expect(plain).not.toContain('data-dc-drawing')
  for(const d of [branch(),meters(true),bulbs(),crossed(),{...bridge(),hide:'R5'}]){
    const el=document.createElement('div')
    el.innerHTML=renderToStaticMarkup(<QuestionCard item={{...base,circuit:d}} {...props}/>)
    const svg=el.querySelector('[data-dc-drawing]')!
    expect(svg.querySelectorAll('[data-part]')).toHaveLength(d.parts.length)
    expect(svg.querySelectorAll('[role=button],.dt2-dc-pulse,[data-dc-reading]')).toHaveLength(0)
    expect(svg.outerHTML).not.toMatch(/0\.5 A|0\.75 A|1\.5 A|3 V|(?:−|-)4 V|6 W|5 Ω|dc-light|dc-warm/)
    if(d.hide)expect(svg.textContent).toContain('? Ω')
  }
})
it('同一题解析读的是实际接线。拆开支路只改变副本，撤回后回到先前的解析步骤',()=>{
  setLocale('zh')
  const d=branch(),box=document.createElement('div')
  const root=createRoot(box)
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true})
  const click=(s:string)=>act(()=>{[...box.querySelectorAll('button')].find(b=>b.textContent===s)!.click()})
  try{
    act(()=>root.render(<QuestionFigure circuit={d}/>))
    const calculation=()=>box.querySelector('[data-dc-step]')!.textContent
    expect(calculation()).toContain('电压相同')
    click('下一步')
    expect(calculation()).toContain('1.5')
    click('下一步')
    expect(calculation()).toContain('3')
    click('下一步')
    expect(calculation()).toContain('0.5')
    click('自己试试')
    act(()=>{box.querySelector('[data-part=S]')!.dispatchEvent(new MouseEvent('click',{bubbles:true}))})
    expect(box.querySelector('.dt2-dc-changes')!.textContent).toContain('0.5 → 0.75 A')
    click('回到原题')
    expect(calculation()).toContain('0.5')
    expect(d).toEqual(branch())
  }finally{act(()=>root.unmount());Reflect.deleteProperty(globalThis,'IS_REACT_ACT_ENVIRONMENT')}
})
it('串表、并表、反接、重新接线都按拓扑求解；不改变旧图，不隐藏短路',()=>{
  const d=branch(),r=d.parts[4]!
  for(const kind of ['ammeter','voltmeter'] as const){
    const c=edited(addMeter(d,r,kind)),m=c.parts.at(-1)!
    const key=kind==='ammeter'?'amps':'volts',value=kind==='ammeter'?.5:3
    expect(dc(c).part[m.id]![key]).toBeCloseTo(value)
    expect(dc(amend(c,m.id,{a:m.b,b:m.a})).part[m.id]![key]).toBeCloseTo(-value)
  }
  const bare=edited(detach(d,r.id))
  const changed=edited(connect(bare,'resistor','D1','D3'))
  expect(dc(changed).total).toBeCloseTo(6/3.5)
  expect(connect(d,'wire','A1','D3')).toMatchObject({ok:false})
  const error=edited(connect(bare,'ammeter','D1','D3'))
  expect(dc(error).part.R2!.amps).toBe(0)
  expect(d).toEqual(branch())
  const off=branch(false),rows=reading(off,dc(off),true)
  expect(rows.at(-1)!.text).toMatch(/1\.5 降到 0\.75 A.*3 升到 4\.5 V/)
  expect(reading(bridge(),dc(bridge()),true).map(r=>r.title)).toContain('等电位，支路无电流')
})

it('直接换测点：不接通电桥两端。表号不变，表笔从支路移到干路，导线随之还原',()=>{
  const d=branch(),r1=d.parts[1]!,r2=d.parts[3]!,r3=d.parts[4]!
  for(const kind of ['ammeter','voltmeter'] as const){
    const key=kind==='ammeter'?'amps':'volts'
    const c=edited(addMeter(d,r3,kind)),meter=c.parts.at(-1)!
    const main=edited(moveMeter(c,meter,r1))
    expect(dc(main).part[meter.id]![key]).toBeCloseTo(kind==='ammeter'?1.5:3)
    const leg=edited(moveMeter(main,main.parts.find(p=>p.id===meter.id)!,main.parts.find(p=>p.id===r2.id)!))
    expect(dc(leg).part[meter.id]![key]).toBeCloseTo(kind==='ammeter'?1:3)
    expect(dc(amend(leg,'R1',{value:4})).total).toBeCloseTo(1)
  }
  const pair=meters(),moved=edited(moveMeter(pair,pair.parts[4]!,pair.parts[1]!))
  expect(dc(moved).part.V1!.volts).toBeCloseTo(2)
  expect(moved.find).toEqual(pair.find)
  const b=bridge(), v=edited(addMeter(b,b.parts[5]!,'voltmeter'))
  const unbalanced=amend(v,'R4',{value:3})
  expect(dc(unbalanced).part.V1!.volts).toBeCloseTo(30/47)
})
