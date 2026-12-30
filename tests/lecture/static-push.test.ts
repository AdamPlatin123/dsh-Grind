import { expect,it } from 'vitest'
import { checkSteps } from '../../src/model/lecture/check.js'
import { instantAnswer } from '../../src/model/lecture/instant.js'
import { solvedExample } from '../../src/model/lecture/chalk/answer-example.js'
import { corners,grown,type ScenePart } from '../../src/model/lecture/scene.js'
import { SegmentSchema } from '../../src/model/lecture/schema.js'
import type { Step, Segment } from '../../src/model/lecture/types.js'
import { staticPush } from '../../src/model/lecture/visual/static-push.js'

function problem(toLeft:boolean){
  const toward=toLeft?'左':'右',against=toLeft?'右':'左'
  const setup='一个 4 千克的木块静止在水平面上，最大静摩擦力是 15 牛，向'+toward+'推它 9 牛。'
  const topic=setup+'它的摩擦力是 15 牛吗？'
  const steps:Step[]=[
    {say:setup,do:{type:'write',id:'start',text:'木块 4 kg 静止在水平面上，静摩擦力上限 15 N，向'+toward+'推 9 N。'}},
    {say:'我向'+toward+'推 9 牛，木块不动。',do:{type:'scene',id:'block',parts:[
      {id:'floor',is:'line',x:10,y:49,x2:90,y2:49},
      {id:'load',is:'box',x:50,y:40,text:'4 kg',note:'静止'},
      {id:'push',is:'line',x:45,y:40,x2:toLeft?70:20,y2:40,arrow:true},
      {id:'caption',is:'text',x:30,y:24,text:'向'+toward+'推 9 N'},
    ]}},
    {say:'假如摩擦力有 15 牛，方向向'+against+'，因为木块有往'+toward+'滑动的趋势。',do:{type:'grow',target:'block',add:[
      {id:'trial',is:'line',x:40,y:40,x2:toLeft?80:10,y2:40,arrow:true},
      {id:'trialName',is:'text',x:28,y:25,text:'假设 15 N 向'+against},
    ]}},
    {say:'两个力就没法抵消了。',do:{type:'bars',id:'comparison',unit:'N',items:[
      {label:'向'+toward+'推',value:9},{label:'若摩擦向'+against,value:15},
    ]}},
    {say:'实际摩擦力有多大？',do:{type:'ask',question:'摩擦力有多大？',options:['9 N','15 N'],answer:'9 N'}},
  ]
  return {topic,steps}
}
it.each([true,false])('按题设纠正推力方向，虚线只在假设时出现，向左 %s',left=>{
  const {topic,steps}=problem(left),before=structuredClone(steps)
  const out=staticPush(topic,steps)!
  expect(out?.issue).toBeUndefined()
  expect(steps).toEqual(before)
  const [first,shown,trial,comparison,ask]=out.steps
  expect(first!.do).toEqual(before[0]!.do)
  expect(shown!.do).toEqual({type:'show',target:'block'})
  expect(ask).toEqual(before[4])
  if(first?.beside?.type!=='scene'||trial?.do?.type!=='grow')throw Error('missing scene')
  const base=first.beside.parts,add=trial.do.add!
  const arrows=(ps:ScenePart[])=>ps.filter(p=>p.arrow)
  expect(arrows(base)).toHaveLength(1)
  expect(JSON.stringify(base)).not.toMatch(/假设|ghost|实际摩擦/)
  const a=arrows(base)[0]!,b=arrows(add)[0]!
  expect(b).toMatchObject({id:'trial',look:'ghost',x:a.x,y:a.y,y2:a.y})
  expect(a.y2).toBe(a.y)
  expect(Math.sign(a.x2!-a.x!)).toBe(left?-1:1)
  expect((b.x2!-b.x!)/(a.x2!-a.x!)).toBeCloseTo(-15/9,12)
  expect(add.find(p=>p.id==='trialName')).toMatchObject({text:'假设摩擦',note:'15 N 向'+(left?'右':'左')})
  expect(trial.say).toContain('虚线')
  expect(comparison!.do).toMatchObject({type:'bars',label:expect.stringContaining('假设')})
  const load=base.find(p=>p.id==='load')!
  expect(Math.max(...corners(load,{x:load.x!,y:load.y!}).map(c=>c.y))).toBeCloseTo(49)
  expect(checkSteps({kind:'lesson',steps:out.steps,onBoard:new Map(),checkTex:()=>null})).toEqual([])
  expect(SegmentSchema.safeParse({v:1,id:'part',sessionId:'room',seq:1,kind:'lesson',title:'推木块',steps:out.steps,createdAt:'2026-12-30T00:00:00Z'}).success).toBe(true)
  expect(staticPush(topic,out.steps)).toBeUndefined()
})

