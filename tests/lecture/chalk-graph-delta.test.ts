import { it,expect } from 'vitest'
import { revise } from '../../src/model/lecture/chalk/state.js'
import type { Step } from '../../src/model/lecture/types.js'
import type { Chalk,Revise } from '../../src/model/lecture/chalk/types.js'
import { graphDelta } from '../../src/model/lecture/visual/graph-delta.js'
import { mentionsRow,rowReference } from '../../src/model/lecture/visual/row-reference.js'

function picture(labels:string[],directed=false):Chalk{
  return {type:'chalk',domain:'graph',id:'town',parts:[
    ...labels.map((label,i)=>({kind:'vertex',id:'p'+i,label})),
    {kind:'edge',id:'left',from:'p0',to:'p1'},
    {kind:'edge',id:'right',from:'p0',to:'p2'},
    {kind:'edge',id:'exit',from:'p2',to:'p3'},
    {kind:'walk',id:'show',algorithm:'none',view:'both',directed},
  ]}
}
function cut(before:Chalk,id='exit'){
  const patch:Revise={type:'revise',target:before.id,drop:[id]}
  const change=revise(before,patch)
  if(!change.ok)throw Error('invalid test drawing')
  const history:Step[]=[{say:'先读这张图。',do:before},{say:'这条边已经删掉。',do:patch}]
  return {after:change.scene,history}
}

it('序号按顶点顺序，矩阵里的 0 和 1 不参与选点',()=>{
  const board=picture(['4','0','1','9'])
  expect(rowReference(board,'矩阵第一行读作 $[0,1,1,0]$。')?.focus).toEqual(['p0'])
  expect(rowReference(board,'第 3 行在矩阵里是 [1,0,0,1]，邻接表的链是 4→9。')?.focus).toEqual(['p2'])
  expect(rowReference(board,'邻接矩阵第3行是 [0,1,1,0]。')).toBeUndefined()
  expect(rowReference(board,'邻接表第3行，挂着 4→0。')).toBeUndefined()
  expect(mentionsRow('第 $i$ 行是矩阵里的一行。')).toBe(false)
  expect(rowReference(board,'矩阵第9行。')).toBeUndefined()
  expect(rowReference(board,'矩阵第一行是 1 号点连到 0。')).toBeUndefined()
  expect(rowReference(board,'猜猜邻接表的第 2 行是什么？')).toBeUndefined()
  expect(rowReference({...board,guess:'先猜邻居。'},'第 2 行在邻接表里。')).toBeUndefined()
})
it('有向图读出边，字母名和序号可以不同',()=>{
  const board=picture(['Q','R','S','U'],true)
  expect(rowReference(board,'矩阵第三行是 [0,0,0,1]，邻接表这一行只存出边。')?.focus).toEqual(['p2'])
  expect(rowReference(board,'Matrix row 3 is [0,0,0,1].')?.focus).toEqual(['p2'])
  expect(rowReference(board,'矩阵第三行是 [1,0,0,1]。')).toBeUndefined()
})

it('只回指已经删掉的那条边，可跨一条说明保留 mark 的原始目标',()=>{
  const {after,history}=cut(picture(['Q','R','S','U']))
  const line='表那边也少了两处，S 的链上少了一个结点 U，U 的链变空。删掉边 S—U 之后，矩阵 (S,U) 1 → 0、(U,S) 1 → 0，共两个格子。'
  const focus=graphDelta(after,line,history)
  expect(focus).toEqual({type:'revise',target:'town',focus:['p2','p3']})
  const next=revise(after,focus!)
  if(!next.ok)throw Error('invalid highlight')
  expect(next.scene.parts).toEqual(after.parts)
  const steps:Step[]=[...history,{say:line,do:{type:'write',text:'共两个格子',id:'reason'},beside:focus}]
  const mark:Step={say:'为什么动两格而不是一格？这是无向图，边 S—U 记了两个方向。所以删一次，两边都得改。',do:{type:'mark',target:'reason',snippet:'共两个格子',style:'highlight'}}
  const updated={...mark,beside:graphDelta(next.scene,mark.say,steps)}
  expect(updated.beside).toEqual(focus)
  expect(updated.do).toEqual(mark.do)
})
it('一条有向边只改一个格子，方向、位置和读数都需对应',()=>{
  const {after,history}=cut(picture(['Q','R','S','U'],true))
  const probe=(s:string)=>graphDelta(after,s,history)
  expect(probe('删掉边 S→U 之后，矩阵 (S,U) 1→0，共一个格子。')?.focus).toEqual(['p2','p3'])
  for(const bad of [
    '删掉边 U→S 之后，矩阵 (U,S) 1→0。','删掉边 S→U 之后，矩阵 (S,U) 0→1。',
    '删掉边 S→U 之后，矩阵里要动两格。','删掉边 S→U 之后，邻接表里 U 的链变空了。',
    '删掉边 S→U 之后，矩阵 (S,U) 1→0，(U,S) 1→0。',
  ])expect(probe(bad),bad).toBeUndefined()
})
it('同样的缺边图，没有已执行的动作就不能当作讲解；不抢真正的新编辑',()=>{
  const original=picture(['甲','乙','丙','丁'])
  const {after,history}=cut(original)
  const recap='删掉边 丙—丁 之后，矩阵 (丙,丁) 1→0、(丁,丙) 1→0。'
  expect(graphDelta(after,recap,history)?.focus).toEqual(['p2','p3'])
  expect(graphDelta(original,recap,history)).toBeUndefined()
  expect(graphDelta(after,recap,[{say:'原始图',do:after}])).toBeUndefined()
  expect(graphDelta(after,recap,history.slice(0,1))).toBeUndefined()
  expect(graphDelta(after,recap,cut(original,'right').history)).toBeUndefined()
  expect(graphDelta({...after,guess:'还有哪条边？'},recap,history)).toBeUndefined()
  for(const s of [recap+'再删掉甲和乙之间的边。','删掉边 丙—丁 之后，矩阵动几格？','删掉边 丙—丁，矩阵会变吗？','如果删掉边 丙—丁 之后，矩阵会怎样？',
    '删掉边 甲—乙 之后，矩阵两处变了。','删掉边 丙—丁 之后，表里丙的链变空了。',
  ])expect(graphDelta(after,s,history),s).toBeUndefined()
})
