import type {Step} from '../../model/lecture/types.js'
import type {TeachArgs} from '../../model/lecture/schema.js'
import {checkGraph,network} from '../../model/lecture/chalk/graph-data.js'
import {elementsOf} from '../../model/lecture/elements.js'

/** A list of names lacks links. That does not rule out per-vertex storage.
 * Only correct an absolute claim in the tutor's own introductory example
 * when the visible graph already provides a counterexample. */
function deniesList(say:string) {
  if(!/关系|连接|相连|邻居|邻接/.test(say)||/[?？$0-9]|假如|如果|可能|以为|误区|错误说法|并非|并不|只记在|只挂在|不能只|规定|限制|要求|单向|双向|有向|比如|试想/.test(say))return false
  return /(?:挂|记|列|存)在(?:任何一方|任一方|任意一(?:个)?点|任何一(?:个)?点)名下(?:都|也)?(?:不对|不行|不可)/.test(say)||
    /(?:关系|连接|邻居|邻接)[^。；]{0,10}(?:不能|无法|不可以)(?:记|放|列|存|挂)在?(?:每个|任一|各个)(?:顶点|点|节点)(?:名下|下面|后面)/.test(say)
}
type Part=Pick<TeachArgs,'kind'|'card'> & {steps:Step[]}
export function graphRepresentation(args:Part):Part {
  const card=args.card
  if(args.kind!=='lesson'||!card||!deniesList(card.stuck)||!card.words.some(w=>/^图$|^顶点$/.test(w.word)))return args
  const i=args.steps.findIndex(s=>s.do?.type==='revise'&&s.do.add?.some(p=>p.kind==='edge')&&
    /关系|连接/.test(s.say)&&/(?:记|挂|存|列)在/.test(s.say))
  const step=args.steps[i],move=step?.do
  if(!step||move?.type!=='revise'||step.beside||step.accent||/[?？“”「」$0-9]|如果|假如|以为|猜|限制|只能记|只挂|只记在|不对吗/.test(step.say))return args
  const root=args.steps[0]?.do
  if(root?.type!=='chalk'||root.domain!=='graph'||root.guess||root.id!==move.target)return args
  const scene=elementsOf([{steps:args.steps.slice(0,i+1)}]).get(move.target)
  if(scene?.type!=='chalk'||scene.domain!=='graph'||!scene.example||scene.guess||checkGraph(scene).length)return args
  const g=network(scene)
  if(g.weighted||g.edges.some(e=>e.directed)||g.vertices.some(v=>!/^[\p{L}]{1,12}$/u.test(v.name)))return args
  const errors=g.vertices.filter(v=>new RegExp('(?:挂|记|存|列)在'+v.name+'名下也?不(?:对|行)').test(step.say))
  if(errors.length<2&&!deniesList(step.say))return args
  const at=g.rows.findIndex(row=>row.length>0&&row.length<=3)
  const row=g.rows[at]
  if(!row||row.some(a=>a.to===at)||new Set(row.map(a=>a.to)).size!==row.length)return args
  const here=g.vertices[at]!.name,peers=row.map(a=>g.vertices[a.to]!.name).join('、')
  const say='只列名字，看不出谁和谁直接相连。图上用线表示连接，存的时候也可以在每个点下面列出它的邻居，比如「'+here+'」下面就记「'+peers+'」。'
  const steps=args.steps.map(s=>s===step?{...step,say}:s)
  const because=/关系不属于|单独存|只能|必须/.test(card.because)?'图记下对象和连接。把直接相连的点列在每个点下面，也能存下这些连接。':card.because
  return {...args,steps,card:{...card,stuck:'只有名字，没有记录名字之间的连接。',because}}
}
