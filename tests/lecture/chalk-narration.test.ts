import {expect,it} from 'vitest'
import {motionAt} from '../../src/model/lecture/chalk/motion-calc.js'
import {graphLight} from '../../src/model/lecture/visual/row-reference.js'
import {motionStep} from '../../src/model/lecture/visual/motion-speech.js'
import {electricPanel} from '../../src/model/lecture/visual/electric-panel.js'
import {initialsOnly,spellOut} from '../../src/host/lecture/initials.js'
import {foldText} from '../../src/model/lecture/scene.js'
import {SegmentSchema,type TeachArgs} from '../../src/model/lecture/schema.js'
import {loadView,unsignedProduct} from '../../src/model/lecture/visual/rig-target.js'
import {launchViews} from '../../src/model/lecture/visual/launch.js'
import {queueNeighbour} from '../../src/model/lecture/visual/stored-order.js'
import {keepCaptions} from '../../src/model/lecture/visual/caption-position.js'
import {inputChange} from '../../src/model/lecture/chalk/circuit-amplifier-text.js'
import type {Chalk,Step,PhysicsAction} from '../../src/model/lecture/types.js'

const q='从离地 20 m 的平台上以 8 m/s 水平抛出小球，不计空气阻力，g 取 10 m/s²，求水平射程。'
const throwBall:PhysicsAction={type:'physics',model:'projectile',at:'launch',id:'ball',
  params:[{key:'height',value:20},{key:'gravity',value:10},{key:'speed',value:8},{key:'angle',value:0}]}
const opening:Step[]=[
  {say:'离地高度 20 m，水平抛出，初速度 8 m/s。',do:{type:'write',id:'given',text:'20 m，8 m/s'}},
  {say:'刚出手。',do:throwBall},
  {say:'弯曲的轨迹，投影到水平方向。',do:{type:'write',id:'a',text:'水平方向'}},
]
it('launch and partial flight use the given height, not an invented mass or a disclosed landing',()=>{
  const views=launchViews(q,opening)
  expect(views?.get(0)?.beside).toEqual(throwBall)
  expect(views?.get(1)?.do).toEqual({type:'show',target:'ball'})
  expect(views?.get(2)?.beside).toMatchObject({type:'tune',target:'ball',at:1})
  const steps=opening.map((s,i)=>views?.get(i)??s)
  expect(SegmentSchema.parse({v:1,seq:1,createdAt:'2026-05-03T00:00:00.000Z',kind:'lesson',id:'launch',sessionId:'room',title:'轨迹',steps}).steps).toEqual(steps)
  expect(launchViews(q.replace('20 m','10 m'),opening)).toBeUndefined()
  expect(launchViews(q.replace('水平射程','重力'),opening)).toBeUndefined()
  expect(launchViews(q,[opening[0]!,{say:'先猜。',do:{...throwBall,guess:'落在哪儿？'}}])).toBeUndefined()
  expect(launchViews(q,[...opening.slice(0,2),{say:'看 0.2 秒时的轨迹。'}])?.has(2)).toBe(false)
})

it('label repair preserves geometry, units and references',()=>{
  const caption={id:'caption',is:'text' as const,x:4,y:22,text:'板宽约 28 mm'}
  const wire={id:'edge',is:'line' as const,x:15,y:13,x2:26,y2:13}
  const scene:Step={say:'侧面',do:{type:'scene',id:'root',parts:[caption,wire]}}
  const next=keepCaptions([scene],0)?.do
  expect(next?.type==='scene'&&next.parts[0]!.x).toBeGreaterThan(4)
  expect(next?.type==='scene'&&next.parts[1]).toEqual(wire)
  expect(caption.x).toBe(4)
  expect(keepCaptions([scene,{say:'再移动',do:{type:'grow',target:'root',change:[{id:caption.id,x:48}]}}],0)).toBeUndefined()
  expect(foldText('立放：宽 2 mm，沿弯曲方向 25 mm',16,210).at(-1)).toContain('25 mm')
})

