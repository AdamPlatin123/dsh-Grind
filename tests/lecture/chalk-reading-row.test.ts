import { expect, test } from 'vitest'
import type { Chalk, Inquiry } from '../../src/model/lecture/chalk/types.js'
import type { Step, TableAction } from '../../src/model/lecture/types.js'
import { observationTable } from '../../src/model/lecture/visual/observation-table.js'

const scene:Chalk = {type:'chalk', id:'comparison',domain:'catalyst',example:true,parts:[
  {id:'reversible',kind:'reaction',from:'M',to:'N'},
  {id:'route',kind:'catalyst',of:'reversible',side:'both'},
]}
const q:Inquiry = {zh:true,id:'',text:'为什么酶不影响最后的平衡比例？',context:'可逆反应',previous:scene}
const table:TableAction = {type:'table',id:'log',label:'同一起点',rows:[
  ['条件','时间','M 分子','N 分子'],['不加酶','0','80','0'],
  ['不加酶','2 天','30','50'],['不加酶','3 天','30','50'],
  ['加酶','…?','…?','…?'],['加酶','…?','…?','…?'],
]}
const steps:Step[] = [
  {say:'先看室温下没有酶的那组。',do:table},
  {say:'另一瓶只加了酶，两分钟后再数。',do:{type:'fill',target:'log',row:4,col:1,values:['加酶','2 分钟','30','50']}},
  {say:'再等十分钟，数字没变。',do:{type:'fill',target:'log',row:5,col:2,values:['12 分钟','30','50']}},
]
test('observations stay attached to each visible row, without using a future cell or moving the diagram',()=>{
  const before = structuredClone(steps)
  for (const [index,step] of steps.entries()) {
    const read = observationTable(q, steps.slice(0,index+1),index)
    if (!read || typeof read === 'string') throw Error('lost comparison row')
    expect(read.say).toContain('30 个 M、50 个 N')
    expect(read.say).toContain(['2 天、3 天','2 分钟','12 分钟'][index])
    if (index===0) {
      expect(read.say).toMatch(/假设.*室温.*举例.*平均.*波动/)
      expect(read.do).toMatchObject({...table, label:expect.stringContaining('取整')})
    } else expect(read.do).toEqual(step.do)
    if (index<2) expect(read.say).not.toContain('12 分钟')
    expect(observationTable(q,[...steps.slice(0,index),read],index)).toEqual(read)
  }
  expect(steps).toEqual(before)
})
test('timed experiments, unprovided values and deliberate edits still require the normal checks',()=>{
  for (const text of ['加酶后多久到平衡？','酶促反应一分钟能平衡吗？','有酶时，平衡前 8 分钟的分子数呢？']) {
    expect(observationTable({...q,text},steps,1)).toBeUndefined()
  }
  for (const previous of [{...scene,example:false},{...scene,at:0},{...scene,guess:'先猜比例'},
    {...scene,parts:[...scene.parts,{id:'mix',kind:'mixture',of:'reversible',time:2}]}]) {
    expect(observationTable({...q,previous},steps,1)).toBeUndefined()
  }
  expect(observationTable(q,[steps[0]!,{...steps[1],say:'把时钟调到五分钟。'}],1)).toBeUndefined()
})
test('mismatched targets, nonconserved counts and absent observation times are not explained away',()=>{
  for (const change of [{target:'other'},{values:['加酶','2 分钟','30','52']},{values:['加酶','?','30','50']}]) {
    const row = steps[1]!.do
    if (row?.type !== 'fill') throw Error()
    expect(observationTable(q,[steps[0]!,{say:'另拿一瓶。',do:{...row,...change}}],1)).toBeUndefined()
  }
})
