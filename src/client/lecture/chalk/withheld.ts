/** A teacher may end with an ordinary question rather than an inline guess.
 * Keep the givens visible, but hold the calculated result until that question
 * is answered or skipped. Only look inside the drawing's own segment. */
import type { Beat } from '../../../model/lecture/order.js'
import type { Chalk,Reading } from '../../../model/lecture/chalk/types.js'

export function withholdResult(beat:Beat|undefined,scene:Chalk,out:Reading|undefined):boolean {
  if(!beat||beat.segment.reply!==undefined||scene.guess)return false
  const ask=beat.segment.steps.at(-1)?.do
  if(ask?.type!=='ask')return false
  const q=ask.question
  const context=q+' '+(ask.options??[]).join(' ')
  if(/看(?:着|上面|这里|刚才|一下)*(?:这张)?图|根据(?:左|右|上|下|这张)?图|读图|看读数|as shown|read (?:it |the .+ )?from the (?:plot|figure|graph)/i.test(q))return false
  const kind=(k:string)=>scene.parts.some(p=>p.kind===k)
  if(scene.domain==='solid'&&kind('slice')&&/切面|剖面|截面|切到|切下|截到|切出|过孔|碰到|穿过|相交|面积|边形|slice|cut |section|intersect|hole|bore/i.test(q))return true
  if(scene.domain==='math'&&kind('integral')&&/面积|积分值|面积和|area|integral/i.test(q))return true
  if(scene.domain==='quantum'&&/概率|几率|百分之几|probability|chance|likelihood/i.test(q))return true
  if(scene.domain==='signal'&&kind('conv')&&/卷积|[yY]\s*[\[(]|输出|[乘加]起来|乘积|总和|convolution|sample|sum|output/i.test(q))return true
  if(scene.domain==='motion'&&kind('ray')&&/出射|射出|出去|射向|传播方向|折射角|反射|平行|emerge|emergent|refract|reflect|outgoing/i.test(q))return true
  if(scene.domain==='motion'&&kind('clock')&&/速度|速率|多快|位移|多远|路程|加速|减速|匀速|停下|velocity|speed|how far|displacement|accelerat/i.test(context)&&
    !/改为|改成|换成|如果改|instead|if we change|replace/i.test(q))return true
  if(scene.domain==='graph'&&/最[短快少]|会先|第.{1,3}个访问|先访问|能到达|shortest|fastest|visit first|reachable/i.test(q))return true
  if(!out||out.label.length<2||!q.includes(out.label))return false
  // A question about a different condition may need the original reading.
  return !/改为|改成|换成|如果改|instead|if we change|replace/i.test(q)
}

const timeIn=(s:string)=>new Set(Array.from(s.matchAll(/(?:第|到|在|t\s*=\s*|at |after )\s*(\d+(?:\.\d+)?)\s*(?:秒|s\b)/gi),m=>Number(m[1])))
const outgoing=/(?:出射|射出|出去|emerge|emergent|outgoing)/i

/** Some questions leave only the next outcome open. A number on the same
 * frame, an inline guess, or an ambiguous time must stay completely covered. */
export function previewOf(beat:Beat|undefined,s:Chalk){
  if(!beat||s.guess||beat.segment.reply!==undefined)return
  const a=beat.segment.steps.at(-1)?.do
  if(a?.type!=='ask')return
  if(s.domain==='signal'&&s.parts.some(p=>p.kind==='conv')&&
      /各自相乘|相乘再|乘积.{0,6}(和|加)|同一列|每列|逐列|multiply.{1,18}(?:add|sum)/i.test(a.question))return 'pairs'
  if(s.domain!=='motion'||s.at===undefined)return
  const layers=s.parts.filter(p=>p.kind==='layer')
  if(s.parts.some(p=>p.kind==='ray')&&layers.length>=2&&outgoing.test(a.question)&&s.at<layers.length)return 'firstFace'
  const clock=s.parts.find(p=>p.kind==='clock')
  if(typeof clock?.duration!=='number')return
  const times=timeIn(a.question)
  if(times.size!==1)return
  const time=[...times][0]!
  if(time<=clock.duration&&clock.duration*s.at/Number(clock.steps??120)<time-1e-8)return 'elapsed'
}

/** Reveal at the stated instant, never at an unrelated end of the clock. */
export function finishAt(beat:Beat|undefined,s:Chalk,end:number){
  if(!beat||s.guess||beat.segment.reply===undefined||s.domain!=='motion'||s.at===undefined||s.at>=end)return
  const a=beat.segment.steps.at(-1)?.do
  if(a?.type!=='ask'||/如果|改成|换成|假设|what if|suppose/i.test(a.question))return
  if(s.parts.some(p=>p.kind==='ray')&&outgoing.test(a.question)&&s.at===end-1)return end
  const clock=s.parts.find(p=>p.kind==='clock')
  if(typeof clock?.duration!=='number')return
  const times=timeIn(a.question)
  if(times.size!==1)return
  const at=[...times][0]!*end/clock.duration
  if(at>=s.at&&at<=end&&Math.abs(Math.round(at)-at)<1e-8)return Math.round(at)
}
