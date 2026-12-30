import { checkModel, modelOf, settings, stopTime } from '../physics/registry.js'
import { inviteOf } from '../guess.js'
import type { Step, TuneAction } from '../types.js'
import { bindVisual } from './bind.js'
import { paramsAgree } from './conditions.js'
import { wordsOnly } from './sight.js'

/** Lift an already specified launch (never the landing) to its setup.
 * Only for the same independent initial data. A curved path cannot be
 * seen at t=0; if the teacher follows up with the path and no specified
 * instant, show it in progress. Don't run to an unrevealed landing. */
export function launchViews(source:string,steps:readonly Step[]):Map<number,Step>|undefined{
  const [first,next]=steps
  if(!first||!next||first.beside||next.beside||first.accent||next.accent||wordsOnly(source)||
    steps.some(s=>inviteOf(s.do)!==undefined))return
  const opening=first.do?.type==='write'&&next.do?.type==='physics'
  const a=opening?next.do:first.do
  if(a?.type!=='physics'||a.model!=='projectile'||a.guess||checkModel(a).length)return
  const spec=modelOf(a.model),b=bindVisual(a.model,source)
  if(!spec||b.status!=='ready'||!paramsAgree(a,b)||
     !['speed','angle','gravity','height'].every(key=>b.params.some(m=>m.key===key)))return
  const p=settings(spec,a),span=spec.duration(p)
  if(stopTime(a,p,spec)!==0||!(span>0)||!Number.isFinite(span))return
  const views=new Map<number,Step>()
  if(opening){
    if(!/水平|平抛|抛出|扔出|掷出|斜抛|launch|throw|toss|projectile/i.test(first.say)||
       /假[如设]|如果|改为|改成|对比|instead|change|suppose/i.test(first.say))return
    const line=bindVisual(a.model,first.say)
    if(line.status==='conflict'||!paramsAgree(a,line)||line.params.length<2)return
    views.set(0,{...first,beside:a})
    views.set(1,{...next,do:{type:'show',target:a.id}})
  }
  const i=opening?2:1,step=steps[i]
  if(step&&!step.beside&&!step.accent&&(!step.do||step.do.type==='write'||step.do.type==='derive')&&
     /弯(?:曲|路)|往下弯|曲线|弧线|轨迹|抛物线|curv(?:e|ed|ing)|parabola/i.test(step.say)&&
     !/(?:[\d零一两二三四五六七八九十几]+(?:\.\d+)?\s*秒|\d\s*s\b|最高点|顶点|触地|落下时|着地时|到达地面|落地时|到顶|apex|peak|on landing|seconds?|改变|如果|假设|换个|改成|比较|猜)/i.test(step.say)&&
     (p.speed??0)>0&&(p.angle??90)<90){
    const half:TuneAction={type:'tune',target:a.id,at:span*.5,focus:'x'}
    if(!checkModel(a,half).length)views.set(i,step.do?{...step,beside:half}:{...step,do:half})
  }
  return views.size?views:undefined
}
