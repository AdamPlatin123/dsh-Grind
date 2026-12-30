import type { Step } from '../types.js'
import { net } from '../chalk/circuit-net.js'

/** Branches can be laid out differently on a second screen. Refer to their
 * actual junctions, never the tutor's imagined top and bottom of a sketch.
 * Only conventional current from one unambiguous DC supply to passive loads. */
export function terminalNames(steps:Step[]):Step[] {
  const scene=steps[0]?.do
  if(scene?.type!=='chalk'||scene.domain!=='circuit'||scene.guess||scene.vars?.length||
    !steps.some(s=>/(?:上下|左右|分[成流开为]|分岔|汇合|合起)/.test(s.say)))return steps
  let circuit
  try { circuit=net(scene) } catch { return steps }
  const {edges,nodes}=circuit
  const source=edges.find(e=>e.kind==='source')
  if(!source||!source.value||nodes.length!==2||edges.length<3||
    !nodes.every(v=>/^[\p{L}\d_]{1,10}$/u.test(v))||
    edges.some(e=>e.a===e.b||e!==source&&(e.kind!=='resistor'||e.value<=0)))return steps
  const [a,b]=source.value>0?[source.a,source.b]:[source.b,source.a]
  let out:Step[]|undefined
  for(const [i,step] of steps.entries()){
    const doIt=step.do
    if(step.beside||step.accent||i&&doIt&&!['write','term','derive','show','mark'].includes(doIt.type))break
    if(doIt&&'target' in doIt&&doIt.target!==scene.id)break
    if(/电子|反向|倒过来|假如|假设|假定|如果|假想|串联|[?？]|轮流|交换|改接|接反|电流源/.test(step.say))continue
    let say=step.say.replace(/(?:上下|左右)(?:这)?两个(端点|结点|节点|接线柱)(?=之间|间|上|处|相连|分别)/g,
      '两个$1 '+a+' 和 '+b+' ')
    // Keep named poles and other spatial references intact. A direction is
    // replaceable only at a split or a reunion, never at the resistor itself.
    if(/电流/.test(say)){
      say=say.replace(/(?:上|下|左|右)(?:方|面|边|侧)(?:的?这?个?(?:分叉点|节点|结点|端点|点))?(?=(?:就|会|再|处|开始)?分(?:叉|岔|成|流|开|为))/g,'节点 '+a+' ')
        .replace(/(在|到)?(?:上|下|左|右)(?:方|面|边|侧)(?:的?这?个?(?:汇合点|节点|结点|端点|点))?(?=(?:又|再|重新|才|就)?(?:汇合|汇到|合起|合流))/g,
          (_,prep:string|undefined)=>(prep??'在')+'节点 '+b+' ')
    }
    if(say!==step.say&&say.length<=400){
      out??=steps.slice()
      out[i]={...step,say:say.trimEnd()}
    }
  }
  return out??steps
}
