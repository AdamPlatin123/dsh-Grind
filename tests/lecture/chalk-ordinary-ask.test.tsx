import {renderToStaticMarkup} from 'react-dom/server'
import {it,expect} from 'vitest'
import {SchematicCard} from '../../src/client/circuit/board.js'
import {spokenResistor} from '../../src/model/lecture/chalk/circuit-values.js'
import type {LecturePlayer} from '../../src/client/lecture/player.js'
import {foldBoard,type Item} from '../../src/client/lecture/fold.js'
import {orderBeats} from '../../src/model/lecture/order.js'
import type {Segment, Step} from '../../src/model/lecture/types.js'

const item:Extract<Item,{kind:'schematic'}>={at:'loop',kind:'schematic',beat:0,moves:[],action:{
  type:'schematic',id:'c',circuit:{parts:[
    {kind:'source',id:'V1',value:8,a:'A1',b:'A4'},
    {kind:'lamp',id:'L1',value:3,a:'A1',b:'C1'},
    {kind:'lamp',id:'L2',value:7,a:'C1',b:'E1'},
  ],wires:['E1-E4','E4-A4']},
}}
function render(question:string,reply?:string|null){
  const segment={steps:[{do:item.action},{do:{type:'ask',question}}],reply}
  const player={getView:()=>({beats:[{segment}],active:0,phase:'playing'})} as unknown as LecturePlayer
  return renderToStaticMarkup(<SchematicCard player={player} item={item}
    turn={{waiting:false,now:false,live:true,decide:()=>{},guess:undefined}}/>)
}
it('点到一个已给的阻值时只亮元件，进入题目立即撤下且全程无读数',()=>{
  const circuit={...item.action.circuit,parts:item.action.circuit.parts.map(p=>p.kind==='lamp'?{...p,kind:'resistor' as const}:p)}
  const action={...item.action,circuit}
  const move={type:'rewire' as const,target:'c',trace:'L1'}
  const show=(say:string,active:number)=>{
    const segment={steps:[{do:action},{say,do:move},{say:'想一想。',do:{type:'ask',question:'哪个电阻两端电压高？'}}]}
    const beats=segment.steps.map(step=>({step,segment}))
    const player={getView:()=>({beats,active,phase:'playing'})} as unknown as LecturePlayer
    return renderToStaticMarkup(<SchematicCard player={player} item={{...item,action,moves:[{action:move,beat:1}]}}
      turn={{waiting:false,now:false,live:true,decide:()=>{},guess:undefined}}/>)
  }
  const cue='先经过 3 欧才到分岔。'
  const seen=show(cue,1)
  expect(seen).toContain('data-dc-mode="question"')
  expect(seen).not.toMatch(/dc-light|data-dc-trace|0\.8 A|data-running="true"|role="button"/)
  expect(seen).toMatch(/data-part="L1"[\s\S]*?opacity="0?\.105"/)
  expect(show(cue,2)).not.toMatch(/opacity="0?\.105"/)
  expect(show('哪个电阻？',1)).not.toMatch(/opacity="0?\.105"/)
  expect(show('看一看 7 欧两端。',1)).not.toMatch(/opacity="0?\.105"/)
  expect(show('先过 3 欧才分流，接着去 7 欧。',1)).toMatch(/opacity="0?\.105"/)
  expect(show('先过 7 欧才分流，接着去 3 欧。',1)).not.toMatch(/opacity="0?\.105"/)
  expect(show('有 3 欧和 7 欧两只。',1)).not.toMatch(/opacity="0?\.105"/)
})
it('相同阻值、条件句、多个值和等效电阻都不能冒充唯一指代',()=>{
  const parts=[{kind:'resistor',id:'R1',value:1500},{kind:'resistor',id:'R2',value:20}]
  expect(spokenResistor(parts,'看 1.5 千欧这条支路。')).toBe('R1')
  expect(spokenResistor(parts,'电流流过 R2。')).toBe('R2')
  for(const say of ['如果用 20 欧呢？','两只等效为 20 欧。','1.5 千欧和 20 欧。','R1 是 20 欧。','R1 与 R2 串联。'])
    expect(spokenResistor(parts,say),say).toBeUndefined()
  expect(spokenResistor([...parts,{kind:'resistor',id:'R3',value:20}],'20 欧两端。')).toBeUndefined()
})
it('ordinary questions keep connections and labels, hiding electrical answers until a reply or skip',()=>{
  for(const q of ['哪个灯更亮？','How much current passes through L1?']){
    const before=render(q)
    expect(before).toContain('data-dc-mode="question"')
    expect(before).toContain('data-part="L2"')
    expect(before).not.toMatch(/dc-light|data-dc-trace|0\.8 A|data-running="true"|role="button"/)
    for(const reply of [null,'L1']){
      const after=render(q,reply)
      expect(after).toContain('data-dc-trace=')
      expect(after).toContain('0.8 A')
      expect(after).toContain('var(--dc-light)')
    }
  }
  expect(render('请照着图上标出的电流读数作答。')).toContain('data-dc-trace')
  expect(render('Read the displayed ammeter reading.')).toContain('data-dc-trace')
})

