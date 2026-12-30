import {it,expect} from 'vitest'
import {ensurePictures} from '../../src/model/lecture/visual/ensure.js'
import {graphStart} from '../../src/model/lecture/visual/graph-start.js'
import {planQuestion} from '../../src/model/lecture/chalk/prepare.js'
import {constructionGuide} from '../../src/host/lecture/construction.js'
import type {Chalk} from '../../src/model/lecture/chalk/types.js'
import type {LectureView,Step} from '../../src/model/lecture/types.js'

const subject='有向图 P→Q(0)、P→R(8)、Q→R(3)。从 P 开始做 Dijkstra。'
const original:Chalk={type:'chalk',domain:'graph',id:'net',parts:[
  {kind:'vertex',id:'a',label:'P'},{kind:'vertex',id:'b',label:'Q'},{kind:'vertex',id:'c',label:'R'},
  {id:'e',kind:'edge',from:'a',to:'b'},{id:'g',kind:'edge',from:'a',to:'c'},{id:'r',kind:'edge',from:'b',to:'c'},
  {id:'run',kind:'walk',directed:true,algorithm:'dijkstra'}
]}

function prepare(topic:string,steps:Step[]){
  const view={lecture:{topic,locale:'zh'},segments:[]} as unknown as LectureView
  return ensurePictures({view,kind:'lesson',title:'起点',subject:[topic],points:[],prior:[]},
    {kind:'lesson',steps,onBoard:new Map(),checkTex:()=>null})
}

it('未写起点、权重和开场时刻时能从唯一原题补齐，0 不是缺省值',()=>{
  const plan=prepare(subject,[{say:'从起点开始。',do:original}])
  expect(plan.issues).toEqual([])
  expect(plan.updates.join(' ')).toContain('aligned')
  const a=plan.steps[0]!.do
  if(a?.type!=='chalk')throw Error('没有画出原图')
  expect(a.at).toBe(0)
  expect(a.parts.at(-1)?.start).toBe('a')
  expect(a.parts.filter(p=>p.kind==='edge').map(p=>p.weight)).toEqual([0,8,3])
  expect(original.parts[3]?.weight).toBeUndefined()
  const wrong={...a,parts:a.parts.map(p=>p.id==='e'?{...p,weight:7}:p)}
  expect(prepare(subject,[{say:'从起点开始。',do:wrong}]).issues.length).toBeGreaterThan(0)
  const parallel='有向图 P→Q(0)、P→Q(3)、P→R(8)、Q→R(3)。从 P 开始做 Dijkstra。'
  expect(prepare(parallel,[{say:'从起点开始。',do:original}]).issues.length).toBeGreaterThan(0)
})

it('不另举例仍保留学生的题，明确不要图时不画',()=>{
  const ask=subject+'不举例。'
  const first={say:'先看起点的出边。',do:original}
  expect(prepare(ask,[first]).steps[0]?.do?.type).toBe('chalk')
  expect(prepare(subject+'不要画图。',[first]).steps[0]?.do).toBeUndefined()
  expect(prepare(ask,[{...first,do:{...original,example:true}}]).steps[0]?.do).toBeUndefined()
  expect(constructionGuide(undefined,{title:ask,topic:ask,now:ask})).toContain('only the supplied setup')
  expect(planQuestion({text:'图结构，不要另举例。',zh:true,id:'net',context:''}).steps).toEqual([])
})

it('改起点后从头推，当步已经给出帧号则保留',()=>{
  const after={...original,at:4}
  const a={type:'revise' as const,target:'net',set:[{id:'run',algorithm:'dfs',start:'c'}]}
  expect(graphStart(a,after,'','改用深度优先。').at).toBe(0)
  expect(graphStart({...a,at:1},after,'','先到下一层。').at).toBe(1)
  expect(graphStart({type:'revise',target:'net',focus:['a']},after,'','再看一下。').at).toBeUndefined()
})
