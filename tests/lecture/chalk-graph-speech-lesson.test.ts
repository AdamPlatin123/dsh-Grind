import { it,expect } from 'vitest'
import type { LectureView } from '../../src/model/lecture/types.js'
import type { Chalk,Inquiry } from '../../src/model/lecture/chalk/types.js'
import { network,lineName } from '../../src/model/lecture/chalk/graph-data.js'
import { frames } from '../../src/model/lecture/chalk/graph-run.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { declareVertices,statedEdges } from '../../src/model/lecture/visual/graph-board.js'

const q=(text:string):Inquiry=>({text,id:'spoken',context:'',zh:true})
const roads='一个例子，A 和 B 可以双向通行，B 和 C 也可以双向通行。'
const changed='如果 B 和 C 之间变成单行道，B→C 呢？'
const bus='例如从 S 坐车能到 P 和 Q，P 到 T，Q 也能到 T。'
const names=(s:Chalk)=>network(s).vertices.map(v=>v.name)
function links(s:Chalk){
  const g=network(s)
  return g.edges.map(e=>lineName(g,e))
}
function paint(topic:string,words:string[]){
  const view={lecture:{topic,locale:'zh'},segments:[]} as unknown as LectureView
  const plan=ensurePictures({view,kind:'lesson',title:'起点',subject:[topic],points:[],prior:[]},
    {kind:'lesson',steps:words.map(say=>({say})),onBoard:new Map(),checkTex:()=>null})
  expect(plan.issues).toEqual([])
  let scene:Chalk|undefined
  return plan.steps.map(step=>{
    const action=step.beside??step.do
    if(action?.type==='chalk')scene=action
    if(action?.type==='revise'){
      const result=revise(scene!,action,true)
      if(!result.ok)throw Error('无法在上一步的图上续画')
      scene=result.scene
    }
    return scene
  })
}

it('口述新增路网，改向只画题给条件，不算答案',()=>{
  const [start,next]=paint('无向图与有向图',[roads,changed])
  expect(names(start!)).toEqual(['A','B','C'])
  expect(links(start!)).toEqual(['A — B','B — C'])
  expect(next!.id).toBe(start!.id)
  expect(links(next!)).toEqual(['A — B','B → C'])
  expect(next!.at).toBe(0)
  expect(network(next!).algorithm).toBe('none')
})

it('先讲点和边，再说线路，后续按真实课堂用同一张图从起点遍历',()=>{
  const board=paint('数据结构的图结构',[
    '数据结构能帮助我们理解现实里的关系。','图的基本对象是顶点和边。',bus,'从 S 做广度优先遍历。',
  ])
  // The host may reserve the names on the introductory sentence. It
  // must never start with a different graph and replace it later.
  if(board[0])expect(names(board[0])).toEqual(['S','P','Q','T'])
  expect(names(board[1]!)).toEqual(['S','P','Q','T'])
  expect(links(board[2]!)).toEqual(['S → P','S → Q','P → T','Q → T'])
  expect(board[3]!.id).toBe(board[1]!.id)
  const g=network(board[3]!)
  expect(g.algorithm).toBe('bfs')
  expect(g.vertices[g.start]!.name).toBe('S')
  expect(frames(g,true).at(-1)!.order.map(i=>g.vertices[i]!.name)).toEqual(['S','P','Q','T'])
})

it('前瞻只摆位，逐句接边；改问方向时不能替学生做答',()=>{
  const statement='比如从 林地D2 乘车可以到 艺术楼 和 新馆3，艺术楼 到 山村，新馆3 也能到 山村。'
  const preview=declareVertices(q('图结构'),statement,true)!
  expect(names(preview)).toEqual(['林地D2','艺术楼','新馆3','山村'])
  expect(links(preview)).toEqual([])
  const result=revise(preview,statedEdges(preview,statement)!,true)
  if(!result.ok)throw Error('连边失败')
  expect(links(result.scene)).toEqual(['林地D2 → 艺术楼','林地D2 → 新馆3','艺术楼 → 山村','新馆3 → 山村'])
  const start=declareVertices(q('无向图与有向图'),roads)!
  for(const ask of ['如果 B 和 C 之间变成单行道，是 B→C 吗？','如果 B 和 C 之间变成单行道，B→C？','如果 B 和 C 之间变成单行道，B→A 呢？','如果能从 B 到 C 吗？','A 和 C 可以双向通行吗？'])
    expect(statedEdges(start,ask),ask).toBeUndefined()
  expect(statedEdges({...start,guess:'哪条路可以反向走？'},changed)).toBeUndefined()
  const reversed=statedEdges(start,'如果 B 和 C 之间改成单向通道，B←C呢？')
  expect(reversed?.set).toEqual([{id:network(start).edges[1]!.id,from:'C',to:'B',directed:true}])
})
