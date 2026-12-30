import { it, expect } from 'vitest'
import { inspect, manual, revise, validPrediction } from '../../src/model/lecture/chalk/state.js'
import { planQuestion, whatIf } from '../../src/model/lecture/chalk/prepare.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { ActionSchema, SegmentSchema } from '../../src/model/lecture/schema.js'
import { constructionGuide } from '../../src/host/lecture/construction.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { orderBeats } from '../../src/model/lecture/order.js'
import { stepActions, type LectureView, type Step, type Segment } from '../../src/model/lecture/types.js'
import { foldBoard } from '../../src/client/lecture/fold.js'

const base:Chalk={type:'chalk',domain:'graph',id:'trip',parts:[
  {id:'火车站',kind:'vertex'},{id:'公园',kind:'vertex'},{id:'学校',kind:'vertex'},
  {id:'m',kind:'edge',from:'公园',to:'学校',weight:'$t'},
  {id:'n',kind:'edge',from:'火车站',to:'学校',weight:'$t'},
  {id:'walk',kind:'walk',start:'公园',algorithm:'bfs',view:'matrix',directed:true},
],vars:[{name:'t',value:4.7,min:0,max:20,step:1,unit:'min'}]}
const lesson=(seq:number,steps:Step[],anchor?:string):Segment=>({
  v:1,seq,steps,id:'s'+seq,sessionId:'test',kind:anchor?'answer':'lesson',anchor,title:'路线',createdAt:'2026-12-30T00:00:00.000Z',
})
const paint=(topic:string,steps:Step[],prior:Segment[]=[],hand?:string)=>{
  const view={lecture:{locale:'zh',topic,...(hand?{raised:true,hands:[{id:'q1',question:hand}]}:{})},segments:prior} as unknown as LectureView
  const kind=hand?'answer':'lesson'
  const c=ensurePictures({view,kind,title:'第一步',subject:[topic],points:[],replyTo:hand?['q1']:undefined,prior},
    {kind,steps,onBoard:elementsOf(prior,!!hand),checkTex:()=>null})
  return c
}

it('图里只有命名数据。拒绝重复 id 和越界引用，原子改图不会留下悬空边',()=>{
  expect(ActionSchema.safeParse(base).success).toBe(true)
  expect(inspect(base).ok).toBe(true)
  expect(inspect({...base,parts:[...base.parts,base.parts[0]!]}).ok).toBe(false)
  for(const extra of [{nested:{x:2}},{onLoad:'anything'},{constructor:'test'},{a:NaN},{innerHTML:'b'}]){
    expect(ActionSchema.safeParse({...base,parts:[{kind:'vertex',id:'x',...extra}]}).success).toBe(false)
  }
  expect(revise(base,{set:[{id:'walk',start:'港口'}]}).ok).toBe(false)
  expect(revise(base,{drop:['火车站']}).ok).toBe(false)
  expect(revise(base,{drop:['火车站','n']}).ok).toBe(true)
  expect(revise(base,{add:[{id:'n',kind:'vertex'}]}).ok).toBe(false)
  expect(revise(base,{set:[{id:'m',weight:'$absent'}]}).ok).toBe(false)
  expect(revise(base,{at:2000}).ok).toBe(false)
  expect(base.parts).toHaveLength(6)
})

it('在任意一个关联对象上精确改数，其他对象一起跟随。原稿、边的字面引用和预测都可回放',()=>{
  const copy=structuredClone(base)
  const result=manual(base,{set:[{id:'m',weight:8.03}]})
  if(!result.ok)throw Error(result.issues.join())
  expect(result.resolved.parts.slice(3,5).map(e=>e.weight)).toEqual([8.03,8.03])
  expect(result.scene.parts[4]?.weight).toBe('$t')
  expect(result.scene.vars?.[0]?.value).toBe(8.03)
  expect(manual(base,{set:[{id:'m',weight:10},{id:'n',weight:1}]}).ok).toBe(false)
  expect(manual(base,{set:[{id:'m',weight:25}]}).ok).toBe(false)
  expect(base).toEqual(copy)
  const s={...base,at:0,guess:'第二个访问哪一站？'}
  expect(validPrediction(s,[1])).toBe(true)
  expect(validPrediction(s,[10])).toBe(false)
  expect(validPrediction(s,[.5])).toBe(false)
})

