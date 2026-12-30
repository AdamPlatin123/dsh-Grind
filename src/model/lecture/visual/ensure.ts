/**
 * 必要画面是上板条件。只用本句、之前讲到的题设和指定的课程目标，不从后面的答案倒推。
 * 补得出就与原动作同拍；只在确实缺东西时给导师一次修正机会。失败也不回放错图。
 */
import { circularViews } from './circular-frame.js'
import { launchViews } from './launch.js'
import { pathLabel } from './path-label.js'
import { keepCaptions } from './caption-position.js'
import { queueNeighbour } from './stored-order.js'
import { kineticStep } from './kinetic-check.js'
import type { Chalk, Draft } from '../chalk/types.js'
import { rcReminder } from './rc-speech.js'
import { buildFor, notice, topicOf } from './build.js'
import { anchored, detailDrawing, inSight } from './sight-check.js'
import { ActionSchema } from '../schema.js'
import { checkSteps, type CheckInput, type Issue } from '../check.js'
import { elementsOf, actionsOf, noteElement, type Element } from '../elements.js'
import { inviteOf } from '../guess.js'
import { stepActions, type Action, type PhysicsAction, type Step } from '../types.js'
import { checkModel, modelOf, tuned } from '../physics/registry.js'
import { courseViews } from './need-course.js'
import { selectModels } from '../physics/choose.js'
import { demandFor, type Demand, type PartContext } from './demand.js'
import { bind, exactExperiment, paramsAgree, sameSettings } from './conditions.js'
import { signReference } from './area-reference.js'
import { wrongChalkReading } from './chalk-readings.js'
import { wrongReading } from './readings.js'
import { fieldDrawing } from './bjtguide-field.js'
import { electricalDrawing } from './signalguide-board.js'
import { relations } from './relations.js'
import { together } from './overlap.js'
import { deviceSketch } from './device.js'
import { sketchVisual } from './sketch.js'
import { held } from './sketch-common.js'
import { fits } from './fit.js'
import { continuation, setupText } from './author.js'
import { reasonFor, recovery } from './recover.js'
export interface VisualPlan {
  steps: Step[]
  issues: Issue[]
  /** 从零起数。重画时仅回传导师自己那句原话，不带其他提问。 */
  gaps: { index:number; line:string }[]
  /** 只回报给导师，以便下一步接着画。同一拍的文字仍用原来的 id。 */
  updates: string[]
  required: boolean
}
function freshId(ids:Set<string>,prefix:string):string {
  let id=prefix
  for(let n=2;ids.has(id);n++)id=prefix+n
  ids.add(id)
  return id
}
function showing(action:Action|undefined,known:ReadonlyMap<string,Element>):Element|undefined {
  if (!action || action.type==='cross' || action.type==='mark') return
  if ('id' in action) return action
  if (!('target' in action)) return
  const next=new Map(known)
  noteElement(next,action)
  return next.get(action.target)
}

const figure = new Set(['chalk','revise','physics','tune','molecule','plot','plane','ray','circuit','schematic','show','scene','diagram','timeline','bars'])
const safeToKeep = new Set(['write','derive','table','term','light','fill','brace','versus','mark','send','set','picture','clip','page','exam'])
const deferred=/下一(?:步|段|节)|明天|稍后|以后|下次|之后再|later|next time/i

