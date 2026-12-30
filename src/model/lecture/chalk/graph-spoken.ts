/** A teacher can introduce a small road map by speaking. Use the existing
 * route grammar after removing the example lead-in and travel modifiers.
 * No shortest path, guessed answer, or narration of a possible future edge
 * is evidence of a direct connection. */
import { processFlow, readRoutes } from './graph-routes.js'
import { routeText } from './graph-stops.js'
import type { Network } from './graph-data.js'
import type { Revise } from './types.js'

const example=/^(?:(?:我们)?(?:来看|先看|拿|来|举|用|看)?(?:一个|一组|个)?(?:小|简单的|简单)?例子|例如|举例(?:来说)?|譬如|比如(?:说)?|比方说|假定)\s*[,，:：。]?\s*/u
const traffic=/(?:双向|单向)(?:通行|通车|行驶|直达|道路|通道)|互通|直达|通往|坐车|乘车|搭车|坐公交|乘公交|搭公交/u
const uncertain=/[?？吗呢]|能否|会不会|是否|还没|不能|没有|也许|可否|如果|假如|若是|假设|变为|变成|改成|换成|下一步|想象|不通|未通|或许|可能|将来|计划|甚至|路径|可达|绕路|换乘|转车|经由|途经|中转(?!站|场|区|厅|口)|先到|然后到|经过|再到|接着到|最后到|遍历|最短|最快|最少|几条|几站|猜|答案|结果|说明|所以|只要|不是|不一定|似乎|或者|删|断开/u
export function spokenRoutes(line:string){
  if(line.length>800||uncertain.test(line)||processFlow.test(line))return
  const text=routeText(line).replace(example,'')
  if(!traffic.test(text))return
  const normalized=text
    .replace(/(?:也|都|还|均)?\s*(?:可以|能够|可|能)?\s*(双向(?:通行|通车|行驶))/gu,'$1')
    .replace(/(?:坐|搭|乘)(?:公交车?|巴士|班车|地铁|车)\s*(?:也|还|都)?\s*(?:可以|能够|能|可)?\s*(?:直接)?(?:到达|去往|到|去|直达|开往|通往)/gu,'直达')
  const route=readRoutes(normalized)
  if(!route||route.error||route.query||!route.links.length||route.links.some(l=>l.weight!==undefined))return
  return route
}

// Only the explicitly stated arrow is the premise. “方向是 E→F 吗？”
// asks for that arrow itself and must not be answered on the board.
const stop=String.raw`([\p{L}\d_·]{1,22}?)`
const premise=new RegExp(String.raw`^(?:如果|假如|假设|若|现在|这时)?\s*(?:把|将|让)?\s*${stop}\s*(?:和|跟|与|、)\s*${stop}\s*(?:之间|间)?(?:的|这条|的这条)?(?:边|路|线路|道路|通道)?\s*(?:变成|变为|改成|改为|换成|换为)\s*(?:单行道|单向路|单向通道|单向通行|有向边|单向边)\s*[,:]\s*(?:方向为|只允许|只准|只能|仅允许)?\s*${stop}\s*(→|←|到|去|至|通往)\s*${stop}\s*(?:呢|又如何|会怎样|会如何|会发生什么)?[?!？。！]?$`,'u')
export function directionPremise(target:string,g:Network,line:string):Revise|undefined{
  if(g.algorithm!=='none'||g.walk?.property)return
  const text=routeText(line)
  if(/[?？]$/.test(text)&&!/(?:呢|又如何|会怎样|会如何|会发生什么)[?？]$/.test(text))return
  const m=premise.exec(text)
  if(!m)return
  const [,a,b,first,arrow,second]=m
  const from=arrow==='←'?second:first,to=arrow==='←'?first:second
  if(a===b||!(a===from&&b===to||b===from&&a===to))return
  const u=g.vertices.findIndex(v=>v.name===from),v=g.vertices.findIndex(p=>p.name===to)
  if(u<0||v<0)return
  const links=g.edges.filter(e=>e.u===u&&e.v===v||e.u===v&&e.v===u)
  const edge=links[0]
  if(links.length!==1||!edge||edge.directed)return
  return {type:'revise',target,at:0,focus:[edge.id],set:[{id:edge.id,from:g.vertices[u]!.id,to:g.vertices[v]!.id,directed:true}]}
}
