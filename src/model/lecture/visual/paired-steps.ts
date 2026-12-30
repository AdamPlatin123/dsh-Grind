import { rcStage } from './rc-speech.js'
import { electricPanel } from './electric-panel.js'
import { chanceCounts } from './chance-counts.js'
import { shapeStage } from './shape-map.js'
import { opampStage } from './opamp-scene.js'
import { observationTable } from './observation-table.js'
import { movingFrame } from './moving-frame.js'
import { graphDegree } from './graph-degree.js'
import { elementsOf } from '../elements.js'
import { neighbourTable } from './neighbour-table.js'
import type { Inquiry,Chalk } from '../chalk/types.js'
import type { Step,Segment } from '../types.js'

// A number read from the current object is not an instruction to build
// a different one. Each adapter must establish the shared data first.
const views=[
  ['math','transform',shapeStage],['motion','field',electricPanel],['chance','counts',chanceCounts],
  ['circuit','amplifier',opampStage],['circuit','capacitor',rcStage]
] as const

interface Context {
  history:Segment[]
  prior:Chalk|undefined
  loop:Chalk|undefined
  answered:boolean
  direct:boolean
  id:()=>string
}
export function pairedStep(q:Inquiry,steps:readonly Step[],index:number,ctx:Context) {
  const {prior,loop,direct}=ctx
  if(index===0&&!direct&&!prior&&!ctx.answered&&!ctx.history.length){
    const result=movingFrame(q,steps[index]!,ctx.id)
    if(result)return {kind:'motion',status:'setup',result} as const
  }
  if(!direct&&!ctx.answered&&q.previous?.domain==='catalyst'){
    const result=observationTable(q,steps,index)
    if(result)return {kind:'catalyst',status:'observations',result} as const
  }
  if(!direct&&!steps[index]?.beside&&prior?.domain==='graph'){
    const source=ctx.answered?elementsOf(ctx.history,true).get(prior.id):undefined
    const check=graphDegree(prior,steps,index,q.zh,source?.type==='chalk'?source:undefined)
    if(check)return {kind:'graph',status:'degree',result:check} as const
    const result=neighbourTable(prior,steps,index,q.zh)
    if(result)return {kind:'graph',status:'neighbours',result} as const
  }
  for(const [kind,status,adapt] of views){
    if(direct&&kind==='chance')continue
    const input=status==='amplifier'&&loop!==q.previous?{...q,previous:loop}:q
    const result=adapt(input,steps,index,ctx.id)
    if(result)return {kind,status,result}
  }
}
