import { it, expect } from 'vitest'
import { inspect, manual, revise, validPrediction } from '../../src/model/lecture/chalk/state.js'
import { trialEdit } from '../../src/model/lecture/chalk/trial.js'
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
  expect(revise(base,{set:[{id:'m',weight:8.03}]})).toEqual(result)
  expect(revise(base,{set:[{id:'m',weight:8.03},{id:'n',weight:5}]}).ok).toBe(false)
  expect(revise(base,{set:[{id:'m',weight:8.03},{id:'m',weight:8.03}]}).ok).toBe(false)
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
  // These particular legs change independently: detach each one while preserving the other binding.
  const edit=(id:string,value:number)=>({say:id,do:{type:'revise' as const,target:'trip',set:[{id,weight:value}],vars:base.vars!}})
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

it('同一个图保留站名、方向和邻接关系，不让读矩阵变成查单词',()=>{
  const stops=['港口','博物馆','公园']
  const diagram={type:'diagram' as const,id:'local',nodes:stops.map((label,i)=>({id:'stop'+i,label,row:i%2,col:i})),
    edges:[{from:'stop0',to:'stop1'},{from:'stop1',to:'stop2'}]}
  const result=paint('图的邻接矩阵怎么读',[
    {say:'用站点举例，从港口到博物馆，再到公园，都是单向。',do:diagram},
    {say:'看邻接矩阵的公园这一行，港口这一列。'},
  ])
  const a=result.steps[0]?.do
  if(a?.type!=='chalk')throw Error(JSON.stringify(result.issues))
  expect(a.parts.filter(v=>v.kind==='vertex').map(v=>v.label)).toEqual(stops)
  expect(a.parts.find(v=>v.kind==='walk')).toMatchObject({directed:true,view:'matrix'})
  expect(result.steps[1]?.do).toMatchObject({type:'revise',target:'local',focus:['stop2','stop0']})
  const back=whatIf(a,'从公园再加一条有向边到港口，原来的邻接矩阵哪一格会变？',true)
  if(!back.ok)throw Error(back.why)
  expect(back.state.scene.parts).toContainEqual(expect.objectContaining({kind:'edge',from:'stop2',to:'stop0'}))
  expect(back.state.scene.parts.find(p=>p.kind==='walk')?.start).toBe(a.parts.find(p=>p.kind==='walk')?.start)
  const extra=whatIf(a,'从公园再加一条有向边到客运站，原来的邻接矩阵哪一格会变？',true)
  if(!extra.ok)throw Error(extra.why)
  expect(extra.state.scene.parts).toContainEqual(expect.objectContaining({kind:'edge',from:'stop2',to:'客运站'}))
  expect(extra.state.scene.parts.filter(p=>p.kind==='vertex')).toHaveLength(4)
  const named=paint('图结构是什么',[{say:'举个例子，把港口、学校、码头当作三个点，港口和学校直接相连，学校和码头直接相连。'}])
  expect(named.gaps).toEqual([])
  const graph=named.steps[0]?.do
  if(graph?.type!=='chalk')throw Error('missing graph')
  expect(graph.parts.filter(v=>v.kind==='vertex').map(v=>v.id)).toEqual(['港口','学校','码头'])
  expect(graph.parts.filter(v=>v.kind==='edge')).toHaveLength(2)
  const abstract=paint('数据结构的图结构',[{say:'一个顶点只和有边直接相连的顶点相邻。'}])
  expect(abstract.steps[0]?.do).toMatchObject({type:'chalk',example:true})
  expect(paint('邻接表这个词怎么读？',[{say:'邻接表。'}]).steps[0]?.do).toBeUndefined()
  expect(paint('有向图',[{say:'这个问题我们后面再讨论。'}]).steps[0]?.do).toBeUndefined()
})

