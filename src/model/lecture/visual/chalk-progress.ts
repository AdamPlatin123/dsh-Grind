/** Continue the calculation the teacher is actually talking about. These
 * cues may select an existing object or a state in the verified trace.
 * They may not invent a new example, a value, or a connection. */
import type { Chalk, Draft, Part, Revise } from '../chalk/types.js'
import { inspect,revise } from '../chalk/state.js'
import { solve as ramp } from '../chalk/incline-model.js'
import { solve as quantum } from '../chalk/quantum-solve.js'
import { curvesFor } from '../chalk/math-curves.js'
import type { Step } from '../types.js'

const future=/下(?:一|节|次)|稍后|等会|以后再|先别|暂时不|还没|预测|猜|会不会|[?？]|next time|later|will we|predict|guess/i
const slice=/切面|截面|剖面|剖切|一刀|下刀|切开|切到|切[下过出]|纵切|沿.{0,15}切|slice|cross.section|cutting plane/i

/** Keep the part whole while introducing it, if the teacher will actually
 * make the cut in this same part. Do not reduce an authored drawing. */
export function stageBody(s:Chalk,steps:readonly Step[],index:number,pending:Map<string,readonly Draft[]>):Chalk {
  const line=steps[index]!.say
  if(s.domain!=='solid'||s.guess||slice.test(line)||!/(?:孔|球|方体|圆柱|圆锥|圆管|轴套|零件|实体|hole|solid|pipe|cylinder|sphere|block)/i.test(line))return s
  const plane=s.parts.find(p=>p.kind==='slice')
  if(!plane||plane.from!==undefined||s.vars?.length)return s
  for(const step of steps.slice(index+1)){
    if(step.do&&!['derive','term','write','table'].includes(step.do.type))break
    if(!slice.test(step.say))continue
    if(future.test(step.say))break
    const start={...s,parts:s.parts.filter(p=>p!==plane),focus:s.focus?.filter(k=>k!==plane.id)}
    if(!inspect(start).ok)return s
    pending.set(s.id,[{do:{type:'revise',target:s.id,add:[plane]},say:step.say},...pending.get(s.id)??[]])
    return start
  }
  return s
}

export function analyticPhase(s:Chalk,line:string,end:number):number|undefined {
  if(s.domain==='incline'){
    const f=ramp(s)
    if(f.turn!==undefined&&/最高(?:处|点)|刚好停|速度.{0,5}(?:零|0)|到顶|瞬间静止|停住前|转折点|turning point|highest point|comes to rest/i.test(line))return f.turn
    const last=ramp({...s,at:end})
    if(/回到(?:出发|起始|原来)|已经滑回|返回原处|returns? to/i.test(line)&&last.stage==='down')return end
    if(/(?:开始|继续)?(?:下滑|向下滑|滑下来|滑下时|往下滑)|sliding down/i.test(line)&&last.stage==='down')
      return Math.round(((f.turn??0)+end)/2)
    if(/向上滑|上滑|往上滑|climb|sliding up/i.test(line)&&f.ramp.state==='up')return Math.round((f.turn??end)/2)
    if(/(?:保持|继续)静止|停住不动|不会(?:再)?滑下|stays at rest/i.test(line)&&last.stage==='rest')return end
  }
  if(s.domain==='quantum'&&s.parts.some(p=>p.kind==='spin')){
    const t=quantum(s)
    if(t.kind==='thermal'||t.type!=='spin')return
    const ops=s.parts.filter(p=>p.kind==='measure')
    if(ops.length!==t.stageEnd)return
    if(/最后|末端|两条分支|合起来|再测|最终|final|last measurement/i.test(line))return t.stageEnd
    if(ops.length===2&&/中间.{0,12}(?:测量?|测得)|中途测|intermediate measurement/i.test(line))return 1
    if(/初态|制备好|未做测量|initial state|prepared state/i.test(line))return 0
  }
  if(s.domain==='graph'&&s.parts.some(p=>p.kind==='walk'&&p.algorithm==='dijkstra')){
    if(/最终最短|最快的是|最短路径是|最短时间是|到终点.{0,6}最短|总用时最短|shortest path is|minimum time is/i.test(line))return end
    if(/(?:首先|先|只).{0,10}(?:出边|邻居|相邻|直达)|outgoing edges|neighbors? first/i.test(line))return Math.min(1,end)
  }
}

/** A region is a band between neighboring roots. “Both sides” and “total”
 * are not a request to integrate only the leftmost band. */