it('只报一个概念，第一次依赖时例图和公式同拍。重复提到同一对象不另起一张',()=>{
  const note={type:'write',text:'顶点和边',id:'card'} as const
  const p=paint('数据结构的图结构',[{say:'顶点之间有了边，才能直接从一个点走到另一个点。',do:note},
    {say:'这里直接相连的两个点就是邻居。'}])
  expect(p.gaps).toEqual([])
  expect(p.steps[0]).toMatchObject({do:note,beside:{type:'chalk',domain:'graph',example:true}})
  expect(p.steps.flatMap(stepActions).filter(a=>a.type==='chalk')).toHaveLength(1)
  expect(p.updates[0]).toContain('graph')
  expect(SegmentSchema.parse(lesson(1,p.steps)).steps).toEqual(p.steps)
  const beats=orderBeats([lesson(1,p.steps)],new Map(),new Set())
  expect(foldBoard(beats.slice(0,1))[0]?.items.map(i=>i.kind)).toEqual(['chalk','write'])
})

it('给定有向边和起点，不用默认例题；改一条有向边后矩阵和搜索同源',()=>{
  const text='有向图 A→B，B→C，A→D。从 A 开始广度优先遍历。'
  const p=paint(text,[{say:'先看起点的出边，直接相邻的点先入队。'}])
  const first=p.steps[0]?.do
  if(first?.type!=='chalk')throw Error(JSON.stringify(p))
  expect(first.example).not.toBe(true)
  expect(first.parts.filter(a=>a.kind==='edge')).toHaveLength(3)
  const edited=whatIf(first,'删去 B→C 这条边',true)
  if(!edited.ok)throw Error(edited.why)
  expect(edited.state.resolved.parts.filter(a=>a.kind==='edge')).toHaveLength(2)
  expect(first.parts.filter(a=>a.kind==='edge')).toHaveLength(3)
  const wrong=structuredClone(first)
  const edge=wrong.parts.find(p=>p.kind==='edge')!
  ;[edge.from,edge.to]=[edge.to,edge.from]
  const refused=paint(text,[{say:'有向边应该照箭头走。',do:wrong}])
  expect(refused.steps[0]?.do).not.toEqual(wrong)
  const follow=paint(text,[{say:'剩下的边和起点都没有变。'}],[lesson(1,p.steps)],'删去 B→C 这条边')
  expect(follow.gaps).toEqual([])
  expect(follow.steps[0]?.do).toMatchObject({type:'revise',target:first.id})
})

it('只有当前举手路径能沿用追问里的改动，继续听课时回原稿',()=>{
  const edit=(id:string,value:number)=>({say:id,do:{type:'revise' as const,target:'trip',set:[{id,weight:value}]}})
  const first=lesson(1,[{say:'开始',do:base}])
  const one=lesson(2,[edit('m',8)],'s1:0')
  const two=lesson(3,[edit('n',12)],'s2:0')
  const next=lesson(4,[edit('m',6)])
  const history=[first,one,two]
  const s=elementsOf(history,true).get('trip')
  const original=elementsOf(history).get('trip')
  if(s?.type!=='chalk'||original?.type!=='chalk')throw Error('Missing object')
  expect(s.parts.slice(3,5).map(x=>x.weight)).toEqual([8,12])
  expect(original).toEqual(base)
  const display=foldBoard(orderBeats([...history,next],new Map(),new Set())).flatMap(g=>g.items)
  expect(display.map(i=>i.kind==='chalk'?i.moves.map(m=>m.action.set?.[0]?.weight):null)).toEqual([[],[8],[8,12],[6]])
  expect(JSON.parse(JSON.stringify(base))).toEqual(SegmentSchema.parse(JSON.parse(JSON.stringify(first))).steps[0]?.do)
})

