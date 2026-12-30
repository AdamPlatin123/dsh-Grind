import { expect,it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { ActionSchema,SegmentSchema } from '../../src/model/lecture/schema.js'
import { placesOf,rectOf,type SceneAction } from '../../src/model/lecture/scene.js'
import { stepActions,type LectureView,type Step } from '../../src/model/lecture/types.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { movingFrame } from '../../src/model/lecture/visual/moving-frame.js'

const topic='我在一辆以每秒 8 米匀速直线行驶的车上，相对车竖直向上以每秒 15 米抛出一个球，不计空气阻力，重力加速度取 10，会掉在后面吗？'
const first:Step={
  say:'车以每秒 8 米匀速直线往前开。你把球相对自己竖直向上抛出去，相对车是每秒 15 米。不计空气阻力，重力加速度取 10。',
  do:{type:'write',id:'live',text:'- 车：**8 m/s**，匀速直线\n- 球：**相对车竖直向上 15 m/s**\n- 不计空气阻力，$g=10$'},
}
const ask:Step={say:'刚离手时，沿着车前进的方向，球相对地面的速度是多少？',do:{
  type:'ask',question:'球相对地面的水平速度是多少？',options:['0','8 m/s'],answer:'8 m/s',
}}
const input=(text:string,step:Step)=>movingFrame({text,context:'',id:'',zh:true},step,()=> 'launch')
const draft=(text:string,step:Step={say:'先分清车的速度和球的上抛速度。'})=>{
  const result=input(text,step),action=result?.beside??result?.do
  if(action?.type!=='scene')throw Error('missing release diagram')
  return action
}
const part=(a:SceneAction,id:string)=>a.parts.find(p=>p.id===id)!

it('一开口就展示已知方向，竖直运动沿用原图，后面的预测仍未揭晓',()=>{
  const steps:Step[]=[first,{say:'先算球在空中的时间。往上，速度每秒被重力减掉 10，从 15 减到 0 用 1.5 秒；下落和上升正好对称。',
    do:{type:'derive',id:'time',lines:[{tex:'v=15-10t',why:'上升时'},{tex:'t=15/10=1.5',why:'到最高点的时间'}]}},
    {say:'先记下车走了多远。',do:{type:'write',id:'distance',text:'车前进了 24 米。'}},ask]
  const view={lecture:{topic,locale:'zh'},segments:[]} as unknown as LectureView
  const data={kind:'lesson' as const,steps,onBoard:new Map(),checkTex:()=>null}
  const plan=ensurePictures({view,kind:'lesson',title:'车上的球',subject:[],points:[],prior:[]},data)
  expect(plan.issues).toEqual([])
  expect(plan.gaps).toEqual([])
  expect(checkSteps({...data,steps:plan.steps})).toEqual([])
  expect(plan.steps.map(({beside,...step})=>step)).toEqual(steps)
  const image=plan.steps[0]!.beside
  if(image?.type!=='scene')throw Error('lost diagram')
  expect(image.id).not.toBe('live')
  expect(plan.steps.flatMap(stepActions).filter(a=>a.type==='scene')).toEqual([image])
  expect(plan.steps[1]!.beside).toEqual({type:'show',target:image.id})
  expect(plan.steps.at(-1)).toEqual(ask)
  expect(part(image,'carLabel')).toMatchObject({text:'车相对地面',note:'匀速 8 m/s'})
  expect(part(image,'ballLabel')).toMatchObject({text:'球相对车',note:'竖直向上 15 m/s'})
  expect(part(image,'conditions').text).toContain('g=10 m/s²')
  expect(JSON.stringify(image)).not.toMatch(/水平速度|球相对地面|回到|正下方|落后|24 米|1.5 秒/)
  const flat=image.parts.filter(p=>p.arrow&&p.y===p.y2)
  expect(flat.map(p=>p.id)).toEqual(['carGround'])
  const [car]=flat,ball=part(image,'ballCar'),g=part(image,'gravity')
  expect(ball.x).toBe(ball.x2)
  expect(ball.y2).toBeLessThan(ball.y!)
  expect(g.y2).toBeGreaterThan(g.y!)
  expect((car!.x2!-car!.x!)/(ball.y!-ball.y2!)).toBeCloseTo(8/15)
  expect(SegmentSchema.safeParse({v:1,id:'s1',sessionId:'test',seq:1,kind:'lesson',title:'速度',steps:plan.steps,createdAt:'2026-12-30T00:00:00Z'}).success).toBe(true)
})

it('速度按所属物体绑定，先说球后说车也不对调，车向左时不反转竖直箭头',()=>{
  const text='小球相对于车厢以 7.5 m/s 竖直上抛，列车以 54 km/h 向左匀速直线运动，忽略空气阻力，取 g = 9.8 m/s²。'
  const diagram=draft(text,{say:'列车向左匀速行驶，车速 15 米每秒。小球相对车以每秒 7.5 米竖直向上抛。'})
  expect(part(diagram,'ballLabel').note).toBe('竖直向上 7.5 m/s')
  expect(part(diagram,'carLabel').note).toBe('匀速 54 km/h')
  const arrow=part(diagram,'carGround')
  expect(arrow.x2).toBeLessThan(arrow.x!)
  expect(part(diagram,'ballCar').y2).toBeLessThan(part(diagram,'ballCar').y!)
  expect(part(diagram,'conditions').text).toContain('9.8 m/s²')
  expect(ActionSchema.safeParse(diagram).success).toBe(true)
  const places=placesOf(diagram.parts)
  for(const w of [280,390,680])for(const p of diagram.parts.filter(p=>p.is==='text')){
    const r=rectOf(p,places.get(p.id)!,w/100)
    expect(Math.min(r.x,r.y,100-r.x-r.w,70-r.y-r.h),p.id).toBeGreaterThan(0)
  }
})

it('没有数字只示方向，不能拿老师后来给的数代替原题',()=>{
  const text='匀速行驶的车里，乘客相对车竖直向上抛球，忽略空气阻力。'
  const a=draft(text)
  expect(a.parts.map(p=>p.text??p.note).join(' ')).not.toMatch(/\d/)
  expect(a.parts.map(p=>p.note).join(' ')).not.toMatch(/\d/)
  expect(input(text,first)).toBeUndefined()
})

it('速度、方向、参考系或受力条件矛盾时，不用无阻力匀速车题设覆盖原题',()=>{
  for(const text of [
    topic.replace('匀速','匀加速'),topic.replace('匀速直线行驶','匀速转弯'),topic+'随后司机刹车。',
    topic.replace('相对车','相对地面'),topic.replace('竖直向上','斜向上'),topic.replace('不计','不能忽略'),
    topic.replace('不计','考虑'),topic.replace('不计空气阻力','有侧风'),topic.replace('每秒 8 米','每秒 -8 米'),
    topic.replace('每秒 15 米','15 m/s²'),topic.replace('重力加速度取 10','g = 8 m/s'),topic+'车速其实为 20 m/s。',
    topic+'只用文字讲，不用画图。'
  ])expect(input(text,{say:'先看车与球。'}),text).toBeUndefined()
  for(const say of ['车速 9 m/s，球相对车竖直向上抛。','车匀速，球相对车以 11 m/s 竖直上抛。','车在刹车，球竖直上抛。','车上的球竖直上抛，g = 9.81 m/s²。'])
    expect(input(topic,{say}),say).toBeUndefined()
  expect(input(topic,ask)).toBeUndefined()
  expect(input(topic,{...first,do:{type:'physics',id:'custom',model:'projectile'}})).toBeUndefined()
})
