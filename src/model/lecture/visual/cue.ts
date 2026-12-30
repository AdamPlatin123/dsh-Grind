/** Continue an in-progress explanation without adding a canned line or looking ahead in the lesson.
 * Select only operations implied by this line and the same, already checked construction.
 */
import { barrierCue,locatedParts,regionCue } from './chalk-progress.js'
import { rayAt } from './motion-speech.js'
import { mentionsRow, rowReference } from './row-reference.js'
import { routeCue } from './route-cue.js'
import { productCue } from './sample-cue.js'
import { spokenPhase } from './phase.js'
import { inspect, revise } from '../chalk/state.js'
import type { Chalk, Draft, Part, Revise } from '../chalk/types.js'
import type { Action, Step } from '../types.js'

const later=/先别|暂不|下一(?:段|步|次|节)|以后|之后再|待会|先猜|你猜|会怎样|猜一猜|先想|先试|自己想|别揭晓|\b(?:later|next time|guess|predict|not yet|before we)\b/i
const marker=/这里|这一|这个|这条|注意|找到|沿着|看|经过|圈出|标出|对应|只剩|读出|边|支路|那点|指向|再看|highlight|look at|follow|at (?:node|point)/i
const finished=/结束时|最后|最终|走完|遍历完|全部访问|出队顺序|运动后|到达终点|这时的结果|最终结果|at the end|final (?:order|result)|finished|traversal order/i
const viewOf=(line:string)=>/邻接矩阵|矩阵[中里上]|那一行|那一列|adjacency matrix/i.test(line)?
  /邻接表|adjacency list/i.test(line)?'both':'matrix':/邻接表|adjacency list/i.test(line)?'list':undefined

function referenceAt(line:string,part:Part):number {
  const names=[part.label,part.id].filter((v):v is string=>typeof v==='string'&&v.length>0)
  let first=Infinity
  for(const name of names){
    let pos=-1
    while((pos=line.indexOf(name,pos+1))>=0) {
      if(!/[a-zA-Z0-9_]/.test(line[pos-1]??'')&&!/[a-zA-Z0-9_]/.test(line[pos+name.length]??'')){first=Math.min(first,pos);break}
    }
  }
  return first
}

const requestedKinds:[RegExp,string[]][]=[
  [/割线|secant/i,['secant']],[/切线|tangent/i,['tangent']],[/阴影|定积分|围成的面积|积分区间|integral|shaded/i,['integral']],
  [/交点|相交|零点|intersect|roots?\b/i,['cross']],[/垂足|perpendicular foot/i,['foot']],[/中点|midpoint/i,['mid']],
  [/线性变换|矩阵变换|施加矩阵|linear (?:map|transform)/i,['matrix']],[/拟合线|回归线|平均数|中位数|mean|median|fit line/i,['summary']],
  [/剖切|剖面|截面|切面|一刀|下刀|切开|切到|切[下过出]|纵切|沿.{0,15}切|slice|cross.section|cutting plane/i,['slice']],
]
const progress=/下一个|下一层|再走|再沿|出队|下一条|穿过第|到达第|继续传播|下个时刻|next (?:level|node|layer|step)|dequeue/i
const graphGrows=/另一路|换乘|中转|间接相连|间接到达|可达|其余的边|剩下的边|connect the rest|transfer|reachable/i