/** 乱填参数和用错题目是两回事。能核对题给量时也要检查“本来就画了”的实验。 */
function differs(a:PhysicsAction,conditions:string):boolean {
  const result=bind(a.model,conditions)
  return result.status!=='none' && !paramsAgree(a,result)
}
function targeted(a:Action|undefined,previous:Map<string,Element>,wanted:Demand):boolean {
  if(!a || safeToKeep.has(a.type))return false
  const value=showing(a,previous)
  return !!value && (figure.has(a.type)||value.type==='physics'||wanted.explicit)
}
function protective(d:Demand,step:Step):boolean {
  const a=step.do
  return a?.type==='ask' || inviteOf(a)!==undefined || held.test(d.line)
}
function supplied(d:Demand,id:string,check:CheckInput,known:Map<string,Element>):{action?:Action;reason?:string} {
  if (d.generic)return {}
  const generated=exactExperiment(d,id)
  const raw=generated.action??(d.device?deviceSketch(d,id):!d.analog ?
    detailDrawing(d,id)??fieldDrawing(d.kind,d.models,d.line,d.context,id,d.zh)??
    electricalDrawing(d.kind,d.models,d.line,d.context,id,d.zh)??
    sketchVisual(d.kind,d.models,d.line,d.context,id,d.zh)??relations(d,id) : undefined)
  if (!raw) return generated.reason ? {reason:generated.reason}:{}
  const parsed=ActionSchema.safeParse(raw)
  if(!parsed.success||!('id' in parsed.data)||inviteOf(raw)!==undefined) return {reason:'the proposed diagram cannot be drawn safely'}
  // 走白板原有公式、几何、单位和模型边界校验。内部补的图没有越权入口。
  const faults=checkSteps({...check,steps:[{say:'…',do:parsed.data}],onBoard:known})
  return faults.length ? {reason:faults[0]!.message}:{action:parsed.data}
}

/** 迟到的原图可以前置，前提是本句本来就能独立确定它。保留导师的轴范围、编号与后续操作。 */
function earlier(steps:Step[],i:number,d:Demand,action:Action):Action|undefined {
  for (let j=i+1;j<steps.length;j++) {
    const future=steps[j]!
    const a=future.do
    if (inviteOf(a)!==undefined || a?.type==='ask') return
    if (!a||!('id' in a)) continue
    const same=action.type==='diagram' && a.type==='diagram' && action.nodes.length===a.nodes.length &&
      action.edges.length===a.edges.length&&!a.nodes.some(n=>n.value)&&!a.edges.some(e=>e.label) &&
      inSight(a,d,action)===true ||
      action.type==='plot' && a.type==='plot' && fits(a,d,action) && !a.label ||
      action.type==='physics' && a.type==='physics' && sameSettings(action,a) && a.at===action.at && !checkModel(a).length
    if (!same || steps.slice(i,j).some(step=>step.do&&'target' in step.do&&step.do.target===a.id)) continue
    if(a.type==='physics'&&a.focus&&action.type==='physics'){
      steps[j]={...future,do:{type:'tune',target:a.id,focus:a.focus}}
      return {...action,id:a.id}
    }
    steps[j]={...future,do:{type:'show',target:a.id}}
    return a
  }
}

/** 只沿用同一份已画过且没被划掉的图。跨段显式 show，窄屏也直接翻到它。 */
function findExisting(d:Demand,known:Map<string,Element>,visible:Set<string>,safe?:Action):Element|undefined {
  const before=[...known.values()].reverse()
  for (const list of [before.filter(a=>visible.has(a.id)),before.filter(a=>!visible.has(a.id))]) {
    for(const a of list) {
      if(!figure.has(a.type)&&a.type!=='picture'&&a.type!=='page'&&a.type!=='clip'&&a.type!=='exam') continue
      if (fits(a,d,safe)) return a
    }
  }
}

const describe=(i:number,a:Action) => {
  const name=a.type==='physics'?a.model:a.type
  const ref='id' in a?a.id:'target' in a?a.target:''
  return 'step '+(i+1)+': '+name+' #'+ref
}

