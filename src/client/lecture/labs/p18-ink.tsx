import {type ReactNode} from 'react'
import {Tag,blue,ink,paper,teal,spot} from './paper.js'
import {extent,Tap} from './step-paper.js'
import {clean} from './plot-paper.js'

export const num=(v:number,n=5)=>clean(Math.abs(v)<1e-14?0:v,n)
export const signed=(v:number,n=5)=>(v>0?'+':'')+num(v,n)
export const ochre='var(--lab-ochre)'
export const print='var(--lab-print)'
export const turn=2*Math.PI
export const clamp01=(x:number)=>Math.min(1,Math.max(0,x))

// 把文字留在事先分好的列内，真实数值不截去单位。
type Caption={x:number;y:number;w:number;text:string;c?:string;size?:number;bold?:boolean;
  align?:'middle'|'start'|'end';id?:string;word?:string}
export function Txt({x,y,w,text,c=ink,size=17,bold=false,align='middle',id,word}:Caption){
  return <Tag x={x} y={y} size={Math.min(size,w/Math.max(1,extent(text)))} color={c} anchor={align}
    strong={bold} {...(id?{id,word:word??text}:{})}>{text}</Tag>
}

export function Hatch({id,c=teal,step=6,tilt=35}:{id:string;c?:string;step?:number;tilt?:number}){
  return <defs><pattern id={id} width={step} height={step} patternUnits="userSpaceOnUse" patternTransform={'rotate('+tilt+')'}>
    <rect width={step} height={step} fill={c} fillOpacity={.18}/>
    <rect width={step*.35} height={step} fill={c} fillOpacity={.84}/>
  </pattern></defs>
}

export function Trace({points,c=blue,width=2.6,dash,id,name,opacity=1}:{
  points:string;c?:string;width?:number;dash?:string|undefined;id?:string;name?:string;opacity?:number}){
  return <polyline points={points} stroke={c} strokeWidth={width} strokeDasharray={dash} strokeOpacity={opacity}
    strokeLinejoin="round" fill="none" {...(id?spot(id,name??id,'line'):{})}/>
}

// 文字和手势区域共用一个中心。未开始操作时不画按钮外框。
export function Pick({x,y,w,text,control,value,active,at='keep',c=blue,size=17,children}:{
  x:number;y:number;w:number;text:string;control:string;value:number;active:boolean;at?:'keep'|'start'|'end';
  c?:string;size?:number;children?:ReactNode}){
  const half=Math.min(w*.39,extent(text)*size*.46)
  return <g>
    {children}
    {active&&<path d={`M${x-half} ${y+5}h${half*2}`} stroke={c} strokeWidth={2.4}/>}
    <Txt x={x} y={y} w={w-8} text={text} c={active?c:ink} size={size} bold={active}/>
    <Tap x={x} y={y-5} w={w-2} h={32} label={text} control={control} value={value} at={at}/>
  </g>
}

export function Dot({x,y,c=blue,r=5,open=false,id,name}:{
  x:number;y:number;c?:string;r?:number;open?:boolean;id?:string;name?:string}){
  return <circle cx={x} cy={y} r={r} stroke={open?c:paper} strokeWidth={open?2.5:1.6} fill={open?paper:c}
    {...(id?spot(id,name??id):{})}/>
}
