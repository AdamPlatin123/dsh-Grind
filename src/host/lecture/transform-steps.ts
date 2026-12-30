/** A plane transform cannot address a chalk id. Keep the original polygon
 * and let the math board apply its own matrix to the same ordered points. */
import type { Element } from '../../model/lecture/elements.js'
import type { LessonCard, Step, TableAction } from '../../model/lecture/types.js'
import { inviteOf } from '../../model/lecture/guess.js'
import type { Revise } from '../../model/lecture/chalk/types.js'
import { inspect, revise } from '../../model/lecture/chalk/state.js'
import { decimal, pickId } from '../../model/lecture/chalk/math-lesson.js'
import { formula } from '../../model/lecture/chalk/math-expression.js'
import { coords, readMatrix, shapeGiven } from '../../model/lecture/chalk/math-geometry-plan.js'
import { applyTo, blockedShape, differentShape, mapPart, shapeText, type Transform, type Vertex } from '../../model/lecture/chalk/math-shape-rule.js'
import { shapeStage } from '../../model/lecture/visual/shape-map.js'
import { held } from '../../model/lecture/visual/sketch-common.js'

const same=(a:number,b:number)=>Math.abs(a-b)<=1e-11*Math.max(1e-8,Math.abs(a),Math.abs(b))
const equal=(m:Transform,t:number[])=>t.length===4&&m.every((v,i)=>same(v,t[i]!))
function ruleOf(line:string){
  const label=shapeText(line).trim()
  return readMatrix(/^\([\s\dxy.+*/(),-]+\)$/i.test(label)&&/[xy]/i.test(label)?'(x,y) → '+label:label)
}
const rulesAgree=(line:string,m:Transform)=>{
  const rule=ruleOf(line)
  return !rule.bad&&(!rule.matrix||equal(m,rule.matrix))
}

// The given side and quadrant determine the four vertices when one corner
// is at the origin. This is a check of a supplied drawing, not a constructor.
function square(s:string,points:Vertex[]){
  const anchor=/(?:顶点|角点|角)\s*([A-Z]?)\s*(?:在|是|位于|落在|放在|与)\s*原点|原点(?:是|为|作为|有)(?:其中)?(?:一个)?(?:顶点|角)|(?:vertex|corner)\s+(?:is\s+)?at (?:the )?origin\b/i.exec(s)
  if(!/正方形|\bsquare\b/i.test(s)||!anchor||points.length!==4||
    /不在|不贴|不是|不与|不经过|另一|旋转后|another|not at/i.test(s))return false
  if(anchor[1]&&!points.some(p=>p.id===anchor[1]&&p.x===0&&p.y===0))return false
  const names=/(?:正方形|square)\s*([A-Z]{4})\b/.exec(s)?.[1]
  if(names&&!points.every(p=>names.includes(p.id)))return false
  const lengths=[...s.matchAll(new RegExp(String.raw`(?:边长|side(?: length)?(?: of)?)\s*(?:为|是|=|is)?\s*(${decimal})(?![\d./+*\-])`,'gi'))]
  const side=Number(lengths[0]?.[1])
  const quadrants=[...s.matchAll(/第\s*([一二三四1-4])\s*象限|\b(first|second|third|fourth) quadrant/gi)]
  if(lengths.length!==1||!(side>0)||quadrants.length!==1)return false
  const q=quadrants[0]!,k=q[1]?('一二三四'.indexOf(q[1])+1||Number(q[1])):['first','second','third','fourth'].indexOf(q[2]!.toLowerCase())+1
  const x=k===2||k===3?-side:side,y=k>2?-side:side
  return [0,x].every(a=>[0,y].every(b=>points.some(p=>same(p.x,a)&&same(p.y,b))))
}

// A table can give an arithmetic pair and its simplified result. Check both
// against the named point, including when rows appear in a different order.
function cell(raw:string,x:number,y:number){
  return shapeText(raw).split('=').every(part=>{
    const pair=/^\s*\(([\d+\-*/.\s]+),([\d+\-*/.\s]+)\)\s*$/.exec(part)
    return !!pair&&[x,y].every((n,i)=>same(formula(pair[i+1]!).fn(0),n))
  })
}
function tableFits(a:TableAction,points:Vertex[],m:Transform){
  if(a.style&&a.style!=='table'||a.rows.length!==points.length+1||a.rows.some(r=>r.length!==3))return false
  const header=a.rows[0]!
  if(!/原|旧|之前|old|before|x\s*[,，]\s*y/i.test(header[1]!))return false
  if(!rulesAgree(header[2]!,m))return false
  const used=new Set<string>()
  return a.rows.slice(1).every(row=>{
    const p=points.find(v=>v.id===shapeText(row[0]!).trim())
    if(!p||used.has(p.id))return false
    used.add(p.id)
    return cell(row[1]!,p.x,p.y)&&cell(row[2]!,...applyTo(m,p))
  })
}

