import {expect,it} from 'vitest'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import type { LectureView,Step } from '../../src/model/lecture/types.js'
import { conflict,engine } from '../../src/model/lecture/chalk/graph.js'
import { counts,parseQuestion } from '../../src/model/lecture/chalk/graph-ask.js'
import { connectedExample,neighbourQuestion,neighbourShape } from '../../src/model/lecture/chalk/graph-premise.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { checkSteps } from '../../src/model/lecture/check.js'

const topic='无向图中每个点至少跟一个其他点相连，这就一定连通吗？'
const labels=['K','L','M','N','P','Q']
const scene:Chalk={type:'chalk',id:'road',domain:'graph',example:true,parts:[
  ...labels.map(label=>({kind:'vertex',id:'v'+label,label})),
  {id:'road',kind:'walk',algorithm:'none',directed:false,view:'graph'},
]}
const ask=(text:string)=>({text,id:'road',context:'',zh:true})
const join=(...pairs:string[]):Chalk=>({...scene,parts:[...scene.parts,...pairs.map(id=>({id,kind:'edge',from:'v'+id[0],to:'v'+id[1]}))]})
const steps:Step[]=[
  {say:'举个例子，这是 6 个车站，每条路只连两个车站，车可以双向通行。',do:scene},
  {say:'每个车站至少要通一条路。',do:{type:'write',id:'rule',text:'每个车站至少通一条路'}},
  {say:'所以图上没有孤点。',do:{type:'mark',target:'rule',snippet:'一条路',style:'circle',note:'没有孤点'}},
  {say:'那么一定连通吗？',do:{type:'ask',question:'只凭规定，任意两个车站都能走通吗？',options:['能','未必'],answer:'未必'}},
]
function paint(list:Step[]){
  const view={lecture:{locale:'zh',topic},segments:[]} as unknown as LectureView
  const check={kind:'lesson' as const,steps:list,onBoard:new Map(),checkTex:()=>null}
  const result=ensurePictures({view,kind:'lesson',title:'局部和整体',subject:[topic],points:[],prior:[]},check)
  expect(result.issues).toEqual([])
  expect(checkSteps({...check,steps:result.steps})).toEqual([])
  return result.steps
}
it('每个顶点至少有一个邻居既没有给两个地名，也没有规定边数',()=>{
  for(const text of [topic,'无向图中每个顶点都至少与另一顶点相连，一定连通吗？','无向图每个点都至少有一条边，图一定连通吗？']){
    expect(neighbourQuestion(text),text).toBe(true)
    expect(parseQuestion(text).names).toEqual([])
    expect(counts(text)).toEqual({n:undefined,m:undefined})
    expect(conflict(ask(text),scene)).toBeUndefined()
  }
  expect(conflict(ask('无向图有 6 个顶点，V={A,B,C,D,E,F}。'+topic),scene)).toBeTruthy()
  expect(conflict(ask('无向图有 6 个顶点，V={K,L,M,N,P,Q}。'+topic),scene)).toBeUndefined()
  expect(conflict(ask('图中只有四个点。'+topic),scene)).toBeTruthy()
  const first=engine.plan(ask(topic))!.steps[0]!.do
  if(first.type!=='chalk')throw Error('缺少第一帧')
  expect(first.title).toContain('一种接法')
  expect(neighbourShape(first)?.isolated).toEqual([])
  expect(conflict(ask('V={K,L,M,N,P,Q}，边 KL、MN、PQ。'+topic),join('KM'))).toBeTruthy()
})
it('讲规定时才在教师自己的例子上举一种接法，全部可达，不调用答案',()=>{
  const out=paint(steps)
  expect(out.map(s=>s.do)).toEqual(steps.map(s=>s.do))
  expect(out.map(s=>!!s.beside)).toEqual([false,true,false,false])
  const a=out[1]!.beside
  if(a?.type!=='revise')throw Error('需要沿用原图')
  expect(a.title).toContain('一种接法')
  expect(a.target).toBe(scene.id)
  const frame=revise(scene,a)
  if(!frame.ok)throw Error(frame.issues.join())
  expect(neighbourShape(frame.scene)).toEqual({groups:[labels],isolated:[]})
  const other=steps.map(s=>s.do?.type==='ask'?{...s,do:{...s.do,answer:'能',replies:['这道题的另一种反馈。','这里用另一段解释。']}}:s)
  expect(paint(other)[1]!.beside).toEqual(a)
})
it('实图可分成三组，两对以外的点不能漏。自环不能代替另外一个邻居',()=>{
  expect(neighbourShape(join('KL','MN','PQ'))).toEqual({groups:[['K','L'],['M','N'],['P','Q']],isolated:[]})
  expect(neighbourShape(join('KL','MN','PP'))?.isolated).toEqual(['P','Q'])
  for(const source of ['图中有 5 个点。'+topic,'V={K,L,M,N,P,Q}。'+topic,'边集为 KL、MN、PQ。'+topic,'有向图：每个点至少有一个邻居，一定连通吗？','无向图，每个点恰好有一个邻居，一定连通吗？','无向图，至少连两个点能保证连通吗？'])
    expect(connectedExample(scene,source,true),source).toBeUndefined()
  for(const s of [join('KL'),{...scene,guess:'怎么连？'},{...scene,example:false}])
    expect(connectedExample(s,topic,true)).toBeUndefined()
})
