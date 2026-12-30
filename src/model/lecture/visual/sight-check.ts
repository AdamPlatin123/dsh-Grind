/** 先核对画面真正显示的内容，不能靠同一栏目、动作类型或元素 id 放行。 */
import type { Action, Accent, SceneAction, Step } from '../types.js'
import type { Element } from '../elements.js'
import type { Demand } from './demand.js'
import { held, type Sketch } from './sketch-common.js'
import { directed, links, matchesLinks } from './sight-links.js'
import { annulus, direction, pulse, singleForce } from './sight-shapes.js'
import { isolatedResistor, junctionView, resistor, traceJunction, traceResistor } from './sight-dc.js'
import { spotOnCurve, sameFn } from './sight-plot.js'
import { resolve } from '../plane.js'
import { membrane } from './sight-life.js'
import { normalCurve } from './sketch-normal.js'

const sketch=(d:Demand,id:string):Sketch=>({line:d.line,zh:d.zh,context:d.context,id,models:d.models})

export function detailDrawing(d:Demand,id:string):Element|undefined {
  if(!d.sight||held.test(d.line))return
  const q=sketch(d,id)
  switch (d.sight) {
    case 'mechanism':return membrane(q)
    case 'node':return directed(id,links(d.line))
    case 'resistor':return isolatedResistor(q)
    case 'junction':return junctionView(q)
    case 'force':return singleForce(q)
    case 'section':return annulus(q)
    case 'waveform':return pulse(q)
    case 'tail':{
      const tail=spotOnCurve(q,'tail')
      if(tail)return tail.plot
      if(!/面积|[左右]尾|阴影|[<>≤≥]|大于|小于|超过|tail|area|greater|below/i.test(d.line)&&
        /均值|对称|横轴|钟形|平缓|密度|mean|density|bell/i.test(d.line)) {
        const name=q.context.find(t=>/正态分布|normal distribution/i.test(t))
        return normalCurve({...q,line:'画出 '+(name??'')+'。'+q.line})
      }
      return
    }
    case 'dot':case 'range':return spotOnCurve(q,d.sight)?.plot
  }
}

const shown=(a:SceneAction)=>a.parts.filter(p=>p.look!=='gone'&&p.look!=='ghost')
const words=(a:SceneAction)=>shown(a).map(p=>[p.text,p.note,p.thing].join(' ')).join(' ')
const pointer=(a:SceneAction)=>shown(a).filter(p=>p.is==='line'&&p.arrow)
const trace=(a:Extract<Element,{type:'schematic'}>,d:Demand)=> d.sight==='resistor'?traceResistor(a,d.line):
  d.sight==='junction'?traceJunction(a,d.line):undefined

