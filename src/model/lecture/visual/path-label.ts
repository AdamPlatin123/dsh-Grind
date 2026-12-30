import { checkGrow,placesOf,rectOf,tagsOf,type ScenePart,type Vec } from '../scene.js'
import type { Step } from '../types.js'
import { normalise } from './bind-quantity.js'

type Leg=ScenePart&{x:number,y:number,x2:number,y2:number}
const arrow=(p:ScenePart):p is Leg=>p.is==='line'&&p.arrow===true&&p.x!==undefined&&p.y!==undefined&&
  p.x2!==undefined&&p.y2!==undefined&&!p.text&&!p.from&&!p.to
const axis=(p:Leg)=>p.x===p.x2?p.y2<p.y?'北':'南':p.x2<p.x?'西':'东'
const side=(x:number,y:number)=>x<0?'left':x>0?'right':y<0?'above':'below'
const metres=(n:string,u:string)=>Number(n)*(/^(?:km|千米|公里)$/.test(u)?1000:u==='厘米'||u==='cm'?0.01:1)
const narrow=2.4

// The player centres text and keeps the font size even as the board shrinks.
// A length must clear the other arrows too, especially the later diagonal.
function legible(parts:ScenePart[]){
  const places=placesOf(parts),tags=tagsOf(parts,places,narrow)
  const boxes=parts.filter(p=>p.is==='text').map(p=>rectOf(p,(tags.get(p.id)??places.get(p.id))!,narrow))
  return boxes.every((r,i)=>{
    if(r.x<0||r.y<0||r.x+r.w>100||r.y+r.h>70)return false
    if(boxes.slice(0,i).some(b=>b.x<r.x+r.w&&r.x<b.x+b.w&&b.y<r.y+r.h&&r.y<b.y+b.h))return false
    return parts.filter(arrow).every(p=>{
      const dx=p.x2-p.x,dy=p.y2-p.y
      if(r.x>Math.max(p.x,p.x2)+1||r.x+r.w<Math.min(p.x,p.x2)-1||
         r.y>Math.max(p.y,p.y2)+1||r.y+r.h<Math.min(p.y,p.y2)-1)return true
      const area=Math.abs(dx*(r.y+r.h/2-p.y)-dy*(r.x+r.w/2-p.x))
      return area>(Math.abs(dx)*r.h+Math.abs(dy)*r.w)/2+Math.hypot(dx,dy)
    })
  })
}

// Shift each name to the outside of its side of the triangle. Retain
// the original number and unit, never infer a length from canvas pixels.
function outside(tag:ScenePart,a:Vec,b:Vec,opposite:Vec){
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2,dx=b.x-a.x,dy=b.y-a.y
  const norm=Math.hypot(dx,dy)*Math.sign(dy*(opposite.x-x)-dx*(opposite.y-y))
  const nx=-dy/norm,ny=dx/norm
  const box=rectOf(tag,{x,y},narrow)
  const offset=(Math.abs(nx)*box.w+Math.abs(ny)*box.h)/2+2
  return {...tag,x:x+nx*offset,y:y+ny*offset}
}

/** Two directed legs followed by a displacement. Both the spoken bearings
 * and the independent length labels must agree with the same scaled walk. */
