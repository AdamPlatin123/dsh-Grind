import type { Chalk, ChalkDomain, Inquiry, Revise } from '../chalk/types.js'
import type { Element } from '../elements.js'
import type { PartContext } from './demand.js'
import { choose } from '../chalk/rank.js'
import { inspect,revise } from '../chalk/state.js'
import { separateRange } from '../chalk/track.js'
import { panes } from '../chalk/linked-panels.js'
import { engineOf } from '../chalk/registry.js'
import { handsOf } from '../pending.js'

export const numerical=/[0-9]+(?:[.,]\d+)?\s*(?:[mknuμµMG]?((V|A|Hz|F|H|Ω|N|W|C|T|s|g|m)\b)|[°度米秒伏安欧牛克])|[=＝→↔]|\(\s*[-+]?\d|\d\s*[,，、]\s*[-+]?\d|\b[A-Za-z]\d*\s*[-—>→·↔]\s*[A-Za-z]\d*\b/i

export function topicOf(frame:PartContext) {
  const {lecture}=frame.view
  const questions=frame.kind==='answer'?handsOf(lecture).filter(h=>frame.replyTo?.includes(h.id)):[]
  const hand=questions.length===1?questions[0]:undefined
  const selected=hand?.point??(frame.covers?.length===1?frame.covers[0]:lecture.point)
  const point=selected?frame.points[selected-1]:undefined
  const goal=frame.lesson?.ask||lecture.want||lecture.topic
  const original=[lecture.topic,frame.lesson?.title,point,frame.title].filter(Boolean)
  // A course point is often only the name of a method. Keep the student's own setup if it is
  // concrete AND about that same method. Never blend two different examples from the course.
  const exact=[frame.lesson?.ask,lecture.topic,lecture.want].find(t=>{
    if(!t||!numerical.test(t))return false
    if(!point)return true
    const domain=choose({text:t,context:point,id:'setup',zh:true})?.engine.domain
    return !!domain&&domain===choose({text:point,context:t,id:'point',zh:true})?.engine.domain
  })
  const source=hand?.question||hand?.asked?.words||(!point||!numerical.test(point)?exact:undefined)||point||goal
  return {source,context:[...new Set([goal,...original])].filter(Boolean).join('\n'),hand,multiple:questions.length>1}
}


export function includesDomain(s:Chalk,need:ChalkDomain){
  return s.domain===need||s.domain==='linked'&&s.parts.some(p=>p.kind==='pane'&&p.use===need)
}

export function incompatible(q:Inquiry,s:Chalk):string|undefined {
  try {
    if(s.domain==='linked'){
      const need=choose(q)?.engine.domain
      if(need&&need!=='linked'){
        const pair=panes(s,q.zh)
        const same=[pair.left,pair.right].filter(p=>p.scene.domain===need)
        // One side of a comparison must preserve the original givens.
        const checks=same.map(p=>incompatible(q,p.scene))
        if(checks.length&&checks.every(Boolean))return checks[0]
      }
    }
    const engine=engineOf(s.domain)
    if(!engine?.conflict)return
    const sweep=separateRange(q.text)
    return engine.conflict(sweep?{...q,text:sweep.prompt,context:q.context.replace(q.text,sweep.prompt)}:q,s)
  } catch { return 'Check these conditions against the original question.' }
}

/** A previously prepared example may be brought forward, but its prediction and contents after this step may not. */
export function sceneWith(a:Chalk|Revise,known:ReadonlyMap<string,Element>) {
  if(a.type==='chalk')return inspect(a)
  const prior=known.get(a.target)
  return prior?.type==='chalk'?revise(prior,a):undefined
}