it('剖视图阅读、逻辑门和割线极限要在说到的当步上板',()=>{
  const hole=paint('长方体 47×28×14 mm，中心钻直径 8、深 9 mm 的盲孔，正剖视图怎么读？',[{say:'让截面穿过孔的中心。'}])
  expect(hole.steps[0]?.do).toMatchObject({type:'chalk',domain:'solid'})
  const logic=planQuestion({text:'数字逻辑 A=0011 B=0101 C=1100 Y=(A&B)^C',id:'n',context:'',zh:true})
  expect(logic.steps[0]?.do).toMatchObject({type:'chalk',domain:'signal'})
  const p=paint('y=x² 在 x=2 处，割线怎么变成切线？',[{say:'沿着曲线把第二个点往第一个点推。'},{say:'这时看切线的斜率。'}])
  const base=p.steps[0]?.do
  if(base?.type!=='chalk')throw Error(JSON.stringify(p))
  const snapshot=inspect(base)
  if(!snapshot.ok)throw Error('wrong function')
  expect(p.steps[1]?.do).toMatchObject({type:'revise',at:snapshot.study.end})
  const shift=whatIf({...base,at:snapshot.study.end},'把切点改成 x=1，斜率呢？',true)
  if(!shift.ok)throw Error(shift.why)
  expect(shift.state.study.prediction?.value).toBeCloseTo(2)
  expect(shift.state.scene.parts.find(p=>p.kind==='curve')?.fn).toBe('x^2')
})

it('老师现场摆点、逐条连边再讲矩阵，不预填边，也不把假设或问题画成事实',()=>{
  const p=paint('数据结构与有向图',[
    {say:'举个例子，把 R、S、T、U 看成 4 个顶点。'},
    {say:'R 指向 S，S 指向 T。'},
    {say:'如果 U 指向 R 呢？'},
    {say:'看邻接矩阵的 T 行和 R 列。'},
  ])
  expect(p.gaps).toEqual([])
  const first=p.steps[0]!.do
  if(first?.type!=='chalk')throw Error(JSON.stringify(p))
  expect(first.parts.filter(p=>p.kind==='vertex').map(p=>p.id)).toEqual(['R','S','T','U'])
  expect(first.parts.some(p=>p.kind==='edge')).toBe(false)
  const view=(i:number)=>elementsOf([lesson(1,p.steps.slice(0,i))]).get(first.id)
  for(const n of [2,3,4]){
    const step=view(n)
    if(step?.type!=='chalk')throw Error('A graph was lost')
    expect(step.parts.filter(p=>p.kind==='edge').map(p=>[p.from,p.to])).toEqual([['R','S'],['S','T']])
  }
  expect(p.steps[3]!.do).toMatchObject({type:'revise',focus:['T','R']})
})

it('原题分几笔画完时，后添的边也要对得上；举手时只带已上板图的操作',()=>{
  const hand={lecture:{topic:'图结构',locale:'zh',raised:true,hands:[{id:'q',question:'把它拿走呢？'}],cursor:{segmentId:'s1',step:0}},
    segments:[lesson(1,[{say:'看这条路。',do:base},{say:'看另一组条件。',do:{...base,domain:'math',id:'later'}}])]} as unknown as LectureView
  const manual=constructionGuide(hand,{title:'问题',topic:'问题',now:'刚才这一步'})
  expect(manual).toContain('domain:"graph"')
  expect(manual).not.toContain('kind:"curve"')
  const text='有向图 R→S，S→T，R→U。从 R 出发。'
  const diagram:Chalk={type:'chalk',id:'n',domain:'graph',parts:[...['R','S','T','U'].map(id=>({kind:'vertex',id})),
    {kind:'walk',id:'route',view:'graph',directed:true}]}
  const step=(to:string):Step=>({say:'现在接上这条有向边。',do:{type:'revise',target:'n',add:[{kind:'edge',id:'edge',from:'R',to}]}})
  const begin={say:'先摆好图的 4 个顶点。',do:diagram}
  expect(paint(text,[begin,step('S')]).gaps).toHaveLength(0)
  expect(paint(text,[begin,step('T')]).gaps).toHaveLength(1)
})