export function regionCue(s:Chalk,line:string):Revise['set'] {
  if(s.domain!=='math'||future.test(line)||!/交点|区间|竖条|竖直|切片|条带|上减下|取\s*[xX]|vertical strip|slice|面积|积[分起]|相抵|那块|第.{1,2}[块段片]|两块|上下.{0,6}(?:反|交换)|region|area|integral|piece/i.test(line))return
  const bands=s.parts.filter(p=>p.kind==='integral'&&(p.enclosed||p.split))
  if(bands.length!==1)return
  const mark=bands[0]!
  const current=inspect(s)
  if(!current.ok)return
  const r=curvesFor(current.resolved,true).marks.find(m=>m.part.id===mark.id)?.region
  if(!r?.sections.length)return
  const total=/总面积|几何面积.{0,6}(?:是|得|等于|为)|各.{0,4}(?:段|块|面积).{0,6}加|两(?:个|块|部分).{0,7}(?:相加|相抵|抵消|加起)|定积分.{0,5}(?:为|是|等于)|全(?:部|段|区间)|total area|add (?:the |both )?(?:pieces|areas)|cancel out/i
  if(!total.test(line)&&/竖条|竖直|切片|条带|高度|上减下|哪条在上|strip|slice|height|upper curve/i.test(line)){
    const probes=[...line.normalize('NFKC').replace(/[−–]/g,'-').matchAll(/(?<![\w=+\-])x\s*(?:=|取|为)\s*([+-]?\s*(?:\d+\.?\d*|\.\d+))(?![\w./])(?!(?:\s*[-+*/^]))/ig)]
    if(probes.length===1){
      const x=Number(probes[0]![1]!.replace(/\s/g,''))
      const i=r.sections.findIndex(k=>k.a<x&&x<k.b)
      if(i>=0) {
        const {a,b}=r.sections[i]!,cursor=(x-a)/(b-a)
        if(mark.stage!==i+1||mark.cursor!==cursor)return [{id:mark.id,stage:i+1,cursor}]
      }
    }
  }
  const ord=line.match(/第\s*([一二三四五六七八九]|\d+)\s*(?:段|块|片)|(?:piece|region)\s*(\d+)/i)
  const n=ord?Number(ord[1]??ord[2])||' 一二三四五六七八九'.indexOf(ord[1]!):undefined
  const stage=total.test(line)?14:n??(/左边那块|左边这一块|leftmost region/i.test(line)?1:
    /右边那块|右边这一块|rightmost region/i.test(line)?r.sections.length:/先.{0,5}(?:求|找|看).{0,4}交点|first find the intersections/i.test(line)?0:undefined)
  if(stage===undefined||stage<0||stage>r.sections.length&&stage!==14||stage===(mark.stage??14))return
  return [{id:mark.id,stage}]
}

/** The energy profile is the same from both directions. Keep the same
 * endpoints when measuring the reverse activation barrier. */
export function barrierCue(s:Chalk,line:string):Revise|undefined {
  if(s.domain!=='catalyst'||future.test(line))return
  const cat=s.parts.find(p=>p.kind==='catalyst')
  if(!cat)return
  const both=/起点.{0,8}终点|终点.{0,8}起点|两端|两边|两个方向|正逆|平衡时|自由能差|both directions|endpoints|free.energy difference|at equilibrium/i.test(line)
  const side=both?'both':/逆反应|反向|逆向|从产物|reverse|backward/i.test(line)?'reverse':
    /正反应|正向|从反应物|forward/i.test(line)?'forward':undefined
  if(!side)return
  const focus=side==='both'&&typeof cat.of==='string'?cat.of:cat.id
  if(side===cat.side&&s.focus?.length===1&&s.focus[0]===focus)return
  const patch:Revise={type:'revise',target:s.id,set:[{id:cat.id,side}],focus:[focus]}
  return revise(s,patch).ok?patch:undefined
}

export function locatedParts(s:Chalk,line:string):Part[] {
  if(future.test(line.replace(/下一站/g,'邻站')))return []
  if(s.domain==='solid'){
    if(/(?:孔|内径|空心|挖空|bore|hole)/i.test(line)&&!slice.test(line))return s.parts.filter(p=>p.kind==='hole')
    if(slice.test(line))return s.parts.filter(p=>p.kind==='slice')
  }
  if(s.domain!=='circuit')return []
  const components=s.parts.filter(p=>p.kind==='resistor'||p.kind==='lamp')
  const branches=components.filter(p=>components.some(q=>p!==q&&(q.a===p.a&&q.b===p.b||q.a===p.b&&q.b===p.a)))
  const common=components.filter(p=>!branches.includes(p))
  if(!branches.length||branches.some(p=>!(p.a===branches[0]!.a&&p.b===branches[0]!.b||p.a===branches[0]!.b&&p.b===branches[0]!.a)))return []
  const series=/串联部[分份]|干路电阻|串联电阻|分流前|串在前面|in series|series resistor/i.test(line)
  const parallel=/并联(?:的|部分|两)|两条支路|共用两端|各条支路|in parallel|parallel branches/i.test(line)
  if(series&&common.length===1&&!parallel)return common
  if(parallel&&!series)return branches
  return []
}
