import { expect,it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { SegmentSchema } from '../../src/model/lecture/schema.js'
import { placesOf,rectOf,type SceneAction } from '../../src/model/lecture/scene.js'
import type { AskAction,PlaneAction,Step } from '../../src/model/lecture/types.js'
import { circularViews } from '../../src/model/lecture/visual/circular-frame.js'

const topic='光滑水平桌面上，用一根 120 厘米长的细绳拴着 350 克的小球，让它以每秒 3 米匀速绕圈，细绳的拉力多大？'
const plane:PlaneAction={type:'plane',id:'board',vectors:[
  {name:'a',x:1.2,y:0,label:'r = 1.2 m'},{name:'b',from:'a',x:0,y:3,label:'v = 3 m/s'},
]}
const ask:AskAction={type:'ask',question:'球到了最上方时，绳的拉力朝哪儿？',options:['背离圆心，竖直朝上','指向圆心，竖直向下'],
  answer:'指向圆心，竖直向下',replies:['竖直朝上会离开圆心。','竖直向下才指向圆心。','拉力竖直向下。']}
const steps:Step[]=[
  {say:'球在桌面上匀速绕圈。',do:{type:'write',id:'given',text:'质量 0.35 kg，半径 1.2 m，速率 3 m/s'}},
  {say:'在圆周最右端，速度方向沿着圆的切线，竖直向上，大小为 3 米每秒。',do:plane},
  {say:'球从最右边来到最上边，半径仍是 1.2 米。',do:{type:'vector',target:'board',name:'c',x:0,y:1.2,label:'r = 1.2 m'}},
  {say:'这时速度水平向左，大小不变。',do:{type:'vector',target:'board',name:'d',x:-3,y:0,from:'c',label:'v = 3 m/s'}},
  {say:'绳子对球的拉力朝哪儿？',do:ask},
]
function make(source=topic,draft=steps){
  let n=0
  return circularViews(source,draft,()=>'view'+(++n))
}
const part=(scene:SceneAction,id:string)=>scene.parts.find(p=>p.id===id)!

it('只画到当前时刻，半径与速度分别标单位，术语在解释之后出现',()=>{
  const original=structuredClone(steps)
  const views=make()!
  expect(steps).toEqual(original)
  const stored=steps.map((s,i)=>views.get(i)??s)
  expect(stored.slice(0,-1).map(s=>s.do)).toEqual(steps.slice(0,-1).map(s=>s.do))
  const scenes=stored.flatMap(s=>s.beside?.type==='scene'?[s.beside]:[])
  expect(scenes.map(s=>s.parts.filter(p=>p.arrow).length)).toEqual([0,1,1,2])
  expect(scenes.map(s=>s.id)).toEqual(['view1','view2','view3','view4'])
  expect(JSON.stringify(scenes)).not.toMatch(/拉力|向心|加速度|断绳|切线/)
  expect(stored[1]!.say).toMatch(/俯视桌面.*速度和半径垂直.*纸面上方.*切线/)
  expect(JSON.stringify(stored)).not.toContain('竖直')
  const last=scenes.at(-1)!,c=part(last,'centre'),circle=part(last,'orbit')
  expect(circle).toMatchObject({x:c.x,y:c.y,is:'shape'})
  expect(['radius','speed','mass'].map(id=>part(last,id).note)).toEqual(['1.2 m','3 m/s','0.35 kg'])
  for(const i of [0,1]){
    const r=part(last,'radius'+i),v=part(last,'velocity'+i)
    expect(r).toMatchObject({x:c.x,y:c.y,x2:v.x,y2:v.y})
    expect(Math.hypot(v.x!-c.x!,v.y!-c.y!)).toBeCloseTo(circle.r!)
    expect((v.x!-c.x!)*(v.x2!-v.x!)+(v.y!-c.y!)*(v.y2!-v.y!)).toBeCloseTo(0,12)
    if(i===0)expect(v.y2!).toBeLessThan(v.y!)
    else expect(v.x2!).toBeLessThan(v.x!)
  }
  const placed=placesOf(last.parts)
  for(const tag of last.parts.filter(p=>p.is==='text')){
    const b=rectOf(tag,placed.get(tag.id)!,3)
    expect(Math.min(b.x,b.y,100-b.x-b.w,70-b.y-b.h)).toBeGreaterThan(0)
  }
  const q=stored.at(-1)!.do as AskAction
  expect(q.options).toEqual(['背离圆心，朝纸面上方','指向圆心，朝纸面下方'])
  expect(q.answer).toBe(q.options![1])
  expect(q.replies?.every((s,i)=>s.includes(i?'纸面下方':'纸面上方'))).toBe(true)
  expect(checkSteps({steps:stored,kind:'lesson',onBoard:new Map(),checkTex:()=>null})).toEqual([])
  expect(SegmentSchema.safeParse({v:1,id:'s',sessionId:'test',seq:1,kind:'lesson',title:'桌面上的小球',steps:stored,createdAt:'2026-12-30T00:00:00Z'}).success).toBe(true)
})

it('从左端顺时针时用原有箭头，不把纸面的方向套到重力题上',()=>{
  const draft:Step[]=[{say:'速度指向上方。',do:{...plane,vectors:[{...plane.vectors[0]!,x:-1.2},plane.vectors[1]!]}},
    {say:'重力朝哪儿？',do:{...ask,question:'重力朝哪儿？'}}]
  const v=make(topic.replace('绕圈','顺时针绕圈'),draft)!
  expect(v.get(0)?.say).toMatch(/最左端.*纸面上方/)
  expect(v.has(1)).toBe(false)
  expect(make(topic.replace('绕圈','逆时针绕圈'),draft)).toBeUndefined()
})

it('缺题设、方向冲突、预测时不自动补圆或解释切线',()=>{
  for(const source of [topic.replace('水平桌面','竖直面'),topic.replace('350 克',''),topic+'不要画图',topic+'先猜一猜。',
    topic.replace('匀速','非匀速'),topic.replace('120','140'),topic+'半径是 2 米。',topic+'从最左边出发。',topic+'速度一开始朝下。',topic.replace('匀速','顺时针匀速')])
    expect(make(source),source).toBeUndefined()
  for(const patch of [{x:3,y:0},{from:'other'},{y:-3},{label:'3 m'},{label:'4 m/s'},{label:'半径 3 m/s'}]){
    const vectors=[plane.vectors[0]!,{...plane.vectors[1]!,...patch}]
    expect(make(topic,[steps[0]!,{...steps[1]!,do:{...plane,vectors}}])).toBeUndefined()
  }
  expect(make(topic,[...steps.slice(0,4),{say:'想一想。',do:{...ask,question:'速度指向哪里？'}}])).toBeUndefined()
  expect(make(topic,[...steps.slice(0,3),{say:'水平向右。',do:{...steps[3]!.do as Extract<Step['do'],{type:'vector'}>,x:3}}])).toBeUndefined()
})
