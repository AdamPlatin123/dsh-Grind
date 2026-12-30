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
  if(/看(?:着|上面|这里|刚才|一下)*(?:这张)?图|根据(?:左|右|上|下|这张)?图|读图|看读数|as shown|read (?:it |the .+ )?from the (?:plot|figure|graph)/i.test(q))return false
  const kind=(k:string)=>scene.parts.some(p=>p.kind===k)
  if(scene.domain==='solid'&&kind('slice')&&/切面|剖面|截面|切到|切下|截到|切出|过孔|碰到|穿过|相交|面积|边形|slice|cut |section|intersect|hole|bore/i.test(q))return true
  if(scene.domain==='math'&&kind('integral')&&/面积|积分值|面积和|area|integral/i.test(q))return true
  if(scene.domain==='quantum'&&/概率|几率|百分之几|probability|chance|likelihood/i.test(q))return true
  if(scene.domain==='motion'&&kind('clock')&&/速度|速率|多快|位移|多远|路程|velocity|speed|how far|displacement/i.test(q)&&
    !/改为|改成|换成|如果改|instead|if we change|replace/i.test(q))return true
  if(scene.domain==='graph'&&/最[短快少]|会先|第.{1,3}个访问|先访问|能到达|shortest|fastest|visit first|reachable/i.test(q))return true
  if(!out||out.label.length<2||!q.includes(out.label))return false
  // A question about a different condition may need the original reading.
  return !/改为|改成|换成|如果改|instead|if we change|replace/i.test(q)
}
