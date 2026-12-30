import {it,expect} from 'vitest'
import type {Chalk,Inquiry} from '../../src/model/lecture/chalk/types.js'
import type {Step} from '../../src/model/lecture/types.js'
import {givenPlot,revisit} from '../../src/model/lecture/visual/revisit.js'
import {storedOrder} from '../../src/model/lecture/visual/stored-order.js'
import {rigTarget,loadSketch} from '../../src/model/lecture/visual/rig-target.js'
import {elementsOf} from '../../src/model/lecture/elements.js'
import {draft} from '../../src/model/lecture/chalk/rig-input.js'
import {solve} from '../../src/model/lecture/chalk/rig-solve.js'
import {preview} from '../../src/model/lecture/chalk/rig-edit.js'
import {followEdit} from '../../src/model/lecture/chalk/rig-follow.js'
import {amplifierDetail,withholdResult} from '../../src/client/lecture/chalk/withheld.js'
import type {Beat} from '../../src/model/lecture/order.js'

const q=(text:string):Inquiry=>({id:'beam',text,context:'',zh:true})
const request=q('一根6米长的水平轻杆，左端用铰链固定，右端放在光滑的水平支座上，离左端2米处往下压120牛，右端的支座要托多少牛？')
function release(steps:Step[]):Beat{
  return {key:'s:0',index:0,part:'s',step:steps[0]!,segment:{id:'s',sessionId:'one',v:1,title:'板书',seq:1,createdAt:'2026',kind:'lesson',steps}}
}

it('a support symbol only resolves to the unique physical reaction, even if the pin is on the other end',()=>{
  const second=q('一根6米的水平轻杆，右端用铰链固定，左端放在光滑水平支座上，距左端2米处向下压120牛，左端的支座要托住多少牛？')
  for(const [asked,value,where] of [[request,40,'B'],[second,80,'A']] as const) {
    const original=draft(asked)
    const label=where+' 处的支座请先估一下。'
    const s={...original,parts:original.parts.map(p=>p.kind==='roller'?{...p,id:'rest'}:p),guess:label}
    const aligned=rigTarget(asked,s,label)
    expect(aligned).not.toBe(s)
    if(aligned.type!=='chalk')throw Error()
    expect(solve(aligned).result?.value).toBeCloseTo(value)
    expect(rigTarget(asked,{...s,guess:'另一边'},where==='B'?'A 端':'B 端')).toMatchObject({parts:s.parts})
    const wrong={...s,parts:s.parts.map(p=>p.kind==='force'?{...p,value:130}:p)}
    expect(rigTarget(asked,wrong,label)).toBe(wrong)
    const step:Step={say:asked.text,do:{type:'write',id:'g',text:asked.text}}
    const next={say:label,do:s}
    const first=loadSketch(asked,step,next,()=>'start')!
    expect(first.do).toBe(step.do)
    expect(first.beside).toMatchObject({type:'chalk',at:0})
    if(first.beside?.type!=='chalk')throw Error()
    expect(withholdResult(release([first,next]),first.beside,undefined)).toBe(true)
  }
  const src=draft(request)
  const next=followEdit({...q('同样大的力，改为斜着往右下压，跟杆夹 30°，右端托多大？'),previous:src})!
  const r=solve(preview(src,next))
  expect(r.result?.value).toBeCloseTo(20)
  expect(r.solution.answers.find(c=>c.channel.mode==='x')?.value).toBeCloseTo(-60*Math.sqrt(3))
  expect(r.loads[0]!.a.x).toBe(2)
})

it('the same plate is recalled after actual removals, never after a change of order',()=>{
  const start:Step={say:'几只盘子',do:{type:'scene',id:'lot',parts:[12,27,42].map(y=>({id:'p'+y,x:50,y,text:String(y),is:'box'}))}}
  const term:Step={say:'只有最上那一个能取走，叫栈。',do:{type:'term',id:'t',word:'栈',en:'stack',def:'后进先出'}}
  const after=(order:number[])=>{
    const steps:Step[]=[start,{say:'依次拿走。',do:{type:'grow',target:'lot',change:order.map(y=>({id:'p'+y,look:'gone'}))}}]
    return storedOrder([...steps,term],2,elementsOf([{steps}]).get('lot'),()=>'shown',true)
  }
  expect(after([12,27,42])?.beside).toMatchObject({id:'shown',type:'scene'})
  expect(after([42,27,12])).toBeUndefined()
  expect(after([12])).toBeUndefined()
})

it('a line already moved in the first step is located again, never changed by the recap',()=>{
  const original:Chalk={type:'chalk',domain:'math',id:'g',example:true,parts:[
    {id:'u',kind:'curve',fn:'x^2',xMin:-6,xMax:6},{id:'v',kind:'curve',fn:'16',xMin:-6,xMax:6}]}
  const given=givenPlot(q('y=x² 和 y=16 围起的面积'),original)
  expect(given.example).toBeUndefined()
  expect(givenPlot(q('y=x² 和 y=8'),original)).toBe(original)
  const scene={...given,parts:[...given.parts,{id:'u2',kind:'curve',fn:'2*x^2',xMin:-6,xMax:6},
    {id:'cut',kind:'cross',f:'u2',g:'v'},{id:'b',kind:'integral',f:'v',g:'u2',enclosed:true,unsigned:true}]}
  const note:Step={say:'交点往里收，面积随之变小。',do:{type:'write',id:'summary',text:'**换成 $y=2x²$**'}}
  expect(revisit(scene,note,q('改成 y=2x²'),2)?.beside).toEqual({type:'revise',target:'g',focus:['u2','b','cut']})
  expect(revisit(scene,note,q('改成 y=3x²'),2)).toBeUndefined()
})

it('presents wiring before a solved op-amp reading, leaving the answer to a hand intact',()=>{
  const s:Chalk={type:'chalk',domain:'circuit',id:'a',parts:[{id:'u',kind:'opamp'}]}
  const beat=release([{say:'输入接到反相端。',do:s}])
  expect(amplifierDetail(beat,s)).toBe('wiring')
  expect(amplifierDetail(release([{say:'先在线性区考虑虚短。'}]),s)).toBe('pins')
  expect(amplifierDetail(release([{say:'同相端接地，输出为 −3 V。'}]),s)).toBeUndefined()
  expect(amplifierDetail({...beat,segment:{...beat.segment,kind:'answer'}},s)).toBeUndefined()
})
