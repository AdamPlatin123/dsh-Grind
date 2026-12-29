/** 故意交只有算式、错接法、错误数值和无效画法的讲稿。走正式备课、工具、存储与举手入口。 */
import { expect, it } from 'vitest'
import { API_PREFIX } from '../../src/host/lecture/http.js'
import { sharedOf } from '../../src/host/lecture/share.js'
import { lessonKey } from '../../src/model/course/types.js'
import { stateSummary } from '../../src/model/lecture/guide.js'
import { SegmentSchema } from '../../src/model/lecture/schema.js'
import type { LectureView } from '../../src/model/lecture/types.js'
import { BASICS, lesson, QUESTIONS, start } from '../course-flow.js'
import { PREPARED } from './lesson.js'

const title='放大器的工作原理'
const points=['共射放大电路的静态工作点','共射小信号等效电路']
const card={...PREPARED.card,words:[],see:[{what:'工作点 Q 与负载线相交',with:'bjtguide',id:'load'},{what:'小信号等效电路',with:'bjtguide',id:'ac'}]}
async function classroom(goals=points) {
  const f=await start('review',undefined,'模拟电子技术')
  await f.use(f.a,'course_ask',QUESTIONS)
  const {view}=await f.post('/basics',{answers:BASICS})
  await f.post('/answers',{roundId:view.asking!.id,answers:['求导',null]})
  await f.use(f.a,'course_plan',{note:'从接线到输出。',lessons:[{...lesson(title),en:'Amplifiers',points:goals}]})
  await f.post('/plan/confirm',{rev:1,today:'2026-12-24'})
  expect((await f.post('/lesson',{lessonId:'l1'})).status).toBe(200)
  const sessionId=lessonKey('a','l1')
  const read=async()=> (await f.call(API_PREFIX+'/state?sessionId='+sessionId)).body.view as LectureView
  const post=(key:string,data:object)=>f.call(API_PREFIX+'/'+key,{sessionId,...data})
  const teach=(values:object)=>f.use(f.a,'whiteboard_teach',{kind:'lesson',title,lesson:'l1',...PREPARED,card,covers:[1],...values})
  const answer=(values:object)=>f.use(f.a,'whiteboard_teach',{kind:'answer',title:'回到这一步',lesson:'l1',...values})
  return {read,post,teach,answer,prompt:async()=>(await f.sees(f.a)).text}
}
const q={say:'把静态工作点 Q 标在直流负载线上，纵轴是集电极电流。',do:{type:'derive',id:'expr',lines:[{tex:'V_{CC}=I_C R_C+V_{CE}'},{tex:'I_C=(V_{CC}-V_{CE})/R_C'}]}}
const ac={say:'画出小信号等效电路，受控电流源从集电极指向发射极。',do:{type:'table',id:'table',rows:[['支路','元件'],['B 到 E','rπ']]}}
const mode=(value:number)=>({type:'physics',model:'bjtguide',params:[{key:'mode',value}]})
const amp='反相比例放大器，输入电压为 200 mV，输入电阻 2 kΩ，反馈电阻 10 kΩ。'
it('一开课就按知识点和当句配图。导出保留同时写的算式、表和画面，题内举手不借未来的画',async()=>{
  const f=await classroom()
  expect(await f.prompt()).toContain('bjtguide')
  const first=await f.teach({steps:[q]})
  expect(first).toMatchObject({ok:true,steps:1,drawings:['step 1: bjtguide #load']})
  await f.teach({card:undefined,wonder:undefined,covers:[2],steps:[ac]})
  const v=await f.read()
  expect(v.segments[0]!.steps).toMatchObject([{...q,beside:{...mode(1),id:'load'}}])
  expect(v.segments[1]!.steps).toMatchObject([{...ac,beside:{...mode(3),id:'ac'}}])
  expect((await f.post('cursor',{cursor:{segmentId:v.segments[0]!.id,step:0}})).status).toBe(200)
  expect((await f.post('question',{text:'请画出反相比例放大器的接线图。'+amp})).status).toBe(200)
  expect(await f.prompt()).toContain('invamp')
  const result=await f.answer({steps:[{say:'输入信号经电阻接反相端，同相端接地。',do:{type:'physics',id:'op',model:'opamp'}}]})
  expect(result).toMatchObject({ok:true,readings:expect.arrayContaining([expect.stringContaining('-1')])})
  const full=await f.read()
  const last=full.segments.at(-1)!
  expect(last.steps[0]!.do).toMatchObject({type:'physics',id:'op',model:'invamp',params:expect.arrayContaining([{key:'vin',value:.2},{key:'rin',value:2},{key:'rf',value:10}])})
  for(const s of full.segments)expect(SegmentSchema.parse(s).steps).toEqual(s.steps)
  const file=await sharedOf(full,{read:async()=>undefined})
  expect(file.parts.map(p=>p.steps[0]?.beside)).toMatchObject([mode(1),mode(3)])
  expect(JSON.stringify(file)).not.toMatch(/invamp|200 mV|replyTo|redraw/)
})
it('一节短课也会拦不相符的图，一次修不成留同一步重画入口，原话只给这次导师',async()=>{
  const f=await classroom(['反相比例放大器'])
  const say='画反相比例放大器的限幅曲线，正向上限 8 V，负向下限 −3 V。'
  const bad={card:{...card,see:undefined},steps:[{say,do:{type:'physics',id:'wrong',model:'opamp'}}]}
  await expect(f.teach(bad)).rejects.toThrow(/original setup|grounded/)
  expect((await f.read()).segments).toEqual([])
  expect(await f.teach(bad)).toMatchObject({ok:true,droppedActions:[1]})
  const s=(await f.read()).segments[0]!
  expect(s).toMatchObject({lost:[0],redraw:[{index:0,line:say}],steps:[{do:{type:'write'}}]})
  expect((await f.post('cursor',{cursor:{segmentId:s.id,step:0}})).status).toBe(200)
  const v=await f.read()
  expect(stateSummary(v)).toContain(say)
  expect(JSON.stringify(await sharedOf(v,{read:async()=>undefined}))).not.toContain(say)
})
it('图形字段写坏后仍然按原题补图，成功时不挂缺图通知',async()=>{
  const f=await classroom()
  const bad={steps:[{say:q.say,do:{type:'physics',id:'oops',model:{key:'invalid'}}}]}
  await expect(f.teach(bad)).rejects.toThrow(/step 1/)
  expect(await f.teach(bad)).toMatchObject({ok:true})
  const s=(await f.read()).segments[0]!
  expect(s.lost??[]).toEqual([])
  expect(s.steps[0]!.do).toMatchObject(mode(1))
})
it('题中 ± 号与程序计算的输出不一致时，要求修正讲解后再上板',async()=>{
  const f=await classroom(['反相比例放大器'])
  const part=(output:string)=>({card:{...card,see:undefined},steps:[{say:amp+'画出接线图，输出电压为 '+output+'。'}]})
  await expect(f.teach(part('1 V'))).rejects.toThrow(/disagrees with the board/)
  expect(await f.teach(part('−1000 mV'))).toMatchObject({ok:true})
  expect((await f.read()).segments[0]?.steps[0]?.do).toMatchObject({type:'physics',model:'invamp'})
})

