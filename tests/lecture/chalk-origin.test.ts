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

const scenes:[string,string,string[],(number|undefined)[]][]=[
  ['motion', '质量 1 kg 的物体从静止开始，先向右施加 3 N 的力 2 秒，然后向左施加 4 N 的力 3 秒。速度如何变化？',
    ['先看物体刚开始受到的推力。','2 s 时，合力已经换了方向，速度还向右。','在 3.5 s 时，物体的速度变为 0。','到 5 s 时，速度已经指向左边。'], [0,48,84,120]],
  ['chance', '甲、乙、丙三条产线产量占比 50%、30%、20%，次品率分别 2%、3%、6%，随机抽到次品来自丙的概率？',
    ['先从这三条产线看，每一条产线都会有次品。','看同时满足丙生产和次品的部分。','现在只留次品，分母变成了所有次品。','用前面的交集除以这个新分母。'], [0,1,2,3]],
  ['signal', '求 x[n]=[1,2,-1] 与 h[n]=[1,1,2] 的离散卷积。',
    ['先把第二列翻转。','在 n=0，找到现在重叠的项。','再平移一格，重新乘加。','在 n=3，看这次重叠了哪几项。'], [1,0,1,3]],
  ['wave', 'y1=2sin(6πt−πx)，y2=2sin(6πt+πx)，横波，x 以 m 计，y 以 cm 计，t 以 s 计。x=0.5m 处会动吗？',
    ['两列波的波峰往相反方向走。','再过四分之一个周期，看看这个位置的位移。'], [0,48]],
  ['wave', '两支音叉一个是 440 Hz，另一个是 442 Hz，为什么出现拍频？',
    ['有两个频率不同的振动，在这个测点叠加。','在强弱最明显的位置分别看两列波。'], [0,undefined]],
  ['flow', '3 个 1000 B 的分组，经 8、4、16 Mb/s 三条链路，传播时延依次 2、3、1 ms，存储转发。',
    ['先从第一包的首比特开始。','在 1 ms 时，最末一位才发完。','在 9.5 ms 时，首包到达了终点。'], [0,2,21]],
  ['linkage', '偏置曲柄滑块，曲柄长 10 mm，连杆长 32 mm，偏距为 6 mm。',
    ['看输入曲柄和滑块的方向。','曲柄转过 90°，滑块沿着导轨移动。'], [0,30]],
  ['exchange', '每期甲站有 25% 的车去乙站，乙站有 10% 回到甲站。开始甲站 80 辆，乙站 20 辆。3 期后乙站有多少？',
    ['先看两站各有多少车。','第 1 期从甲站出发的车，要按甲站原来的数算。','第 1 期末，把流入的车也算上。','第 3 期末，两站的总数保持不变。'], [0,1,2,6]],
  ['quantum', '自旋 1/2 初态 +z，先测 x 再测 x，重复 100 次，种子 45',
    ['先看两次测量各自沿什么轴。','现在只做一次，记录一个结果。','重复 100 次，观察频数。'], [2,3,66]],
  ['matter', 'ATP 反应偶联',
    ['先看这两个反应，各自怎样改变自由能。','第一步的自由能变化大于 0。','第二步把 ATP 水解。','抵消两边相同的物质，得到总反应。'], [0,1,2,3]],
  ['rig', '梁长 3 m，左端铰接，右端用拉索连到左端正上方 4 m，中点挂重 12 N，求拉索张力。',
    ['力的作用线沿着绳。','绕 A 点取矩，看各支力的旋转方向。','代回平衡条件，解出绳子的张力。'], [1,2,3]],
]

it.each(scenes)('%s 同一题，讲解提到的事件、数量和时刻对应到原对象', (name,topic,lines,frames)=>{
  const r=prepare(topic,lines.map(say=>({say})))
  expect(r.issues).toEqual([])
  const acts=r.steps.map(step=>step.beside??step.do)
  expect(acts[0]).toMatchObject({type:'chalk',domain:name})
  expect(acts.map(a=>a?.type==='chalk'||a?.type==='revise'?a.at:undefined)).toEqual(frames)
  if(name==='motion')expect(acts.slice(1).some(a=>a?.type==='revise'&&(a.set||a.add))).toBe(false)
})

it('中文关系描述不是新顶点。师生没有提供名字时，现场例子给出真实可达的两段路',()=>{
  const p=prepare('数据结构里，图怎么理解？',[
    {say:'顶点表示对象，边表示它们之间的关系。'},
    {say:'没有直达车，还可以在中间换乘。'},
    {say:'看邻接矩阵里这一行。'},
  ])
  const a=p.steps[0]!.do
  expect(a).toMatchObject({type:'chalk',domain:'graph',example:true})
  if(a?.type==='chalk')expect(a.parts.map(v=>v.label??v.id).join(' ')).not.toMatch(/表示|关系/)
  expect(p.steps[1]!.do).toMatchObject({type:'revise',add:expect.any(Array) as unknown[]})
  expect(p.steps[2]!.do).toMatchObject({type:'revise',set:[{id:'walk',view:'matrix'}]})
})

