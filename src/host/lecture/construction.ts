/** Only describe tools that can express today's problem. Never put a learner's question into a tool manual. */
import { playedParts, progressOf } from '../../model/lecture/guide.js'
import { stepActions } from '../../model/lecture/types.js'
import { elementsOf } from '../../model/lecture/elements.js'
import type { ChalkDomain } from '../../model/lecture/chalk/types.js'
import { motionKit } from '../../model/lecture/chalk/motion.js'
import { engineOf } from '../../model/lecture/chalk/registry.js'
import { pointedBoard } from '../../model/lecture/visual/pointed-board.js'
import { originalOnly } from '../../model/lecture/chalk/prepare.js'
import { candidates } from '../../model/lecture/chalk/rank.js'
import type { ShelfLesson } from '../../model/lecture/shelf.js'
import { aboutTerms } from '../../model/lecture/physics/choose.js'
import { visualNeed,type VisualKind } from '../../model/lecture/visual/need.js'
import { reliance,sightKind,wordsOnly } from '../../model/lecture/visual/sight.js'
import type { LectureView } from '../../model/lecture/types.js'
import { handsOf } from '../../model/lecture/pending.js'

const language = 'Live board for whiteboard_teach. For a new board only: do={type:"chalk",id,domain,parts:[{kind,id,...}],at?,example?,guess?}. Only FLAT parts with the listed kinds for that domain. For a static sketch outside those laws, use scene/grow (is:"box" for a crate, is:"block" only for joining pieces), never stuff line, text or box parts into motion. Ordinary actions (write, table, plane, ask...) each get a new step.do. '+
  'Then do={type:"revise",target:boardId,add?:[part],set?:[{id,field:value}],drop?:[partId],focus?:[partId],at?,compare?}. Use real ids. Remove incident links too. '+
  'Start a process at:0. Advance at to the frame you explain. Omitted at means final on creation, unchanged on revision. '+
  'If no instance is given set example:true, name it aloud and choose your own data. Never guess missing facts about a specific problem.'
const sweep='For a shared quantity use vars:[{name,value,min,max,step,unit?}] then "$name" as the whole number field. A numeric set updates the linked fields. track:"name" plots the reading as this variable changes. track:true uses the playback clock. No scripts.'
const vary=/同一个|随着|一边|变化|改变|增大|逐步|参数|滑块|时间|运动|速率|速度|斜率|轨迹|比较|对比|调节|随.{1,14}变|var(?:y|iable)|over time|change|compare|motion|velocity|speed|sweep/i

const compare=/联动|同步|并排|两幅|同一参数|同一个变量|两种表示|同一时刻|一边.{1,32}一边|synchroni[sz]|side by side|share (?:a|the) (?:parameter|variable)/i
const paired='For two synchronized views use domain:"linked". Add {kind:"pane",id:"left",use:domainA}, its parts, then {kind:"pane",id:"right",use:domainB} and its parts with pane:"right". Give parts unique ids across views. A shared "$name" or at ties them together. Use equal frame counts for two moving views. No nested panes.'

// Use the same evidence as the board validator. A missing experiment does
// not make the objects or directions optional. Send just the relevant line.
const firstView:Record<VisualKind,string>={
  force:'scene: mark the body, reference frame and the given directions. Name what each velocity is relative to. Put each force on its body.',
  field:'scene or plane: label sources, signs, probe and vector directions separately.',
  space:'scene: show the parts, relative positions and cut or viewing direction.',
  geometry:'plane or scene: mark points and connect them in the stated order. Keep the original positions visible.',
  function:'plot: keep one scale. Label axes, intersections and the interval in question.',
  structure:'diagram or scene: name the objects and show the actual links. A list of names alone cannot show a connection.',
  wiring:'schematic or circuit: show actual terminals and the state of every switch. Distinguish crossings from junctions.',
  bias:'show the actual circuit, characteristic and operating point with units.',
  equivalent:'draw the equivalent circuit, with the same two external terminals and a label for every substitution.',
  wave:'plot the input and output against a shared, labelled time axis.',
  timing:'align transitions and sampling instants on the same time axis.',
  distribution:'plot or bars: show the reference population, scale, cutoff and relevant region.',
  micro:'molecule or scene: make the relevant structure and changes visible. Distinguish a sketch from measured data.',
  timeline:'timeline: show dated events on the same time axis.',
  map:'use only a supported, accurate map. If only the connections are known, label the diagram as schematic.',
  process:'diagram or scene: show the first state and the direction of change. Use show to refer back to it.'
}
function ordinaryView(text:string,near:string[]){
  if(!text||wordsOnly(text)||aboutTerms(text))return ''
  const sight=reliance(text,near)
  const kind=sight?sightKind[sight]:visualNeed(text,near)?.kind
  if(!kind)return ''
  return 'Use the ordinary board for the first dependent step. '+firstView[kind]+
    ' A scene has parts with id and is; y increases downward. If conditions are missing, label only what is known.'
}

