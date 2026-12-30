import { expect,it } from 'vitest'
import type { Beat } from '../../src/model/lecture/order.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { withholdResult } from '../../src/client/lecture/chalk/withheld.js'
import { firstDrawing } from '../../src/client/lecture/chalk/first.js'

const body:Chalk={type:'chalk',id:'x',domain:'solid',title:'沿半径 3 cm 的球切开',
  parts:[{id:'S',kind:'sphere',r:'$r',unit:'cm'},{id:'P',kind:'slice',axis:'x',pos:2}],
  vars:[{name:'r',value:3,min:1,max:10,step:.1}]}

it('旧标题只随原始题设留存。高亮不删标题，改值会撤下旧读数，可以明写新标题',()=>{
  expect(revise(body,{focus:['S']})).toMatchObject({ok:true,scene:{title:body.title}})
  expect(revise(body,{set:[{id:'S',r:5}]})).toMatchObject({ok:true,scene:{title:undefined,vars:[{value:5}]}})
  expect(revise(body,{set:[{id:'P',pos:1}]})).toMatchObject({ok:true,scene:{title:undefined}})
  expect(revise(body,{set:[{id:'S',r:5}],title:'半径 5 cm'})).toMatchObject({ok:true,scene:{title:'半径 5 cm'}})
  expect(body.vars?.[0]?.value).toBe(3)
})
it('本段普通提问也能先藏住切开后的结果，作答或主动跳过才揭晓',()=>{
  const first={say:'先看球和切面的位置。',do:body}
  function beat(question:string,reply?:string|null):Beat {
    return {index:0,key:'s:0',part:'s',step:first,segment:{id:'s',seq:0,sessionId:'a',v:1,title:'切球',kind:'lesson',createdAt:'2026-01-01',reply,
      steps:[first,{say:'先想一下。',do:{type:'ask',question}}]}}
  }
  const answer='这一刀的截面有多大？'
  expect(withholdResult(beat(answer),body,undefined)).toBe(true)
  for(const reply of [null,'我猜是 1'])expect(withholdResult(beat(answer,reply),body,undefined)).toBe(false)
  expect(withholdResult(beat('根据图上的截面面积如何求周长？'),body,undefined)).toBe(false)
  expect(withholdResult(beat('想换个讲法吗？'),body,undefined)).toBe(false)
})
it('本机草稿只取有把握的题设，读音、定义、明确不画、缺信息时不乱举例',()=>{
  for(const text of ['图结构的英文怎么发音','求圆柱截面，只要定义','图结构，不要画图','只知道圆柱有 3 cm 高，半径没给，轴截面面积多少？'])expect(firstDrawing(text,true),text).toEqual([])
  expect(firstDrawing('数据结构中无向图的邻接矩阵',true)[0]?.do).toMatchObject({type:'chalk',example:true,domain:'graph'})
})