export function pathLabel(steps:readonly Step[],index:number):Step|undefined {
  const here=steps[index],action=here?.do
  if(!here||action?.type!=='scene'&&action?.type!=='grow')return
  const start=action.type==='scene'?index:steps.findIndex(s=>s.do?.type==='scene'&&s.do.id===action.target)
  const first=steps[start],base=first?.do
  if(!first||base?.type!=='scene'||first.beside||first.accent)return
  const {parts}=base
  const legs=parts.filter(arrow)
  const origin=parts.find(p=>p.text==='起点'),end=parts.find(p=>p.text==='终点')
  const point=(p:ScenePart)=>!p.note&&(p.is==='shape'&&!p.sides||p.is==='thing'&&p.thing==='person')
  if(legs.length!==2||!origin||!end||!point(origin)||!point(end))return
  const a=legs.find(p=>p.x===origin.x&&p.y===origin.y),b=legs.find(p=>p.x2===end.x&&p.y2===end.y)
  if(!a||!b||a===b||a.x2!==b.x||a.y2!==b.y||a.x===b.x2||a.y===b.y2||
     legs.some(p=>p.x!==p.x2&&p.y!==p.y2))return
  const lengths=[...normalise(first.say).matchAll(/[向往朝]正?([东西南北])(?:方|边)?\s*(?:走|跑|行驶|移动|前进)了?\s*(\d+(?:\.\d+)?)\s*(千米|公里|厘米|米|km|cm|m)(?![每/a-z])/gu)]
  if(lengths.length!==2||lengths[0]![1]!==axis(a)||lengths[1]![1]!==axis(b))return
  const [u,v]=lengths.map(m=>metres(m[2]!,m[3]!))
  if(!u||!v||u===v||!Number.isFinite(u+v))return
  const scale=Math.hypot(a.x2-a.x,a.y2-a.y)/u
  if(!Number.isFinite(scale)||Math.abs(scale*v-Math.hypot(b.x2-b.x,b.y2-b.y))>1e-7)return
  const label=(n:number)=>parts.find(p=>{
    if(p.is!=='text'||!p.text||p.by||p.note)return false
    const size=/^(\d+(?:\.\d+)?)\s*(千米|公里|厘米|米|km|cm|m)$/.exec(normalise(p.text))
    return size&&metres(size[1]!,size[2]!)===n
  })
  const one=label(u),two=label(v)
  if(!one||!two||parts.some(p=>![origin,end,a,b,one,two].includes(p)&&
    !(p.is==='text'&&[origin,end].some(marker=>marker.id===p.by&&marker.text===p.text))))return
  const changes=steps.flatMap((s,i)=>s.do?.type==='grow'&&s.do.target===base.id?[{s,i,g:s.do}]:[])
  const later=changes[0]
  if(!later||changes.length!==1||later.i<=start||later.s.beside||later.s.accent)return
  const {g,i}=later
  if(g.clear||g.spread||g.change?.length||g.add?.length!==2||!/(?:起点|出发点).{0,10}终点/.test(later.s.say))return
  const d=g.add.find(arrow),caption=g.add.find(p=>p.is==='text'&&p.text==='位移'&&!p.by&&!p.note)
  if(!d||!caption||parts.concat(g.add).some(p=>p.around||p.about||p.on||p.look==='gone'))return
  const forward=d.x===a.x&&d.y===a.y&&d.x2===b.x2&&d.y2===b.y2
  const backward=d.x===b.x2&&d.y===b.y2&&d.x2===a.x&&d.y2===a.y
  if(/(?:不是|并非|不能|不应|别)从起点|从终点.{0,6}起点/.test(later.s.say))return
  if(!forward&&!(backward&&/从起点(?:直指|指向|到|朝向)终点/.test(later.s.say)))return
  const finish={x:b.x2,y:b.y2}
  const next=parts.map(p=>{
    if(p===one)return outside(p,a,b,finish)
    if(p===two)return outside(p,b,finish,a)
    if(p===a||p===b)return {...p,thick:false}
    if(p===origin||p===end)return {id:p.id,is:'shape' as const,x:p.x,y:p.y,text:p.text,r:2,look:'bright' as const}
    return p
  })
  // Shapes retain their semantic name but only a separate text part is
  // actually rendered. The two labels stay anchored during a resize.
  const ids=new Set([...parts,...g.add].map(p=>p.id))
  if(ids.size!==parts.length+g.add.length)return
  for(const marker of [origin,end]){
    if(parts.some(p=>p.by===marker.id))continue
    let id='endpoint'
    for(let n=2;ids.has(id);n++)id='endpoint'+n
    ids.add(id)
    const pos=marker===origin?side(a.x-b.x,a.y-b.y):side(finish.x-b.x,finish.y-b.y)
    next.push({id,is:'text',by:marker.id,side:pos,text:marker.text})
  }
  const add=g.add.map((p):ScenePart=>p===d?
    {...p,x:a.x,y:a.y,x2:b.x2,y2:b.y2,thick:false,look:'plain',tone:'mine'}:
    {...outside(p,a,finish,b),tone:'mine'})
  if(!legible(next.concat(add))||checkGrow([],{add:next}).length||checkGrow(next,{add}).length)return
  if(index===start&&JSON.stringify(parts)!==JSON.stringify(next))return {...first,do:{...base,parts:next}}
  if(index===i&&JSON.stringify(g.add)!==JSON.stringify(add))return {...here,do:{...g,add}}
}