/** undefined 表示仍按原先的模型、单位和题目校验；false 表示这里已经知道不相符。 */
export function inSight(a:Element,d:Demand,safe?:Action):boolean|undefined{
  if(!d.sight)return
  if(a.type==='scene'&&safe?.type==='scene'&&JSON.stringify(a.parts)===JSON.stringify(safe.parts))return true
  if(a.type==='physics'){
    if(safe&&safe.type!=='physics'&&['section','dot','tail','range','node','waveform'].includes(d.sight)&&!d.models.includes(a.model))return false
    // 正式实验要经过完整的模型与参数核对。
    return
  }
  if(a.type==='page'||a.type==='clip'||a.type==='exam')return
  if(a.type==='picture'&&['node','junction','resistor','range','dot','direction','force'].includes(d.sight))return false
  switch (d.sight) {
    case 'node':{
      const r=links(d.line)
      if(!r.pairs.length&&!r.node)return
      if(a.type==='diagram')return matchesLinks(a,r)
      if(a.type==='scene'&&r.node&&!r.pairs.length&&!r.incoming&&!r.outgoing)
        return shown(a).some(p=>p.text===r.node)&&shown(a).some(p=>p.is==='line')
      return false
    }
    case 'resistor':case 'junction':{
      if(a.type==='schematic')return !!trace(a,d)
      if(a.type==='scene'){
        if(d.sight==='junction')return !/\d/.test(d.line)&&pointer(a).length>=3&&/节点|结点|junction/i.test(words(a))?undefined:false
        const r=resistor(d.line)
        const ink=shown(a)
        // 15 Ω 的末尾也有 “5 Ω”。按元件编号与量纲比较，只核对图上可见的字。
        const face=resistor(ink.map(p=>p.text).join(' '))
        return !r.invalid&&!face.invalid&&!!r.name&&face.name===r.name&&
          (!r.value||face.value?.ohms===r.value.ohms)&&ink.filter(p=>p.is==='line').length>=2
      }
      if(a.type==='circuit'&&d.sight==='resistor'){
        const r=resistor(d.line)
        return !r.name&&!r.invalid&&!!r.value&&a.ohms.filter(v=>v===r.value!.ohms).length===1
      }
      return false
    }
    case 'direction':case 'force':{
      if(safe?.type==='plane'&&d.sight==='force'){
        const want=safe.vectors[0]!
        if(a.type==='plane') return resolve(a.vectors).some(v=>v.x===want.x&&v.y===want.y&&v.as!=='point'&&v.name===want.name&&
          /\bN\b|牛顿?/i.test((v.label??'')+' '+(a.label??'')))
        if(a.type!=='scene')return false
        const face=shown(a).map(p=>p.text).join(' ').normalize('NFKC')
        const labels=face.match(/(?<!\w)[FG]\d?(?!\w)/g)??[]
        const sizes=[...face.matchAll(/(?<![\d.+−\-/])(\d+(?:\.\d+)?)\s*(?:N|牛顿?|newtons?)(?![a-zA-Z/·²])/gi)]
        if(!labels.length||labels.some(t=>t!==want.name)||sizes.length!==1||
          Number(sizes[0]![1])!==Math.abs(want.x!||want.y!))return false
      }
      const way=direction(d.line)
      if(a.type==='plane'&&(d.sight==='direction'||d.sight==='force'&&safe?.type==='scene')){
        const v=resolve(a.vectors).filter(t=>t.as!=='point'&&(t.x!==0||t.y!==0))
        if(d.sight==='force' && !v.some(t=>/力|重|重力|force|gravity|tension|weight|^[FG]\d?$/i.test(t.label??t.name)))return false
        return v.length===1&&(!way||!!(v[0]!.x||v[0]!.y)&&Math.sign(v[0]!.x??0)===way.x&&Math.sign(v[0]!.y??0)===way.y)
      }
      if(a.type==='scene'){
        const arrows=pointer(a)
        const good=way?arrows.filter(p=>p.x!==undefined&&p.x2!==undefined&&p.y!==undefined&&p.y2!==undefined&&
          Math.sign(p.x2-p.x)===way.x&&Math.sign(p.y-p.y2)===way.y):arrows
        if(way&&!good.length)return false
        if(d.sight==='direction'&&!d.models.length)return good.length===1
        if(d.sight==='force'&&safe?.type==='plane')return good.length===1&&arrows.length===1
        if(d.sight==='force'&&safe?.type==='scene')
          return good.length===1&&arrows.length===1&&shown(safe).filter(p=>p.text).every(p=>words(a).includes(p.text!))
      }
      if(d.sight==='direction'&&!d.models.length)return false
      return
    }
    case 'mechanism':
      if(safe?.type==='scene'&&safe.parts.some(p=>p.id==='membrane'))return false
      if(safe?.type==='physics' && !['physics','page','clip','exam'].includes(a.type))return false
      return
    case 'section':
      if(safe?.type==='scene'&&safe.parts.some(p=>p.id==='bore'))return false
      if(a.type==='scene'&&/孔|中空|内径|内半径|hole|hollow/i.test(d.line))
        return shown(a).filter(p=>p.is==='shape'||p.is==='line').length>=2?undefined:false
      return
    case 'waveform':
      if(safe?.type==='scene'&&safe.parts.some(p=>p.id==='pulse'||p.id==='front'))return false
      if(a.type==='plot'&&!safe&&!a.xLabel&&!a.yLabel&&!a.label)return false
      return
    case 'tail':case 'range':case 'dot':
      if(a.type==='plot'){
        const ink=spotOnCurve(sketch(d,a.id),d.sight,a)
        if(ink) return sameFn(a.fn,ink.plot.fn)&&(ink.accent.type==='point'||a.xMin<=ink.accent.from&&a.xMax>=ink.accent.to)
        if(d.sight==='dot'||/阴影|面积|涂[色出]|[左右]尾|shade|under|area/i.test(d.line))return false
      }
      if(safe?.type==='plot')return false
      return
  }
}

/** 给本拍的同一份实图加标记。点和面积仍走白板原有的移动、缩放、圈选与回放。 */
export function cueOn(a:Element,d:Demand):Accent|undefined {
  if(!d.sight)return
  if(a.type==='schematic'){
    const part=trace(a,d)
    if(part&&a.trace!==part)return {type:'rewire',target:a.id,trace:part}
  }
  if(a.type==='plot'&&(d.sight==='dot'||d.sight==='tail'||d.sight==='range'))
    return spotOnCurve(sketch(d,a.id),d.sight,a)?.accent
}

export function anchored(step:Step,d:Demand,known:Map<string,Element>):Step {
  const focus=step.beside??step.do
  if(!d.sight||!focus||step.do?.type==='ask'||held.test(d.line))return step
  const view=focus.type==='show'?known.get(focus.target):'id'in focus?focus:undefined
  if(!view||'guess'in view&&view.guess&&focus.type!=='show')return step
  const accent=cueOn(view,d)
  return accent?{...step,accent}:step
}
