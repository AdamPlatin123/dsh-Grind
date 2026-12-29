/** 两条曲线用原白板的一张坐标系。两式都须能单独读回，不能把“和”后面的式子吞进第一式。 */
import { graph } from './sketch-function.js'
import { held } from './sketch-common.js'
import type { Demand } from './demand.js'
import type { Step } from '../types.js'
import { compileExpr } from '../expr.js'

export const trigPair=/(?:正(?:弦(?:函数|曲线)?[和与、及])?余弦|余弦(?:函数|曲线)?[和与、及]正弦)(?:函数|曲线|图像)|\b(?:sine(?: curve)? and cosine|cosine(?: curve)? and sine)\b/i
export function together(d:Demand,id:string,step:Step):Step|undefined {
  if (d.kind!=='function' || d.analog || d.device || held.test(d.line) ||
    step.do && (step.do.type!=='plot'||step.do.guess))return
  let s=d.line.replace(/＝/g,'=').replace(/\s*([²³])\s*/g,'$1').trim()
  // 标准函数名可以补全；有相移、缩放、入射波或题目区间时不能替题目选式子。
  // 让人找原点是读图位置，不是振幅、角频率或相位。
  const settings=d.conditions.replace(/(?:沿\s*)?x\s*(?:轴(?:上)?(?:找到|找|看|的)?|[=＝]|equals?)\s*0(?![\d.°])|第\s*\d+\s*[章节课]/gi,'')
  if (trigPair.test(s)&&!/分别|分开|各画|标出|标记|切线|涂|画点|面积|阴影|[\d=]|伸缩|变换|相移|频率|幅度|振幅|相位|信号|交流|平移|滞后|提前|移动|错开|角度制|乘|偏移|求导|周期为|角频|shift|scal|amplitude|degrees|waveform/i.test(settings)) {
    s=/(?:余弦(?:函数|曲线)?[和与、及]正弦|\bcosine(?: curve)? and sine)/i.test(s)?
      '同图画 y=cos(x) 和 y=sin(x)。':'同图画 y=sin(x) 和 y=cos(x)。'
  }
  if (!/同一|画出|同时画|比较|画在一起|叠在一起|交点|两条|同图|同轴|same axes|plot together|draw |plot |intersect|overlay/i.test(s) ||
      /分开|分两|各画|分别|区间|定义域|面积|分段|切线|标(?:出|记)|涂|阴影|仅|[<≤>≥\[\]]|domain|only|mark|tangent|shade/i.test(s))return
  if (/定义域|区间|自变量.{0,4}范围|[<≤>≥\[\]]|domain|interval/i.test(d.conditions))return
  const parts=s.split(/(?:和|与|以及|、|及|\s+and\s+)\s*(?=(?:y|f\s*\(\s*x\s*\))\s*=)/i)
  if(parts.length!==2||s.match(/=/g)?.length!==2)return
  const [left,right]=parts.map(t=>{
    const f=t.trim().match(/(?:^|[^\w+*/-])((?:y|f\s*\(\s*x\s*\))\s*=\s*[^,，。;；？！?]+?)(?=\s*(?:两条|这两|画|的交点|的图像|的曲线|叠在|在同一|[，,。；;？！?]|on the same axes|$))/i)?.[1]
    if (!f)return
    return graph({id,line:'画出 '+f.trim()+' 的图像',context:[],zh:d.zh,models:[]})
  })
  if(!left||!right||left.fn===right.fn||left.xMin!==right.xMin||left.xMax!==right.xMax)return
  // 原生绘图器共用坐标轴。问交点时视窗必须确实包含交点，不能凭采样跳过极点断言相交。
  let zoom: {xMin:number;xMax:number} | undefined
  if (/交点|intersect/i.test(s)) {
    if(![left,right].every(p=>/^[\dx.+*^ ()-]+$/.test(p.fn)&&!/\^\s*(?!\d)/.test(p.fn)))return
    const f=compileExpr(left.fn),g=compileExpr(right.fn)
    const values=Array.from({length:81},(_,n)=>{const x=left.xMin+(left.xMax-left.xMin)*n/80;return f(x)-g(x)})
    if(!values.every(Number.isFinite)||values.every(v=>v>0)||values.every(v=>v<0))return
    // 只有一次、二次多项式，且能定位两个不同的交点，才缩小默认视窗。保留导师给的范围。
    const simple=/^[+-]?(?:(?:[\d.]+\*?)?x(?:\^2)?|[\d.]+)(?:[+-](?:(?:[\d.]+\*?)?x(?:\^2)?|[\d.]+))*$/
    if(!step.do&&[left,right].every(p=>simple.test(p.fn.replace(/\s/g,'')))) {
      const hits=values.flatMap((v,i)=>v===0?[i]:i>0&&v*values[i-1]!<0?[i-.5]:[])
      if(hits.length===2) {
        const dx=(left.xMax-left.xMin)/80, lo=left.xMin+hits[0]!*dx, hi=left.xMin+hits[1]!*dx
        const pad=Math.max(4*dx,(hi-lo)*.5)
        zoom={xMin:Math.max(left.xMin,lo-pad),xMax:Math.min(left.xMax,hi+pad)}
      }
    }
  }
  if(step.do?.type==='plot') {
    if(step.do.fn!==left.fn && step.do.fn!==right.fn || step.do.xLabel||step.do.yLabel)return
    if(step.do.xMin>left.xMin || step.do.xMax<left.xMax)return
  }
  const name=(fn:string)=>'y = '+fn.replace(/\^2(?![\d.])/g,'²').replace(/\^3(?![\d.])/g,'³')
  const first=step.do??{...left,...zoom,label:name(left.fn)}, other=first.fn===left.fn?right:left
  return {say:step.say,beside:first,do:{type:'curve',target:first.id,fn:other.fn,label:name(other.fn)}}
}