it('接法没变时核对当前数值。条件句、疑问、同阻重名、舍入都不能误拦',()=>{
  const diagram:Chalk={type:'chalk',domain:'circuit',id:'bus',parts:[
    {id:'U',kind:'source',a:'P',b:'0',value:6},{id:'R1',kind:'resistor',a:'P',b:'J',value:2},
    {id:'R2',kind:'resistor',a:'J',b:'0',value:3},{id:'R3',kind:'resistor',a:'J',b:'0',value:6,find:'current'},
  ]}
  const line=(say:string,scene=diagram)=>paint('电路原理',[{say,do:scene}])
  for(const phrase of ['R3 的电流是 0.5 A。','6 Ω 支路的电流是 500 mA。','如果断开 R2，R3 的电流是 0.75 A。','R3 的电流是 750 mA？','R3 两端电压为 3 V。'])
    expect(line(phrase).gaps,phrase).toEqual([])
  const doubled={...diagram,parts:diagram.parts.map(p=>p.id==='R2'?{...p,value:6}:p)}
  expect(line('6 Ω 支路的电流是 50 mA。',doubled).gaps).toEqual([])
  for(const phrase of ['6 Ω 支路的电流是 0.75 A。','流过 R3 的电流是 50 mA。','R3 两端电压是 6 V。']){
    const p=line(phrase)
    expect(p.gaps,phrase).toHaveLength(1)
    expect(p.issues[0]?.message).toContain('computed reading')
  }
  const p=paint('电路原理',[{say:'看接点。',do:diagram},{say:'R3 电流为 750 mA。',do:{type:'revise',target:'bus',drop:['R2']}}])
  expect(p.gaps).toEqual([])
  const leak=line('R3 电流为 500 mA。先猜一下。',{...diagram,guess:'多少安？'})
  expect(leak.issues[0]?.message).toContain('prediction')
})

it('有两个等号和减号也可能是在描述切线或信号，不能当成方程组',()=>{
  for(const [text,domain] of [
    ['求 x[n]=[1,2,-1] 与 h[n]=[1,1,2] 的离散卷积。','signal'],
    ['y=x² 在 x=2 处的切线。让 P.x 从 -3 到 3 变化。','math'],
    ['x+2y=4、3x-2y=12','algebra'],
  ] as const){
    const p=planQuestion({text,context:'',id:'live',zh:true})
    expect(p.steps[0]?.do,text).toMatchObject({type:'chalk',domain})
  }
})

it('只对唯一的切线核对当下的斜率，算式和指向另一时刻的问题照常保留',()=>{
  const diagram:Chalk={type:'chalk',domain:'math',id:'p',parts:[
    {id:'f',kind:'curve',fn:'x^2',xMin:-4,xMax:4},{id:'t',kind:'tangent',f:'f',x:-2.8},
  ]}
  const lesson=(say:string)=>paint('导数的几何意义',[{say:'取这个点。',do:diagram},{say}])
  expect(lesson('切线斜率是 -5.6。').gaps).toEqual([])
  expect(lesson('如果把切点换到 3，切线斜率是 6。').gaps).toEqual([])
  expect(lesson('切线斜率等于 5.6。').issues[0]?.message).toContain('computed reading')
})

it('把改后的条件交回导师只带可复算的字段，保留同名节点、改边次序和共用参数',()=>{
  const after=manual(base,{set:[{id:'n',weight:2.07}],drop:['m'],add:[{id:'return',kind:'edge',from:'学校',to:'火车站',weight:10}]})
  if(!after.ok)throw Error('missing copy')
  const edit=trialEdit(base,after.scene)
  if(!edit)throw Error('missing edit')
  expect(trialEdit(base,base)).toBeUndefined()
  expect(edit).toMatchObject({drop:['m'],add:[{id:'return'}],compare:true,vars:[{name:'t',value:2.07}]})
  const replay=revise(base,edit)
  expect(replay.ok&&replay.resolved.parts).toEqual(after.resolved.parts)
  expect(JSON.stringify(edit)).not.toContain('facts')
})

