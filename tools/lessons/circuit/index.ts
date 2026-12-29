import { topics as topicsOf,lesson,type Pair } from '../labs/cases.js'
import { circuitLesson,dcTopics } from './lessons.js'

export function circuits(){
  const groups:{title:Pair;keys:string[]}[]=[
    {title:['读图','Diagrams'],keys:['quiz','review']},
    {title:['自己接线','DC workbench'],keys:Object.keys(dcTopics)},
    {title:['换路、交流与电机','Transients, AC and motors'],keys:['rcswitch','acphasor','slipmotor']},
    {title:['模拟与数字电路','Analog and digital'],keys:['opamp','diodeload','cmosgate']},
    {title:['相关课堂','Related lessons'],keys:['currentprobe','rcflow','rlcprobe','threephase','rotatingfield','junction']},
  ]
  const topics:Record<string,Pair>={quiz:['电路读图小测','Read a circuit'],review:['原题与错题','Review answers'],...dcTopics}
  for(const key of groups.slice(2).flatMap(g=>g.keys))topics[key]=topicsOf[key]!
  return {
    topics,groups,questions:new Map<string,{missing?:boolean}>(),subject:['电路课堂','Circuits'] as Pair,
    question(_id:string,_zh:boolean):string|undefined{return undefined},
    lesson(id:string,zh:boolean){
      if(id in dcTopics)return circuitLesson(id,zh)
      const draft=lesson(id,zh)
      // 自己试时右侧条件会变。给留在旁边的讲稿标明它记录的是哪一组数。
      const start=draft.steps[0]?.do
      if(start?.type==='write')start.text=(zh?'原题 · ':'Original · ')+start.text
      return draft
    },
  }
}