export function constructionGuide(view:LectureView|undefined,scope:ShelfLesson,ordinary=true):string {
  const active=view?.lecture.raised?handsOf(view.lecture).at(-1)?.question:undefined
  const question=active??scope.now??scope.ask??view?.lecture.want??scope.title
  if(wordsOnly(question)||aboutTerms(question))return ''
  const covered=new Set(view?.segments.filter(s=>s.kind==='lesson'&&!s.dropped).flatMap(s=>s.covers??[]))
  const point=scope.selected?scope.points?.[scope.selected-1]:scope.points?.find((_,i)=>!covered.has(i+1))
  // The name of an upcoming point can disambiguate "Introduction". A
  // passing word in its definition cannot choose the subject of the lesson.
  const hint=point?.split(/[:：]/,1)[0]
  const lines=[active,scope.now,scope.selected&&point,question,scope.title,!active&&!scope.selected&&hint,scope.segment,scope.topic]
  const selected=new Map<string,string>()
  const together=typeof question==='string'&&compare.test(question)
  let linked=false,anchor=''
  // A short interruption may only say "what if we remove this one?". Follow the
  // actual playhead, never the next prepared passage or the last course title.
  if(view?.lecture.raised&&view.lecture.cursor){
    const played=playedParts(view,progressOf(view).current)
    const board=elementsOf(played,true)
    const hand=handsOf(view.lecture).at(-1)
    const circled=hand?.edit?.target??pointedBoard(played,hand?.asked)
    const crossed=new Set(played.flatMap(p=>p.steps.flatMap(stepActions)).flatMap(a=>a.type==='cross'&&!a.snippet?[a.target]:[]))
    const ids=played.flatMap(p=>p.steps.flatMap(stepActions)).reverse().map(a=>'id' in a?a.id:'target' in a?a.target:'')
    for(const id of circled?[circled]:ids) {
      const scene=board.get(id)
      if(!scene||crossed.has(id))continue
      if(circled||id===ids[0]){
        const verb=scene.type==='chalk'?'revise':scene.type==='physics'?'tune':scene.type==='schematic'?'rewire':undefined
        if(verb)anchor=hand?.edit?'An edited copy is already attached to your first step. Do not repeat it.':
          (circled?'Circled':'Last visible')+' board: '+JSON.stringify({type:verb,target:id})+'. Add only the change. For a recap use show with this target.'
      }
      if(scene?.type!=='chalk')continue
      const engine=engineOf(scene.domain)
      if(scene.domain==='linked'&&!scene.parts.some(p=>p.kind==='feed'&&p.law)){
        linked=true
        for(const p of scene.parts)if(p.kind==='pane'){
          const pane=engineOf(p.use as ChalkDomain)
          if(pane)selected.set(pane.domain,pane.guide)
        }
      }else if(engine)selected.set(scene.domain,engine.guide)
      break
    }
  }
  for(const text of lines) {
    if(!text||typeof text!=='string')continue
    if(selected.size>=2)break
    const [top,second]=candidates({text,context:scope.title,id:'figure',zh:view?.lecture.locale!=='en'})
    if(!top)continue
    selected.set(top.engine.domain,top.engine.guide)
    if(together&&second&&selected.size<2&&top.engine.domain!=='linked'&&second.engine.domain!=='linked')
      selected.set(second.engine.domain,second.engine.guide)
    if(selected.size>=2||!together&&top.score>=3)break
  }
  if(selected.has('motion')){
    const kind=/点电荷|场强|电场|磁场|试探|库仑|charge|field|coulomb/i.test(question)?'field':
      /折射|界面|全反射|入射|光线|ray|refraction|interface/i.test(question)?'light':
      /受力|合力|加速度|下落|牛顿|抛出|小球|force|accelera|projectile/i.test(question)?'body':undefined
    // Give one consistent collection of kinds and units. Never send a
    // completed instance, learner data, a solved number or a predicted result.
    if(kind)selected.set('motion',motionKit[kind])
  }
  if(selected.has('linked')){
    selected.set('circuit',engineOf('circuit')!.guide)
    selected.set('rate','For steady resistor heating or transferred charge set find:"power" or "current" on just the target resistor. Feed its W or A using law:"heat" or "charge". Right parts: curve Q fn:"p*x" xMin:0 xMax:T, probe point f:"Q" x:0, sweep time on:"point" field:"x" from:0 to:T steps:40. T is the given duration in seconds. Use at:0, then 20,40 as you explain.')
  }else if(linked||together&&selected.size)selected.set('linked',paired)
  if(selected.has('circuit'))selected.set('circuit','Use chalk with named terminals for arbitrary branches. No grid layout is needed. Reserve schematic for questions about physical placement or grid wiring. '+selected.get('circuit'))
  const guide=originalOnly.test(question??'')||anchor?language.replace('If no instance is given set example:true, name it aloud and choose your own data.', anchor?'Keep the displayed example unless asked to start over.':'Respect the request for no extra example. Use only the supplied setup.'):language
  if(!selected.size){
    if(anchor)return '\n'+anchor
    if(!ordinary)return ''
    const near=[scope.title,scope.unit,scope.topic].filter((s):s is string=>!!s)
    const board=ordinaryView(question,near)||(!active&&hint&&!wordsOnly(question)?ordinaryView(hint,near):'')
    return board?'\n'+board:''
  }
  const controls=linked||together||vary.test(question??'')?'\n'+sweep:''
  return '\n'+(anchor?anchor+'\n':'')+guide+controls+'\n'+[...selected].map(([domain,guide])=>domain+' — '+guide).join('\n')
}
