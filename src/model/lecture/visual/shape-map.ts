/** Share the student's actual vertices between the setup and their images.
 * A later step may lend the matching board ID, never an answer or a new given. */
import type { Action, Step } from '../types.js'
import type { Chalk, Inquiry, Part, Revise } from '../chalk/types.js'
import { pickId, simulate } from '../chalk/math-lesson.js'
import { validateMath } from '../chalk/math-state.js'
import { coords, readMatrix, shapeGiven, sourceParts, type MappedShape } from '../chalk/math-geometry-plan.js'
import { applyTo, differentShape, mapPart, shapeText, type Transform, type Vertex } from '../chalk/math-shape-rule.js'

const same=(x:unknown,v:number)=>typeof x==='number'&&Math.abs(x-v)<=1e-10*Math.max(1e-8,Math.abs(x),Math.abs(v))
const equal=(m:Part,t:Transform)=>t.every((v,i)=>same(m['abcd'[i]!],v))
const fit=(p:Part,v:Vertex)=>p.kind==='point'&&(!v.named||v.id===p.id)&&same(p.x,v.x)&&same(p.y,v.y)
const matrix=(s:Chalk)=>s.parts.find(p=>p.kind==='matrix')
const wrong=(zh:boolean)=>zh?'请保留题目里每个点的名字和原坐标，再按同一个 2×2 矩阵的两行分别求新坐标。':
  'Keep the original names and coordinates. Apply the same two matrix rows to each point.'
const unknown=(zh:boolean)=>zh?'还不能把这条规则确定为平面线性变换。请补全原坐标和变换的两行，或逐点用普通板书计算。':
  'Provide the original coordinates and both linear rows, or work out the images point by point.'
const failed=(zh:boolean)=>zh?'式子中的像点或矩阵和原题对不上，请用原坐标逐点核对。':
  'An image or matrix differs from the question. Check each original coordinate.'
const word=/点|顶点|坐标|三角形|多边形|四边形|底边|底和高|多高|高线|的高|高度|面积|变换|线性|矩阵|平行四边形|图形|剪切|错切|原图|这张图|\b(?:points?|map|vertices|triangle|shape|coordinates?|image|polygon|quadrilateral|height|base|area|transform|matrix)\b/i
const move=/按(?:照)?(?:这个|上面|刚才|这条|给定的?)?(?:规则|变换|矩阵).{0,14}(?:移动|挪|代入|变换|作用|算|变为)|现在.{0,14}(?:挪|变换|代入|剪切|映射|平移|旋转)|(?:变换|剪切|旋转|映射|移动|挪动?|错切)(?:以|之|过)?后|新(?:的)?(?:三角形|图形|顶点|位置|坐标|四边形|多边形)|像点|对应的像|一一代入|把.{1,16}代入|(?:横|纵)(?:向|坐标).{0,12}(?:加上|挪动|移动)|\b(?:now (?:move|apply|map|transform)|apply (?:the|this)|mapped (?:points?|vertices)|image of|new (?:points?|shape|coordinates?|triangle|vertices)|after (?:the )?(?:map|transform|shear|rotation))\b/i
const later=/稍后|待会|先不|暂不|还没|接下来会|下一步再|不要先|先猜|先想|not yet|later|predict|before (?:we|the)/i
const arrow=/[↦→]|->/
const pure=(s:Chalk)=>!s.guess&&!s.track&&!s.vars?.length&&s.parts.every(p=>p.kind==='point'||p.kind==='polygon')

/** Return the real board IDs in boundary order. Matching by a bare point count
 * would accidentally bind the next exercise or an answer from another graph. */
function inputs(s:Chalk,g:MappedShape){
  if(s.domain!=='math'||s.guess||s.vars?.length||s.parts.some(p=>p.kind==='sweep'))return
  const shape=s.parts.find(p=>p.kind==='polygon')
  const names=shape?.points
  const ps=s.parts.filter(p=>p.kind==='point')
  if(g.polygon!==!!shape||ps.length!==g.vertices.length||s.parts.filter(p=>p.kind==='polygon').length>1)return
  const list=Array.isArray(names)?Array.from(names,String):ps.map(p=>p.id)
  if(list.length!==ps.length||new Set(list).size!==list.length)return
  const assigned=g.vertices.map(v=>ps.filter(p=>fit(p,v)))
  if(!assigned.every(matches=>matches.length===1))return
  const original=assigned.map(a=>a[0]!.id)
  const i=original.indexOf(list[0]!)
  if(i<0||![1,-1].some(d=>list.every((x,k)=>x===original[(i+d*k+original.length)%original.length])))return
  return {list,original}
}

function alive(s:Chalk,g:MappedShape,rule:Transform){
  const ids=inputs(s,g),m=matrix(s)
  if(!ids||!m||!equal(m,rule)||!Array.isArray(m.on)||String(m.on)!==String(ids.list))return false
  return true
}