it('老师先说动机，再举自己选的例子。只取明确条件，连边、改起点和切线极限跟在当句',()=>{
  const map=paint('数据结构的图结构',[
    {say:'车站可以看成顶点，直达线路就是边。'},
    {say:'举个例子，把河东、南门、美术馆看成 3 个顶点。'},
    {say:'河东→南门，南门→美术馆。'},
    {say:'从南门做广度优先遍历。'},
    {say:'河东到美术馆需要换乘。'},
  ])
  expect(map.gaps).toEqual([])
  const home=map.steps[0]?.do
  if(home?.type!=='chalk')throw Error('Missing graph')
  expect(home.parts.filter(p=>p.kind==='vertex').map(p=>p.id)).toEqual(['河东','南门','美术馆'])
  expect(home.parts.some(p=>p.kind==='edge')).toBe(false)
  expect(map.steps[2]?.do).toMatchObject({type:'revise',add:[{from:'河东',to:'南门'},{from:'南门',to:'美术馆'}]})
  expect(map.steps[3]?.do).toMatchObject({type:'revise',at:0,set:[{algorithm:'bfs',start:'南门'}]})
  const graph=elementsOf([lesson(1,map.steps)]).get(home.id)
  expect(graph?.type==='chalk'&&graph.parts.filter(p=>p.kind==='edge')).toHaveLength(2)

  const slope=paint('切线是怎么回事',[
    {say:'曲线在这一点的变化有多快？'},{say:'比如 y=x² 在 x=3 时，沿横轴挪一点。'},
    {say:'再让两个点靠近。'},{say:'最后看切线的斜率。'},
  ])
  expect(slope.gaps).toEqual([])
  const curve=slope.steps[0]?.do
  expect(curve?.type==='chalk'&&curve.parts.find(p=>p.kind==='secant')?.x).toBe(3)
  expect(slope.steps[2]?.do).toMatchObject({type:'revise',at:8})
  expect(slope.steps[3]?.do).toMatchObject({type:'revise',at:16})
})

it('不把后面的练习、换题或结果当作开场条件，不在给定电阻上套老师另举的数',()=>{
  const parts=(topic:string,line:string)=>{
    const act=paint(topic,[{say:'电路中，电压和电流有什么关系？'},{say:line}]).steps[0]?.do
    return act?.type==='chalk'?act.parts:[]
  }
  const premise='例如，取 13 V 电源和 19 Ω 电阻。'
  const spontaneous=parts('欧姆定律',premise)
  expect(spontaneous.find(p=>p.kind==='resistor')?.value).toBe(19)
  for(const t of ['先猜 19 Ω 的电阻上是多少伏。','结果是 19 Ω。','下一步换成 19 Ω。'])
    expect(parts('欧姆定律',t).find(p=>p.kind==='resistor')?.value).not.toBe(19)
  expect(parts('电源 2 V，电阻 7 Ω，求电流。',premise).find(p=>p.kind==='resistor')?.value).toBe(7)
  const mismatch=paint('数据结构的图结构',[{say:'从顶点出发，沿着边走。'},{say:'从 Z 做广度优先遍历。'}])
  expect(mismatch.issues[0]?.message).toContain('start vertex')
})

it('矩阵里能绕到也不算直达，读数按当下时刻核对。猜过了可以解释答案',()=>{
  const graph='有向图 M→N，N→P，邻接矩阵'
  const seen=(say:string)=>paint(graph,[{say:'先看每一行代表的起点。'},{say}])
  expect(seen('M 行 P 列是 0。').gaps).toHaveLength(0)
  expect(seen('M 行 P 列是 1。').issues[0]?.message).toContain('adjacency matrix')
  expect(seen('M 行 P 列是 1 吗？').gaps).toHaveLength(0)
  const heat=(say:string)=>paint('9 V 电源，9 Ω 电阻，求 6 秒内产生的热量。',[{say:'先看这段电路。'},{say}])
  expect(heat('经过 3 秒，放出的热量是 27 焦耳。').gaps).toHaveLength(0)
  expect(heat('经过 3 秒，放出的热量是 54 J。').issues[0]?.message).toContain('computed reading')
  const item:Chalk={type:'chalk',id:'m',domain:'math',guess:'在这个点有多陡？',parts:[
    {id:'f',kind:'curve',fn:'x^2',xMin:-2,xMax:7},{id:'P',kind:'tangent',f:'f',x:2},
  ]}
  expect(paint('切线斜率',[{say:'先估一下。',do:item},{say:'切线斜率是 4。'}]).gaps).toHaveLength(0)
  expect(paint('切线斜率',[{say:'切线斜率是 4。',do:item}]).issues[0]?.message).toContain('prediction')
})

