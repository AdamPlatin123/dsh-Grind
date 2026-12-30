import { expect,it } from 'vitest'
import { mirrorCheck } from '../../src/host/lecture/mirror-check.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { rectOf,type ScenePart } from '../../src/model/lecture/scene.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Step } from '../../src/model/lecture/types.js'

const topic='我身高 1 米 80，眼睛离地 168 厘米，竖直平面镜要多高才能看到全身？'
function draft(flipped=false):Step[]{
  const x=flipped?76:24,m=flipped?44:56,z=2*m-x
  return [
    {say:'身高 1.8 米，眼高 1.68 米。',do:{type:'scene',id:'glass',label:'全身镜（1 格表示 1 米）',parts:[
      {id:'surface',is:'line',x:m,y:62,x2:m,y2:6,thick:true},
      {id:'floor',is:'line',x:4,y:62,x2:96,y2:62},
      {id:'incoming',is:'line',x,y:62,x2:x,y2:17},
      {id:'dot',is:'shape',x,y:20,r:1.4},
      {id:'height',is:'text',x,y:15,text:'头顶 1.80 m'},
      {id:'eye',is:'text',x,y:21,text:'眼睛 168 cm'},
    ]}},
    {say:'头顶发出的光在镜面反射，回到眼睛，像在镜子后方。',do:{type:'grow',target:'glass',add:[
      {id:'person',is:'line',x:z,y:17,x2:z,y2:62}]}},
    {say:'把眼睛与像的头顶连起来。',do:{type:'grow',target:'glass',add:[
      {id:'upper',is:'line',x:z,y:17,x2:x,y2:20}]}},
    {say:'再把眼睛与像的脚连起来。',do:{type:'grow',target:'glass',add:[
      {id:'lower',is:'line',x,y:20,x2:z,y2:62}]}},
    {say:'上面的交点在哪里？',do:{type:'ask',question:'上面的交点离地多高？',options:['1.74 m','1.8 m'],answer:'1.74 m'}},
  ]
}
const additions=(s:Step):ScenePart[]=>s.do?.type==='grow'?s.do.add!:s.do?.type==='scene'?s.do.parts:[]
it.each([false,true])('按实际镜面方向反射，虚线从镜面开始，镜面左右翻转 %s',flipped=>{
  const source=draft(flipped),original=structuredClone(source)
  const result=mirrorCheck(source,topic)!
  expect(result?.issue).toBeUndefined()
  expect(source).toEqual(original)
  const steps=result.steps,all=steps.flatMap(additions)
  const x=flipped?76:24,m=flipped?44:56,z=2*m-x
  expect(new Set(all.map(p=>p.id)).size).toBe(all.length)
  expect(additions(steps[0]!).filter(p=>p.tone==='mine')).toHaveLength(0)
  expect(additions(steps[1]!).filter(p=>p.tone==='mine')).toMatchObject([
    {x,y:17,x2:m,y2:18.5},{x:m,y:18.5,x2:x,y2:20},
  ])
  expect(additions(steps[2]!)).toMatchObject([{id:'upper',x:m,y:18.5,x2:z,y2:17,look:'ghost'}])
  expect(additions(steps[3]!)).toMatchObject([
    {x,y:62,x2:m,y2:41},{x:m,y:41,x2:x,y2:20},{id:'lower',x:m,y:41,x2:z,y2:62,look:'ghost'},
  ])
  for(const p of all.filter(a=>a.id==='height'||a.id==='eye')){
    const b=rectOf(p,{x:p.x!,y:p.y!},2.4)
    expect(b.x>=0&&b.x+b.w<=100&&b.y>=0&&(flipped?b.x>x:b.x+b.w<x)).toBe(true)
  }
  expect(JSON.stringify(steps.slice(0,-1))).not.toMatch(/1\.74|1 格|0\.84/)
  expect(steps.at(-1)).toEqual(original.at(-1))
  expect(steps.every(s=>StepSchema.safeParse(s).success)).toBe(true)
  expect(checkSteps({kind:'lesson',onBoard:new Map(),steps,checkTex:()=>null})).toEqual([])
  expect(mirrorCheck(steps,topic)).toBeUndefined()
})

it('不猜眼高，不改斜镜或未确认的光路，尺寸和对称性冲突指回原步骤',()=>{
  expect(mirrorCheck(draft(),topic.replace('168 厘米','不详'))).toBeUndefined()
  expect(mirrorCheck(draft(),topic+'镜子倾斜。')).toBeUndefined()
  expect(mirrorCheck(draft(),topic+'先猜一下。')).toBeUndefined()
  const partial=draft()
  additions(partial[3]!)[0]!.y=18
  expect(mirrorCheck(partial,topic)).toBeUndefined()
  const other=draft()
  additions(other[1]!)[0]!.x=additions(other[1]!)[0]!.x2=89
  expect(mirrorCheck(other,topic)?.issue?.step).toBe(2)
  const shifted=draft()
  additions(shifted[0]!)[3]!.y=19
  expect(mirrorCheck(shifted,topic)?.issue?.step).toBe(1)
  expect(mirrorCheck(draft(),topic.replace('168','160'))?.issue?.step).toBe(1)
})
