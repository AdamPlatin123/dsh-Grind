/** 区分教师主动向前演的瞬时读数和题设。不能把游标所在的数写回实验输入。 */
import { checkModel, modelOf, settings } from '../physics/registry.js'
import { selectModels } from '../physics/choose.js'
import type { PhysicsAction, Step } from '../types.js'
import { analogModel, analogTopic } from './analog.js'
import { atRequestedStop, bind, paramsAgree, qualitative } from './conditions.js'
import type { Demand, PartContext } from './demand.js'
import { courseViews } from './need-course.js'
import { handsOf } from '../pending.js'

const numbers=/[\d０-９]|[cC][₈₁]|[一二两三四五]\s*(?:分子|个(?:分子)?)?\s*(?:游离的?)?(?:葡萄糖|丙酮酸|乙酰辅酶)|(?:零|[一二三四五六七八九十百千万])(?:[毫微千]?[伏安欧克米]|度)/
const switched=/(?:换用|换成|改为|改成|调[到成]|增[加大]到|降[为到]|加到|翻倍|减半|移除|加倍|去掉|升到|翻一番|提高到|恢复|改到|reduce|increase|double|halve|change|replace|remove|switch|set .+ to)/i
const possibleReading=/(?:此刻|此时|眼下|现在|刚才|读数|光标|游标|扫到|停在|最高点|最低点|峰值处|对应|瞬间|这一刻|at this point|cursor|instant|here |now )/i
const hard=/(?:反相(?:放大|比例|运放|运算)|同相(?:放大|比例|运放|运算)|半波整流|桥式整流|全波整流|共集(?:放大|电路)|共射.{0,7}小信号|(?:微变|小信号)等效|直流负载线|分压偏置|反相端接地|(?:正端|同相端).{0,2}接地|(?:half|full)[- ]wave|common[- ](?:collector|emitter)|inverting (?:amplifier|op.amp)|small[- ]signal|voltage divider bias)/i
function directlyNamed(frame:PartContext, a:PhysicsAction):boolean {
  const spec=modelOf(a.model)!
  const focus=frame.covers?.length===1?frame.points[frame.covers[0]!-1]:undefined
  const titles=[focus,frame.title,frame.lesson?.title,frame.lesson?.en,frame.view.lecture.topic]
  return titles.some(t=>t && [spec.title,spec.en].includes(t)) ||
    selectModels(titles,frame.subject).includes(a.model)
}

function topicConflict(a:PhysicsAction,step:Step,d:Demand):boolean {
  // 呼吸链的局部转子已经显示回流角度。讲整圈产量或催化位点才需要切到合酶剖面。
  if(a.model==='respchain' && d.models[0]==='atprotor' && step.do?.type==='tune' &&
     (a.focus==='angle'||a.focus==='back') && /回流|回到基质|return through|flow back/i.test(d.line) &&
     !/催化|构象|释放|合成.{0,5}ATP|整圈|catalytic|conformation|produce|release|whole turn/i.test(d.line))return false
  if(d.models.length && !d.models.includes(a.model) && courseViews.some(v=>v.models===d.models[0] && v.object.test(d.line)))return true
  if(!d.analog)return false
  const direct=analogTopic(step.say,d.conditions)
  if(!direct || !hard.test(step.say)) return false
  if(direct.blocked) return true
  if(a.model===direct.guide)return settings(modelOf(a.model)!,a).mode!==direct.mode
  if(a.model==='cescope' && direct.kind==='bias')return false
  return !direct.models.includes(a.model)
}

// 预测动作的 say 在揭晓时才读。几何投影、杆压等推导量不能变成第二组题设。
function predictionInputs(step:Step):string {
  const {say,do:a}=step
  if(a?.type!=='physics'||!a.guess)return say
  if(a.model==='slidercrank') {
    return say.split(/(?<=[。！？]|[.!?](?=\s|$))/).filter(s=>
      !/水平投影|杆压|杆力|rod (?:compression|projects)|projection of/i.test(s)||
      /半径|曲柄长|连杆长|转速|推力|radius|rod length|rpm|push/i.test(s)).join(' ').replace(/^(\s*)半径(?=\s*[\d=])/,'$1曲柄半径')
  }
  if(a.model==='shafttwist') {
    // 只有单位变了而量不变时才认作换算；换成不同的扭矩仍然退回。
    return say.replace(/([−+-]?\d+(?:\.\d+)?)\s*N[·⋅ ]m\s*(?:要|先|要先)?换成\s*([−+-]?\d+(?:\.\d+)?)\s*N[·⋅ ]mm\b/g,
      (s:string,before:string,after:string)=>Number(before.replace('−','-'))*1000===Number(after.replace('−','-'))?s.replace('换成','折合'):s)
  }
  return say
}