function intro(g:MappedShape,board:string,next?:Chalk):Chalk {
  const given=next&&pure(next)?inputs(next,g):undefined
  const focus=given?.original??g.vertices.map(v=>v.id)
  const parts=sourceParts(g).map((p,i)=>{
    if(!given)return p
    if(p.kind==='point')return {...p,id:focus[i]!}
    return {...p,id:next!.parts.find(a=>a.kind==='polygon')!.id,points:given.list}
  })
  return {type:'chalk',id:given?next!.id:board,domain:'math',parts,focus}
}

function patch(step:Step,action:Action):Step {
  return step.do?{...step,beside:action}:{...step,do:action}
}
function words(s:Step){
  return shapeText([s.say,s.do?.type==='write'?s.do.text:s.do?.type==='derive'?s.do.lines.map(l=>l.tex).join('\n'):''].join('\n'))
}
function errors(step:Step,g:MappedShape,rule:Transform,moving:boolean){
  const line=words(step)
  for(const piece of line.split('\n')){
    const written=readMatrix(piece)
    if(written.bad||written.matrix?.some((v,i)=>!same(v,rule[i]!)))return true
  }
  const rows=step.do?.type==='derive'?step.do.lines.map(l=>l.tex):[]
  for(const row of rows){
    const t=shapeText(row)
    if(!arrow.test(t))continue
    const [a,b]=t.split(arrow)
    if(!a||!b)continue
    const start=coords(a).at(-1),end=coords(b).at(-1)
    if(!start||!end)continue
    if(!g.vertices.some(v=>(!start.named||!v.named||v.id===start.id)&&same(start.x,v.x)&&same(start.y,v.y)))return true
    const [x,y]=applyTo(rule,start)
    if(!same(end.x,x)||!same(end.y,y))return true
  }
  // A label and an unambiguous prime are claims, never instructions to alter a point.
  for(const m of line.matchAll(/([A-Za-z]\d?)\s*(['′]?)\s*(?:=|:|为|到)?\s*(\(\s*[0-9+.,\-\s]+\))/g)){
    const v=g.vertices.find(v=>v.id===m[1])
    if(!v)continue
    const got=coords(m[3]!)[0]
    if(!got)continue
    const [x,y]=m[2]?applyTo(rule,v):[v.x,v.y] as const
    if(!m[2]&&moving&&same(got.x,applyTo(rule,v)[0])&&same(got.y,applyTo(rule,v)[1]))continue
    if(!same(got.x,x)||!same(got.y,y))return true
  }
  return false
}

function stage(q:Inquiry,steps:readonly Step[],index:number,id:()=>string):Step|string|undefined{
  if(q.text.length>1800||/不要(?:画|配)?图|不用(?:画|配)?图|不用画|不要画|不想看图|without (?:a )?(?:graph|diagram)|no (?:plot|diagram)/i.test(q.text))return
  const step=steps[index],a=step?.do
  if(!step||step.beside||step.accent||a?.type==='ask'||a?.type==='cross'||differentShape(step.say))return
  const direct=a?.type==='chalk'&&a.domain==='math'?a:undefined
  if(a&&!direct&&!['write','derive','term','mark','light','revise','show','table','fill'].includes(a.type))return
  const g=shapeGiven(q.text)
  if(!g)return
  const line=words(step),zh=q.zh,rule=g.matrix
  if(g.bad||!rule)return direct||!index&&word.test(line)?unknown(zh):undefined
  const prior=q.previous&&inputs(q.previous,g)?q.previous:undefined
  if(a?.type==='table'||a?.type==='fill'||a?.type==='light'){
    if(prior&&!matrix(prior))return tableView(step,steps,index,prior,g,rule,zh)
    return
  }
  const action=!!(index||prior)&&!later.test(step.say)&&(move.test(line)||
    a?.type==='derive'&&a.lines.some(row=>arrow.test(shapeText(row.tex)))||/[A-Z]\d?\s*['′]\s*[=(]/.test(line))
  if(prior&&a?.type==='revise'&&a.target===prior.id&&pure(prior)&&a.add?.some(p=>p.kind==='polygon'))
    return imagePolygon(step,a,steps,index,prior,g,rule,zh)
  if(!direct&&!action&&!word.test(line)&&!(index===0&&coords(line).length))return
  if(errors(step,g,rule,action))return failed(zh)
  if(prior&&matrix(prior)&&!alive(prior,g,rule))return wrong(zh)
  if(a?.type==='revise'){
    if(a.target!==prior?.id||!prior||!a.add?.some(p=>p.kind==='matrix')&&!a.set?.some(p=>matrix(prior)?.id===p.id))return
    const changed=simulate(prior,a)
    if(!alive(changed,g,rule)||validateMath(changed).length)return wrong(zh)
    return {...step,do:{...a,focus:inputs(changed,g)!.list}}
  }
  if(a?.type==='show')return
  if(direct){
    if(direct.guess)return
    const ins=inputs(direct,g)
    if(!ins){
      if(direct.parts.some(p=>p.kind==='vector'||p.kind==='combine'||p.kind==='matrix'||p.kind==='polygon'))return wrong(zh)
      return
    }
    if(matrix(direct)&&!alive(direct,g,rule))return wrong(zh)
    if(!prior||!pure(direct)){
      if(validateMath(direct).length)return wrong(zh)
      return {...step,do:{...direct,focus:ins.list}}
    }
    if(direct.id!==prior.id&&steps.slice(index+1).some(s=>s.do&&'target' in s.do&&s.do.target===direct.id))return
    return {...step,do:{type:'show',target:prior.id}}
  }
  if(!prior){
    if(index&&!action)return
    const next=steps[index+1]?.do
    const scene=intro(g,id(),next?.type==='chalk'?next:undefined)
    if(action)scene.parts.push(mapPart(rule,inputs(scene,g)!.list,pickId(scene.parts,'T')))
    if(validateMath(scene).length)return unknown(zh)
    return patch(step,scene)
  }
  if(action&&!matrix(prior)){
    const on=inputs(prior,g)!.list
    const revision:Revise={type:'revise',target:prior.id,add:[mapPart(rule,on,pickId(prior.parts,'T'))],focus:on}
    if(validateMath(simulate(prior,revision)).length)return unknown(zh)
    return patch(step,revision)
  }
  return patch(step,{type:'show',target:prior.id})
}
export function shapeStage(q:Inquiry,steps:readonly Step[],index:number,id:()=>string):Step|string|undefined {
  try{return stage(q,steps,index,id)}
  catch{return unknown(q.zh)}
}

/** Retain ordinary tables. Check the stated coordinates by the row's
 * label, never by assuming the first row is A. Point at the original
 * vertex while the student is still working out where it will land. */
function tableView(step:Step,steps:readonly Step[],index:number,s:Chalk,g:MappedShape,rule:Transform,zh:boolean){
  const a=step.do!
  if(a.type!=='table'&&a.type!=='fill'&&a.type!=='light')return
  const table=a.type==='table'?a:steps.slice(0,index).map(x=>x.do).find(x=>x?.type==='table'&&x.id===a.target)
  if(table?.type!=='table'||table.style&&table.style!=='table'||table.rows.length!==g.vertices.length+1)return
  const header=table.rows[0]!
  if(header.length!==3||!/原|之前|旧|old|before|x\s*[,，]\s*y/i.test(header[1]!)||
     !/像|新|现在|后|→|after|new|image|[xy]\s*[+\-]/i.test(header[2]!))return
  const names=inputs(s,g)!.original
  const items=table.rows.slice(1).map(row=>names.indexOf(shapeText(row[0]??'').replace(/^[点角]/,'').trim()))
  if(items.includes(-1)||new Set(items).size!==items.length)return
  for(const [i,k] of items.entries()){
    const cells=table.rows[i+1]!.slice(),p=g.vertices[k]!
    if(a.type==='fill'&&a.row===i+1)cells.splice((a.col??1)-1,a.values.length,...a.values)
    for(const j of [1,2]){
      const c=coords(shapeText(cells[j]??''))
      if(!c.length&&j===2&&/^[?？…_.\s]*$/.test(cells[j]??''))continue
      if(c.length!==1)return
      const [x,y]=j===1?[p.x,p.y]:applyTo(rule,p)
      if(!same(c[0]!.x,x)||!same(c[0]!.y,y))return failed(zh)
    }
  }
  const pos=a.type!=='table'&&a.row?items[a.row-1]:undefined
  return patch(step,pos===undefined?{type:'show',target:s.id}:{type:'revise',target:s.id,focus:[names[pos]!]})
}

/** If the author calculated all image points separately, link the
 * polygon to its source coordinates after validating every pair. Any
 * other named use of those points needs the actual explicit vertices. */
function imagePolygon(step:Step,a:Revise,steps:readonly Step[],index:number,s:Chalk,g:MappedShape,rule:Transform,zh:boolean){
  const parts=a.add!,boundary=parts.find(p=>p.kind==='polygon')
  if(!boundary||!Array.isArray(boundary.points)||a.drop||a.set||a.vars||a.at!==undefined||a.compare||
     parts.length!==g.vertices.length+1||boundary.points.length!==g.vertices.length||
     parts.some(p=>p!==boundary&&p.kind!=='point'))return
  const ids=inputs(s,g)!.original,order=Array.from(boundary.points,String)
  if(new Set(order).size!==order.length)return wrong(zh)
  const taken=new Set(parts.map(p=>p.id))
  if(steps.slice(index+1).some(t=>t.do&&'target' in t.do&&t.do.target===a.target&&
     [...taken].some(name=>JSON.stringify(t.do).includes(JSON.stringify(name)))))return
  for(const [i,v] of g.vertices.entries()){
    const p=parts.find(p=>p.id===order[i])
    if(!p||p.kind!=='point')return wrong(zh)
    const [x,y]=applyTo(rule,v)
    if(!same(p.x,x)||!same(p.y,y))return wrong(zh)
    if(p.label&&shapeText(String(p.label)).replace(/[′'’]$/,'')!==ids[i])return
  }
  const move:Revise={type:'revise',target:s.id,add:[mapPart(rule,ids,boundary.id)],focus:ids}
  if(validateMath(simulate(s,move)).length)return wrong(zh)
  return {...step,do:move}
}