it('protects everyday units, lighting questions and hypothetical readings without concealing unrelated discussion',()=>{
  for(const q of ['L2 两端是多少伏？','流过 L1 有几毫安？','哪个用了更多瓦？','甲灯会不会亮？','L1 亮不亮？',
    '图中标出的电源为 8 伏，电流表读数是多少？','你能读出电压表的示数吗？','合闸后，读出图上标出的电流表的示数。','How many volts across L2?', 'Will L1 glow?', 'Will L2 light?']){
    expect(render(q),q).toContain('data-dc-mode="question"')
  }
  for(const q of ['这座城安全吗？','这一段需要再慢一点吗？','What is a parameter?']){
    expect(render(q),q).toContain('data-dc-mode="board"')
  }
})

function followUp(steps:Step[],reply?:string|null,framed=false){
  const lesson:Segment={v:1,kind:'lesson',id:'base',sessionId:'s',seq:1,title:'',createdAt:'',reply:'ok',
    steps:[{say:'',do:item.action},{say:'',do:{type:'rewire',target:'c',trace:'L1'}}]}
  const hand:Segment={...lesson,id:'hand',seq:2,kind:'answer',anchor:'base:1',frame:framed?{segmentId:'base',step:1}:undefined,reply,steps}
  const beats=orderBeats([lesson,hand],new Map(),new Set())
  const player={getView:()=>({beats,active:beats.length-1,phase:'asking'})} as unknown as LecturePlayer
  return foldBoard(beats).flatMap(g=>g.items).flatMap(card=>card.kind!=='schematic'?[]:[
    renderToStaticMarkup(<SchematicCard player={player} item={card}
      turn={{waiting:false,now:false,live:true,decide:()=>{},guess:undefined}}/>),
  ])
}

it('keeps a question on the recalled circuit private despite the trace belonging to a previous lesson',()=>{
  const show={type:'show' as const,target:'c'}
  const ask:Step={say:'',do:{type:'ask',question:'哪一只灯更亮？'}}
  for(const framed of [false,true])for(const steps of [[{say:'',do:show},ask],[{...ask,beside:show}]]){
    const sheets=followUp(steps,undefined,framed)
    expect(sheets).toHaveLength(2)
    for(const sheet of sheets){
      expect(sheet).toContain('data-dc-mode="question"')
      expect(sheet).not.toMatch(/dc-light|data-dc-trace|0\.8 A|data-running="true"|role="button"/)
    }
    for(const reply of ['L2',null])for(const sheet of followUp(steps,reply,framed))
      expect(sheet).toContain('data-dc-mode="board"')
  }
  const [previous,other]=followUp([{say:'',do:{...item.action,id:'other'}},ask])
  expect(previous).toContain('data-dc-mode="board"')
  expect(other).toContain('data-dc-mode="question"')
  const [old,changed]=followUp([{say:'',do:{type:'rewire',target:'c',change:{id:'V1',value:6}}},ask])
  expect(old).toContain('data-dc-mode="board"')
  expect(changed).toContain('data-dc-mode="question"')
})
