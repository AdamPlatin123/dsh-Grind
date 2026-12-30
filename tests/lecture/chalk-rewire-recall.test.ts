import { expect, it } from 'vitest'
import { rewired, type Rewire } from '../../src/model/circuit/lesson.js'
import { solveDC } from '../../src/model/circuit/solve.js'
import { stepActions, type Schematic, type Step } from '../../src/model/lecture/types.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import { foldBoard } from '../../src/client/lecture/fold.js'
import type { Beat } from '../../src/model/lecture/order.js'
import { editedGrid, gridRecall } from '../../src/model/lecture/visual/grid-recall.js'

// 30 V across R4 and (R6 || R9). 4 Ω || 12 Ω = 3 Ω.
// R4 goes from 2 to 7 Ω. The branch voltage goes from 18 to 9 V.
// R9 has its pins in the reverse order. The ratio of magnitudes stays 3:1.
const prior:Schematic={type:'schematic',id:'box',label:'电源 30 V，串入 R4 2 Ω',trace:'R9',circuit:{
  parts:[
    {kind:'source',id:'E',a:'A2',b:'A5',value:30},
    {kind:'resistor',id:'R4',a:'B2',b:'C2',value:2},
    {kind:'resistor',id:'R6',a:'D2',b:'D5',value:4},
    {kind:'resistor',id:'R9',a:'E5',b:'E2',value:12},
  ],wires:['A2-B2','C2-D2','D2-E2','A5-D5','D5-E5'],nodes:[{at:'D2',name:'X'},{at:'D5',name:'Y'}],
}}
const edit:Rewire={type:'rewire',target:prior.id,change:{id:'R4',value:7}}
const source='如果只把 R4 改为 7 Ω，R6 与 R9 的电流之比还一样吗？'
const shown=rewired(prior,edit)
const first:Step={say:'只动前面的一个电阻。',do:edit}
const final:Step={say:'R6 和 R9 的两个端点接在同一对点上，电压一样。$I_6:I_9=R_9:R_6$，这个比例与 R4 无关。',do:{
  type:'derive',id:'why',lines:[
    {tex:'U_6 = U_9 = U_{\\text{并}}',why:'并联电压相同'},
    {tex:'I_6 = \\frac{U_{\\text{并}}}{R_6},\\quad I_9 = \\frac{U_{\\text{并}}}{R_9}'},
    {tex:'I_6 : I_9 = R_9 : R_6 = 12 : 4 = 3 : 1'},
  ],
}}
const run=(step=final,grid=shown,q=source)=>editedGrid(q,[first,step],1,grid,prior)

it('keeps the authored math, shows the same changed network, and only traces the common ends',()=>{
  const copy=structuredClone(prior),old=solveDC(prior.circuit),now=solveDC(shown.circuit)
  if(!old.ok||!now.ok)throw Error('expected valid DC grids')
  expect(old.part.R6!.volts).toBeCloseTo(18)
  expect(now.part.R6!.volts).toBeCloseTo(9)
  expect(now.part.R6!.amps).toBeCloseTo(2.25)
  expect(now.part.R9!.amps).toBeCloseTo(-.75)
  const result=run()
  expect(result?.do).toBe(final.do)
  expect(stepActions(result!)).toEqual([{type:'show',target:'box'},final.do,{type:'rewire',target:'box',trace:'nodes'}])
  expect(prior).toEqual(copy)
  expect(gridRecall(source,[first,final],1,shown)).toBeUndefined()
  expect(run({say:'R6、R9 并联。$I_6=U_6/R_6$，$I_9=U_9/R_9$，$\\frac{I_9}{I_6}=\\frac{R_6}{R_9}=1:3$。'})?.accent).toMatchObject({trace:'nodes'})
  expect(run({say:'R9 与 R6 并联，电流比是 1∶3。'})?.accent).toMatchObject({trace:'nodes'})
  const note:Step={say:'R9 两端的电压是 9 V。',do:{type:'write',id:'val',text:'I_9 = 750 mA'}}
  expect(run(note)).toEqual({...note,beside:{type:'show',target:'box'},accent:{type:'rewire',target:'box',trace:'R9'}})
  const continued=editedGrid(source,[first,result!,final],2,{...shown,trace:'nodes'},prior)
  expect(continued?.beside).toEqual({type:'show',target:'box'})
  expect(continued?.accent).toBeUndefined()
})