it('不在术语、拒绝看图或无关话题上塞实验，不用后面的揭晓提前当图',()=>{
  for(const s of ['用户给出了负反馈。','工作压力','图结构英文怎么说','模拟电子技术只说定义','现在只想听，不画图','图书管理系统怎么借书']){
    const t=paint(s,[{say:s}])
    expect(t.steps.flatMap(stepActions).filter(a=>a.type==='chalk'),s).toEqual([])
  }
  const p=paint('图结构与 BFS',[{say:'先看这些边。'},{say:'起点之后会访问哪一站？',do:{...base,guess:'选下一站',at:0}}])
  expect(p.steps[0]?.do).toBeUndefined()
  expect(p.steps.filter(s=>s.do?.type==='chalk')).toHaveLength(1)
  const scope={title:'中国古代文学',now:'唐诗格律',topic:'古典文学'}
  expect(constructionGuide(undefined,scope)).toBe('')
  expect(constructionGuide(undefined,{...scope,now:'邻接表和邻接矩阵'})).toContain('"graph"')
})

it('新题脚本与逐句上板用相同的数据约束；缺少参数不偷偷代数',()=>{
  for(const text of ['图结构','力的合成','一元函数导数的几何意义','电阻的串联和并联']){
    const proposal=planQuestion({text,zh:true,id:'picture',context:''})
    expect(proposal.steps.length,text+' '+proposal.why).toBeGreaterThan(0)
    const issues=checkSteps({kind:'lesson',steps:proposal.steps,onBoard:new Map(),checkTex:()=>null})
    expect(issues,text).toEqual([])
  }
  const input='两点电荷 +3 nC、−5 nC 在真空中，求测点的电场强度。'
  const p=paint(input,[{say:'在同一个测点把两个场强加起来。'}])
  expect(p.steps.flatMap(stepActions).some(a=>a.type==='chalk'&&a.example)).toBe(false)
})

it('从路线切到矩阵和表，当前句就出现对应视图，改结构后旧推演不偷偷把边加回来',()=>{
  const p=paint('数据结构的图结构',[
    {say:'两个顶点之间的边表示可以直达。'},
    {say:'在邻接矩阵里，先看起点对应的那一行。'},
    {say:'换到邻接表，只记直接相连的点。'},
  ])
  expect(p.gaps).toEqual([])
  expect(p.steps[1]?.do).toMatchObject({type:'revise',set:[{view:'matrix'}]})
  expect(p.steps[2]?.do).toMatchObject({type:'revise',set:[{view:'list'}]})
  const initial=p.steps[0]!.do as Chalk
  expect(initial.type).toBe('chalk')
  const action=p.steps[1]!.do!;if(action.type!=='revise')throw Error('missing patch')
  const second=revise(initial,action)
  if(!second.ok)throw Error(second.issues.join())
  const edges=second.scene.parts.filter(x=>x.kind==='edge')
  expect(new Set(edges.map(e=>e.id)).size).toBe(edges.length)
  const drop=edges.at(-1)!.id
  const changed=paint('数据结构的图结构',[
    {say:'两个顶点之间的边表示可以直达。'},
    {say:'在邻接矩阵里，先看起点对应的那一行。'},
    {say:'撤掉这条线。',do:{type:'revise',target:initial.id,drop:[drop]}},
    {say:'再看邻接表。'},
  ])
  const shown=elementsOf([lesson(1,changed.steps)]).get(initial.id)
  expect(shown?.type==='chalk'&&shown.parts.some(p=>p.id===drop)).toBe(false)
})