function timed(s:Chalk,line:string):number|undefined {
  const end=inspect(s)
  if(!end.ok||!end.study.end)return
  const length=end.study.end,at=s.at??length
  if(s.domain==='sightline'){
    if(/反向延长|延长线|入眼方向|回推|往回|倒推|虚像|更浅|看起来的深度|视深|back[- ]?project|backtrack|appears? (?:shallower|higher)|apparent depth/i.test(line))return 2
    if(/偏离|偏向|折射光|折射到|进入空气|穿过水面|光.{0,12}眼睛|toward the eye|bends?|refracted ray/i.test(line))return Math.max(at,1)
    return
  }
  if(s.domain==='linked'&&s.parts.some(p=>p.kind==='feed'&&p.law)){
    const sweep=s.parts.find(p=>p.kind==='sweep')
    const elapsed=[...line.matchAll(/(?:^|[^\d.\-−])(\d+(?:\.\d+)?)\s*(毫秒|秒钟?|分钟|小时|ms\b|s\b|min\b|h\b)/ig)]
    if(elapsed.length===1&&typeof sweep?.to==='number'){
      const [,n,u]=elapsed[0]!
      const seconds=Number(n)*(/ms|毫秒/i.test(u!)?.001:/min|分钟/i.test(u!)?60:/h|小时/i.test(u!)?3600:1)
      const t=length*seconds/sweep.to
      if(t<=length&&Math.abs(t-Math.round(t))<1e-8)return Math.round(t)
    }
    if(!elapsed.length&&length%2===0&&/(?:时间|通电|经过).{0,4}一半|halfway|half the (?:time|interval)/i.test(line))return length/2
  }
  if(s.domain==='algebra'&&/下一步消|接着消|再消去|然后交换|接着交换|next elimination/i.test(line))return Math.min(length,at+1)
  if(s.domain==='motion'){
    const refraction=rayAt(s,line)
    if(refraction!==undefined)return refraction
    const clock=s.parts.find(p=>p.kind==='clock')
    if(/[?？]|如果|假设|会不会|what if/i.test(line))return
    const moments=line.match(/\d\s*(?:秒|s\b)/ig)??[]
    const switchAt=line.match(/(?:第|到|在)\s*([\d.]+)\s*(?:秒|s)(?:末|时|钟)?(?:就|刚好|才|立即|把力|把推力|把拉力|推力|力){0,3}撤(?:了|掉|去|除|下)/)
    if(switchAt&&typeof clock?.duration==='number'&&s.parts.some(p=>p.kind==='force'&&p.end===Number(switchAt[1]))&&
        /之后|以后|接着|分.{0,3}段|保持|不再|从此/.test(line)&&!/开始|起初|一开始/.test(line)){
      const frame=length*Number(switchAt[1])/clock.duration
      if(Math.abs(frame-Math.round(frame))<1e-9)return Math.round(frame)
    }
    if(moments.length>1)return
    const time=line.match(/(?:在|第|经过|到|过了|从静止开始|t\s*[=＝]|after|at)\s*(\d+(?:\.\d+)?)\s*(?:秒|s\b)/i)
      ??line.match(/(?<![-−\d.])(\d+(?:\.\d+)?)\s*(?:秒|s)\s*(?:末|时|这一刻|那一刻|处)/i)
    const stops=new Set(s.parts.filter(p=>p.kind==='force'&&typeof p.end==='number').map(p=>Number(p.end)))
    const release=stops.size===1&&/(?:松手|撤[掉除去].{0,3}力)(?:时|的?一刻|的?瞬间|那一刻)/.test(line)
    if((time||release)&&typeof clock?.duration==='number'){
      const frame=length*(time?Number(time[1]):[...stops][0]!)/clock.duration
      if(frame<=length&&Math.abs(frame-Math.round(frame))<1e-9)return Math.round(frame)
    }
    if(s.parts.some(p=>p.kind==='ray')&&/下一层|折射角|发生了?全反射|折回|穿过界面|reflected|angle of refraction/i.test(line))return Math.min(length,at+1)
  }
  if(s.domain==='math'){
    const sweep=s.parts.find(p=>p.kind==='sweep')
    const mark=s.parts.find(p=>p.kind==='secant'&&p.id===sweep?.on)
    if(mark&&sweep?.field==='h'&&sweep.to===0){
      if(/切线|重合|趋[向于]\s*0|极限|tangent|coincide/i.test(line)&&!/割线.*(?:怎么|如何|逐渐|接近|靠近)|approach/i.test(line))return length
      if(/靠近|往回推|缩小|往第一个点|靠拢|接近|逐步|closer|approach/i.test(line))return Math.min(length-1,at+Math.max(1,Math.floor((length-at)/2)))
    }
  }
  try{
    const phase=spokenPhase(end.resolved,line,length,at)
    if(phase!==undefined)return phase
  }catch{ /* A reference outside the verified timeline cannot move the playhead. */ }
  if(finished.test(line))return length
  if(progress.test(line)&&s.domain==='graph')return Math.min(length,at+1)
  if(/刚开始|起始状态|起始时刻|回到起点|initial state|time zero/i.test(line))return 0
}

