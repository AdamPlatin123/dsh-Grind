import { expect,it } from 'vitest'
import type { Chalk,Revise } from '../../src/model/lecture/chalk/types.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { stepActions,type Step,type Segment,type LectureView } from '../../src/model/lecture/types.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { graphDegree } from '../../src/model/lecture/visual/graph-degree.js'

const original:Chalk={type:'chalk',domain:'graph',id:'network',example:true,parts:[
  ...['K1','K10','V','W'].map((label,i)=>({kind:'vertex',id:'n'+i,label})),
  {kind:'edge',id:'lane',from:'n0',to:'n2'},
  {kind:'edge',id:'other',from:'n1',to:'n2'},
  {kind:'edge',id:'fork',from:'n0',to:'n3'},
  {kind:'edge',id:'loopback',from:'n2',to:'n1'},
  {kind:'walk',id:'stats',directed:true,property:'degree',algorithm:'none',view:'graph'},
]}
const drop:Revise={type:'revise',target:'network',drop:['lane']}
function apply(graph:Chalk,edit:Revise){
  const r=revise(graph,edit,true)
  if(!r.ok)throw Error(r.issues.join(' '))
  return r.scene
}
const current=apply(original,drop)
const history:Step[]=[
  {say:'K1 到 V 的路封掉了，V 还剩一条入边。',do:drop},
  {say:'按顶点重数。',do:{type:'table',id:'counts',rows:[['顶点','入度','出度'],['K1','0','1'],['K10','1','1'],['V','1','1'],['W','1','0'],['合计','?','?']]}},
  {say:'两列加起来各是 3。',do:{type:'fill',target:'counts',row:5,col:2,values:['3','3']}},
]
const say='原先 $K1 \\to V$ 在 K1 的出度和 V 的入度里各记过 1 次，它一封，两个总和就都少 1。现在只剩 3 条边，两个总和都是 3。'
const text='删掉一条边 $K1 \\rightarrow V$：\n- 出度总和：4 → 3（少在 K1 身上）\n- 入度总和：4 → 3（少在 V 身上）\n**一条边在两边各记 1 次 → 删它也两边各少 1**'
const final=(speech=say,writing=text):Step=>({say:speech,do:{type:'write',id:'note',text:writing}})
const cue={type:'revise',target:'network',focus:['n0','n2']}
function read(step:Step,prior=history,after=current,before=original){
  return graphDegree(after,[...prior,step],prior.length,true,before)
}

it('答疑删边后跨表格和填数，仍沿用同一张图，只高亮受影响的两个顶点',()=>{
  const prior:Segment[]=[{v:1,seq:1,id:'s1',sessionId:'test',kind:'lesson',title:'入度与出度',createdAt:'2026-12-30T00:00:00Z',
    steps:[{say:'箭头指到谁，就给谁记一次入度。',do:original}]}]
  const topic='有向图中的入度和出度',question='封掉 K1 到 V 的路，为什么两个总和一起减少？'
  const view={lecture:{locale:'zh',topic,raised:true,hands:[{id:'q',question}]},segments:prior} as unknown as LectureView
  const plan=ensurePictures({view,kind:'answer',title:'重数两列',subject:[topic],points:[],replyTo:['q'],prior},
    {kind:'answer',steps:[...history,final()],onBoard:elementsOf(prior,true),checkTex:()=>null})
  expect(plan.issues).toEqual([])
  expect(plan.steps.at(-1)).toEqual({...final(),beside:cue})
  const changes=plan.steps.flatMap(stepActions).filter(a=>a.type==='revise')
  expect(changes.filter(r=>r.drop||r.add||r.set)).toEqual([drop])
  expect(changes.reduce(apply,original).parts).toEqual(current.parts)
})

