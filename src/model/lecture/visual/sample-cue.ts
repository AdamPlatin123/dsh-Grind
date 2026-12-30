import { inspect,revise } from '../chalk/state.js'
import { frameForSample } from '../chalk/signal-network.js'
import { spokenProduct } from '../chalk/signal-samples.js'
import type { Chalk, Revise } from '../chalk/types.js'

/** A spoken sample number is an index, not an animation frame. An
 * unambiguous pair may move the cursor. No arithmetic uttered after the
 * labels is used as a new sample or a value for the output. */
export function productCue(s:Chalk,speech:string):Revise|undefined{
  if(s.domain!=='signal'||/[?？]|要是|如果|还没|假设|稍后|先不|准备|改成|换成|预测|猜|what if|suppose|not yet/i.test(speech))return
  const ops=s.parts.filter(p=>p.kind==='conv')
  if(ops.length!==1)return
  const out=ops[0]!
  const text=speech.normalize('NFKC').replace(/[−–]/g,'-')
  const refs=text.match(/\b[a-z][_a-z0-9]*\s*\[\s*[+-]?\d+\s*\]/ig)??[]
  const indices=text.match(/\bn\s*(?:=|为|是|取)\s*[+-]?\d+(?![\d.\/])/ig)??[]
  const byId=refs.filter(ref=>ref.split('[')[0]!.trim().toLowerCase()===out.id.toLowerCase())
  const targets=[...byId,...indices].map(v=>Number(v.match(/[+-]?\d+\s*\]?\s*$/)?.[0]?.replace(/\s|\]/g,'')))
  if(new Set(targets).size>1)return
  const sum=/两项相加|合起来|加起来|相加|求和|总共|合计|累加|最后得到|总和|adding|sum of|together/i.test(text)
  const pairing=refs.length-byId.length===2&&/配|乘|对应|组成|贡献|相遇|重叠|乘积|[×*]|pair|times|contribut|product|multipl/i.test(text)
  if(!pairing&&!targets.length&&!(out.column&&sum))return
  const snap=inspect(s)
  if(!snap.ok)return
  try{
    if(pairing){
      const pair=spokenProduct(snap.resolved,out,[...refs.filter(r=>!byId.includes(r)),...targets.map(n=>'n='+n)].join(' '))
      return revise(s,pair).ok?pair:undefined
    }
    const at=targets.length?frameForSample(snap.resolved,targets[0]!):s.at
    if(!out.column&&at===(s.at??snap.study.end))return
    if(out.column&&at===s.at&&!sum&&!targets.length)return
    const patch:Revise={type:'revise',target:s.id,at,focus:[out.id]}
    if(out.column)patch.set=[{id:out.id,column:false}]
    return revise(s,patch).ok?patch:undefined
  }catch{return}
}