/** Patches inferred from speech can highlight, reveal a requested view, or advance a cursor.
 * Only the system's own labelled example may receive additional links from its original plan.
 */
export function followCue(s:Chalk,line:string,proposed:readonly Draft[]=[]):Revise|undefined {
  if(later.test(line))return
  if(s.domain==='catalyst')return barrierCue(s,line)
  if(s.domain==='signal'){
    const product=productCue(s,line)
    if(product)return product
  }
  if(s.domain==='graph'&&mentionsRow(line))return rowReference(s,line)
  if(s.domain==='graph'&&!viewOf(line)){
    const path=routeCue(s,line)
    if(path)return path
  }
  const edit:Revise={type:'revise',target:s.id}
  const graph=s.domain==='graph'
  const view=graph?viewOf(line):undefined
  const walk=graph?s.parts.find(p=>p.kind==='walk'):undefined
  const present=new Set(s.parts.map(p=>p.id))
  const additions=proposed.flatMap(p=>p.do.type==='revise'&&p.do.target===s.id?p.do.add??[]:[])
    .filter(p=>!present.has(p.id))
  const more=graph&&s.example&&!walk?.property&&(view||graphGrows.test(line))
  if(more&&additions.some(p=>p.kind==='edge'))edit.add=additions.filter(p=>p.kind==='edge')
  if(walk&&view&&walk.view!==view)edit.set=[{id:walk.id,view}]
  if(s.domain==='math')edit.set=regionCue(s,line)
  const desired=requestedKinds.filter(([re])=>re.test(line)).flatMap(([,kinds])=>kinds)
  if(s.domain==='wave'&&/两(?:个|支|列|路)|叠[加上]|干涉|相消|合振动|第二列|second wave|superpos|interference/i.test(line)
    &&!/[?？]|如果|单独|先看一列|只有一列/.test(line)){
    const waves=additions.filter(p=>p.kind==='wave')
    if(waves.length)edit.add=waves
  }
  if(!graph&&desired.length){
    const add=additions.filter(p=>desired.includes(p.kind))
    if(add.length)edit.add=add
  }
  const all=[...s.parts,...(edit.add??[])]
  const named=all.map(part=>({part,at:referenceAt(line,part)})).filter(p=>isFinite(p.at)).sort((a,b)=>a.at-b.at).map(p=>p.part)
  const located=locatedParts({...s,parts:all},line)
  let focus=named.length&&marker.test(line)?named:located.length?located:all.filter(p=>desired.includes(p.kind))
  if(s.domain==='circuit'&&/电流|current/i.test(line)&&!/[?？]|如果|假如|要是|之前|would|suppose/i.test(line)){
    const branch=named.filter(p=>p.kind==='resistor'||p.kind==='lamp')
    const sources=all.filter(p=>p.kind==='source'||p.kind==='port'||p.kind==='current')
    const total=/干路|总电流|供电电流|total current|supply current/i.test(line)
    if(branch.length===1)focus=branch
    if(total&&sources.length===1&&sources[0]!.kind==='source'&&branch.length<=1)focus=[...branch,sources[0]!]
  }
  if(graph&&focus.length===2&&focus.every(p=>p.kind==='vertex')){
    const [a,b]=focus.map(p=>p.id)
    const link=all.find(p=>p.kind==='edge'&&(p.from===a&&p.to===b||!(p.directed??walk?.directed)&&p.from===b&&p.to===a))
    if(link&&!/行|列|间接|不直达|不相邻|没有边|not adjacent|row|column/i.test(line))focus.splice(0,2,link)
  }
  if(focus.length&&focus.length<=4&&focus.map(p=>p.id).join()!==(s.focus??[]).join())edit.focus=focus.map(p=>p.id)
  const at=timed(s,line)
  if(at!==undefined&&at!==s.at)edit.at=at
  if(!edit.add&&!edit.set&&!edit.focus&&edit.at===undefined)return
  return revise(s,edit).ok?edit:undefined
}

export function beside(step:Step,action:Action):Step {
  return step.do?{...step,beside:action}:{...step,do:action}
}