function agrees(line:string,points:Vertex[],m?:Transform){
  const said=coords(readMatrix(line.replace(/([A-Za-z]\d?)[′'’](?=\s*[=(])/g,'$1')).rest)
  const available=points.slice()
  return said.every(v=>{
    const at=available.findIndex(p=>{
      const [x,y]=m?applyTo(m,p):[p.x,p.y] as const
      return (!v.named||v.id===p.id)&&same(v.x,x)&&same(v.y,y)
    })
    if(at<0)return false
    available.splice(at,1)
    return true
  })
}

function repair(steps:Step[],source:string,onBoard:ReadonlyMap<string,Element>){
  const at=steps.findIndex(s=>s.do?.type==='transform')
  const step=steps[at],a=step?.do
  if(!step||a?.type!=='transform'||onBoard.has(a.target)||held.test(source)||blockedShape.test(source))return
  const first=steps.findIndex(s=>s.do?.type==='chalk'&&s.do.id===a.target)
  const start=steps[first]?.do
  if(first<0||first>=at||start?.type!=='chalk'||start.domain!=='math'||start.guess||start.track||start.vars?.length||
     steps.some(({do:b,beside,accent},i)=>beside||accent||inviteOf(b)||
       i!==first&&b&&'id'in b&&b.id===a.target||i!==at&&b&&'target'in b&&b.target===a.target&&b.type!=='show'))return
  const {matrix:m,bad,rest}=readMatrix(source)
  if(bad||!m||!equal(m,a.matrix)||!rulesAgree(a.label??'',m)||!inspect(start).ok)return
  const shape=start.parts.find(p=>p.kind==='polygon'),boundary=shape?.points
  if(!Array.isArray(boundary)||boundary.length+1!==start.parts.length||start.parts.some(p=>p!==shape&&p.kind!=='point'))return
  const on=Array.from(boundary,String),points:Vertex[]=[]
  for(const id of on){
    const p=start.parts.find(v=>v.id===id)
    if(!p||typeof p.x!=='number'||typeof p.y!=='number')return
    if(p.label&&p.label!==id&&!cell(String(p.label),p.x,p.y))return
    points.push({id,x:p.x,y:p.y,named:true})
  }
  const explicit=shapeGiven(source)
  if(explicit&&!explicit.bad){
    if(/正方形|\bsquare\b/i.test(rest)&&/边长|\bside length\b/i.test(rest)&&!square(rest,points))return
    const checked=shapeStage({text:source,id:start.id,zh:true,context:''},steps,first,()=>start.id)
    if(!checked||typeof checked==='string'||checked.do?.type!=='chalk')return
  }else if(explicit||!square(rest,points))return
  for(const [i,s] of steps.entries()){
    const b=s.do
    if(b?.type==='ask'){
      const other=readMatrix(b.question)
      if(i<=at||!other.matrix||equal(m,other.matrix))return
    }
    if(i<first||i>at)continue
    if(held.test(s.say)||differentShape(s.say)||!rulesAgree(s.say,m)||!agrees(s.say,points,i===at?m:undefined))return
    if(i>first&&i<at&&b&&(b.type!=='table'||!tableFits(b,points,m)))return
  }
  // Coordinate-only labels would otherwise read "(x,y) (x,y)" on the
  // initial picture and stay stale when a point is dragged.
  const parts=start.parts.map(p=>p.kind==='point'&&p.label!==p.id&&p.label?{...p,label:p.id}:p)
  const original={...start,parts,focus:on}
  // A matrix focused on vertices already typesets the coordinate rule and both rows.
  const title=a.label&&!ruleOf(a.label).matrix?a.label:undefined
  const patch:Revise={type:'revise',target:start.id,add:[mapPart(m,on,pickId(parts,'T'))],focus:on,title}
  if(!revise(original,patch).ok)return
  const say=step.say.replace(/把(?:整张|整个|这张|这个)?(?:坐标)?网格(?=一起|按|也|移动|搬)/g,'把各个顶点')
  if(/网格|格线|\bgrid\b/i.test(say))return
  const out=steps.slice()
  out[first]={...out[first]!,do:original}
  for(let i=first+1;i<at;i++)if(out[i]!.do?.type==='table')out[i]={...out[i]!,beside:{type:'show',target:start.id}}
  out[at]={...step,say,do:patch}
  return out
}

export function transformSteps(steps:Step[],source:string,onBoard:ReadonlyMap<string,Element>):Step[]{
  try{return repair(steps,source,onBoard)??steps}
  catch{return steps} // Keep unsupported drafts intact for the ordinary validator.
}

export function transformCard(card:LessonCard|undefined,before:readonly Step[],after:readonly Step[]):LessonCard|undefined{
  if(!card?.see||before===after)return card
  const see=card.see.map(goal=>{
    if(goal.with!=='transform'||!goal.id||goal.at!==undefined||!before.some(({do:a},i)=>{
      const b=after[i]?.do
      return a?.type==='transform'&&a.target===goal.id&&b?.type==='revise'&&b.target===a.target&&b.add?.some(p=>p.kind==='matrix')
    }))return goal
    const what=goal.what.replace(/连同(?:整张|整个)?(?:坐标)?网格/gu,'')
    return /网格|格线|\bgrid\b/i.test(what)?goal:{...goal,with:'chalk',what}
  })
  return see.some((g,i)=>g!==card.see![i])?{...card,see}:card
}