it('讲题时先保留实体，讲到切面才剖开，问到空孔再指孔',()=>{
  const p=prepare('一根圆管外径 30 mm，内径 16 mm，长 60 mm，沿平行轴线且离轴线 5 mm 的平面切开。截面积呢？',[
    {say:'管壁由外圆柱和一个贯通的圆孔确定。'},
    {say:'这时沿着切面下刀。'},
    {say:'孔里没有材料，要扣掉。'},
  ])
  expect(p.issues).toEqual([])
  const a=p.steps[0]!.do
  expect(a).toMatchObject({type:'chalk',domain:'solid'})
  if(a?.type==='chalk')expect(a.parts.some(t=>t.kind==='slice')).toBe(false)
  expect(p.steps[1]!.do).toMatchObject({type:'revise',add:[{kind:'slice',pos:5}]})
  expect(p.steps[2]!.do).toMatchObject({type:'revise',focus:['H']})
})

it('最高点速度为零，能否下滑取决于真实的静摩擦条件',()=>{
  for(const mu of [.4,.9]){
    const p=prepare('木块沿斜面向上滑，tan θ=0.6，静摩擦因数 '+mu+'，动摩擦因数 0.3，g 取 10 m/s²。',[
      {say:'先看木块上滑时的受力。'},{say:'到最高点时，这一刻速度刚好为零。'},
      {say:'如果滑下来，摩擦力沿坡向上。'},
    ])
    expect(p.steps[1]!.do).toMatchObject({type:'revise',at:120})
    if(mu===.4)expect(p.steps[2]!.do).toMatchObject({type:'revise',at:180})
    else expect(p.steps[2]!.do).toBeUndefined()
  }
})

it('把导师接好的直流电路留给学生改，保留专用接线跟踪和重接动作',()=>{
  const topic='电源 9 V，R1 为 2 Ω、R2 为 7 Ω，两电阻串联后的电流是多少？'
  const circuit={parts:[{id:'E',kind:'source' as const,a:'A1',b:'A3',value:9},
      {id:'R1',kind:'resistor' as const,a:'B1',b:'B2',value:2},
      {id:'R2',kind:'resistor' as const,a:'B2',b:'B3',value:7}],
    wires:['A1-B1','A3-B3'],nodes:[{at:'B2',name:'M'}]}
  const first:Step={say:'沿着这个串联电路，两个电阻之间是节点 M。',do:{type:'schematic',id:'lamp',circuit}}
  const next=prepare(topic,[first])
  expect(next.issues).toEqual([])
  expect(next.steps[0]?.do).toMatchObject({type:'chalk',domain:'circuit',id:'lamp',
    parts:expect.arrayContaining([expect.objectContaining({id:'R2',a:'M',value:7})])})
  expect(first.do?.type).toBe('schematic')
  const more=prepare(topic,[first,{say:'看看中间的节点。',do:{type:'rewire',target:'lamp',trace:'M'}}])
  expect(more.steps[0]!.do).toEqual(first.do)
  const accent=prepare(topic,[{...first,accent:{type:'rewire',target:'lamp',trace:'M'}}])
  expect(accent.steps[0]!.do).toEqual(first.do)
  expect(prepare(topic.replace('9 V','13 V'),[first]).issues.length).toBeGreaterThan(0)
})

it('两条边界都在横轴上方也可能相减为负。单条曲线、差函数和提问沿用原话',()=>{
  const topic='y=x^2+1 和 y=5 围起来的面积。'
  const scene:Chalk={type:'chalk',id:'regions',domain:'math',parts:[
    {id:'c',kind:'curve',fn:'x^2+1',xMin:-3,xMax:3},
    {id:'k',kind:'curve',fn:'5',xMin:-3,xMax:3},
    {id:'meet',kind:'cross',f:'c',g:'k'}]}
  const say='先看这两条曲线。横轴上方的面积算正，下方的算负。'
  const fixed=prepare(topic,[{say,do:scene}])
  expect(fixed.issues).toEqual([])
  expect(fixed.steps[0]?.say).toContain('差')
  expect(fixed.steps[0]?.say).not.toContain('上方的面积算正')
  expect(fixed.steps[0]?.do).toEqual(scene)
  expect(fixed.updates.join(' ')).toContain('signed height')
  for(const text of ['如果画的是差函数。'+say,'有人说。'+say,say+'对吗？','两个函数的差在上方为正。']){
    expect(prepare(topic,[{say:text,do:scene}]).steps[0]?.say).toBe(text)
  }
  const one:Chalk={...scene,parts:scene.parts.map(p=>p.id==='k'?{...p,fn:'0'}:p)}
  expect(prepare('y=x^2+1 和 y=0 是否有交点？',[{say,do:one}]).steps[0]?.say).toBe(say)
})

it('转过来看逆反应时沿用这对端点，不能因为说到自由能就换成另外一组反应',()=>{
  const topic='酶催化会改变平衡常数吗？'
  const sample=prepare(topic,[
    {say:'反应物和产物能互相转化，酶降低了中间的能垒。'},
    {say:'再从产物那边回头看，逆反应也要越过同一个峰。'},
    {say:'起点和终点的自由能差没有改变。'}
  ])
  expect(sample.issues).toEqual([])
  const start=sample.steps[0]!.do
  expect(start).toMatchObject({type:'chalk',domain:'catalyst'})
  for(const [i,side] of ['reverse','both'].entries()){
    expect(sample.steps[i+1]!.do).toMatchObject({type:'revise',target:start&&'id'in start?start.id:'',set:[{side}]})
  }
  const q=planQuestion({text:'催化前后，反应物自由能为 1，产物自由能为 4，未催化峰顶为 47，催化后峰顶为 20 kJ/mol。',context:'',zh:true,id:'energy'})
  expect(q.steps[0]?.do).toMatchObject({type:'chalk',domain:'catalyst'})
})