/** 题目指定的条件只来自当前提问和已讲过的题设。不要拿未来讲稿或另一个人的答案来比。 */
export function setupText(frame:PartContext, previous:readonly Step[], line:Step):string {
  const question = frame.kind==='answer' ? handsOf(frame.view.lecture).filter(q=>frame.replyTo?.includes(q.id)) : []
  const at = frame.covers?.length===1 ? frame.covers[0] : question[0]?.point
  const inputs=[frame.view.lecture.topic,frame.lesson?.ask,at?frame.points[at-1]:undefined,frame.title]
  if(question.length===1)inputs.push(question[0]?.question)
  if(line.do?.type!=='tune') {
    const prefix=previous.slice(previous.findLastIndex(s=>s.do?.type==='tune'||s.do?.type==='physics')+1)
    for(const s of prefix) if(!s.do||s.do.type==='write')inputs.push(s.say,s.do?.text)
    if(!possibleReading.test(line.say)||/[=＝]|给定|已知|设为|given/i.test(line.say))inputs.push(predictionInputs(line))
  }
  return [...new Set(inputs.filter((s):s is string=>!!s && numbers.test(s)))].join('\n')
}

export function continuation(a:PhysicsAction,step:Step,d:Demand,frame:PartContext,previous:Step[]):boolean {
  if (checkModel(a).length || topicConflict(a,step,d) || !atRequestedStop(a,d)) return false
  const tuning=step.do?.type==='tune'
  // 用已选且能演的实验解释它自己的局部量（如反向传播的局部导数），不能单凭“导数”两个字换成割线。
  if (!tuning && !directlyNamed(frame,a))return false
  const nameHere = /画(?:出|一|个|这|图)|改画|换成.{0,8}图|图示|看图(?!里|中)|请看|示意图|原理图|波形图|传输曲线|电路图|draw |instead (?!of )|plot the |sketch /i.test(step.say)
  // 导师明确点名了合法的局部读数，例如整流电路的二极管压降。器件名不能替代整个实验。
  const named = !!a.focus && !nameHere && !hard.test(step.say) && (tuning || !!a.guess)
  if (d.generic && !named || d.goal?.with && modelOf(d.goal.with) && d.goal.with!==a.model) return false
  if (d.sight && !d.models.includes(a.model) && !d.analog && !named &&
      /^(?:resistor|junction|node|direction|dot|tail|range)$/.test(d.sight)) return false
  if (d.analog) {
    const {guide,mode,models,blocked}=d.analog
    if (!analogModel(a.model) || blocked && (!named || analogTopic(step.say,d.conditions)?.blocked))return false
    // tune 也要检查实际接法。上一张图即使被点名，也不能用反相电路讲同相。
    if (a.model===guide && !named) return settings(modelOf(a.model)!,a).mode===mode && qualitative(d)
    const hasQ = a.model==='cescope' && guide==='bjtguide' && mode===1
    if (!models.includes(a.model) && !hasQ && !named) return false
    if (!tuning && !a.guess && !a.params?.length) return false
  } else if (!named && (d.explicit || d.kind==='wiring' && /串联|并联|支路|接线|灯泡|series|parallel/i.test(step.say))) {
    const local=selectModels([step.say],[frame.title,frame.view.lecture.topic,...frame.subject])
    if (nameHere && !local.includes(a.model) && !d.models.includes(a.model) || analogModel(a.model) && !local.includes(a.model)) return false
  }
  const original=setupText(frame,previous,step)
  if (tuning && switched.test(step.say)) {
    // 只核对“改变的参数”，瞬时读数不在这里反推。
    const t=step.do!
    if (t.type!=='tune'||!t.params?.length||possibleReading.test(step.say)) return true
    const b=bind(a.model,step.say)
    const touched=b.params.filter(p=>t.params?.some(e=>e.key===p.key))
    return !touched.length||paramsAgree(a,{status:'partial',params:touched})
  }
  if (d.goal?.with===a.model && d.goal.at!==undefined && a.at!==d.goal.at) return false
  return !original || paramsAgree(a,bind(a.model,original))
}