it('the logical tail differs from the front, even after an interleaved take',()=>{
  const s:Chalk={type:'chalk',id:'steps',domain:'linear',parts:[
    {kind:'lane',mode:'both',id:'two'},
    ...['甲','乙','丙'].map((value,i)=>({kind:'put',id:'v'+i,value})),
    {kind:'take',id:'take'},{kind:'put',id:'append',value:'丁'}],at:5}
  expect(queueNeighbour(s,'再放丁，进了队列就排到乙后面。')).toBe('再放丁，进了队列就排到丙后面。')
  expect(queueNeighbour(s,'丁排在队尾。')).toBeUndefined()
  expect(queueNeighbour(s,'你猜丁进队列就排在乙后面吗？')).toBeUndefined()
  expect(queueNeighbour({...s,at:4},'丁进队列就排在乙后面。')).toBeUndefined()
})

it('moment magnitude, signed moment and the two components refer to one tilted force',()=>{
  const s:Chalk={type:'chalk',domain:'rig',id:'rod',parts:[
    {id:'rule',kind:'setup',length:'m',force:'N',ask:'reaction',about:'Q'},
    {id:'Q',kind:'point',x:0,y:0},{id:'P',kind:'point',x:2,y:0},{id:'T',kind:'point',x:3,y:0},
    {id:'bar',kind:'beam',from:'Q',to:'T'},{id:'support',kind:'pin',at:'Q'},
    {id:'roller',kind:'roller',at:'T'},{id:'load',kind:'force',at:'P',angle:330,value:12}]}
  expect(loadView(s,'支点到作用线的垂距')).toMatchObject({at:1})
  expect(loadView(s,'分解成沿杆、垂直杆的两条分力。')).toMatchObject({at:2})
  expect(loadView(s,'再加一个力，看看力臂。')).toBeUndefined()
  const line=(n:number):Step=>({say:'力臂',do:{type:'derive',id:'eq',lines:[{tex:'M_Q = 12 \\times 1 = '+n+'\\ \\text{N·m}',why:'力矩 = 力 × 力臂'}]}})
  const a=unsignedProduct(s,line(12)).do
  expect(a?.type==='derive'&&a.lines[0]!.tex).toMatch(/^\|M_Q\|/)
  expect(unsignedProduct(s,line(10))).toEqual(line(10))
  expect(unsignedProduct(s,line(-12))).toEqual(line(-12))
})

it('a question about the old voltage does not set it, but an extra condition must be respected',()=>{
  expect(inputChange('那输入升到 1.75 V，反相端还能保持在 0 V 吗？')?.value).toBe(1.75)
  expect(inputChange('输入改为 1.75 V，输出限制在 8 V')).toBeUndefined()
})

it('spelling-only requests can use a complete tutor glossary, never an incomplete or guessed answer',()=>{
  const text='TCP 是哪几个英文单词缩写的？'
  const words=['Transmission','Control','Protocol'].map(word=>({word,plain:'一条说明',def:'这里是定义'}))
  const draft={kind:'lesson',title:'通信',card:{kind:'keep',words},steps:[{say:'试试。',do:{type:'ask',question:'哪个？'}}]} as TeachArgs
  expect(spellOut(draft,text,true)?.steps[0]?.say).toContain('Transmission Control Protocol')
  expect(initialsOnly('TCP 是哪几个英文单词缩写的？怎么用？')).toBeUndefined()
  expect(spellOut(draft,'TCP 连接的三次握手',true)).toBeUndefined()
  expect(spellOut(draft,'UDP 是哪几个英文单词缩写的？',true)).toBeUndefined()
})

