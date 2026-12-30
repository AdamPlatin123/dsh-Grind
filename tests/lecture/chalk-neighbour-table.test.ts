import { expect, it } from 'vitest'
import { network } from '../../src/model/lecture/chalk/graph-data.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Revise } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'
import { neighbourTable } from '../../src/model/lecture/visual/neighbour-table.js'

function apply(board:Chalk,patch:Revise){
  const result=revise(board,patch)
  if(!result.ok)throw Error(result.issues.join(', '))
  return result.scene
}
function lesson(directed=false){
  const board:Chalk={type:'chalk',id:'campus',domain:'graph',parts:[
    {kind:'vertex',id:'a',label:'校门'},{kind:'vertex',id:'b',label:'花园'},{kind:'vertex',id:'c',label:'书店'},
    {kind:'edge',id:'old',from:'a',to:'b'},{kind:'walk',id:'w',view:'matrix',directed,algorithm:'none'},
  ]}
  const edit:Revise={type:'revise',target:'campus',add:[{kind:'edge',id:'road',from:'a',to:'c'}]}
  const steps:Step[]=[
    {say:'校门到书店新开了一条路。',do:edit},
    {say:'这是修路前的邻接表。',do:{type:'table',id:'oldRows',rows:[
      ['起点','邻居'],['书店','∅'],['校门','花园'],['花园',directed?'无':'校门'],
    ]}},
    {say:'校门那行补上书店。',do:{type:'fill',target:'oldRows',row:2,col:2,values:['书店、花园']}},
    {say:'书店那行也要添上校门。',do:{type:'fill',target:'oldRows',row:1,col:2,values:['校门']}},
  ]
  return {board,steps,edited:apply(board,edit)}
}
it('保留首次增边，名单按原步逐行改，图不切回矩阵也不再叠一张新名单',()=>{
  const {board,steps,edited}=lesson()
  expect(neighbourTable(board,steps,0,true)).toBeUndefined()
  const raw=structuredClone(steps)
  let current=edited
  for(const index of [1,2,3]){
    const s=neighbourTable(current,steps,index,true)
    if(!s||typeof s==='string'||s.beside?.type!=='revise')throw Error('missing synchronised step')
    expect(s.say).toEqual(raw[index]!.say)
    if(index===1){
      expect(s.do).toMatchObject({...raw[index]!.do,label:expect.stringContaining('改前')})
    }else expect(s.do).toEqual(raw[index]!.do)
    expect(s.beside.add).toBeUndefined()
    expect(s.beside.drop).toBeUndefined()
    current=apply(current,s.beside)
    expect(network(current).view).toBe('graph')
    expect(network(current).edges).toEqual(network(edited).edges)
    expect(current.focus).toEqual([['road','a','c'][index-1]])
    expect(current.title).toContain(index===3?'名单已对齐':'正在更新')
    steps[index]=s
  }
  expect(raw[0]).toEqual(steps[0])
  expect(network(board).edges).toHaveLength(1)
  expect(network(edited).view).toBe('matrix')
})
it('有向图只更改起点名单，错误的反向补写和漏写原邻居会退回',()=>{
  const {steps,edited}=lesson(true)
  expect(neighbourTable(edited,steps,2,false)).toMatchObject({beside:{focus:['a'],title:expect.stringContaining('matches')}})
  expect(typeof neighbourTable(edited,steps,3,true)).toBe('string')
  steps[2]={say:'添上书店。',do:{type:'fill',target:'oldRows',row:2,col:2,values:['书店']}}
  expect(typeof neighbourTable(edited,steps,2,true)).toBe('string')
  if(steps[1]?.do?.type!=='table')throw Error()
  steps[1].do.rows[1]![1]='校门'
  expect(typeof neighbourTable(edited,steps,1,true)).toBe('string')
})
it('不接管一般交叉表、没有明确改前说明的表、未应用的修订和预测中的画面',()=>{
  const {board,steps,edited}=lesson()
  expect(neighbourTable(board,steps,1,true)).toBeUndefined()
  expect(neighbourTable({...edited,guess:'哪一条变了？'},steps,1,true)).toBeUndefined()
  expect(neighbourTable(edited,steps.slice(1),0,true)).toBeUndefined()
  steps[1]!.say='现在看邻接表。'
  expect(neighbourTable(edited,steps,1,true)).toBeUndefined()
  steps[1]={say:'原来的名单按组写在这张表里。',do:{type:'table',id:'counts',rows:[['组','总计'],['书店','4'],['校门','2'],['花园','5']]}}
  expect(neighbourTable(edited,steps,1,true)).toBeUndefined()
})
