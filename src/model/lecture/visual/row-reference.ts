/** A matrix row is selected by ordinal, never by the first number in
 * its contents. Its columns follow vertex order; list entries follow the
 * adjacency order used by the drawing and the traversal. */
import { cell,checkGraph,network,uniqueId,type Network } from '../chalk/graph-data.js'
import { substitute } from '../chalk/graph-edit.js'
import type { Chalk,Revise } from '../chalk/types.js'

const row=/第\s*([一二三四五六七八九十两零\d]{1,4})\s*行|\brow\s*#?\s*(\d{1,3})\b/giu
const plain=(line:string)=>line.replace(/[*$`]/g,'').replace(/\\(?:right)?arrow|\\to|->/gu,'→')
const matrix=/矩阵|方阵|matrix/i
const list=/邻接表|链表|邻居表|链上|的链|挂在|adjacency list/i
const unsafe=/[?？]|以后再|下一步|等一下|如果|假如|将会|现在试|先猜|猜猜|先想|删|改成|改为|加边|加一条|补边|新增|断开|换掉|反过来|移除|去掉|连上|接上|猜一|会怎样|\b(?:guess|remove|delete|add|change|predict)\b/i
export const mentionsRow=(line:string)=>/第\s*[一二三四五六七八九十两零\d]+\s*行|\brow\s*#?\s*\d|(?:邻接矩阵|邻接表|方阵|矩阵里|adjacency (?:matrix|list)).{0,60}(?:第\s*[ij]\s*行|[\[［]\s*\d)/iu.test(plain(line))
function ordinal(s:string){
  if(/^\d+$/.test(s))return Number(s)
  const n=(v:string)=>v.length===1?'零一二三四五六七八九'.indexOf(v==='两'?'二':v):-1
  const [a,b,extra]=s.split('十')
  if(extra!==undefined||!a&&b===undefined||a&&n(a)<0||b&&n(b)<0)return -1
  return b===undefined?n(a!):(a?n(a):1)*10+(b?n(b):0)
}

export function rowFocus(scene:Chalk,g:Network,ids:string[],line:string):Revise{
  const table=matrix.test(line),chain=list.test(line)
  const view=table&&chain?'both':table?'matrix':chain?'list':g.view
  const out:Revise={type:'revise',target:scene.id,focus:ids}
  if(g.view!=='both'&&view!==g.view){
    if(g.walk)out.set=[{id:g.walk.id,view}]
    else {
      const id=uniqueId(new Set(scene.parts.map(p=>p.id)),'rows')
      out.add=[{kind:'walk',id,view,algorithm:'none',directed:g.directed}]
    }
  }
  return out
}

export function rowReference(scene:Chalk,line:string):Revise|undefined{
  if(scene.domain!=='graph'||scene.guess||line.length>1800||!mentionsRow(line)||unsafe.test(line))return
  const s=plain(line),resolved=substitute(scene)
  if(checkGraph(resolved).length)return
  const g=network(resolved)
  if(!matrix.test(s)&&!list.test(s)&&g.view==='graph')return
  const indices=new Set(Array.from(s.matchAll(row),m=>ordinal(m[1]??m[2]!)-1))
  if(indices.size!==1)return
  const i=[...indices][0]!,v=g.vertices[i]
  if(!v)return
  const columns=g.vertices.map((_,j)=>cell(g,i,j).text)
  for(const m of s.matchAll(/[\[［【]([^\]］】\n]{1,240})[\]］】]/gu)){
    const values=m[1]!.trim().split(/(?:\s*[,、，]\s*|\s+)/u)
    if(values.length!==columns.length||values.some((n,j)=>n!==columns[j]))return
  }
  // If a number is explicitly called the vertex label, check that claim
  // separately from the ordinal. A matrix entry of 1 is not such a claim.
  for(const m of s.matchAll(/([A-Za-z\d_]+)\s*号(?:顶点|节点|结点|点)(?:的邻居|这一行|连到|连着)/gu)){
    if(m[1]!==v.name)return
  }
  if(list.test(s)){
    // A list arrow separates neighboring entries. It does not insert
    // an edge between those neighbors.
    const adjacent=g.rows[i]!.map(a=>g.vertices[a.to]!.name)
    for(const m of s.matchAll(/(?:挂着|链(?:表)?(?:是|为)?|邻居(?:是|为)?|[:：])\s*([A-Za-z\d_]+(?:\s*→\s*[A-Za-z\d_]+)+)/gu)){
      const names=m[1]!.split(/\s*→\s*/u)
      if(names.length!==adjacent.length||names.some((n,k)=>n!==adjacent[k]))return
    }
  }
  return rowFocus(scene,g,[v.id],s)
}

/** A teacher may address the matrix attached to a graph exactly like an
 * ordinary table. Translate its one-based coordinates into the graph's
 * own IDs only after checking any spoken row, column and entries. */
export function graphLight(scene:Chalk,light:{row?:number|undefined;col?:number|undefined},speech:string,zh:boolean):Revise|string|undefined{
  if(scene.domain!=='graph'||scene.guess||light.row===undefined)return
  const resolved=substitute(scene)
  if(checkGraph(resolved).length)return
  const g=network(resolved)
  if(g.view!=='matrix'&&g.view!=='both'&&(g.view!=='list'||light.col!==undefined))return
  const i=light.row-1,j=light.col===undefined?undefined:light.col-1
  const v=g.vertices[i],w=j===undefined?undefined:g.vertices[j]
  const text=plain(speech)
  const problem=zh?'行、列或读到的值和这张图不一致。行列按顶点在表中的顺序，从 1 开始。':
    'Use the current vertex order and one-based positions. Check the row, column and values against this graph.'
  if(!v||j!==undefined&&!w)return problem
  const rows=[...text.matchAll(row)]
  if(rows.some(x=>ordinal(x[1]??x[2]!)!==i+1))return problem
  if(j!==undefined){
    const columns=text.matchAll(/(?:第|对着(?:第)?)\s*([一二三四五六七八九十两零\d]{1,4})\s*(?:列|号(?:的)?(?:那)?一?格)|\bcol(?:umn)?\s*#?\s*(\d{1,3})\b/giu)
    for(const m of columns)if(ordinal(m[1]??m[2]!)!==j+1)return problem
    const stated=/(?:这(?:一)?格|该格|this cell)\s*(?:里|的值)?\s*(?:是|为|is|=)\s*([−+-]?\d+(?:\.\d+)?|·)(?![\d.])/i.exec(text)
    if(stated&&!/[?？]|如果|假如|what if/i.test(text)&&stated[1]!.replace('−','-')!==cell(g,i,j).text)return problem
  }else if(g.view!=='list'&&!list.test(text)){
    const run=/(?:行|row\s*#?\d+)\s*(?:写着|是|为|读作|is|reads)?\s*[:：,，=]\s*[[【（(]?\s*((?:[−+-]?\d+(?:\.\d+)?|·)(?:\s*[,，、]\s*(?:[−+-]?\d+(?:\.\d+)?|·))+)/i.exec(text)
    if(run){
      const values=run[1]!.replaceAll('−','-').split(/\s*[,，、]\s*/)
      if(values.length!==g.vertices.length||values.some((n,k)=>n!==cell(g,i,k).text))return problem
    }
  }
  return {type:'revise',target:scene.id,focus:w?[v.id,w.id]:[v.id]}
}