it('connects one-based row and cell lights to the actual graph and catches false readings',()=>{
  const scene:Chalk={type:'chalk',domain:'graph',id:'roads',parts:[
    ...['north','east','south'].map(id=>({id,kind:'vertex'})),
    {id:'bridge',kind:'edge',from:'north',to:'east'},
    {id:'view',kind:'walk',directed:true,view:'matrix',algorithm:'none'}
  ]}
  expect(graphLight(scene,{row:1},'第 1 行：0、1、0。',true)).toMatchObject({target:'roads',focus:['north']})
  expect(graphLight(scene,{row:2,col:1},'第 2 行、第 1 列这一格是 0。',true)).toMatchObject({focus:['east','north']})
  expect(typeof graphLight(scene,{row:2},'第 2 行：1、0、0。',true)).toBe('string')
  expect(typeof graphLight(scene,{row:1,col:2},'第 1 行对着 3 号的那一格。',true)).toBe('string')
  expect(typeof graphLight(scene,{row:1,col:2},'这一格是 0。',true)).toBe('string')
  expect(graphLight(scene,{row:2,col:1},'这一格是 1 吗？',true)).toMatchObject({focus:['east','north']})
})

it('only infers a horizontal contact from the same problem with the same body, push and duration',()=>{
  const a:Chalk={type:'chalk',id:'r',domain:'motion',parts:[
    {id:'rider',kind:'body',shape:'block',m:5,x:0,y:0,g:10,mu:0.3,speed:4},
    {id:'push',kind:'force',on:'rider',fx:12,fy:0},{id:'t',kind:'clock',duration:3}
  ],at:0}
  const statement='水平地面上有一个 5 千克的箱子，已经在向右滑了，初速度是 4 米每秒。人一直向右推 12 牛，动摩擦因数是 0.3，g 取 10。过 3 秒速度是多少？'
  const adapt=(s:string)=>motionStep(a,undefined,s,'先看箱子') as Chalk
  expect(adapt(statement).parts[0]?.slope).toBe(0)
  expect(adapt(statement.replace('12 牛','13 牛'))).toEqual(a)
  expect(adapt(statement.replace('水平地面','斜面'))).toEqual(a)
  expect(a.parts[0]?.slope).toBeUndefined()
  const slide=adapt(statement)
  const load=slide.parts[1]!
  const changed={...slide,parts:slide.parts.map(p=>p===load?{...p,label:'推力 12 N',fx:17}:p)}
  expect(motionAt(changed,changed.parts[0]!,0).forces[0]).toMatchObject({label:'推力',x:17})
})

it('a movable point on a charge axis starts without the answer and cannot acquire a backward arrow',()=>{
  const text='两颗点电荷沿 x 轴放着，+4 nC 在原点，−1 nC 在 x=40 cm。求 x=20 cm 的电场。'
  const source={zh:true,text,id:'axis',context:''}
  const steps:Step[]=[
    {say:'先找 P。',do:{type:'scene',id:'theAxis',label:'电荷',parts:[
      {id:'one',is:'box',x:12,y:45,text:'+4 nC',note:'x=0'},
      {id:'two',is:'box',x:88,y:45,text:'−1 nC',note:'x=40 cm'},
      {id:'probe',is:'text',x:50,y:32,text:'P x=20 cm'}]}},
    {say:'看 +4 nC 的贡献。',do:{type:'grow',target:'theAxis',add:[
      {id:'arr',is:'line',x:50,y:45,x2:30,y2:45,arrow:true}]}}
  ]
  const board=(electricPanel(source,steps,0) as Step).do as Chalk
  expect(board.id).toBe('theAxis')
  expect(board.parts.find(p=>p.kind==='probe')).toMatchObject({stage:0,x:0.2})
  expect(typeof electricPanel({...source,previous:board},steps,1)).toBe('string')
  expect(electricPanel({...source,text:text.replace('+4','+5')},steps,0)).toBeUndefined()
  expect(typeof electricPanel({...source,text:text.replace('20 cm','15 cm')},steps,0)).toBe('string')
})
