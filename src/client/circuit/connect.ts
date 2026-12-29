/** 所有编辑均生成新图，原题与讲稿不与编辑器共享可变对象。 */
import { copyCircuit, fault, layout, pin, xOf, yOf } from '../../model/circuit/plan.js'
import type { Circuit, Fault, Kind, Part } from '../../model/circuit/plan.js'
import { solveDC } from '../../model/circuit/solve.js'

export type Tool=Kind|'wire'|'remove'
export type Change={ok:true; circuit:Circuit; select?:string|undefined}|Fault
const code={resistor:'R',lamp:'L',switch:'S',source:'E',voltmeter:'V',ammeter:'A'}
const names=new Set(['A','B','C','D','E'])
function nextId(d:Circuit,kind:Kind){
  const taken=new Set([...d.parts.map(p=>p.id),...(d.nodes??[]).map(n=>n.name)])
  for(let k=1;k<=99;k++)if(!taken.has(code[kind]+k))return code[kind]+k
  throw new Error('Too many parts')
}
function done(circuit:Circuit,select?:string):Change{
  if(circuit.parts.length>16||(circuit.wires?.length??0)>32)return fault('最多可接 16 个元件和 32 段导线。','This board holds up to 16 parts and 32 wire runs.')
  const g=layout(circuit)
  if(!g.ok)return g
  return {ok:true,circuit,select}
}
const same=(a:string,b:string,start:string,end:string)=>(a===start&&b===end)||(a===end&&b===start)

/** 若新器件占用了现成的一段导线，只替换两接线柱之间的区段。不能把一段母线连着别的支路一起抹掉。 */
function slot(wires:string[],a:string,b:string):string[] {
  return wires.flatMap(w=>{
    const [u,v]=[w.slice(0,2),w.slice(3)]
    const i=a[0]===b[0]?0:1
    if(u[i]!==v[i]||u[i]!==a[i]||a[i]!==b[i])return [w]
    const [lo,hi]=u<v?[u,v]:[v,u]
    const [start,end]=a<b?[a,b]:[b,a]
    if(start<lo||end>hi)return [w]
    return [lo<start?lo+'-'+start:'',end<hi?end+'-'+hi:''].filter(Boolean)
  })
}

export function connect(d:Circuit,tool:Tool,a:string,b:string):Change{
  const c=copyCircuit(d),w=c.wires??=[]
  if(a===b)return fault('请选两个不同的接线端。','Choose two different terminals.')
  if(tool==='wire'){
    if(xOf(a)!==xOf(b)&&yOf(a)!==yOf(b)){
      const corner=pin(xOf(b),yOf(a))
      return fault(`先在 ${corner} 拐弯，再接到 ${b}。`,`Run a wire to ${corner} first, then turn to ${b}.`)
    }
    w.push(a+'-'+b)
    return done(c)
  }
  if(tool==='remove'){
    const p=c.parts.find(p=>same(a,b,p.a,p.b))
    if(p)return detach(d,p.id)
    c.wires=slot(w,a,b)
    if(c.wires.join()===w.join())return fault('沿一条已有的线选两端，或直接点要拆的元件。','Select both ends of one wire or tap a part to remove it.')
    return done(c)
  }
  if(tool==='source'&&c.parts.some(p=>p.kind==='source'))return fault('这张图只能接 1 个电源。要移动它，请先拆下。','This model uses one source. Remove it first to move it.')
  const id=nextId(c,tool)
  c.wires=slot(w,a,b)
  c.parts.push({id,a,b,kind:tool,...(tool==='resistor'||tool==='lamp'?{value:3}:tool==='source'?{value:6}:tool==='switch'?{closed:false}:{})})
  return done(c,id)
}
export function detach(d:Circuit,id:string|number):Change{
  const c=copyCircuit(d)
  if(typeof id==='number')c.wires?.splice(id,1)
  else {
    c.parts=c.parts.filter(p=>p.id!==id)
    if(c.find?.id===id)delete c.find
    if(c.hide===id)delete c.hide
  }
  return done(c)
}
export function amend(d:Circuit,id:string,edit:Partial<Pick<Part,'value'|'closed'|'a'|'b'>>):Circuit{
  const c=copyCircuit(d)
  c.parts=c.parts.map(p=>p.id===id?{...p,...edit}:p)
  return c
}

/** 在一个空着的相邻格中并接电压表。若某段已有导线，沿用它；不接到第三个节点。
 * 串表可用器件本身的长引线或只有两个邻居的一段支路。没有位置就明确让人重接。
 */
export function addMeter(d:Circuit,target:Part,kind:'voltmeter'|'ammeter'):Change{
  const before=solveDC(d)
  if(!before.ok)return before
  const {a,b}=target
  const flat=yOf(a)===yOf(b)
  const candidates:Circuit[]=[]
  const fresh=nextId(d,kind)
  const fits=(p:string)=>names.has(p[0]!)&&yOf(p)>=0&&yOf(p)<=5
  if(kind==='voltmeter'){
    for(const delta of [1,-1,2,-2]){
      const shift=(p:string)=>pin(xOf(p)+(flat?0:delta),yOf(p)+(flat?delta:0))
      const u=shift(a),v=shift(b)
      if(!fits(u)||!fits(v)||before.graph.points.includes(u)||before.graph.points.includes(v))continue
      const c=copyCircuit(d)
      c.parts.push({id:fresh,kind,a:u,b:v})
      c.wires=[...(d.wires??[]),a+'-'+u,b+'-'+v]
      candidates.push(c)
    }
  }else{
    const dx=Math.sign(xOf(b)-xOf(a)),dy=Math.sign(yOf(b)-yOf(a))
    if(Math.abs(xOf(a)-xOf(b))+Math.abs(yOf(a)-yOf(b))>=2){
      const u=pin(xOf(a)+dx,yOf(a)+dy)
      const c=amend(d,target.id,{a:u})
      c.parts.push({id:fresh,kind,a,b:u})
      candidates.push(c)
    }
    for(const terminal of [a,b]){
      if(before.graph.dots.includes(terminal))continue
      const lead=before.graph.leads.find(l=>l.a===terminal||l.b===terminal)
      if(!lead)continue
      const far=lead.a===terminal?lead.b:lead.a
      const use=terminal===a?connect(d,kind,far,terminal):connect(d,kind,terminal,far)
      if(use.ok)candidates.push(use.circuit)
    }
  }
  for(const c of candidates){
    const after=solveDC(c)
    if(!after.ok)continue
    const desired=before.part[target.id]![kind==='voltmeter'?'volts':'amps']
    const shown=after.part[fresh]![kind==='voltmeter'?'volts':'amps']
    if(Math.abs(desired-shown)>Math.max(Math.abs(desired)*1e-8,1e-12))continue
    if(d.parts.some(p=>Math.abs(before.part[p.id]!.amps-after.part[p.id]!.amps)>1e-8*Math.max(1e-12,Math.abs(before.total))))continue
    return done(c,fresh)
  }
  return fault('这里没有足够的空位。点「改接线」，给表留出一格。','There is no clear space here. Choose Edit wiring and leave a cell for the meter.')
}