/** 同一电路指到另一条支路时，图上的已知接法比泛称“高频小信号”更具体。 */
function retainCircuit(d:Demand|undefined,known:Map<string,Element>,last:string):Demand|undefined {
  const a=d?.analog
  if(!d || !a || a.blocked || a.guide!=='bjtguide' || a.kind!=='equivalent')return d
  const el=last?known.get(last):[...known.values()].reverse().find(e=>figure.has(e.type))
  if(el?.type!=='physics'||el.model!=='bjtguide')return d
  const mode=el.params?.find(p=>p.key==='mode')?.value
  if(mode!==11&&mode!==12&&mode!==13||mode===a.mode)return d
  const s=d.line
  if(!/C_?[πμµ]|r_?π|\b[rc]_?(?:pi|mu)\b|受控(?:电流)?源|输入支路|输出支路|这(?:条|个)(?:线|支路|电容)|g_?m|dependent source/i.test(s))return d
  if(/新(?:的)?例|改成|改为|换|去掉|不接|并上|旁路掉|简化|忽略|不考虑|省略|没有|只保留|基本型|另画|[E射]极?.{0,4}(?:直接)?(?:交流)?接地|change|instead|ignore|without|grounded emitter/i.test(s))return d
  if (mode===13 && (a.mode===3||a.mode===12)||mode===12 && a.mode===3||mode===11&&a.mode===3&&!/高频|high.frequency/i.test(s))
    return {...d,models:[],analog:{...a,mode,models:[]}}
  return d
}
export function ensurePictures(frame:PartContext,check:CheckInput):VisualPlan {
  const steps=check.steps.slice()
  const plan:VisualPlan={steps,issues:[],gaps:[],updates:[],required:false}
  const known=elementsOf(frame.prior,frame.kind==='answer')
  if(frame.kind==='answer'&&check.reserved)for(const id of known.keys())if(!check.onBoard.has(id))known.delete(id)
  const used=new Set([...(check.reserved??[]),...check.onBoard.keys(),...steps.flatMap(stepActions).flatMap(a=>'id' in a?[a.id]:[])])
  for (const a of actionsOf(frame.prior)) if (a.type==='cross'&&!a.snippet) known.delete(a.target)
  const visible=new Set<string>(),broken=frame.damaged
  const pending=new Map<string,readonly Draft[]>()
  let latest='', lastPicture=-1
  let index = 0
  let wanted:Demand|undefined
  const mixtures:Chalk[]=[]
  const record=(step:Step) => {
    if(wanted?.sight&&!plan.gaps.some(g=>g.index===index)) {
      step=anchored(step,wanted,known)
      steps[index]=step
    }
    let actions=stepActions(step)
    const drawn=actions.map(a=>showing(a,known)).find(item=>item?.type==='physics'||item?.type==='chalk')
    const mix=known.get(latest)
    const question=step.do?.type==='ask'&&mix?.type==='chalk'&&mix.domain==='catalyst'&&lastPicture===index-1
    const current=drawn??(question||!actions.length || step.do?.type==='derive' && !step.beside && index===lastPicture+1 ? known.get(latest):undefined)
    if ((current?.type==='physics' && !held.test(step.say) || current?.type==='chalk') && !plan.gaps.some(g=>g.index===index)) {
      const corrected=current?.type==='chalk'&&signReference(current,step.say)
      if(corrected){
        step=steps[index]={...step,say:corrected}
        plan.updates.push('step '+(index+1)+': corrected the signed height. Use which curve is above the other, not the x-axis. The area uses the absolute difference.')
      }
      const queue=current.type==='chalk'&&queueNeighbour(current,step.say)
      if(queue){
        step=steps[index]={...step,say:queue}
        plan.updates.push('step '+(index+1)+': named the immediate predecessor at the tail, after the previous removals.')
      }
      const change=current.type==='chalk'?kineticStep(step,current,mixtures,frame.view.lecture.locale==='zh'):undefined
      if(change&&'step' in change){
        step=steps[index]=change.step
        actions=stepActions(step)
        plan.updates.push('step '+(index+1)+': reconciled the reaction with this clock and the earlier reading. Use adjacent changes in percentage points; equal forward and reverse rates at equilibrium do not mean reactions stop.')
      }
      const conflict=change&&'why' in change?change.why:current.type==='chalk'?wrongChalkReading(current,step.say,actions.some(a=>a.type==='chalk'&&!!a.guess)):wrongReading(current,step)
      if (conflict) {
        const d=demandFor(frame,step,steps.slice(0,index))??{kind:'process' as const,models:current.type==='physics'?[current.model]:[],explicit:true,
          line:step.say,context:[],conditions:'',zh:frame.view.lecture.locale==='zh'}
        plan.updates=plan.updates.filter(message=>!message.startsWith('step '+(index+1)+':'))
        plan.required=true
        miss(index,d,conflict,true)
        return
      }
    }
    for (const a of actions) {
      if(a.type==='cross'&&!a.snippet) { known.delete(a.target);visible.delete(a.target);continue }
      noteElement(known,a)
      if ('id' in a || 'target' in a) {
        const id='id' in a ? a.id : a.target
        const element=known.get(id)
        if (element?.type==='chalk'&&element.domain==='catalyst')mixtures.push(element)
        if (element && figure.has(element.type)) { visible.add(id);latest=id;lastPicture=index }
      }
    }
    if(step.beside && 'id' in step.beside) latest=step.beside.id
  }
  const miss=(i:number,d:Demand,why:string|undefined,remove:boolean) => {
    const step=steps[i]!
    plan.issues.push({step:i+1,message:reasonFor(d,why)})
    plan.gaps.push({index:i,line:d.mismatch?.setup??step.say})
    steps[i]=recovery(d,step,freshId(used,'drawingNote'),remove)
    record(steps[i]!)
  }
  const opening=frame.kind==='lesson'&&!frame.prior.length&&!frame.damaged?.size
  const launch=opening&&steps.slice(0,2).some(s=>s.do?.type==='physics'&&s.do.model==='projectile')?
    launchViews(topicOf(frame).source,steps):undefined
  const orbit=opening&&!launch&&frame.view.lecture.locale==='zh'?circularViews(topicOf(frame).source,steps,()=>freshId(used,'live')):undefined
  for(let i=0;i<steps.length;i++) {
    index=i
    const view=launch?.get(i)??orbit?.get(i)
    if(view){
      steps[i]=view
      wanted=undefined
      plan.required=true
      plan.updates.push('step '+(i+1)+(orbit?': kept the position, radius and direction in the same top view.':
        ': show the same launch and its partial path before discussing the landing.'))
      record(view)
      continue
    }
    const path=pathLabel(steps,i),caption=path??keepCaptions(steps,i)
    if(caption){
      steps[i]=caption
      plan.updates.push('step '+(i+1)+(path?': aligned the labelled route and its start-to-finish arrow.':
        ': centred the free caption inside the scene. Geometry unchanged.'))
    }
    const step=steps[i]!
    const a=step.do
    // 数据不全的普通定义、预告、闲聊、概念辨析不因课名被迫出现实验。
    const previous=steps.slice(0,i)
    // 条件写在第一行，演示在下一行让人先猜。不能在题设旁先画出结果。
    const d=retainCircuit(demandFor(frame,step,previous),known,latest)
    wanted=d
    // Reserved IDs include prepared but unplayed lessons. A question must never reveal those drawings.
    if(frame.kind==='answer'&&a&&'target' in a&&!known.has(a.target)&&(check.reserved?.has(a.target)||check.onBoard.get(a.target)?.type==='chalk')){
      plan.required=true
      miss(i,{kind:'structure',line:step.say,models:[],context:[],conditions:'',zh:frame.view.lecture.locale==='zh',explicit:true},
        'Only use drawings visible at the current cursor. That board id is reserved for another part.',true)
      continue
    }
    if(d?.mismatch) {
      plan.required=true
      miss(i,d,'The learner requested '+d.mismatch.requested+'. Correct the spoken explanation as well as its diagram',true)
      continue
    }
    if((step.beside?.type==='schematic'||opening&&i===0&&a?.type==='write'&&step.beside?.type==='scene')&&!d?.analog&&!broken?.has(i)){record(step);continue}
    const standard=()=>d&&!protective(d,step)?
      together(d,'original',step)?.beside??supplied(d,'original',check,known).action:undefined
    const live=buildFor({frame,known,steps,index:i,latest,id:()=>freshId(used,'live'),d,standard,pending})
    if(live?.missing) {
      plan.required=true
      miss(i,live.missing.d,live.missing.why,live.missing.remove)
      continue
    }
    if(live?.step) {
      wanted=undefined
      steps[i]=live.step
      record(live.step)
      const facts=notice(live.step.beside??live.step.do,known)
      if(facts) {
        plan.required=true
        plan.updates.push('step '+(i+1)+': '+(live.status??'chalk')+' '+facts)
      }
      continue
    }
    const nextGuess=steps.slice(i+1).findIndex((s,k)=>inviteOf(s.do)!==undefined || broken?.get(i+1+k))
    if(!broken?.has(i) && nextGuess>=0 && (!a||safeToKeep.has(a.type)) && steps.slice(i+1,i+1+nextGuess).every(s=>!s.do||safeToKeep.has(s.do.type))) {
      const guess=steps[i+1+nextGuess]!.do
      // 后面的预测只保护它自己的题设，不应挡住另一件事此刻必须要看的图。
      const setup=a?.type==='write' && a.text===step.say && !/画出|绘制|如图|图上|图里|指向|draw |on the figure/i.test(step.say)
      if (!d || !d.explicit || !guess || d.generic || (setup && !d.sight && !d.models.length && !d.analog) ||
        guess.type==='physics' && (d.models.includes(guess.model)||d.analog?.guide===guess.model||
          setup && (selectModels([step.say],[frame.title]).includes(guess.model) ||
            courseViews.some(v=>v.models===guess.model && v.part.test(step.say)))) ||
        guess.type==='plot'&&['function','distribution','wave'].includes(d.kind) || guess.type==='bars'&&d.kind==='distribution' ||
        guess.type==='ray'&&d.kind==='geometry' || ['schematic','circuit'].includes(guess.type)&&d.kind==='wiring' ||
        guess.type==='molecule'&&d.kind==='micro') {
        record(step)
        continue
      }
    }
    const item=showing(a,known)
    const inaccessible=a && 'target' in a && !known.has(a.target) && check.onBoard.has(a.target) &&
      ['tune','show','adjust','rewire','curve','point','area','grow','vector','transform','set','send'].includes(a.type)
    if(inaccessible && !d) {
      plan.required=true
      miss(i,{kind:'process',generic:true,models:[],explicit:true,line:step.say,context:[],conditions:'',zh:frame.view.lecture.locale==='zh'},
        'that drawing is outside the current playback. Draw it at this step instead of referring to it',true)
      continue
    }
    if (broken?.has(i) && (!d || broken.get(i) || protective(d,step))) {
      plan.required=true
      miss(i,d??{kind:'process',models:[],explicit:true,line:step.say,context:[],conditions:'',zh:frame.view.lecture.locale==='zh'},
        'the drawing could not be read',true)
      continue
    }
    if (!d) {
      if (item?.type==='physics' && (a?.type==='physics'||a?.type==='tune') && !deferred.test(step.say)) {
        const conditions=setupText(frame,previous,step)
        if (differs(item,conditions)) {
          const explicit:Demand={kind:'process',line:step.say,context:[frame.title],conditions,models:[item.model],
            explicit:true,zh:frame.view.lecture.locale==='zh'}
          const next=exactExperiment(explicit,item.id)
          if(next.action && a.type==='physics' && !a.guess) {
            const adjusted={ ...a,params:next.action.params }
            if(!checkModel(adjusted).length) {
              steps[i]={...step,do:adjusted}
              plan.updates.push(describe(i,adjusted))
              record(steps[i]!)
              continue
            }
          }
          miss(i,explicit,next.reason??'parameters differ from the stated setup',true)
          continue
        }
      }
      record(step)
      continue
    }
    plan.required=true
    const replace=inaccessible || targeted(a,known,d)
    const own=a && 'id' in a && replace ? a.id:undefined
    const preferred=d.goal?.id
    const id=own??(preferred&&!used.has(preferred)?freshId(used,preferred):freshId(used,'figure'))
    if (item?.type==='physics' && (a?.type==='tune'||a?.type==='physics') && continuation(item,step,d,frame,previous)) {
      record(step)
      continue
    }
    // 猜题也要用当题的参数。不能因为画面暂时遮着，就接受已经确认矛盾的数。
    if(a?.type==='physics' && a.guess && differs(a,setupText(frame,previous,step))) {
      miss(i,d,'Use the original values in the prediction and keep its result hidden.',true)
      continue
    }
    if(!protective(d,step)) {
      const pair=together(d,id,step)
      if (pair && !checkSteps({...check,steps:[pair],onBoard:known}).length) {
        steps[i]=pair
        plan.updates.push(describe(i,pair.beside!)+' + curve')
        record(pair)
        continue
      }
    }
    const suggestion=supplied(d,id,check,known)
    if (item && fits(item,d,suggestion.action,true)) {record(step);continue}
    if (protective(d,step)) {
      // 先猜不看答案。不能用不带遮挡的另一幅图来替换预测，更不能把结果放在它旁边。
      if (inviteOf(a)!==undefined && replace && (d.analog || d.models.length)) {
        miss(i,d,'Keep the invitation on the correct experiment. Do not reveal its result.',true)
      } else record(step)
      continue
    }
    const match=findExisting(d,known,visible,suggestion.action)
    if (!replace && match && !d.sight && latest===match.id && visible.has(match.id) && i-lastPicture===1) {record(step);continue}
    let action:Action|undefined
    if(match && !own) action={type:'show',target:match.id}
    else if(suggestion.action) {
      const offered=suggestion.action
      // 同一接法只移动游标，例如整流的正、负半周。保留前一张图的时间轴和“回到板书”。
      const prior = offered.type==='physics' && offered.at!==undefined && !a ?
        [...known.values()].reverse().find(candidate=>candidate.type==='physics' &&
          (!d.goal?.id || d.goal.id===candidate.id) && sameSettings(candidate,offered)):undefined
      if (prior?.type==='physics' && offered.type==='physics' && !checkModel(prior).length) {
        const change:Action={type:'tune',target:prior.id,at:offered.at}
        if (!checkModel(tuned(prior,change)).length)action=change
      } else if(a?.type==='tune' && item?.type==='physics' && offered.type==='physics' && item.model===offered.model) {
        const change:Action={type:'tune',target:a.target,params:offered.params,at:offered.at}
        const start=known.get(a.target)
        if(start?.type==='physics' && !checkModel(tuned(start,change)).length)action=change
      } else action=!a||!replace ? earlier(steps,i,d,offered)??offered : offered
    }
    if(action){
      steps[i]=!a||replace ? {say:step.say,do:action} : {...step,beside:action}
      plan.updates.push(describe(i,action))
      record(steps[i]!)
      continue
    }
    miss(i,d,suggestion.reason??(replace?'the supplied picture or its parameters do not represent this step':undefined),replace)
  }
  if(!plan.gaps.length&&steps.some(s=>stepActions(s).some(a=>a.type==='chalk'&&a.domain==='circuit'))){
    const {source,context,multiple}=topicOf(frame)
    const note=!multiple&&rcReminder({text:source,context,id:'',zh:frame.view.lecture.locale==='zh'},steps)
    if(note)plan.updates.push(note)
  }
  return plan
}