it('双视图也按题目的条件验收，不能只看最外层的学科名',()=>{
  const topic='质量 2 kg 的木块从静止开始，向右施加 3 N 的力，2 s 后的速度多大？'
  const pair=(fx:number):Chalk=>({type:'chalk',id:'pair',domain:'linked',parts:[
    {kind:'pane',id:'force',use:'motion'},{id:'A',kind:'body',m:2},
    {id:'H',kind:'force',on:'A',fx,fy:0},{id:'t',kind:'clock',duration:2},
    {kind:'pane',id:'plot',use:'math'},{kind:'point',id:'O',x:0,y:0,pane:'plot'},
    {kind:'point',id:'P',x:fx,y:0,pane:'plot'},{kind:'vector',id:'f',x:fx,y:0,pane:'plot'}
  ]})
  const ask=(fx:number)=>paint(topic,[{say:'看水平推力改变运动的过程。',do:pair(fx)}])
  expect(ask(3).issues).toEqual([])
  expect(ask(3).steps[0]?.do).toEqual(pair(3))
  expect(ask(8).issues.length).toBeGreaterThan(0)
  expect(constructionGuide(undefined,{title:'受力分析',now:topic+'想同步看两种表示。',topic})).toContain('domain:"linked"')
})

it('先按求解目标判断，挂在梁中点的负载不切换成几何中点题',()=>{
  for(const text of ['梁长 3 m，左端铰接，右端用拉索连到左端正上方 4 m，中点挂重 12 N，求拉索张力。',
    '长 5 m 的梁左端铰接，右端拉索连到左端正上方 12 m 的挂点，中点挂重 24 N，求张力。']){
    const first=planQuestion({text,context:'',id:'test',zh:true}).steps[0]?.do
    expect(first?.type==='chalk'&&first.domain,text).toBe('rig')
  }
})

it('圈住图甲却改了末尾图乙时，不能悄悄把改动套到另一图',()=>{
  const left={...base,id:'previous'}
  const right={...base,id:'recent'}
  const prior=[lesson(1,[{say:'甲',do:left},{say:'乙',do:right}])]
  const asked={at:'s1:0',spots:['n'],words:'公园这条边'}
  const view={lecture:{locale:'zh',topic:'有向图',raised:true,cursor:{segmentId:'s1',step:1},
    hands:[{id:'q1',asked,question:'把这条边删掉，会走到哪？'}]},segments:prior} as unknown as LectureView
  const run=(target:string)=>ensurePictures({view,kind:'answer',title:'删路',subject:[],points:[],replyTo:['q1'],prior},
    {kind:'answer',steps:[{say:'先删掉这条边。',do:{type:'revise',target,drop:['n']}}],onBoard:elementsOf(prior,true),checkTex:()=>null})
  const guide=constructionGuide(view,{title:'有向图'})
  expect(guide).toContain('"target":"previous"')
  expect(run('recent').issues[0]?.message).toContain('circled object previous')
  expect(run('previous').gaps).toHaveLength(0)
})

it('在课名前看空泛的备课提问时，回到这一节的第一项教学目标',()=>{
  const guide=constructionGuide(undefined,{title:'导论',ask:'最重要的区别是什么？',points:['有向图的入度和出度','定积分']})
  expect(guide).toContain('domain:"graph"')
  expect(guide).not.toContain('kind:"curve"')
})
