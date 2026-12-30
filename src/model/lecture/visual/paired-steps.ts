import { rcStage } from './rc-speech.js'
import { electricPanel } from './electric-panel.js'
import { chanceCounts } from './chance-counts.js'
import { shapeStage } from './shape-map.js'
import { opampStage } from './opamp-scene.js'
import { observationTable } from './observation-table.js'
import { neighbourTable } from './neighbour-table.js'
import type { Inquiry,Chalk } from '../chalk/types.js'
import type { Step } from '../types.js'

// A number read from the current object is not an instruction to build
// a different one. Each adapter must establish the shared data first.
const views=[
  ['math','transform',shapeStage],['motion','field',electricPanel],['chance','counts',chanceCounts],
  ['circuit','amplifier',opampStage],['circuit','capacitor',rcStage]
] as const

interface Context {
  prior:Chalk|undefined
  loop:Chalk|undefined
  answered:boolean
  direct:boolean
  id:()=>string
}
export function pairedStep(q:Inquiry,steps:readonly Step[],index:number,ctx:Context) {
  const {prior,loop,direct}=ctx
  if(!direct&&!ctx.answered&&q.previous?.domain==='catalyst'){
    const result=observationTable(q,steps,index)
    if(result)return {kind:'catalyst',status:'observations',result} as const
  }
  if(!direct&&!steps[index]?.beside&&prior?.domain==='graph'){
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
