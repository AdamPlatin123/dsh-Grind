/** Only describe tools that can express today's problem. Never put a learner's question into a tool manual. */
import { playedParts, progressOf } from '../../model/lecture/guide.js'
import { stepActions } from '../../model/lecture/types.js'
import { elementsOf } from '../../model/lecture/elements.js'
import type { ChalkDomain } from '../../model/lecture/chalk/types.js'
import { engineOf } from '../../model/lecture/chalk/registry.js'
import { originalOnly } from '../../model/lecture/chalk/prepare.js'
import { candidates } from '../../model/lecture/chalk/rank.js'
import type { ShelfLesson } from '../../model/lecture/shelf.js'
import { aboutTerms } from '../../model/lecture/physics/choose.js'
import { wordsOnly } from '../../model/lecture/visual/sight.js'
import type { LectureView } from '../../model/lecture/types.js'
import { handsOf } from '../../model/lecture/pending.js'

const language = 'Live board for whiteboard_teach. step = {say,do}. Build with {type:"chalk",id,domain,parts:[{kind,id,...}],title?,example?,focus?:[partId],at?,guess?}. '+
  'Keep this drawing: {type:"revise",target:boardId,add?:[part],set?:[{id,field:value}],drop?:[partId],focus?:[partId],at?,compare?}. Use actual field names. Remove incident links too. '+
  'at is a frame index. Without it creation ends at the last frame and revision keeps the cursor. Use at:0 to start, then advance to the moment you explain. '+
  'If no instance is given set example:true, name it aloud and choose your own data. Never guess missing facts about a specific problem.'
const sweep='For a shared quantity use vars:[{name,value,min,max,step,unit?}] then "$name" as the whole number field. A numeric set updates the linked fields. track:"name" plots the reading as this variable changes. track:true uses the playback clock. No scripts.'
const vary=/同一个|随着|一边|变化|改变|增大|逐步|参数|滑块|时间|运动|速率|速度|斜率|轨迹|比较|对比|调节|随.{1,14}变|var(?:y|iable)|over time|change|compare|motion|velocity|speed|sweep/i

const compare=/联动|同步|并排|两幅|同一参数|同一个变量|两种表示|同一时刻|一边.{1,32}一边|synchroni[sz]|side by side|share (?:a|the) (?:parameter|variable)/i
const paired='For two synchronized views use domain:"linked". Add {kind:"pane",id:"left",use:domainA}, its parts, then {kind:"pane",id:"right",use:domainB} and its parts with pane:"right". Give parts unique ids across views. A shared "$name" or at ties them together. Use equal frame counts for two moving views. No nested panes.'

export function constructionGuide(view:LectureView|undefined,scope:ShelfLesson):string {
  const active=view?.lecture.raised?handsOf(view.lecture).at(-1)?.question:undefined
  const question=active??scope.now??scope.ask??view?.lecture.want??scope.title
  if(wordsOnly(question)||aboutTerms(question))return ''
  const lines=[active,scope.now,scope.selected&&scope.points?.[scope.selected-1],question,scope.title,scope.segment,scope.topic]
  const selected=new Map<string,string>()
  const together=typeof question==='string'&&compare.test(question)
  let linked=false
  // A short interruption may only say "what if we remove this one?". Follow the
  // actual playhead, never the next prepared passage or the last course title.
  if(view?.lecture.raised&&view.lecture.cursor){
    const played=playedParts(view,progressOf(view).current)
    const board=elementsOf(played,true)
    const strokes=played.flatMap(p=>p.steps.flatMap(stepActions))
    for(const a of strokes.reverse()){
      const scene=board.get('id' in a?a.id:'target' in a?a.target:'')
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
  if(selected.has('linked')){
    selected.set('circuit',engineOf('circuit')!.guide)
    selected.set('rate','For steady resistor heating or transferred charge set find:"power" or "current" on just the target resistor. Feed its W or A using law:"heat" or "charge". Right parts: curve Q fn:"p*x" xMin:0 xMax:T, probe point f:"Q" x:0, sweep time on:"point" field:"x" from:0 to:T steps:40. T is the given duration in seconds. Use at:0, then 20,40 as you explain.')
  }else if(linked||together&&selected.size)selected.set('linked',paired)
  if(selected.has('circuit'))selected.set('circuit','Use chalk with named terminals for arbitrary branches. No grid layout is needed. Reserve schematic for questions about physical placement or grid wiring. '+selected.get('circuit'))
  const guide=originalOnly.test(question??'')?language.replace('If no instance is given set example:true, name it aloud and choose your own data.', 'Respect the request for no extra example. Use only the supplied setup.'):language
  if(!selected.size)return ''
  const controls=linked||together||vary.test(question??'')?'\n'+sweep:''
  return '\n'+guide+controls+'\n'+[...selected].map(([domain,guide])=>domain+' — '+guide).join('\n')
}
