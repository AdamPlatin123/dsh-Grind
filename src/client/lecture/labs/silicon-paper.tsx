import type {ReactNode} from 'react'
import {paper} from './paper.js'
import {navy,sky,Wire} from './devices-paper.js'

// 用同一墨色的排线区分材料。每个实验和对比列都有自己的图案 ID。
export function Grain({id,tone=navy,pitch=7,tilt=34}:{id:string;tone?:string;pitch?:number;tilt?:number}){
  return <defs>
    <pattern id={id} width={pitch} height={pitch} patternUnits="userSpaceOnUse" patternTransform={`rotate(${tilt})`}>
      <path d={`M0 0V${pitch}`} stroke={tone} opacity={.31} strokeWidth={1.25}/>
    </pattern>
  </defs>
}
export function Wafer({uid,x,y,w,h,children,depth=8}:{
  uid:string;x:number;y:number;w:number;h:number;depth?:number;children?:ReactNode
}){
  const base=uid+'-base',side=uid+'-edge',r=x+w,b=y+h,d=depth
  return <g>
    <defs><linearGradient id={base} x1=".1" y1="0" x2=".9" y2="1">
      <stop offset="0" stopColor={paper}/><stop offset=".53" stopColor={sky} stopOpacity={.33}/>
      <stop offset="1" stopColor={sky} stopOpacity={.69}/>
    </linearGradient></defs>
    <Grain id={side} pitch={4.5}/>
    <path d={`M${x} ${b}l${d} ${d}H${r+d}V${y+d}l${-d} ${-d}V${b}Z`} stroke={navy} strokeWidth={1.35} fill={sky}/>
    <path d={`M${x} ${b}l${d} ${d}H${r+d}V${y+d}l${-d} ${-d}V${b}Z`} fill={`url(#${side})`}/>
    <Wire d={`M${r} ${b}l${d} ${d}`} width={1.3}/>
    <rect x={x} y={y} width={w} height={h} fill={`url(#${base})`} stroke={navy} strokeWidth={1.6}/>
    {children}
  </g>
}

export function DotCharge({x,y,r=7,tone,positive=false,open=false}:{
  x:number;y:number;r?:number;tone:string;positive?:boolean;open?:boolean
}){
  return <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={open?paper:tone} stroke={tone} strokeWidth={1.7}/>
    <path d={`M${-r*.52} 0H${r*.52}`+(positive?`M0 ${-r*.52}V${r*.52}`:'')}
      stroke={open?tone:paper} strokeWidth={1.9} strokeLinecap="round"/>
  </g>
}