it('支持反写等价箭头和口述的已完成删除，分清度数变化与边的箭头',()=>{
  const spoken='刚刚删掉 V ← K1 后，K1 的出度从 2 变成 1，V 的入度从 2 变成 1。'
  const recap=final(spoken,'入度之和 = 出度之和 = 3')
  expect(read(recap)).toEqual({...recap,beside:cue})
  const chinese=final('K1 指向 V 的边封掉以后，出度总和与入度总和都少了 1。','边数：4 → 3')
  expect(read(chinese)).toEqual({...chinese,beside:cue})
  const delta=final('K1→V 这条边删掉后，K1 的出度少 1，V 的入度也少 1。','两个总和各少一。')
  expect(read(delta)).toEqual({...delta,beside:cue})
})

it('顶点恰好用边数命名时，合计栏的数字变化不代表另一条边',()=>{
  const numbered={...original,parts:original.parts.map((p,i)=>i<4?{...p,label:String(4-i)}:p)}
  const recap=final('4→2 的边封掉后，4 的出度 2→1，2 的入度 2→1。','删掉一条边 4→2：入度之和 4→3，出度之和 4→3。')
  expect(read(recap,history.slice(0,1),apply(numbered,drop),numbered)).toEqual({...recap,beside:cue})
})

it('删除必须已经发生在这张图上，不能从缺失的边、未来操作或相似的图倒推',()=>{
  expect(read(final(),[])).toBeUndefined()
  expect(read(final(),history,original)).toBeUndefined()
  expect(read(final(),history,current,{...original,id:'elsewhere'})).toBeUndefined()
  expect(read(final(),history,{...current,guess:'还剩几条边？'})).toBeUndefined()
  expect(read(final(),history,current,{...original,guess:'先猜一猜'})).toBeUndefined()
  expect(read(final(),[{say:'封掉另一条路',do:{...drop,drop:['other']}}])).toBeUndefined()
  expect(graphDegree(current,[final(),...history],0,true,original)).toBeUndefined()
  const again:Revise={type:'revise',target:'network',add:[original.parts.find(p=>p.id==='lane')!]}
  expect(read(final(),[...history,{say:'恢复这条路',do:again}],apply(current,again))).toBeUndefined()
})

it('同端点的平行边和换向操作都不能解释成这条通路已经消失',()=>{
  const parallel=apply(original,{type:'revise',target:'network',add:[{kind:'edge',id:'second',from:'n0',to:'n2'}]})
  expect(read(final(),history,apply(parallel,drop),parallel)).toBeUndefined()
  const reverse:Revise={...drop,add:[{kind:'edge',id:'back',from:'n2',to:'n0'}]}
  expect(read(final(),[{say:'调转方向',do:reverse}],apply(original,reverse))).toBeUndefined()
  const swapped:Revise={type:'revise',target:'network',set:[{id:'fork',from:'n3',to:'n0'}]}
  expect(read(final(),history,apply(current,swapped))).toBeUndefined()
})

it('汇总不吞掉新指令、提问和预测，讲稿和板书中的冲突都要拦下',()=>{
  for(const change of ['再封掉 K1→V。','接着删掉 K10→V。','如果再移除它呢？','现在把它反向。','先猜猜。','加回这条边。','删掉 K1→V。','加 K1→V。','准备删掉 K1→V 后重算。']){
    for(const step of [final(say+change),final(say,text+'\n'+change)])expect(read(step),change).toBeUndefined()
  }
  for(const step of [
    final(say.replace('K1 \\to V','V \\to K1')),final(say.replace('K1 的出度','K1 的入度')),
    final(say.replace('只剩 3','只剩 2')),final(say.replace('都是 3','都是 4')),final(say.replace('少 1','少 2')),
    final(say,text.replace('K1 \\rightarrow V','K10 \\rightarrow V')),final(say,text.replace('少在 V','少在 K1')),
    final(say,text.replace('4 → 3','5 → 3')),final(say,text.replace('4 → 3','4 → 2')),
    final(say,text.replace('各记 1','各记 2')),
  ])expect(typeof read(step),step.say).toBe('string')
})
