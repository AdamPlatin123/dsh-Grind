import type { DiagramAction } from '../types.js'

export type Pair = readonly [string, string]
export interface Links {
  node?: string | undefined
  incoming?: number | undefined
  outgoing?: number | undefined
  pairs: Pair[]
  list: boolean
  unresolved?: boolean
}

const label=String.raw`(?<![A-Za-z0-9_])([A-Za-z]\d{0,2})(?![A-Za-z0-9_])`
const verb=String.raw`(?:指向|指到|传给|转给|发往|传到|到达|送往|发给|发到|转发至|传递给|连到|流向|→|->|points? to|sends? to)`
const node=String.raw`(?:[节结]点|顶点|node|vertex)`
const pair=new RegExp(label+String.raw`\s*(?:(?:的\s*|\.\s*)?(?:next|指针|箭头)?\s*(?:再|又|也|都|还)?\s*)?`+verb+String.raw`\s*`+node+'?'+String.raw`\s*(?=`+label+')','gi')
const from=new RegExp(String.raw`(?:从|由|from\s+)`+String.raw`\s*`+label+String.raw`\s*(?:到|至|to)\s*`+label,'gi')
const and=String.raw`\s*(?:[和与、及]|and)\s*`
const merge=new RegExp(label+and+label+String.raw`\s*(?:的箭头)?(?:都|同时|一起)?\s*`+verb+String.raw`\s*`+node+String.raw`?\s*(?:`+label+'|(它|该点|it))','gi')
const fork=new RegExp(label+String.raw`\s*(?:的箭头)?(?:同时|分别)?\s*`+verb+String.raw`\s*`+label+and+label,'gi')
const numberOf=(s:string|undefined)=>s && '零一二三四五六'.includes(s)?'零一二三四五六'.indexOf(s):s==='两'?2:s?Number(s):undefined

/** 只取明确的起点和终点。先取分叉与合流，防止把 “A 和 B 都指向 C” 读成一条边。 */
export function links(line:string):Links {
  const s=line.normalize('NFKC')
  const name=s.match(new RegExp(node+String.raw`\s*`+label,'i'))?.[1]
  const list=/链表|\.next|next\s*(?:指针|指向)|linked list/i.test(s)
  const incoming=numberOf(s.match(/([一二两三四五六\d])(?:条|个)?(?:入边|箭头(?:都)?指向(?:它|该点))/)?.[1]??s.match(/入度(?:是|为|=)?\s*([一二两三四五六\d])/i)?.[1])
  const outgoing=numberOf(s.match(/([一二两三四五六\d])(?:条|个)?出边/)?.[1]??s.match(/出度(?:是|为|=)?\s*([一二两三四五六\d])/i)?.[1])
  const pairs:Pair[]=[]
  const facts:Links={node:name,list,pairs,incoming,outgoing}
  if (/并非|不是|不能|不再|不要|改为|改成|删[除掉]|移除|反转|交换|未指向|没有|是否|还是|不指向|无向|权重|带权|负权|入栈|出栈|从而|without|either|instead|not |remove|reverse|weight|undirected/i.test(s))return {...facts,unresolved:true}
  function add(a?:string,b?:string) {
    if (!a||!b||a===b){facts.unresolved=true;return}
    if(!pairs.some(([x,y])=>x===a&&y===b))pairs.push([a,b])
  }
  // 重叠的 A → B → C 要让中间节点既当终点又当起点。
  for (const m of s.matchAll(pair)) add(m[1],m[2])
  for (const m of s.matchAll(from)) add(m[1],m[2])
  for (const m of s.matchAll(merge)) {
    const target=m[3]??name
    add(m[1],target); add(m[2],target)
  }
  for (const m of s.matchAll(fork)) {add(m[1],m[2]);add(m[1],m[3])}
  pairs.sort(([a],[b])=>s.indexOf(a)-s.indexOf(b))
  // 关系改变、否定、加权时，不能拿剩下的一半关系当成完整拓扑。
  if(/不再指向|没有指向|改(?:为|成)?指向|改(?:为|接)到|而不|换成|反过来|不指向|(?:边权|权重).{0,6}\d|no longer|does not point|instead|rewir/i.test(s))facts.unresolved=true
  if(list&&pairs.some(([a])=>pairs.filter(([x])=>a===x).length>1))facts.unresolved=true
  return facts
}

/** 屏上读到的是 label，内部 id 叫 B 并不能证明学生能找到 B。 */
export function matchesLinks(a:DiagramAction, requested:Links): boolean {
  const {pairs,node,incoming,outgoing}=requested
  if(requested.unresolved||(!node&&!pairs.length))return false
  const byName=new Map<string,string>()
  for(const n of a.nodes){
    const shown=n.label.trim().normalize('NFKC').replace(/^(?:节点|顶点|结点|node |vertex )\s*/i,'')
    if(byName.has(shown))return false
    byName.set(shown,n.id)
  }
  if(node) {
    const id=byName.get(node)
    if(!id||incoming!==undefined&&a.edges.filter(e=>e.to===id).length!==incoming ||
      outgoing!==undefined&&a.edges.filter(e=>e.from===id).length!==outgoing)return false
  }
  return pairs.every(([u,v])=>a.edges.some(e=>e.from===byName.get(u)&&e.to===byName.get(v)))
}

/** 只补题中明确给出的连线。按层放置，无完整可排的方向时交还导师。 */
export function directed(id:string,f:Links):DiagramAction|undefined{
  const {pairs}=f
  const names=[...new Set(pairs.flat())]
  if(f.unresolved||!pairs.length||names.length>6)return
  const depth=new Map<string,number>()
  for(let i=0;i<names.length;i++) {
    for(const n of names) {
      const into=pairs.filter(([,to])=>n===to).map(([u])=>depth.get(u))
      if(into.every((k):k is number=>k!==undefined))depth.set(n,Math.max(-1,...into)+1)
    }
  }
  // 不把两组互不相干的关系挤成一条流程，避免跨列造成假的交点。
  const group=new Set(names.slice(0,1))
  for (const _ of names)for(const [u,v] of pairs)if(group.has(u)||group.has(v)){group.add(u);group.add(v)}
  if(group.size!==names.length)return
  if(depth.size!==names.length || pairs.some(([u,v])=>depth.get(v)! - depth.get(u)! !== 1))return
  const horizontal=names.length<=3&&Math.max(...depth.values())===names.length-1
  const nodes=names.map((label,i)=>{
    const rank=depth.get(label)!
    const peer=names.slice(0,i).filter(other=>depth.get(other)===rank).length
    return {id:'n'+i,label,row:horizontal?peer:rank,col:horizontal?rank:peer}
  })
  if(nodes.some(n=>n.col>2))return
  const edges=pairs.map(([a,b])=>({from:'n'+names.indexOf(a),to:'n'+names.indexOf(b),...(f.list?{label:'next'}:{})}))
  const graph:DiagramAction={type:'diagram',id,nodes,edges}
  if(matchesLinks(graph,f))return graph
}
