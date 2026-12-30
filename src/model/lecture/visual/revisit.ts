import type {Chalk,Inquiry} from '../chalk/types.js'
import {formula,mathText} from '../chalk/math-expression.js'
import {equations} from '../chalk/math-function-read.js'
import {ordinate,curvesFor} from '../chalk/math-curves.js'
import {inspect,revise} from '../chalk/state.js'
import {solve} from '../chalk/rig-solve.js'
import {clean,scan} from '../chalk/rig-words.js'
import {beside} from './cue.js'
import type {Step} from '../types.js'

const close=(a:number,b:number)=>Math.abs(a-b)<1e-9*Math.max(1,Math.abs(a),Math.abs(b))

/** Check actual coefficients, not a short label, shared word or a
 * coincident sample. Unknown parameters and partial formulae do not count. */
function fingerprint(text:string){
  const f=formula(text)
  return f.params.length?undefined:f.poly?.join(',')
}
function stated(s:string) {
  const t=mathText(s).replace(/\*\*([^*\n]+)\*\*/g,'$1')
  const entries=[...t.matchAll(/(?:^|[^a-z])(?:y[12]?|[a-z]\s*\(\s*x\s*\))\s*=\s*/ig)]
  const found=entries.map((m,i)=>{
    const rhs=t.slice(m.index!+m[0].length,entries[i+1]?.index).split(/[$，。；;,\n]/)[0]
    return fingerprint(equations('y='+rhs)[0]!.fn)
  })
  return found.length&&found.every(Boolean)?found:[]
}
function listed(s:Chalk) {
  return s.parts.filter(p=>p.kind==='curve'&&typeof p.fn==='string').map(p=>({code:fingerprint(String(p.fn)),id:p.id}))
}
export function givenPlot(q:Inquiry,s:Chalk):Chalk{
  if(!s.example||s.domain!=='math'||s.vars?.length||q.previous||!s.parts.every(p=>p.kind==='curve'))return s
  try{
    const asked=stated(q.text),drawn=listed(s)
    if(!asked.length||asked.length!==drawn.length||new Set(asked).size!==asked.length||
       !asked.every(x=>drawn.some(c=>c.code===x)))return s
    const exact={...s}
    delete exact.example
    return exact
  }catch{return s}
}

/** A recap can repeat "now replace …" on the written board after the
 * actual replacement. Highlight that line and its measured band rather
 * than interpreting the markdown or the height formula as fresh inputs. */
function curveRecap(old:Chalk,step:Step,q:Inquiry):Step|undefined{
  if(step.do?.type!=='write'||!/(?:面积|两条|交点|intersect|area)/i.test(step.say))return
  const want=stated(q.text),text=stated(step.do.text)
  if(want.length!==1||!text.length||text.some(x=>x!==want[0]))return
  if(/再(?:改|换)|接下来|如果|假如|换一道|another|what if|next change/i.test(step.say))return
  const found=listed(old).filter(x=>x.code===want[0])
  if(found.length!==1)return
  const id=found[0]!.id,live=inspect(old,q.zh)
  if(!live.ok)return
  const marks=curvesFor(live.resolved,q.zh).marks
  const band=marks.find(m=>m.region?.total&&(m.part.f===id||m.part.g===id))
  const cross=marks.find(m=>m.part.kind==='cross'&&(m.part.f===id||m.part.g===id))
  if(!band||!cross)return
  const patch={type:'revise' as const,target:old.id,focus:[id,band.part.id,cross.part.id]}
  if(revise(old,patch,q.zh).ok)return beside(step,patch)
}

