/** Negotiate the construction at the current step. Only visible facts can be edited. */
import { reconnectAt } from '../chalk/circuit-change.js'
import { gridConflict, liftSchematic } from '../chalk/circuit-grid.js'
import { checkDCWords, checkDrawing } from '../../circuit/lesson.js'
import { aloudOf } from '../said.js'
import { stageBody } from './chalk-progress.js'
import { comparesRoutes,declareVertices,liftDiagram,statedEdges,startWalk } from './graph-board.js'
import { beside,followCue } from './cue.js'
import { collectorStage } from './collector-stage.js'
import { graphStart } from './graph-start.js'
import { originalOnly, suggest as propose } from '../chalk/prepare.js'
import { inspect,revise } from '../chalk/state.js'
import { trackRange,separateRange } from '../chalk/track.js'
import { panes } from '../chalk/linked-panels.js'
import { summary } from '../chalk/describe.js'
import { choose, type Match } from '../chalk/rank.js'
import type { Chalk, ChalkDomain, Draft, Inquiry, Revise } from '../chalk/types.js'
import { engineOf } from '../chalk/registry.js'
import { aboutTerms } from '../physics/choose.js'
import { handsOf } from '../pending.js'
import { ActionSchema } from '../schema.js'
import { inviteOf } from '../guess.js'
import type { Element } from '../elements.js'
import type { Action, Step } from '../types.js'
import type { Demand, PartContext } from './demand.js'
import { wordsOnly } from './sight.js'
import { held } from './sketch-common.js'

