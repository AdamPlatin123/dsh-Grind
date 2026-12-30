// @vitest-environment jsdom
import {expect,it} from 'vitest'
import {instantAnswer} from '../../src/model/lecture/instant.js'
import {boardThrough} from '../../src/model/lecture/board-through.js'
import {orderBeats} from '../../src/model/lecture/order.js'
import type {Segment,Step} from '../../src/model/lecture/types.js'
import {answerDrawing} from '../../src/client/lecture/chalk/answered.js'
import {arrange} from '../../src/client/lecture/chalk/graph-layout.js'
import {foldBoard} from '../../src/client/lecture/fold.js'
import type {Chalk} from '../../src/model/lecture/chalk/types.js'
import {revise} from '../../src/model/lecture/chalk/state.js'
import {terminalNames} from '../../src/model/lecture/visual/terminal-names.js'
import {connectedExample,neighbourShape} from '../../src/model/lecture/chalk/graph-premise.js'
import {network} from '../../src/model/lecture/chalk/graph-data.js'
import {solvedExample} from '../../src/model/lecture/chalk/answer-example.js'

const vertex=(id:string)=>({kind:'vertex',id,label:id})
const link=(from:string,to:string)=>({kind:'edge',id:from+to,from,to,directed:true})
const phrase='无向图中每个点至少跟一个其他点相连，这就一定连通吗？'
const explanation='不一定。K 只连 L，M 只连 N，从 K 就永远走不到 M。几组之间互不相连。'
function question(count:number,reply:string|null|undefined=null) {
  const scene:Chalk={type:'chalk',domain:'graph',id:'g',example:true,
    parts:[...'KLMNOPQ'].slice(0,count).map(vertex)}
  const edit=connectedExample(scene,phrase,true)!
  const steps:Step[]=[{say:'举个例子。',do:scene},{say:'至少连另一个点。',beside:edit},
    {say:phrase,do:{type:'ask',question:phrase,options:['一定','不一定'],answer:'不一定',
      replies:[explanation,explanation,explanation]}}]
  const lesson:Segment={id:'s',kind:'lesson',v:1,sessionId:'test',seq:0,title:'举例',createdAt:'',steps,reply}
  return {scene,edit,lesson}
}

it.each([6,7])('uses the same non-isolated %i vertices across the answer and a hand on its frame',n=>{
  const {lesson,scene,edit}=question(n)
  const first=revise(scene,edit)
  if(!first.ok)throw Error('path')
  expect(neighbourShape(first.scene)?.groups).toHaveLength(1)
  const layout=arrange(network(first.scene),336)
  expect(layout.width).toBe(336)
  const original=JSON.stringify(lesson)
  const instant:Segment={...lesson,id:'reason',kind:'answer',instant:true,anchor:'s:2',seq:1,steps:[{say:explanation}]}
  const all=[lesson,instant]
  const beats=orderBeats(all,new Map(),new Set())
  const groups=foldBoard(beats)
  expect(answerDrawing(groups,0,beats)).toBeUndefined()
  const image=answerDrawing(groups,1,beats)
  if(image?.kind!=='chalk')throw Error('answer view')
  const shape=neighbourShape(image.action)
  expect(shape?.isolated).toEqual([])
  expect(shape?.groups).toHaveLength(3)
  const hand=boardThrough(all,{segmentId:'reason',step:0})
  const move=hand.at(-1)?.steps[0]?.do
  if(move?.type!=='revise')throw Error('hand did not see the change')
  const applied=revise(first.scene,move)
  expect(applied.ok&&applied.scene).toEqual(image.action)
  expect(JSON.stringify(lesson)).toBe(original)
  expect(instant.steps[0]?.do).toBeUndefined()
})

it('keeps the counterexample visible even when the quiz prefixes its own correction',()=>{
  const {lesson}=question(6,'一定')
  const ask=lesson.steps.at(-1)!.do!
  if(ask.type!=='ask')throw Error()
  ask.replies![0]='每一组内部都有连接。'+explanation
  const actual=instantAnswer(lesson,'一定',1,'zh')!
  const say=actual.steps.map(s=>s.say).join(' ')
  expect(say).not.toBe(ask.replies![0])
  expect(solvedExample(lesson,say)?.type).toBe('revise')
  expect(solvedExample(lesson,'其他回复')).toBeUndefined()
})

it('never changes a fixed graph, an unresolved answer, or an example that would contradict the named pairs',()=>{
  const {lesson,scene}=question(6)
  expect(solvedExample({...lesson,reply:undefined},explanation)).toBeUndefined()
  expect(solvedExample(question(3).lesson,explanation)).toBeUndefined()
  const ask=lesson.steps.at(-1)!.do!
  if(ask.type!=='ask')throw Error()
  const disagree='不一定。K 只连 M。'
  ask.replies=[disagree,disagree,disagree]
  expect(solvedExample(lesson,disagree)).toBeUndefined()
  ask.replies=[explanation]
  scene.example=false
  expect(solvedExample(lesson,explanation)).toBeUndefined()
})

it('keeps the two middle seats and shows the edited edge, unless a focus is explicit',()=>{
  const scene:Chalk={type:'chalk',domain:'graph',id:'g',focus:['LM'],parts:[
    ...[...'KLMN'].map(vertex),link('K','L'),link('L','M'),link('M','K'),link('M','N')]}
  const locations=(s:Chalk)=>arrange(network(s),350).seats
  const change={add:[link('N','L')]}
  const added=revise(scene,change)
  expect(added.ok&&locations(added.scene)).toEqual(locations(scene))
  expect(added.ok&&added.scene.focus).toEqual(['NL'])
  const named=revise(scene,{...change,focus:['KL']})
  expect(named.ok&&named.scene.focus).toEqual(['KL'])
  const flip=revise(scene,{set:[{id:'KL',from:'L',to:'K'}]})
  expect(flip.ok&&flip.scene.focus).toEqual(['KL'])
  expect(scene.focus).toEqual(['LM'])
})

it('only names shared terminals and split/rejoin points of the actual two-node circuit',()=>{
  const state:Chalk={type:'chalk',id:'main',domain:'circuit',parts:[
    {kind:'source',id:'S',a:'X',b:'GND',value:12},
    {kind:'resistor',id:'r',a:'0',b:'X',value:13},{kind:'resistor',id:'s2',a:'X',b:'0',value:39}]}
  const steps:Step[]=[{say:'接在上下两个端点之间。',do:state},
    {say:'电流到上面这个点分成两路，下面再合起来。'},{say:'上面那只电阻很烫。'}]
  const fresh=terminalNames(steps)
  expect(fresh.map(s=>s.say)).toEqual(['接在两个端点 X 和 0 之间。','电流到节点 X 分成两路，在节点 0 再合起来。',steps[2]!.say])
  expect(steps[0]!.say).toContain('上下')
  state.parts[1]!.a='Y'
  expect(terminalNames(steps)).toBe(steps)
})