function reaction(old:Chalk,step:Step,q:Inquiry):Step|undefined{
  const s=clean(step.say),action=step.do
  if(!/铰|支座|支反力|力臂|托力|矩心|support|moment arm|hinge/i.test(s)||
    /调到|改|换|移动|加一个|假如|如果|再施加|another|change|instead|move /i.test(s))return
  const r=solve(old)
  if(!r.result||r.ask!=='reaction'||r.solution.status!=='ok'||r.beams.length!==1||r.loads.length!==1)return
  const a=r.loads[0]!,b=r.beams[0]!,c=r.result.channel
  if(!close(b.axis.y,0)||!close(a.force.x,0)||a.force.y>=0||!close(c.f.x,0))return
  if(/(向上|往上|向右|向左|upwards?).{0,6}(?:压|施|载荷|加载)/i.test(s))return
  const arm=action?.type==='term'&&/^(?:力臂|moment arm|lever arm)$/i.test(action.word)
  if(!arm&&!(action?.type==='write'&&/合力|未知|方程|平衡|balance|equation/i.test(s)))return
  const measures=scan(s+'\n'+(action?.type==='write'?clean(action.text):''))
  const load=a.magnitude*r.un
  if(!measures.length||measures.some(m=>m.dim==='force'?!close(m.si,load):
      m.dim!=='distance'||![0,Math.abs(c.r)*r.lm,Math.abs(a.a.x-r.origin.x)*r.lm].some(d=>close(m.si,d))))return
  const patch={type:'revise' as const,target:old.id,at:arm?1:0,focus:[a.id]}
  if(revise(old,patch,q.zh).ok)return beside(step,patch)
}

/** Mark the actual two heights, without solving or shading the whole area.
 * A single x in the spoken line belongs to this strip only. Other variables,
 * unequal domains, hypothetical moves and a third curve stay with the author. */
function measuredStrip(scene:Chalk,step:Step,q:Inquiry):Step|undefined{
  if(scene.guess||step.do?.type!=='derive'&&step.do?.type!=='write'||!/(?:竖(?:直)?条|上减下|竖直.{0,5}(?:间距|高度)|upper minus lower|vertical (?:gap|strip))/i.test(step.say))return
  if(/[？?]|假如|如果|改成|改为|换成|另(?:一|取)|次再|suppose|change |instead|next time/i.test(step.say))return
  const line=step.say.normalize('NFKC').replace(/[−–]/g,'-').replace(/\$/g,'')
  const positions=[...line.matchAll(/(?<![\w\-=+])x\s*(?:=|取|为)\s*([+-]?\s*(?:\d+(?:\.\d+)?|\.\d+))(?![\w./])(?!(?:\s*[-+*/^]))/gi)]
  if(positions.length!==1||scene.parts.some(p=>!['curve','point','cross','probe'].includes(p.kind)))return
  const x=Number(positions[0]![1]!.replace(/\s/g,''))
  const {plots,marks}=curvesFor(scene,q.zh)
  const first=plots[0],second=plots[1]
  if(!first||!second||plots.length!==2)return
  const hi=ordinate(first,x),lo=ordinate(second,x)
  const probes=marks.filter(m=>m.part.kind==='probe')
  if(!Number.isFinite(hi-lo))return
  const lift=probes.length===2&&probes[0]!.x===probes[1]!.x&&probes[0]!.f!==probes[1]!.f&&
    probes.every(p=>scene.focus?.includes(p.part.id))
  if(probes.length&&!lift)return
  const ids=new Set(scene.parts.map(p=>p.id))
  let n=0
  const fresh=()=>{while(ids.has('strip'+n))n++;return 'strip'+n++}
  const marksAtX=plots.map(f=>({id:fresh(),kind:'probe',f:f.part.id,x}))
  const patch={type:'revise' as const,target:scene.id,...(lift?
    {set:probes.map(p=>({id:p.part.id,x}))}:{add:marksAtX,focus:marksAtX.map(p=>p.id)})}
  if(revise(scene,patch,q.zh).ok)return beside(step,patch)
}

export function revisit(scene:Chalk|undefined,step:Step,q:Inquiry,index:number):Step|undefined{
  if(!scene||!index||step.beside||step.accent||scene.vars?.length)return
  try{
    if(scene.domain==='math')return measuredStrip(scene,step,q)??curveRecap(scene,step,q)
    if(scene.domain==='rig')return reaction(scene,step,q)
  }catch{/* Ordinary validation owns unsupported formulae and partial diagrams. */}
}