it('requires a single matching edit and a byte-for-byte equivalent replayed netlist',()=>{
  const other=structuredClone(shown)
  other.circuit.parts[2]!.value=5
  for(const d of [prior,other,{...shown,id:'lost'},{...shown,circuit:{...shown.circuit,nodes:[]}}])expect(run(final,d)).toBeUndefined()
  for(const q of [source.replace('7 Ω','6 Ω'),source.replace('R4','R9'),source.replace('R6','R1'),
    source.replace('只把','不把'),source.replace('改为','阻值为'),source.replace('7 Ω','7 kΩ'),source+' 另加一个电阻。',source+' 不要画图。','R6 与 R9 的电流呢？'])
    expect(run(final,shown,q),q).toBeUndefined()
  for(const extra of [{type:'rewire',target:'box',circuit:shown.circuit},{type:'cross',target:'box'},edit,prior] as const)
    expect(editedGrid(source,[first,{say:'变化',do:extra},final],2,shown,prior)).toBeUndefined()
  expect(editedGrid(source,[{...first,say:'把 R4 换成 70 Ω。'},final],1,shown,prior)).toBeUndefined()
  expect(editedGrid(source,[{say:'只口述。'},final],1,shown,prior)).toBeUndefined()
})

it('rejects swapped ratios, wrong units, false endpoints and the previous readings',()=>{
  for(const say of [
    'R6 和 R9 的电流比是 1:3，电压相同。','R6、R9 并联，$I_6:I_9 = R_6:R_9$。','R6、R9 并联，$I_6:I_9 = R_9:R_6 = 2:1$。',
    'R6 和 R9 的端点相同，所以电流成正比。','R6 和 R9 的端点相同，所以 I6=I9。','R6 和 R9 并联，U6=U4。',
    'R6 上端接 Y 点，下端接 X 点。','R6 两端接 X 点和 Z 点。','R4 和 R6 是并联的，电压相同。',
    'R6 两端的电压为 18 V。','R9 两端的电压为 9 mV。','R6 和 R9 并联，R6 的电流是 4.5 A。',
    'R6 与 R9 并联，I_6 = U_{\\text{并}}/R_9。','R6 和 R9 并联，I_6:I_9=3:0。',
    'R9 跟 R6 并联，电流比 3∶1。','R6 与 R9 并联，U6=U9=U4。',
    'R6 和 R9 并联，电流相等。','R6 和 R9 并联，电压没变。','R6 的电流是 9 V，R6 和 R9 并联。',
  ])expect(run({say}),say).toBeUndefined()
})

it('retains the prediction boundary and never replaces another action',()=>{
  for(const step of [{say:'先猜一下 R6 两端的电压。'},{...final,beside:{type:'show',target:'box'}},
    {say:'R6 两端的电压是多少？',do:{type:'ask',question:'几伏？'}}] as Step[])expect(run(step)).toBeUndefined()
  for(const d of [{...shown,guess:'猜'},{...shown,circuit:{...shown.circuit,hide:'R6'}}])expect(run(final,d)).toBeUndefined()
  expect(editedGrid(source,[first,final],1,shown,{...prior,guess:'先猜一下'})).toBeUndefined()
  expect(editedGrid(source,[first,final,{say:'接着想。',do:{type:'ask',question:'几安？'}}],1,shown,prior)).toBeUndefined()
})

it('discards stale quantitative captions only when the netlist changes',()=>{
  expect(shown.label).toBeUndefined()
  expect(rewired(prior,{type:'rewire',target:'box',trace:'nodes'}).label).toBe(prior.label)
  expect(rewired(prior,{...edit,change:{id:'R4',value:2}}).label).toBe(prior.label)
  expect(rewired({...prior,label:'比较 R6 与 R9'},edit).label).toBe('比较 R6 与 R9')
  expect(rewired(prior,{type:'rewire',target:'box',circuit:shown.circuit}).label).toBeUndefined()
})

it('a follow-up borrows the changed branch, while returning to the lecture restores its own wiring',()=>{
  const beat=(id:string,step:Step,seq:number,anchor?:string):Beat=>({
    part:'topic',step,index:0,key:id+':0',segment:{id,seq,kind:anchor?'answer':'lesson',anchor,
      v:1,createdAt:'2026',title:id,sessionId:'session',steps:[step]},
  })
  const original=beat('lesson',{say:'先接好。',do:prior},1)
  const branch=beat('change',first,2,'lesson:0')
  const refer:Step={say:'还是刚才的接线。',do:{type:'show',target:prior.id}}
  const child=beat('follow',refer,3,'change:0'),back=beat('page',refer,4)
  const parent=[original.segment,branch.segment]
  expect(elementsOf(parent,true).get(prior.id)).toEqual(shown)
  expect(elementsOf(parent).get(prior.id)).toEqual(prior)
  const groups=foldBoard([original,branch,child,back])
  const changes=groups.flatMap(g=>g.items.flatMap(a=>a.kind==='schematic'?[a.moves.map(m=>m.action)]:[]))
  expect(changes).toEqual([[],[edit],[edit],[]])
})