it('数值、方向冲突回到原步骤，缺条件或已达到上限不挪图',()=>{
  const {topic,steps}=problem(true)
  expect(staticPush(topic.replace('15 牛','16 牛').replace('15 牛','16 牛'),steps)?.issue?.step).toBe(1)
  for(const text of [topic.replace('水平面','斜面'),topic.replace('最大静摩擦力是 15 牛，',''),
    topic.replace('推它 9','推它 15'),topic.replace('推它 9','推它 18'),topic+'不要画图'])
    expect(staticPush(text,steps)).toBeUndefined()
  const {steps:wrong}=problem(true)
  wrong[1]!.say='我向右推 9 牛，木块不动。'
  expect(staticPush(topic,wrong)?.issue?.step).toBe(2)
  const {steps:bars}=problem(true)
  if(bars[3]?.do?.type==='bars')bars[3].do.items[1]!.value=14
  expect(staticPush(topic,bars)?.issue?.step).toBe(4)
})

it.each([true,false])('the answer replaces the proposed maximum by a balancing arrow only for a verified equilibrium, left %s',left=>{
  const {topic,steps}=problem(left)
  const out=staticPush(topic,steps)!.steps
  const base=out[0]!.beside,trial=out[2]!.do,ask=out.at(-1)!.do
  if(ask?.type!=='ask'||base?.type!=='scene'||trial?.type!=='grow')throw Error()
  const dir=left?'右':'左'
  const reply='箱子静止，所以静摩擦力是 9 N，方向向'+dir+'。'
  ask.answer='9 N，方向向'+dir
  ask.options=[ask.answer,'15 N']
  ask.replies=[reply,reply,reply]
  const lesson:Segment={steps:out,id:'s',kind:'lesson',seq:1,sessionId:'s',v:1,title:'',createdAt:'',reply:null}
  const answer=solvedExample(lesson,reply)
  if(answer?.type!=='grow')throw Error('missing equal arrow')
  const before=grown(base.parts,trial)
  const after=grown(before,answer)
  const [p,q]=after.filter(a=>a.arrow)
  expect(p!.x).toBe(q!.x)
  expect(p!.x2!+q!.x2!).toBeCloseTo(2*p!.x!)
  expect(before.some(p=>p.look==='ghost')).toBe(true)
  expect(after.some(p=>p.look==='ghost')).toBe(false)
  expect(after.find(p=>p.text==='静摩擦力')?.note).toBe('9 N 向'+dir)
  expect(after.find(p=>p.text?.includes('最多'))?.text).toContain('15 N')
  expect(solvedExample({...lesson,reply:undefined},reply)).toBeUndefined()
  const wrong={...lesson,reply:'15 N'}
  const reason=instantAnswer(wrong,wrong.reply,2,'zh')!.steps.map(s=>s.say).join(' ')
  expect(solvedExample(wrong,reason)).toEqual(answer)
  ask.answer=ask.options[1]!
  expect(solvedExample(lesson,reply)).toBeUndefined()
})