const tag:Record<ChalkDomain,Demand['kind']>={
  graph:'structure',math:'function',motion:'force',signal:'timing',circuit:'wiring',matter:'micro',solid:'space',flow:'process',quantum:'micro',linkage:'space',
  algebra:'structure',phasor:'wiring',exchange:'process',chance:'distribution',wave:'wave',rig:'force',sightline:'geometry',catalyst:'micro',incline:'force',linked:'function',
}
const intro=/^(?:(?:今天|这节课|我们|先|一起来|下节课|稍后|后面|接下来|这[一节段]|你会|很高兴|你好|欢迎|we will|later|welcome|hello|next time).{0,45})(?:介绍|将要|会讲|学习|认识|了解|目标|准备好|课后|介绍一下|回顾一下|下次再|talk about|will learn|will cover)/i
const plain=/翻译|拼写|怎么念|(?:单词|字母|这个词|发音|英文|英语|符号)怎么读|词源|纯定义|只说定义|只讲定义|只要定义|只解释名词|名词解释|术语表|英文怎么说|definition only|only (?:the )?definition|how to pronounce|translate|etymology/i
const drawing=/经过|沿|相交|切线|阴影|围成|箭头|节点|顶点|走到|起点|边权|出边|接到|连接|流向|移动|转动|滑动|时刻|轨迹|方向|作用|瞬间|跨过|夹角|两端|对应|截面|水平|竖直|分量|摆在|网孔|路径|串联|并联|图上|左边|右边|下方|斜率|抵消|相位|波形|发出|交汇|同时|顺序|\b(?:from|connects?|point|follow|towards?|through|between|edge|forces?|flow|against|turns?|crossing|nodes?|intersection|signal)\b/i
const alteration=/改(?:成|为|到|接|变|一下)|加(?:上|一|条|个|入)|去掉|断开|拆掉|删|移除|多一|少一|换(?!乘)|调(?:到|成|高|低)|重新接|反过来|翻转|再(?:把|从|将)|\b(?:change|what if|instead|add|remove|delete|move|replace|swap|modify|reverse|now|raise|lower|starting at)\b/i
const numerical=/[0-9]+(?:[.,]\d+)?\s*(?:[mknuμµMG]?((V|A|Hz|F|H|Ω|N|W|C|T|s|g|m)\b)|[°度米秒伏安欧牛克])|[=＝→↔]|\(\s*[-+]?\d|\d\s*[,，、]\s*[-+]?\d|\b[A-Za-z]\d*\s*[-—>→·↔]\s*[A-Za-z]\d*\b/i
const graphNames=/双向通行|互相直达|双向直达|(?:把|将).{1,48}(?:当作|当成|作为|看成|表示成).{0,8}(?:点|站)|(?:^|[，,;；。！？、])[^,，、。；;！？]{1,12}(?:和|跟|与)[^,，、。；;！？]{1,12}(?:也|都)?(?:直接|可以|能够)?(?:相连|相接|有(?:一条)?边|连起来|双向通行|互相直达)(?=[，,;；。！？、]|$)|(?:连接|指向|有边|连到)\s*[A-Z甲乙丙丁]|\b(?:connects? to|vertices called|nodes named)\b/i
const given=/已知|设有|给(?:出|定)|如题|原题|分别为|取值|设为|初始|读数|邻接表为|from [A-Z]\b|\bgiven\b/i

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

const suggest=(match:Match,q:Inquiry)=>propose(match,q,action=>ActionSchema.safeParse(action).success)

interface Paint {
  step?:Step
  status?:string
  missing?:{d:Demand; why:string; remove:boolean}
}
interface Scope {
  frame:PartContext
  known:ReadonlyMap<string,Element>
  steps:readonly Step[]
  index:number
  latest:string
  id:()=>string
  d:Demand|undefined
  standard:()=>Action|undefined
  pending:Map<string,readonly Draft[]>
}

export function notice(action:Action|undefined,known:ReadonlyMap<string,Element>):string|undefined {
  const item=action&&('id' in action?action:'target' in action?known.get(action.target):undefined)
  if(item?.type!=='chalk')return
  return '#'+item.id+' '+summary(item)
}

function related(text:string,a:Chalk) {
  return a.parts.some(p=>p.id.length>1&&text.includes(p.id))
}

function includesDomain(s:Chalk,need:ChalkDomain){
  return s.domain===need||s.domain==='linked'&&s.parts.some(p=>p.kind==='pane'&&p.use===need)
}

function incompatible(q:Inquiry,s:Chalk):string|undefined {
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
function sceneWith(a:Chalk|Revise,known:ReadonlyMap<string,Element>) {
  if(a.type==='chalk')return inspect(a)
  const prior=known.get(a.target)
  return prior?.type==='chalk'?revise(prior,a):undefined
}

function shape(s:ChalkDomain|undefined,step:Step,zh:boolean):Demand {
  return {kind:s?tag[s]:'structure',line:step.say,models:[],context:[],conditions:'',zh,explicit:true}
}

const ordinary=new Set(['write','derive','table','term','brace','versus','mark','light','fill'])
const incompatibleOld=(a:Action|undefined,domain:ChalkDomain,scope:Scope):boolean=>{
  if(!a||ordinary.has(a.type))return false
  if(inviteOf(a)||!('id' in a))return false
  if(a.type==='diagram')return domain==='graph'||domain==='circuit'||domain==='motion'||domain==='solid'||domain==='signal'
  if(a.type==='picture')return true
  if(a.type==='physics')return domain==='graph' && !['bfs','dfs','dijkstra'].includes(a.model) && !scope.d?.models.includes(a.model)
  return ['math','motion'].includes(domain)?a.type==='timeline':domain==='graph'&&['bars','plane','plot','molecule','circuit','ray'].includes(a.type)
}

function fitsSource(match:Match,q:Inquiry,first:Draft) {
  // A bare concept permits a labelled example. A learner's concrete numbers never license swapping in such an example.
  if(first.do.type==='chalk'&&first.do.example&&(given.test(q.text)||numerical.test(q.text)))return false
  return first.do.type==='revise'||first.do.domain===match.engine.domain
}

/** A tutor can state the setup just after the motivation. Before choosing an
 * example on the tutor's behalf, use that setup. Never take a result, a later
 * exercise, or anything across an interaction. A graph starts with its named
 * vertices only; an edge has to be spoken or drawn on its own step.
 */
function declaredSetup(scope:Scope,match:Match,q:Inquiry):Draft|undefined {
  const domain=match.engine.domain
  if(q.previous||numerical.test(q.text)||given.test(q.text)||graphNames.test(q.text)||scope.frame.kind==='answer')return
  for(const s of scope.steps.slice(scope.index+1,scope.index+4)){
    const t=s.say.trim()
    if(s.do&&!ordinary.has(s.do.type)||inviteOf(s.do)||alteration.test(t)||
      /[?？]|因此|那么|算出|结果|答案|得到|原来|其实|可知|所以|等于|相当于|若|如果|猜|试一试|反过来|再看|另一个例|下一|其余|练习|instead|therefore|result|answer|suppose|what if|predict/i.test(t))return
    if(domain==='graph'){
      const seed=declareVertices(q,t,true)
      if(seed&&!incompatible(q,seed)&&inspect(seed).ok)return {say:t,do:seed}
      if(graphNames.test(t)||numerical.test(t))return
    }else if(numerical.test(t)){
      if(!/举.{0,3}例|比如|譬如|例如|给定|就用|有一|设[有为]?|取|已知|电源|入射角|折射率|for example|let |given|take /i.test(t))return
      const input={...q,text:q.text+'。'+t}
      const example=suggest(match,input)?.steps[0]
      if(!example||!fitsSource(match,input,example)||example.do.type!=='chalk'||example.do.guess||
        example.do.example||incompatible(input,example.do))return
      return {say:t,do:{...example.do,example:true}}
    }
  }
}

export function buildFor(scope:Scope):Paint|undefined {
  const {frame,steps,index,d,known}=scope
  const step=steps[index]!
  const a=step.do
  const {source,context,hand,multiple}=topicOf(frame)
  const zh=frame.view.lecture.locale==='zh'
  // Only the named interruption borrows this edit. Never apply it to another hand or the lecture.
  const edit=index===0?hand?.edit:undefined
  if(edit){
    const base=known.get(edit.target)
    const changed=base?.type==='chalk'?revise(base,edit,zh):undefined
    if(!changed?.ok)return {missing:{d:shape(undefined,step,zh),why:'This edit no longer refers to a visible drawing.',remove:true}}
    const focus=a?.type==='revise'&&a.target===edit.target&&a.focus?.every(id=>changed.scene.parts.some(p=>p.id===id))?a.focus:undefined
    const action=focus?{...edit,focus}:edit
    if(!a||ordinary.has(a.type))return {step:beside(step,action),status:'tried'}
    if(a.type==='show'&&a.target===edit.target||a.type==='revise'&&a.target===edit.target&&!a.add&&!a.set&&!a.drop&&!a.vars)
      return {step:{say:step.say,do:action},status:'tried'}
    if(JSON.stringify(a)===JSON.stringify(edit))return {step}
    return {missing:{d:shape(changed.scene.domain,step,zh),why:'This step already uses the changed copy. Explain its result without a second edit here.',remove:true}}
  }
  if(a?.type==='ask'||a?.type==='cross')return
  const direct=a?.type==='chalk'||a?.type==='revise'
  if(wordsOnly(source)||wordsOnly(hand?.question??frame.view.lecture.want??frame.view.lecture.topic)||plain.test(source)||aboutTerms(source)){
    return direct?{step:{say:step.say}}:undefined
  }
  if(multiple&&!direct)return
  const first=index===0
  const answered=frame.kind==='answer'
  const shown=known.get(scope.latest)
  const requested=a&&'target' in a?known.get(a.target):undefined
  const [section,beat,secondary]=hand?.asked?.at.split(':')??[]
  const picked=section&&beat!==undefined?frame.prior.find(p=>p.id===section)?.steps[Number(beat)]:undefined
  const targetAction=secondary==='v'?picked?.beside:picked?.do
  const atCircle=first&&targetAction?known.get('target' in targetAction?targetAction.target:'id' in targetAction?targetAction.id:''):undefined
  const prior=requested?.type==='chalk'?requested:shown?.type==='chalk'?shown:atCircle?.type==='chalk'?atCircle:
    [...known.values()].reverse().find((e):e is Chalk=>e.type==='chalk')
  const active=prior&&(!scope.latest||shown?.id===prior.id||requested?.id===prior.id)
  const previous=active?prior:undefined
  const opening=answered||!frame.prior.some(s=>s.kind==='lesson')||!!frame.covers?.length
  const fresh=opening&&(first||!scope.latest&&drawing.test(step.say))
  const line=step.say+(a?.type==='write'&&a.text!==step.say?' '+a.text:'')
  const sourceQ:Inquiry={text:source,context,id:'',previous,zh}
  const spoken:Inquiry={...sourceQ,text:line}
  const target=choose(sourceQ)
  const now=choose(spoken)
  const onlyOriginal=originalOnly.test(source)||originalOnly.test(hand?.question??frame.view.lecture.want??'')
  if(onlyOriginal&&a?.type==='chalk'&&a.example)return {step:{say:step.say}}
  const exact=direct?graphStart(a,prior,first&&!answered?source:'',step.say):undefined
  const actual=exact?sceneWith(exact,known):undefined
  if(direct) {
    const kind=a.type==='chalk'?a.domain:prior?.domain??target?.engine.domain
    if(!kind&&a.type==='revise')return {missing:{d:d??shape(undefined,step,zh),why:'Use a visible board id. Future or discarded drawings cannot be edited.',remove:true}}
    if(!kind)return
    // Validate the later pieces of a named problem as well as the first stroke. An
    // announced variation or a student's own change is checked against its new setup.
    const variation=/(?:换个例子|换一道|如果|假如|假设改|不妨改|对比一下|作为对照|改为|改成|现在把.+换|what if|suppose|new example|for comparison|instead)/i
    const strict=!answered&&target&&actual?.ok&&includesDomain(actual.resolved,target.engine.domain)&&(numerical.test(source)||given.test(source)||graphNames.test(source))&&
      !steps.slice(0,index+1).some(s=>variation.test(s.say))
    const why=!actual?'That drawing is outside the current playback.':!actual.ok?actual.issues.join(' '):
      fresh&&target&&!includesDomain(actual.resolved,target.engine.domain)&&target.score>=3&&
      (!now||!includesDomain(actual.resolved,now.engine.domain))?'Use the subject of the current question.':
      strict?incompatible({...sourceQ,previous:undefined},actual.resolved):fresh?incompatible(sourceQ,actual.resolved):undefined
    if(why)return {missing:{d:shape(kind,step,zh),why,remove:true}}
    if(a.type==='revise')scope.pending.delete(a.target)
    if(exact&&exact!==a)return {step:{...step,do:exact},status:'aligned'}
    return {step}
  }
  if(held.test(line)||/(?:先给出|只说|记下|明确|回顾).{0,32}(?:定义|读音)|稍后再|将来再|下一节再|(?:后面|接下来|以后|回头|下一节|下次)(?:我们)?再(?:介绍|讲|看|说|解释|讨论)|next time/i.test(step.say)||plain.test(step.say)||aboutTerms(step.say)||intro.test(step.say)&&!drawing.test(line))return
  if(index>0&&shown?.type==='diagram'&&(!a||ordinary.has(a.type))&&
    (!now||now.engine.domain==='graph')&&comparesRoutes(shown,line))return {step}
  if(index>0&&shown?.type==='physics'&&!d?.mismatch&&!d?.analog?.blocked){
    const stage=collectorStage(shown,steps,index,source,scope.id)
    if(stage)return {step:stage,status:stage===step?'reused':'calculated'}
  }
  const simple=(!a||ordinary.has(a.type))&&!steps.slice(index+1).some(s=>inviteOf(s.do)!==undefined)
  if(!hand&&simple&&previous?.domain==='graph'&&(!now||now.engine.domain==='graph')){
    const walk=startWalk(previous,line)
    if(typeof walk==='string')return {missing:{d:shape('graph',step,zh),why:walk,remove:false}}
    if(walk&&revise(previous,walk,zh).ok)return {step:beside(step,walk),status:'tracing'}
    const edges=statedEdges(previous,line)
    if(edges&&revise(previous,edges,zh).ok){
      scope.pending.delete(previous.id)
      return {step:beside(step,edges),status:'connected'}
    }
  }
  if(!onlyOriginal&&!previous&&simple&&(target??now)?.engine.domain==='graph'&&!numerical.test(source)&&!given.test(source)){
    const seed=declareVertices({...sourceQ,id:'seed'},line)
    if(seed&&!incompatible(sourceQ,seed)&&inspect(seed,zh).ok)
      return {step:beside(step,{...seed,id:scope.id()}),status:'named'}
  }
  const rewired=previous&&simple&&!hand?reconnectAt(previous,line,scope.pending.get(previous.id)):undefined
  if(rewired&&previous&&revise(previous,rewired,zh).ok)return {step:beside(step,rewired),status:'reconnected'}
  if(simple&&previous&&first&&hand){
    const track=trackRange(sourceQ,previous)
    const operation=track?.steps[0]?.do
    if(operation&&ActionSchema.safeParse(operation).success)return {step:beside(step,operation),status:'tracked'}
    if(track?.why)return {missing:{d:shape(previous.domain,step,zh),why:track.why,remove:false}}
  }
  if(simple&&previous&&!hand&&!/[?？]|如果|假设|下一步|之后再|先猜/.test(step.say)){
    const track=trackRange({...spoken,text:step.say},previous)
    const operation=track?.steps[0]?.do
    if(operation&&ActionSchema.safeParse(operation).success)return {step:beside(step,operation),status:'tracked'}
  }
  // “合力已经换了方向，速度还向右” describes a frame, not an instruction
  // to apply a new rightward force. A direct student edit still takes priority.
  const describing=/(?:已经|此时|这时|随之|逐渐|开始|也跟着).{0,5}(?:换|变|反过来)|(?:合力|速度|电流|方向|位移).{0,4}(?:换了|改变了|发生变化)|(?:force|velocity|current) (?:has )?changed/i.test(line)
  // A substitution in the arithmetic changes neither the circuit nor the function.
  const physicalEdit=alteration.test(line.replace(/(?:(?:没有|没|并未|不曾|不会|未曾)(?:改变|更改|改动)|代换|换元|变换(?:积分)?变量|换(?:个|一种)?(?:算法|方法|思路|说法)|加上去|换算|转换成?单位|换句话说)/g,''))
  const lookBack=previous?.domain==='catalyst'&&/(?:再从|换到).{0,12}(?:看|量)|look (?:back|from)/i.test(line)&&!numerical.test(line)
  const editing=!!previous&&(!lookBack&&!describing&&physicalEdit||!!hand&&first&&alteration.test(source))
  if(a?.type==='show'&&requested?.type==='chalk'&&!editing)return {step}
  if(a&&('target' in a||inviteOf(a))&&!ordinary.has(a.type))return
  // No topic-driven picture on a lexical definition, an upcoming assignment, or the setup of an imminent prediction.
  if(steps.slice(index+1).some(s=>inviteOf(s.do)!==undefined)&&!editing)return
  // A subject heading is context, not a request for an unrelated worked example.
  const broad=/^(?:电路|电子技术|电路原理|电路基础|模电|数电|模拟电路|模拟电子技术|数学|物理|计算机(?:科学)?|数据结构|高等数学|线性代数|大学物理|化学|生物化学|工程制图|electronics|circuits?|mathematics|physics|computer science|chemistry)[.。?!？\s]*$/i
  const explicit=fresh&&target&&(!previous||answered)&&(!broad.test(source)||!now&&drawing.test(line)&&target.score>=3)
  const current=explicit?target:now
  if(a?.type==='schematic' && (target?.engine.domain==='circuit'||now?.engine.domain==='circuit'||d?.kind==='wiring')) {
    // Grid-specific instructions must still have a grid to refer to. Never
    // rewrite a saved segment, a prediction or a circuit with pending rewires.
    const wired=steps.slice(index).some(s=>[s.do,s.beside,s.accent].some(move=>
      move?.type==='rewire'&&move.target===a.id))
    if(step.beside||a.guess||a.circuit.hide||checkDrawing(a).length||checkDCWords(a,aloudOf(step.say)))return
    if(!numerical.test(source)&&numerical.test(line)&&gridConflict(a,spoken))return
    const q={...sourceQ,id:a.id}
    const why=gridConflict(a,q)
    if(why)return {missing:{d:d??shape('circuit',step,zh),why,remove:true}}
    if(wired)return {step}
    const built=liftSchematic(a,q)
    if(built&&inspect(built).ok)return {step:{say:step.say,do:built},status:'linked'}
    return {step}
  }
  if(previous&&!editing&&(!a||ordinary.has(a.type))&&(!current||current.engine.domain===previous.domain)){
    const cue=followCue(previous,hand&&first?source+' '+line:line,scope.pending.get(previous.id))
    if(cue)return {step:beside(step,cue),status:'continued'}
    if(!scope.latest&&visibleReference(previous,line,previous.id))
      return {step:beside(step,{type:'show',target:previous.id}),status:'reused'}
    if(scope.latest===previous.id&&visibleReference(previous,line,scope.latest)&&!d?.analog&&!d?.mismatch)return {step}
  }
  if(!current) {
    if(visibleReference(previous,line,scope.latest)&&d&&!editing&&['function','process','structure','wiring'].includes(d.kind))return {step}
    return
  }
  const domain=current.engine.domain
  // Intermediate voltages in a derivation are results, not new sources. The
  // first schematic was already checked. Keep it unless the topology changes.
  if(!d&&domain==='circuit'&&index>0&&(shown?.type==='schematic'||shown?.type==='circuit')&&
    (a?.type==='derive'||a?.type==='write'||!a)&&!physicalEdit&&
    !/另一个|另接|串入|重新|新(?:电路|条件)|假如|假设|如果|another|instead|if we/i.test(line))return {step}
  const same=previous?.domain===domain
  if(domain==='graph'&&(a?.type==='diagram'||shown?.type==='diagram'&&!a&&!previous)) {
    const raw=a?.type==='diagram'?a:shown
    if(raw?.type==='diagram'){
      const continuing=steps.slice(index+1).some(s=>s.do&&'target' in s.do&&s.do.target===raw.id&&['send','set'].includes(s.do.type))
      if(continuing)return {step}
      const lifted=liftDiagram(raw,{...sourceQ,id:a?raw.id:scope.id()},line)
      if(lifted&&inspect(lifted).ok&&!incompatible(sourceQ,lifted)){
        const cue=followCue(lifted,line)
        const display=cue?revise(lifted,cue,zh):undefined
        return {step:{say:step.say,do:display?.ok?display.scene:lifted},status:'linked'}
      }
      // A descriptive label cannot be turned into a cost. Preserve the teacher's diagram.
      if(!numerical.test(source)&&!given.test(source))return a?{step}:undefined
    }
  }
  const mismatch=incompatibleOld(a,domain,scope)
  if(a&&!ordinary.has(a.type)&&!mismatch)return
  if(!d&&!drawing.test(line)&&!editing&&!explicit&&(!now||now.score<3))return
  if(!explicit&&!editing&&same&&scope.latest===previous.id)return {step}
  if(!explicit&&!editing&&!d&&first&&prior)return
  const hard=!!(d?.models.length||d?.device||d?.analog||d?.sight)
  // Existing discipline-specific drawings already cover these conditions. Use a new construction for combinations that need it.
  if(d&&!editing&&!same&&domain!=='graph'&&!mismatch) {
    // Prefer the original board when it already represents the whole setup. An earlier
    // specialized lab is not a substitute for editing a live topology or a shared parameter.
    const standard=scope.standard()
    const build=/(?:改一|改成|改为|移到|拖动|另加|动态|联动|实时|任意|自定|同时调|换成|variable|interactiv|drag|change the)/i.test(source+' '+line)
    const particular=numerical.test(source)&&!numerical.test(line)
    if(!build && standard && (standard.type==='physics'||!particular))return
    if(!build && (d.analog||d.device) && !particular)return
    if(hard&&!explicit&&current.score<3)return
  }
  const named=domain==='graph'&&graphNames.test(line)
  const spokenData=!editing&&(numerical.test(line)||given.test(line)||named)&&now?.engine.domain===domain
  const bare=explicit&&!numerical.test(source)&&!given.test(source)&&!graphNames.test(source)
  const input=bare&&spokenData?{...spoken,text:source+'。'+line}:explicit?sourceQ:spoken
  const id=mismatch&&a&&'id' in a&&a.type!=='picture'?a.id:scope.id()
  const q:Inquiry={...input,id}
  const result=suggest(current,q)
  const normal=result?.steps[0]
  const announced=normal?.do.type==='chalk'&&normal.do.example&&simple&&input===sourceQ?
    declaredSetup(scope,current,q):undefined
  const built=announced??normal
  if(!built||!fitsSource(current,q,built)||named&&built.do.type==='chalk'&&built.do.example){
    if(named&&current.score>=3)return {missing:{d:shape(domain,step,zh),why:'Use the exact named vertices and links from this sentence.',remove:mismatch}}
    if(result?.why&&(!d||editing)&&current.score>=3&&(!same||editing)&&!hard)
      return {missing:{d:shape(domain,step,zh),why:result.why,remove:mismatch}}
    return
  }
  let added=built.do
  const snapshot=sceneWith(added,known)
  if(!snapshot?.ok)return
  if(added.type==='chalk'){
    if(onlyOriginal&&added.example)return {step}
    if(added.example&&same)return scope.latest===previous.id?{step}:undefined
    if(bare&&spokenData&&/(?:例如|比如|例子|举例|譬如|for example|take as an example)/i.test(line))added={...added,example:true}
    if(added.guess) { added={...added};delete added.guess }
    if(!announced&&result&&result.steps.length>1)scope.pending.set(added.id,result.steps.slice(1))
    added=stageBody(added,steps,index,scope.pending)
    // If the first sentence already relies on a matrix, intersection or final time, show that
    // view here. Do not wait for an arbitrary second sentence.
    const cue=followCue(added,line,scope.pending.get(added.id))
    if(cue){
      const advanced=revise(added,cue,zh)
      if(advanced.ok)added=advanced.scene
    }
  }else if(added.add||added.drop||added.set)scope.pending.delete(added.target)
  const final=sceneWith(added,known)
  if(!final?.ok)return
  const why=incompatible(q,final.resolved)
  if(why)return {missing:{d:shape(domain,step,zh),why,remove:mismatch}}
  if(same&&added.type==='chalk'&&!editing&&index>0)return {step}
  const patch=added
  const keep=!!a&&(ordinary.has(a.type)||a.type==='picture')
  const use=patch.type==='chalk'&&patch.example&&!/(?:例如|举.{0,4}例|比如|for example|suppose)/i.test(step.say)
  // The board announces its own example. Never add a stock teacher line or move a hand/question anchor.
  return {step:keep?{...step,beside:patch}:{say:step.say,do:patch},status:use?'example':'constructed'}
}

function visibleReference(scene:Chalk|undefined,text:string,latest:string):boolean {
  return !!scene&&latest===scene.id&&(related(text,scene)||/图中|图上|这一条|这个点|这里|这条边|this (?:node|edge|curve|point)/i.test(text))
}
