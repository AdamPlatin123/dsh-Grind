import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {View as Motion} from '../../src/client/lecture/chalk/motion.js'
import {View as Signal} from '../../src/client/lecture/chalk/signal.js'
import {View as Graph} from '../../src/client/lecture/chalk/graph.js'
import {withholdResult,previewOf,finishAt} from '../../src/client/lecture/chalk/withheld.js'
import type {Beat} from '../../src/model/lecture/order.js'
import {motionStep,rayAt} from '../../src/model/lecture/visual/motion-speech.js'
import {level,trace,motionAt} from '../../src/model/lecture/chalk/motion-calc.js'
import type {Chalk} from '../../src/model/lecture/chalk/types.js'
import {inspect} from '../../src/model/lecture/chalk/state.js'

function beat(s:Chalk,q:string,reply?:string|null):Beat {
  const step={say:'从初始条件看起。',do:s}
  return {key:'s:0',index:0,part:'s',step,segment:{id:'s',sessionId:'one',v:1,title:'分步',seq:1,createdAt:'2026',kind:'lesson',reply,
    steps:[step,{say:'想一下。',do:{type:'ask',question:q}}]}}
}

it('松手按秒，题目问更晚的速度时只演到松手；等时同题不预报结果',()=>{
  const base:Chalk={id:'cart',type:'chalk',domain:'motion',track:true,at:0,parts:[
    {kind:'body',id:'A',m:2.4,speed:0},{kind:'force',id:'F',on:'A',fx:6,fy:0,end:4},{kind:'clock',id:'t',duration:7,read:'vx'}]}
  const s=motionStep(base,undefined,'在光滑水平面静止开始，水平拉 4 秒','') as Chalk
  expect(inspect(s).ok).toBe(true)
  const move={type:'revise' as const,target:s.id,at:4}
  const at=motionStep(move,s,'','把时间走到 4 秒。').at!
  expect(at).toBeGreaterThan(4)
  for(const line of ['走到第 4 帧','第 4 秒和第 6 秒','在第 4 秒速度是多少？'])expect(motionStep(move,s,'',line)).toBe(move)
  const now={...s,at},end=Number(s.parts[2]!.steps)
  expect(level(now)*7).toBeCloseTo(4)
  const b=s.parts[0]!
  expect(motionAt(s,b,4).position.x).toBeCloseTo(20)
  expect(motionAt(s,b,4).velocity.x).toBeCloseTo(10)
  expect(motionAt(s,b,7).position.x).toBeCloseTo(50)
  const q='松手之后，到第 7 秒它仍在加速吗？',a=beat(now,q)
  expect(withholdResult(a,now,undefined)).toBe(true)
  const preview=previewOf(a,now)
  expect(preview).toBe('elapsed')
  expect(previewOf(beat(now,'第 4 秒的速度呢？'),now)).toBeUndefined()
  expect(finishAt(beat(now,q,null),now,end)).toBe(end)
  const html=renderToStaticMarkup(<Motion scene={now} hidden zh narrow preview={preview}/>)
  expect(html).toContain('10 m/s')
  expect(html).toContain('t = 4 s')
  expect(html).not.toContain('7 s')
  expect(renderToStaticMarkup(<Motion scene={now} hidden zh narrow/>)).not.toContain('10 m/s')
})

it('平行平板预测保留内部折射段，最后一段等作答后再出',()=>{
  const raw:Chalk={id:'light',type:'chalk',domain:'sightline',parts:[
    {kind:'ray',id:'L',angle:40,n:1},{kind:'layer',id:'glass',n:1.5,depth:2},{kind:'layer',id:'air',n:1}]}
  const first=motionStep(raw,undefined,'光从空气斜射进平行玻璃板再回到空气','') as Chalk
  expect(first).toMatchObject({domain:'motion',at:0})
  expect(rayAt(first,'偏向法线，折射角是 25.4°。')).toBe(1)
  const now={...first,at:1}
  expect(trace(now)[2]!.angle).toBeCloseTo(40)
  const a=beat(now,'再出去以后往哪个方向？')
  expect(withholdResult(a,now,undefined)).toBe(true)
  const html=renderToStaticMarkup(<Motion scene={now} hidden zh narrow preview={previewOf(a,now)}/>)
  expect(html).toContain('25.3')
  expect(html).not.toContain('aria-label="air 40')
  expect(finishAt(beat(now,'出射方向呢？','平行'),now,2)).toBe(2)
  expect(motionStep(raw,undefined,'隔着平行玻璃板看起来的视深','')).toBe(raw)
})

it('讲卷积配对仍可指读题给序列，预测前结果不进 SVG、表或无障碍文本',()=>{
  const s:Chalk={id:'c',type:'chalk',domain:'signal',at:2,parts:[
    {kind:'seq',id:'x',values:[2,7,4]},{kind:'seq',id:'h',values:[3,5]},
    {kind:'conv',id:'y',inputs:['x','h']}]}
  const a=beat(s,'各列相乘再加，y[2] 是多少？')
  expect(withholdResult(a,s,undefined)).toBe(true)
  const out=renderToStaticMarkup(<Signal scene={s} hidden preview={previewOf(a,s)} zh narrow/>)
  expect(out).toContain('data-pair="1,1"')
  expect(out).not.toMatch(/>35<|= 35|= 47|>47</)
  expect(renderToStaticMarkup(<Signal scene={s} hidden zh narrow/>)).not.toContain('data-pair=')
  expect(renderToStaticMarkup(<Signal scene={s} hidden={false} zh narrow/>)).toContain('47')
})

it('去掉一条无向边改两格和两行，有向只改一格和一行，预测不见旧表',()=>{
  const after:Chalk={id:'n',type:'chalk',domain:'graph',parts:[
    {id:'P',kind:'vertex'},{id:'Q',kind:'vertex'},{id:'R',kind:'vertex'},
    {kind:'edge',id:'e',from:'P',to:'Q'},{kind:'walk',id:'w',view:'both',algorithm:'none'}]}
  for(const directed of [true,false]){
    const old={...after,parts:[...after.parts,{kind:'edge',id:'e2',from:'Q',to:'R',directed}]}
    const output=(hidden:boolean)=>renderToStaticMarkup(<Graph scene={after} previousGraph={old} zh narrow hidden={hidden}/>)
    const html=output(false)
    expect(html.match(/data-changed="true"/g)?.length).toBe(directed?1:2)
    expect(html.match(/class="dt2-gph-lost"/g)?.length).toBe(directed?1:2)
    expect(output(true)).not.toContain('data-changed="true"')
  }
})