it('举手说“半波整流的波形怎么画”时，不能跟着回答改成全波。改口后仍能接回学生的问题',async()=>{
  const f=await classroom()
  await f.teach({steps:[q]})
  const v=await f.read()
  const first=v.segments[0]!
  expect((await f.post('cursor',{cursor:{segmentId:first.id,step:0}})).status).toBe(200)
  expect((await f.post('question',{text:'半波整流的波形怎么画？'})).status).toBe(200)
  await expect(f.answer({steps:[{say:'这是全波整流的波形。'}]})).rejects.toThrow(/half-wave rectification/)
  expect((await f.read()).segments).toHaveLength(1)
  await f.answer({steps:[{say:'看负半周，二极管截止。'}]})
  const s=(await f.read()).segments.at(-1)!
  expect(s.steps[0]!.do).toMatchObject({type:'physics',model:'signalguide',params:[{key:'mode',value:1}],at:'negative'})
  expect(s.lost??[]).toEqual([])
})
it('举手时导师重复讲了相反的接法，保留学生原题供重画，不留错误答案或对话到分享文件',async()=>{
  const f=await classroom()
  await f.teach({steps:[q]})
  const first=(await f.read()).segments[0]!
  await f.post('cursor',{cursor:{segmentId:first.id,step:0}})
  const question='请画一个反相放大器的接线图。'
  await f.post('question',{text:question})
  const answer={steps:[{say:'同相放大器从同相端输入。'}]}
  await expect(f.answer(answer)).rejects.toThrow(/inverting amplifier/)
  await f.answer(answer)
  const v=await f.read()
  const last=v.segments.at(-1)!
  expect(last.redraw).toEqual([{index:0,line:question}])
  expect(last.steps[0]!.say).not.toContain('同相放大器')
  expect(JSON.stringify(await sharedOf(v,{read:async()=>undefined}))).not.toMatch(/反相放大器|同相放大器|redraw/)
})
