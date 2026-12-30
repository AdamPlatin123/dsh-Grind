import { expect, it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { SegmentSchema } from '../../src/model/lecture/schema.js'
import { noteElement, type Element } from '../../src/model/lecture/elements.js'
import { stepActions, type Schematic, type Step } from '../../src/model/lecture/types.js'
import { solveDC } from '../../src/model/circuit/solve.js'
import { gridRecall } from '../../src/model/lecture/visual/grid-recall.js'

const question='电源 24 V，先通过 R4=4 Ω，分成两条支路，分别是 R5=6 Ω、R8=12 Ω，然后汇合。为什么不能拿 24 除以 12 求 R8 电流？'
const grid:Schematic={type:'schematic',id:'branch',trace:'kcl-X',circuit:{
  parts:[
    {kind:'source',id:'E',a:'A1',b:'A5',value:24},
    {kind:'resistor',id:'R4',a:'B1',b:'C1',value:4},
    {kind:'resistor',id:'R5',a:'D1',b:'D5',value:6},
    {kind:'resistor',id:'R8',a:'E5',b:'E1',value:12},
  ],wires:['A1-B1','C1-D1','D1-E1','A5-D5','D5-E5'],nodes:[{at:'D1',name:'X'},{at:'D5',name:'Y'}],
}}
const supply:Step={say:'除法没有错。但欧姆定律得用这个电阻自己的电压，24 伏到底加在谁的两端？',
  do:{type:'write',id:'trial',text:String.raw`# 你写的那行算式
$$I_8=\frac{24\ \text{V}}{12\ \Omega}=2\ \text{A}$$`}}
const sides:Step={say:'24 V 是电源两端的电压。经过 R4 才在 X 点分成两条支路，R8 只跨在 X 点和 Y 点之间。',
  do:{type:'write',id:'sides',text:'- 24 V：电源正负极\n- R8：从 X 点到 Y 点'}}
const loop:Step={say:'24 V 是 R4 两端的电压加上 R8 两端的电压。R5 和 R8 的上端都接在 X 点，下端都接在 Y 点。',
  do:{type:'write',id:'loop',text:'$24 V=U_{R4}+U_{R8}$\nR5、R8 跨在同一对点上：$U_{R5}=U_{R8}$'}}
const intro=(doGrid=grid):Step=>({say:'一条干路接两条并联支路。',do:doGrid})
const run=(s:Step,diagram=grid,source=question)=>gridRecall(source,[intro(diagram),s],1,diagram)

it('reuses the same component IDs and endpoint pairs while explaining a quoted mistake',()=>{
  const board=new Map<string,Element>()
  const original=structuredClone(grid)
  const steps:Step[]=[intro(),supply,sides,loop,{say:'再看你的算式。',do:{type:'ask',question:'问题出在哪一步？'}}]
  for(let i=0;i<steps.length;i++){
    const shown=board.get(grid.id)
    if(shown?.type==='schematic')steps[i]=gridRecall(question,steps,i,shown)??steps[i]!
    for(const a of stepActions(steps[i]!))noteElement(board,a)
  }
  expect(steps[1]).toEqual({...supply,beside:{type:'show',target:grid.id},accent:{type:'rewire',target:grid.id,trace:'E'}})
  expect(steps[2]?.accent).toEqual({type:'rewire',target:grid.id,trace:'nodes'})
  expect(steps[3]?.beside).toEqual({type:'show',target:grid.id})
  expect(steps[3]?.do).toBe(loop.do)
  expect(steps[4]?.beside).toBeUndefined()
  expect(grid).toEqual(original)
  expect(board.get(grid.id)).toEqual({...original,trace:'nodes'})
  expect(checkSteps({kind:'lesson',steps:steps.slice(0,4),onBoard:new Map(),checkTex:()=>null})).toEqual([])
  const saved=SegmentSchema.safeParse({v:1,id:'seg',sessionId:'session',seq:1,kind:'lesson',title:'压降',steps,createdAt:'today'})
  expect(saved.success).toBe(true)
  const s=solveDC(grid.circuit)
  if(!s.ok)throw Error(s.issue[1])
  expect(Math.abs(s.part.R8!.amps)).toBeCloseTo(1)
  expect(Math.abs(s.part.R8!.volts)).toBeCloseTo(12)
  expect(run({say:'R8 两端的电压是 12 V。'})?.accent).toMatchObject({trace:'R8'})
  expect(run({say:'R8 两端的电压是 12000 mV。'})?.accent).toMatchObject({trace:'R8'})
  expect(run({say:'电压之和满足 $U_{R4}+U_{R8}=24 V$。'})?.accent).toMatchObject({trace:'E'})
  expect(run({say:'Which terminals does the 24 V supply span?'},grid,
    '24 V supply, first through R4=4 Ω, then two parallel branches R5=6 Ω and R8=12 Ω.')?.accent).toMatchObject({trace:'E'})
})

it('does not turn equal numerical drops into parallel connections, or add two parallel drops to get the source',()=>{
  for(const bad of [
    '24 V 是 R5 两端的电压加上 R8 两端的电压。','R4、R5 跨在同一对点上，电压相同。',
    '电源电压 $24 V=U_{R5}+U_{R8}$，R5 和 R8 并联。','R5 和 R8 并联，电压满足 $U_{R4}=U_{R8}$。',
    '电源电压是 25 伏。','24 V 全部加在 R8 两端。','R8 两端电压 24 V。','R8 两端的电压是 12 mV。',
    '24 V 就是 R8 两端的电压。','R8 两端分到了 24 V。','电源电压全在 R8 上。','R8 两端得到全部 24 伏。',
    'R5 和 R8 并联，上端接 Y 点，下端接 X 点，电压相同。','R4 两端和 R8 两端的电压是同一对节点的电压。',
    'R8 两端的电压是多少？R8=4 Ω。','R6 跨在电源两端。','R8 两端在 Z 点和 X 点。',
    '这个电阻两端的电压。','这个电阻两端的电压是 24 V。','R5 和 R8 并联，两端电压 $U_{R5}+U_{R8}=24 V$。','我们把 R5 改接在电源两端。','换一个例子，24 V 电源接两个电阻。',
    '如果 R4 短路，电源两端会怎样？','再串一个电阻后电源两端还是 24 V。',
  ])expect(run({say:bad}),bad).toBeUndefined()
})

it('requires the original connections and values, including the identity of the incoming series leg',()=>{
  for(const bad of [question.replace('24 V','20 V'),question.replace('R4=4','R4=5'),question.replace('R5=6','R5=6k'),
    question.replace('R5','R6'),'电路题，为什么不能这么算？','电源 24 V，只串联 R4=4 Ω、R5=6 Ω、R8=12 Ω。'])
    expect(run(supply,grid,bad),bad).toBeUndefined()
  const other=structuredClone(grid)
  Object.assign(other.circuit.parts[1]!,{a:'D1',b:'D5'})
  Object.assign(other.circuit.parts[2]!,{a:'B1',b:'C1'})
  expect(solveDC(other.circuit).ok).toBe(true)
  expect(run(supply,other)).toBeUndefined()
  const modified:Step={say:'R4 换成 8 Ω。',do:{type:'rewire',target:grid.id,change:{id:'R4',value:8}}}
  expect(gridRecall(question,[intro(),modified,loop],2,grid)).toBeUndefined()
  expect(gridRecall(question,[intro(),intro({...grid,id:'other'}),loop],2,grid)).toBeUndefined()
  expect(gridRecall(question,[intro(),{say:'划掉旧图。',do:{type:'cross',target:grid.id}},loop],2,grid)).toBeUndefined()
})

it('leaves a hidden part, guesses, upcoming numeric questions and authored actions alone',()=>{
  expect(run(loop,{...grid,circuit:{...grid.circuit,hide:'R8'}})).toBeUndefined()
  const predicted={...grid,guess:'通过 R8 的电流是多少？'}
  expect(run(loop,predicted)).toBeUndefined()
  expect(run({say:'先猜一下 R8 两端电压。'})).toBeUndefined()
  expect(run({say:'你认为 R8 两端电压会变大吗？'})).toBeUndefined()
  expect(gridRecall(question,[intro(),loop,intro(predicted)],1,grid)).toBeUndefined()
  expect(gridRecall(question,[intro(),loop,{say:'该你了。',do:{type:'ask',question:'R8 两端的电压是多少？'}}],1,grid)).toBeUndefined()
  expect(run({...supply,beside:{type:'show',target:grid.id}})).toBeUndefined()
  expect(run({...loop,do:{type:'ask',question:'错在哪里？'}})).toBeUndefined()
  expect(run({...loop,do:{type:'rewire',target:grid.id,change:{id:'R5',value:5}}})).toBeUndefined()
})
