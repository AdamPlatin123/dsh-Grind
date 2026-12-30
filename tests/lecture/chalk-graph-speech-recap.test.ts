import { it,expect } from 'vitest'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { graphRecap } from '../../src/model/lecture/visual/graph-recap.js'
import { edited } from '../../src/model/lecture/chalk/graph-edit.js'

const open:Chalk={type:'chalk',domain:'graph',id:'walk',at:0,parts:[
  {id:'start',kind:'vertex',label:'山门A2'},{id:'tower',kind:'vertex',label:'木塔'},
  {id:'pond',kind:'vertex',label:'碧池'},{id:'end',kind:'vertex',label:'古寺'},
  {id:'up',kind:'edge',from:'start',to:'tower',weight:2},
  {id:'around',kind:'edge',from:'start',to:'pond',weight:6},
  {id:'short',kind:'edge',from:'tower',to:'pond',weight:1},
  {id:'down',kind:'edge',from:'tower',to:'end',weight:7},
  {id:'across',kind:'edge',from:'pond',to:'end',weight:5},
  {id:'paths',kind:'walk',directed:true,algorithm:'none',unit:'分钟'},
]}
const closed={...open,parts:open.parts.filter(p=>p.id!=='short')}
const spoken='最少要 9 分钟，就是山门A2先到木塔，再从木塔直接去古寺。碧池也没有被切断，从山门A2直接走 6 分钟那条路，再加 5 分钟是 11 分钟，比 9 分钟慢。'
const writing='**封路后最省：山门A2 → 木塔 → 古寺**\n2 + 7 = **9 分钟**（原来 8，多 1）\n碧池仍到得了：6 + 5 = 11 分钟'
const expected={type:'revise',target:'walk',focus:['up','down']}

it('改完路后，“再加”是复述路程的加法，只高亮实际剩下的边',()=>{
  const saved=JSON.stringify(closed)
  for(const s of [spoken,writing,spoken+' '+writing,
    '山门A2到木塔2分钟，再从木塔去古寺7分钟。',
    '山门A2 → 木塔 → 古寺，合计 9 分钟。',
    '山门A2→木塔→古寺，2 加 7 是 9 分钟。'])
    expect(graphRecap(closed,s),s).toEqual(expected)
  expect(JSON.stringify(closed)).toBe(saved)
  // Before closure the 8-minute route is shorter.
  expect(graphRecap(open,spoken)).toBeUndefined()
  expect(graphRecap(closed,'山门A2 → 碧池 → 古寺，共 11 分钟。')?.focus).toEqual(['around','across'])
})
it('数字、单位、端点、方向、所称最短路都需要对上，旧路不复活',()=>{
  for(const s of [
    '山门A2 → 木塔 → 碧池 → 古寺，2 + 1 + 5 = 8 分钟。',
    '古寺→木塔→山门A2，7 + 2 = 9 分钟。',
    '山门A20→木塔→古寺，2 + 7 = 9 分钟。',
    '山门A2→木塔→古寺，7 + 2 = 9 分钟。',
    '山门A2到木塔7分钟，再从木塔去古寺2分钟，合计9分钟。',
    '山门A2→木塔→古寺，2 + 7 = 10 分钟。',
    '山门A2→碧池→古寺，最快只要 11 分钟。',
    '山门A2→木塔→古寺，2 + 7 = 9 秒。',
    writing.replace('6 + 5','5 + 6'),
    writing.replace('6 + 5 = 11','2 + 7 = 9'),
    '山门A2→木塔→古寺，再加9分钟。',
    writing.replace('6 + 5 = 11','8 + 1 = 9'),
    spoken.replace('是 11 分钟','是 12 分钟'),
    spoken.replace('最少要 9','最少要 11')+' '+writing,
  ])expect(graphRecap(closed,s),s).toBeUndefined()
})
it('改图、猜题、平行边歧义不能由路线复述抢答',()=>{
  for(const instruction of ['新增山门A2到木塔2分钟。','把木塔到古寺改为7分钟。','再加一条山门A2到木塔的平行边。','把木塔到古寺断开。','反过来后还能走吗？','先猜。']){
    expect(graphRecap(closed,instruction+writing),instruction).toBeUndefined()
  }
  const q={zh:true,id:'demo',previous:closed,text:'新增山门A2到木塔2分钟。',context:''}
  expect(edited(q,closed)).toContain('平行边')
  const parallel={...closed,parts:[...closed.parts,{kind:'edge',id:'again',from:'tower',to:'end',weight:7}]}
  expect(graphRecap(parallel,spoken)).toBeUndefined()
  expect(graphRecap({...closed,guess:'哪条路能走？'},writing)).toBeUndefined()
})
it('变量改值后不再沿用旧题数字',()=>{
  const scene={...closed,parts:closed.parts.map(p=>p.id==='down'?{...p,weight:'$minutes'}:p),
    vars:[{name:'minutes',value:7,min:1,max:10,step:1,unit:'分钟'}]}
  expect(graphRecap(scene,writing)).toEqual(expected)
  scene.vars[0]!.value=8
  expect(graphRecap(scene,writing)).toBeUndefined()
})
