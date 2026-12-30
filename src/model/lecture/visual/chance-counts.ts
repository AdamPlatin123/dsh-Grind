import { countCue, countMaterial, countWords } from '../chalk/chance-count.js'
import { excluded, formulas, normalize } from '../chalk/chance-read.js'
import { evaluate, type Result } from '../chalk/chance-model.js'
import { eq, exact, mul, parse, ratio } from '../chalk/chance-mass.js'
import { select } from '../chalk/chance-change.js'
import type { Chalk, Inquiry } from '../chalk/types.js'
import type { Step, TableAction } from '../types.js'
import { beside } from './cue.js'

const numericError='请核对这张表的交集、分母和算式。把猜测和实际计算分开，先别报出待答的结果。'
const dataError='这张交叉表的频数和题设不符。请按原题的两个分类核对，未填的格子可以先留空。'
const plain=(s:string)=>countWords(normalize(s)).replace(/[$*“”"「」]/g,'')
const total=/^(?:合计|小计|总数|总计|总共|全部)$/
const mentions=(s:string,name:string)=>s===name||s===name+'的'||s===name+'数'
function group(a:Result,s:string){
  const text=plain(s).replace(/[（(].*$/,'')
  if(total.test(text))return 'total'
  return a.events.find(e=>mentions(text,e.name))
}
function tableInfo(a:Result,t:TableAction){
  if(t.style&&t.style!=='table')return
  const heading=t.rows[0]?.map(s=>group(a,s))??[]
  const labels=t.rows.slice(1).map(row=>group(a,row[0]??''))
  const kind=(l:typeof labels)=>l.find(e=>e&&e!=='total'&&(e.kind==='row'||e.kind==='col'))
  const h=kind(heading),r=kind(labels)
  if(!h||!r||h==='total'||r==='total'||h.kind===r.kind)return
  for(const [i,x] of labels.entries())for(const [j,y] of heading.entries()){
    if(!x||!y||j===0)continue
    const cell=t.rows[i+1]?.[j]?.trim()
    if(!cell||!/^\d+$/.test(cell))continue
    if(x!=='total'&&y!=='total'&&x.kind===y.kind)continue
    const expected=a.atoms.reduce((v,c,k)=>v+((x==='total'||x.mask[k])&&(y==='total'||y.mask[k])?c.mass.n:0n),0n)
    if(expected!==BigInt(cell))return dataError
  }
  return {heading,labels}
}
function sameTable(a:Result,b:Result){
  return b.mode==='count'&&a.atoms.length===b.atoms.length&&a.atoms.every(x=>b.atoms.some(y=>x.name===y.name&&eq(x.mass,y.mass)))
}
function focusOn(a:Result,line:string){
  // A reference to the row being contrasted earlier in the same sentence is
  // weaker than an explicit change of denominator near the end.
  const labels=[...a.rows,...a.cols].sort((x,y)=>y.name.length-x.name.length)
  const m=Array.from(line.matchAll(/(?:所有|只看|只从|分母(?:改成|换成|是|为|用|选)|已知|条件是|换成|改看|这一[列行][,:—]*)[这那的]*(?:\d+[件个封张台份])?/g))
  return m.map(v=>labels.find(e=>line.startsWith(e.name,v.index+v[0].length))).filter(Boolean).at(-1)
}
function currentCount(a:Result,line:string){
  if(!a.given||!a.left)return
  const main=exact(a.denom),other=exact(mul(a.left,a.total)),top=exact(a.numer)
  const hits=[...line.matchAll(/(?<![\d.])(\d+)\/(\d+)(?![\d.])(?:=([.\d]+%?))?/g)]
  const stated=focusOn(a,line)
  let direction=stated?.id===a.target.id?'reverse':stated?.id===a.given.id?'main':undefined
  let answer=false
  const asserted=!/[？?]|我猜|你猜|是不是|以为|算错|错在|不对|不等于|假设/.test(line)
  for(const f of formulas(line)){
    if(!asserted||!f.supply||f.op!=='conditional')continue
    const direct=f.x===a.target.name&&f.y===a.given.name,reverse=f.y===a.target.name&&f.x===a.given.name
    if(!direct&&!reverse)continue
    const denominator=direct?main:other
    if(denominator==='0'||!eq(f.supply,ratio(parse(top),parse(denominator))))return numericError
    direction=direct?'main':'reverse'
    answer=true
  }
  for(const [,n,d,result] of hits){
    if(n!==top||!d||d!==main&&d!==other)continue
    if(result&&asserted){
      if(d==='0'||!eq(parse(result),ratio(parse(n),parse(d))))return numericError
      answer=true
    }
    if(main!==other)direction=d===main?'main':'reverse'
  }
  if(!direction&&main!==other){
    for(const [,v] of line.matchAll(/(?:分母(?:是|改成|用|为|换成)?|只看)(\d+)(?![\d.])/g)){
      if(v===main||v===other)direction=v===main?'main':'reverse'
    }
  }
  return {reverse:direction==='reverse',answer,ratio:hits.length>0}
}

/** A frequency table is already a full representation. Retain partial totals
 * and the tutor's order. An explicitly named condition can fix a single light
 * address, never reroute a cell or fill a pending answer. */
export function chanceCounts(q:Inquiry,steps:readonly Step[],index:number,id:()=>string):Step|string|undefined {
  const step=steps[index],act=step?.do
  if(!step||step.beside||act&&!['write','derive','table','fill','light','ask'].includes(act.type)
    ||q.text.length>2400||excluded.test(q.text)||excluded.test(q.context))return
  const text=normalize(q.text)
  if(!countCue(text))return
  try{
    const spec=countMaterial(text,q.zh)
    if(!spec)return
    const base:Chalk={type:'chalk',id:'source',domain:'chance',parts:spec.parts}
    const a=evaluate(base)
    if(!a.given)return
    const line=plain(step.say+' '+(act?.type==='derive'?act.lines.map(l=>l.tex).join(','):act?.type==='write'?act.text:''))
    const active=currentCount(a,line)
    if(typeof active==='string')return active
    if(!active)return
    const nextQuestion=steps.slice(index+1).find(s=>s.do?.type==='ask'||s.do&&'guess' in s.do&&!!s.do.guess)?.do
    const pending=!!nextQuestion
    const countPrompt=nextQuestion?.type==='ask'&&/分母|合计|总共|一共|几[件个张封台条份]|多少[件个张封台条份]/.test(nextQuestion.question)
    if(active.answer&&!active.reverse&&pending)return '这一步已给出后面要问的条件概率。先保留分母和未完成的算式，让学生先试。'
    let existing=false
    for(const [i,s] of steps.entries()){
      for(const drawing of [s.do,s.beside]){
        if(drawing?.type==='diagram'){
          const words=plain(JSON.stringify(drawing.nodes))
          if(words.includes(a.given.name)&&words.includes(a.target.name))existing=true
        }
        if(drawing?.type!=='table')continue
        const table=tableInfo(a,drawing)
        if(!table)continue
        if(typeof table==='string'){
          if(i===index)return table
          continue
        }
        if(i>index&&/这(?:一)?[列行格]|图上|表中|表里/.test(line))continue
        existing=true
        if(act?.type==='light'&&act.target===drawing.id&&i<index&&!(act.row&&act.col)){
          const given=focusOn(a,line)
          if(!given)continue
          const address=(v:typeof table.heading)=>v.map((e,k)=>e&&e!=='total'&&e.id===given.id?k+1:0).filter(Boolean)
          const columns=address(table.heading),rows=address(table.labels)
          if(columns.length===1&&!rows.length&&act.col&&/列/.test(line)&&act.col!==columns[0])
            return {...step,do:{...act,col:columns[0]}}
          if(rows.length===1&&!columns.length&&act.row&&/行/.test(line)&&act.row!==rows[0])
            return {...step,do:{...act,row:rows[0]}}
        }
      }
    }
    if(existing||act?.type==='ask')return step
    if(act?.type==='table'||act?.type==='fill'||act?.type==='light')return
    const askSum=countPrompt&&nextQuestion?.type==='ask'&&/分母|合计|总共|一共/.test(nextQuestion.question)
    // An individual missing cell may itself be the next question. Keep it blank.
    if(countPrompt&&!askSum)return step
    if(!/分母|分子|重合|交集|这[一两]?[行列格]|概率|可能性|所有|只看|已知|\d+\/\d+/.test(line)&&
      ![...a.rows,...a.cols].some(v=>line.includes(v.name)))return
    const goal=active.reverse?a.given:a.target,given=active.reverse?a.target:a.given
    const at=askSum?1:active.answer&&!active.reverse&&!pending&&!a.issue?3:active.ratio||/分母|所有|只看|这(?:一)?[行列]/.test(line)?2:
      /交集|重合|分子|同时|这一格/.test(line)?1:0
    const prior=q.previous
    const b=prior?.domain==='chance'?evaluate(prior):undefined
    if(prior&&b&&sameTable(a,b)){
      const g=b.events.find(e=>e.name===given.name),t=b.events.find(e=>e.name===goal.name)
      if(!g||!t||prior.guess)return step
      const changed=b.given?.id!==g.id||b.target.id!==t.id||b.op!=='conditional'||b.negate||b.negateGiven
      if(!changed&&at<=(prior.at??3))return step
      return beside(step,{type:'revise',target:prior.id,at,focus:at===1?[t.id]:at===2?[g.id]:[],
        ...changed?{set:[select(b,'conditional',t.id,g.id)]}:{}})
    }
    const parts=base.parts.map(p=>p.kind==='ask'?{...p,target:goal.id,given:given.id}:p)
    return beside(step,{...base,id:id(),title:q.zh?'条件概率 · Conditional probability':'Conditional probability',
      parts,at,focus:at===1?[goal.id]:at===2?[given.id]:[]})
  }catch{return}
}
