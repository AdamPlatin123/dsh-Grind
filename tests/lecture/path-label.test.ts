import { it,expect } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { placesOf,rectOf,tagsOf,type ScenePart } from '../../src/model/lecture/scene.js'
import type { Step } from '../../src/model/lecture/types.js'
import { pathLabel } from '../../src/model/lecture/visual/path-label.js'

function draft():Step[]{
  return [
    {say:'从门口先向北走 20 米，再向西走 30 米。',do:{type:'scene',id:'route',parts:[
      {id:'endpoint',is:'thing',thing:'person',x:74,y:52,text:'起点'},
      {id:'there',is:'shape',x:32,y:24,r:2,text:'终点'},
      {id:'west',is:'line',x:74,y:24,x2:32,y2:24,arrow:true,thick:true},
      {id:'north',is:'line',x:74,y:52,x2:74,y2:24,arrow:true,thick:true},
      {id:'long',is:'text',x:56,y:48,text:'30 米'},
      {id:'short',is:'text',x:58,y:40,text:'20 米'},
    ]}},
    {say:'走过的路有两段。'},
    {say:'从起点指向终点的这条线是直的。',do:{type:'grow',target:'route',add:[
      {id:'d',is:'line',x:74,y:52,x2:32,y2:24,arrow:true},
      {id:'name',is:'text',text:'位移',x:53,y:38},
    ]}},
  ]
}
function parts(s:Step):ScenePart[]{
  return s.do?.type==='scene'?s.do.parts:s.do?.type==='grow'?s.do.add!:[]
}

it('转向、长度和数组顺序不同，标签仍跟随已核实的每条边',()=>{
  const source=draft(),before=structuredClone(source),steps=source.slice()
  for(let i=0;i<steps.length;i++)steps[i]=pathLabel(steps,i)??steps[i]!
  expect(before).toEqual(source)
  expect(steps[1]).toBe(source[1])
  const initial=parts(steps[0]!),all=initial.concat(parts(steps[2]!))
  expect(initial.map(p=>p.text)).not.toContain('位移')
  expect(initial.find(p=>p.id==='endpoint')).toMatchObject({text:'起点',is:'shape',x:74,y:52})
  expect(initial.find(p=>p.by==='there')).toMatchObject({text:'终点',is:'text'})
  const vertical=initial.find(p=>p.text==='20 米')!,horizontal=initial.find(p=>p.text==='30 米')!
  expect(vertical.x!).toBeGreaterThan(74)
  expect(vertical.y).toBe(38)
  expect(horizontal.x).toBe(53)
  expect(horizontal.y!).toBeLessThan(24)
  for(const px of [2.4,6.8]){
    const places=placesOf(all),tags=tagsOf(all,places,px)
    for(const p of all.filter(p=>p.is==='text')){
      const r=rectOf(p,(tags.get(p.id)??places.get(p.id))!,px)
      expect(Math.min(r.x,r.y,100-r.x-r.w,70-r.y-r.h)).toBeGreaterThan(0)
    }
  }
  expect(checkSteps({kind:'lesson',steps,onBoard:new Map(),checkTex:()=>null})).toEqual([])
  expect(steps.map((s,i)=>pathLabel(steps,i))).toEqual([undefined,undefined,undefined])
})

it('只在起终点和讲述都明确时校正反向斜线',()=>{
  const steps=draft()
  Object.assign(parts(steps[2]!)[0]!,{x:32,y:24,x2:74,y2:52})
  expect(parts(pathLabel(steps,2)!)[0]).toMatchObject({id:'d',arrow:true,x:74,y:52,x2:32,y2:24})
  steps[2]!.say='从终点指向起点。'
  expect(pathLabel(steps,2)).toBeUndefined()
})

it('比例错误、长度不符、端点不连、方向相反时不自动改图',()=>{
  for(const [i,change] of [[4,{text:'35 米'}],[3,{x2:70}],[1,{x:34}]] as const){
    const steps=draft()
    Object.assign(parts(steps[0]!)[i]!,change)
    expect(pathLabel(steps,0)).toBeUndefined()
  }
  const steps=draft()
  steps[0]!.say='先向北走 20 米，再向西走 40 米。'
  parts(steps[0]!)[4]!.text='40 米'
  expect(pathLabel(steps,2)).toBeUndefined()
  steps[0]!.say='先向北走 20 米，再向东走 30 米。'
  parts(steps[0]!)[4]!.text='30 米'
  expect(pathLabel(steps,0)).toBeUndefined()
})
