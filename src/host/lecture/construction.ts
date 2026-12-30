/** Only describe tools that can express today's problem. Never put a learner's question into a tool manual. */
import { candidates } from '../../model/lecture/chalk/rank.js'
import type { ShelfLesson } from '../../model/lecture/shelf.js'
import { aboutTerms } from '../../model/lecture/physics/choose.js'
import { wordsOnly } from '../../model/lecture/visual/sight.js'
import type { LectureView } from '../../model/lecture/types.js'
import { handsOf } from '../../model/lecture/pending.js'

const language = 'Live board actions for whiteboard_teach. Each step has say and one do. '+
  'Start with {type:"chalk",id,domain,parts:[{id,kind,...}],title?,example?,focus?:[partId],at?,guess?}. '+
  'Use {type:"revise",target:boardId,add?:[part],set?:[{id,field:value}],drop?:[partId],focus?:[partId],at?,compare?} to continue. '+
  'Connect by named references. Use the actual property name for field. Remove incident links together. at is a zero-based step. '+
  'For shared numbers add vars:[{name,value,min,max,step,unit?}] and use "$name" as the whole numeric property. No scripts. '+
  'If no instance is given set example:true, name it aloud and choose your own data. Keep a prediction in guess only if that view computes it. '+
  'Use the same ids on follow-ups. The tool returns exact facts for subsequent steps.'

export function constructionGuide(view:LectureView|undefined,scope:ShelfLesson):string {
  const active=view?.lecture.raised?handsOf(view.lecture).at(-1)?.question:undefined
  const question=active??scope.now??scope.ask??view?.lecture.want??scope.title
  if(wordsOnly(question)||aboutTerms(question))return ''
  const lines=[active,scope.now,scope.selected&&scope.points?.[scope.selected-1],question,scope.title,scope.segment,scope.topic]
  const selected=new Map<string,string>()
  for(const text of lines) {
    if(!text||typeof text!=='string')continue
    const [top]=candidates({text,context:scope.title,id:'figure',zh:view?.lecture.locale!=='en'})
    if(!top)continue
    selected.set(top.engine.domain,top.engine.guide)
    if(selected.size===2||top.score>=3)break
  }
  return selected.size?'\n'+language+'\n'+[...selected].map(([domain,guide])=>domain+' — '+guide).join('\n'):''
}
