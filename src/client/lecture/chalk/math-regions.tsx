import type { ReactNode } from 'react'
import type { Curve, Operation } from '../../../model/lecture/chalk/math-curves.js'
import type { Section } from '../../../model/lecture/chalk/math-regions.js'
import { boundName, gapOf, letter, regionText, sampleStrip, sectionText } from '../../../model/lecture/chalk/math-regions.js'
import { stableValue } from '../../../model/lecture/chalk/math-polynomial.js'
import { numberStr as n, texNum } from '../../../model/lecture/chalk/math-expression.js'
import type { ChalkViewProps } from '../../../model/lecture/chalk/types.js'
import { acc, blue, clamp, font, green, Handle, hot, ink, InkLine, line, MathInk, mix, paper, sub } from './math-grid.js'
import type { Grid, Tag } from './math-grid.js'

const points=(s:Section,count=80)=>Array.from({length:count+1},(_,i)=>s.a+i*(s.b-s.a)/count)
const intervalColor=(s:Section)=>s.above?blue:hot
const height=(m:Operation,x:number)=>m.g?.fn(x)??0
const gapSize=(m:Operation,g:Grid,s:Section)=>Math.max(...points(s,24).map(x=>Math.abs(m.f.fn(x)-height(m,x))*g.dy))
const narrow=(m:Operation,g:Grid,s:Section)=>gapSize(m,g,s)<25||(s.b-s.a)*g.dx<36
const colored=(s:Section)=>s.above?'a':'b'
const coord=(x:number)=>x.toFixed(2)

/** Preserve all endpoints and sample every band separately. Two nearby
 * intersections may otherwise fall between the same pair of regular samples. */
export function insertSamples(f:Curve,marks:Operation[]){
  const xs=marks.flatMap(m=>m.region&&(m.f===f||m.g===f)?
    [...m.region.roots,...m.region.sections.flatMap(s=>points(s))]:[])
  if(!xs.length)return
  const all=f.samples.map((_,i)=>f.lo+i*(f.hi-f.lo)/(f.samples.length-1))
  return [...new Set([...all,...xs])].sort((x,y)=>x-y)
}

export function regionPaint(m:Operation,p:ChalkViewProps,g:Grid,prefix:string,tags:Tag[]){
  const r=m.region!,id=m.part.id,body:ReactNode[]=[],over:ReactNode[]=[]
  const {X,Y}=g,zh=p.zh
  const zero=clamp(Y(0),g.t,g.b),flo=m.f.part.id,glo=m.g?.part.id??'0'
  const shown=r.sections.slice(0,r.shown)
  if(r.approach){
    const {x,distance}=r.approach,k=X(x),u=Y(m.f.fn(x)),v=Y(height(m,x))
    over.push(<path key={id+'gap'} stroke={ink} strokeWidth={2.3} strokeLinecap="round"
      {...acc(id,(zh?'间距 ≈ ':'gap ≈ ')+n(distance),p)} d={`M${k-4} ${u}h8m-4 0V${v}m-4 0h8`}/> )
    tags.push({x:k,y:(u+v)/2,c:ink,id,text:(zh?'间距 ≈ ':'gap ≈ ')+n(distance)})
  }
  const narrowRange=(s:Section)=>narrow(m,g,s)
  for(const [i,s] of shown.entries()){
    const xs=points(s),c=intervalColor(s)
    const commands=(fn:(x:number)=>number)=>xs.map(x=>coord(X(x))+' '+coord(Y(fn(x))))
    const polygon='M'+commands(m.f.fn).join('L')+'L'+commands(x=>height(m,x)).reverse().join('L')+'Z'
    const active=r.total||i===shown.length-1
    const title=sectionText(r,i,flo,glo,zh)
    body.push(<path key={id+i} d={polygon} fill={'url(#'+prefix+colored(s)+')'} opacity={active?1:.38}
      data-math-band={letter(i)} {...acc(id,title,p)}/>)
    const middle=xs.reduce((a,b)=>Math.abs(m.f.fn(a)-height(m,a))>=Math.abs(m.f.fn(b)-height(m,b))?a:b)
    const x=X(middle),y=Y((m.f.fn(middle)+height(m,middle))/2)
    if(!r.total&&active){
      // Keep the probe and its touch target clear of the letter.
      const width=X(s.b)-X(s.a),cursor=Number(m.part.cursor??.5)
      const t=cursor>.5 ? .24 : .76,site=s.a+t*(s.b-s.a),tx=X(site),ty=Y((m.f.fn(site)+height(m,site))/2)
      const lift=Math.abs(Y(m.f.fn(site))-Y(height(m,site)))<23
      const labelY=lift?clamp(ty+(ty<g.h/2?28:-28),g.t+11,g.b-11):ty
      if(width>47)over.push(<g key={id+'name'+i} pointerEvents="none">
        {lift&&<path d={`M${tx} ${ty}V${labelY}`} stroke={c} strokeWidth={1}/>}
        <text x={tx} y={labelY+5} textAnchor="middle" style={{...font,fontWeight:650}} fill={c} stroke={paper} strokeWidth={4} paintOrder="stroke">
          {letter(i)}</text></g>)
    }else if(narrowRange(s)){
      if(g.dx*(s.b-s.a)>20)tags.push({x,y,text:letter(i),c,id})
    }else over.push(<text key={id+'L'+i} x={x} y={y+5} textAnchor="middle" style={{...font,fontSize:15,fontWeight:650}}
      fill={c} stroke={paper} strokeWidth={4} paintOrder="stroke" opacity={active?1:.55} data-chalk-id={id}>{letter(i)}</text>)
  }
  // Fixed vertical limits may cut a band before its natural intersection.
  if(!r.auto)for(const [i,x] of [r.from!,r.to!].entries()){
    if(r.roots.includes(x)||i&&x===r.from)continue
    const yf=Y(m.f.fn(x)),yg=Y(height(m,x))
    body.push(<path key={id+'edge'+i} d={`M${X(x)} ${yf}V${yg}`} stroke={sub} strokeWidth={1.4} strokeDasharray="4 3"/>)
    if(!r.shown)tags.push({x:X(x),y:(yf+yg)/2,text:boundName(x,r),c:sub,id})
  }
  for(const [i,x] of r.roots.entries()){
    const y=height(m,x),label='x ≈ '+boundName(x,r)
    over.push(<g key={id+'root'+i} {...acc(id,label,p)}>
      <path d={`M${X(x)} ${Y(y)}V${zero}`} stroke={mix(ink,58)} strokeWidth={1.1} strokeDasharray="3 4"/>
      <circle cx={X(x)} cy={Y(y)} r={4.35} fill={ink} stroke={paper} strokeWidth={1.85}/>
    </g>)
    if(!r.shown&&r.roots.length<=5&&r.sections.length)tags.push({x:X(x),y:Y(y),text:'x ≈ '+boundName(x,r),c:ink,id})
  }
  const probe=sampleStrip(r,m.part,m.f,m.g)
  if(probe){
    const {x,y1,y2,section:s}=probe
    const top=Y(Math.max(y1,y2)),bottom=Y(Math.min(y1,y2))
    const k=X(x)
    over.push(<g key={id+'probe'} data-chalk-id={id} aria-label={'x = '+n(x)+(zh?'，相距 ':' · gap ')+n(probe.distance)}>
      <path d={`M${k} ${top}V${bottom}`} stroke={paper} strokeWidth={7} strokeLinecap="round"/>
      <path d={`M${k-5} ${top}h10m-5 0V${bottom}m-5 0h10`} fill="none" stroke={green} strokeWidth={3.2} strokeLinecap="round"/>
      {!p.edit&&[top,bottom].map((y,i)=><circle key={i} cx={k} cy={y} r={3.6} stroke={paper} strokeWidth={1.5} fill={green}/>)}
      {p.edit&&<Handle id={id} x={k} y={(top+bottom)/2} name={(zh?'竖直间距':'Vertical distance')+' ≈ '+n(probe.distance)}
        c={green} value={x} move={(u,v,key)=>{
          const t=key?Number(m.part.cursor??.5)+(u||v)*.02:(g.valX(u)-s.a)/(s.b-s.a)
          p.edit?.({set:[{id,cursor:clamp(Number(t.toPrecision(6)),0,1)}]})
        }}/>}
    </g>)
  }
  return {body,over}
}

/** If a small lobe is less than a few pixels wide or high, show its actual
 * height difference on a second, independent scale. Never exaggerate the main axes. */
function Magnified({m,s,zh}:{m:Operation;s:Section;zh:boolean}){
  const xs=points(s),poly=gapOf(m.f,m.g)!,ys=xs.map(x=>Math.abs(stableValue(poly,x)))
  const max=Math.max(...ys),c=intervalColor(s)
  if(!max)return null
  const curve=ys.map((v,i)=>coord(5+112*i/(ys.length-1))+' '+coord(40-34*v/max)).join('L')
  return <div style={{display:'flex',gap:9,alignItems:'center',fontSize:12,color:sub,flexWrap:'wrap'}}>
    <svg width="122" height="46" aria-label={zh?'本段间距放大':'Magnified gap'}>
      <path d={'M5 40L'+curve+'L117 40Z'} fill={mix(c,16)}/>
      <path d={'M'+curve} stroke={c} strokeWidth={1.85} fill="none"/>
      <path d="M5 40H117" stroke={sub} strokeWidth={1}/>
    </svg>
    <span>{zh?'竖直间距 · 单独放大':'Vertical gap · enlarged'}</span>
  </div>
}

const sign=(x:number)=>x<0?'−':'+'
const name=(s:string)=>/^[a-z]\d?$/i.test(s)?s.length===1?s:s[0]+'_{'+s[1]+'}':''
function Totals({m,p}:{m:Operation;p:ChalkViewProps}){
  const r=m.region!,{zh}=p,f=name(m.f.part.id),g=m.g?name(m.g.part.id):''
  const expr=m.g?f&&g?'('+f+'-'+g+')':'':f
  const bounds='_{'+texNum(r.from!)+'}^{'+texNum(r.to!)+'}'
  const pieces=(absolute:boolean)=>r.sections.length>=2&&r.sections.length<=5?r.sections.map((v,i)=>{
    const x=absolute?v.area:v.signed
    return (i?' '+sign(x)+' ':x<0?'−':'')+letter(i)
  }).join(''):''
  return <div style={{paddingTop:7,display:'flex',gap:'7px 20px',alignItems:'baseline',flexWrap:'wrap'}}>
    {[true,false].map(isArea=>{
      const selected=isArea===!!m.part.unsigned
      const intro=isArea?(zh?'面积':'Area'):(zh?'定积分':'Integral')
      const value=isArea?r.area!:r.net!
      return <div key={intro} style={{display:'flex',gap:7,flexWrap:'wrap',alignItems:'baseline',color:selected?ink:sub}}>
        <span>{intro}</span>
        {!isArea&&expr?<MathInk body={'\\int'+bounds+expr+'\\,\\mathrm{d}x'}/>:null}
        {pieces(isArea)&&<span style={{fontSize:13}}>{!isArea&&expr?'= ':''}{pieces(isArea)}</span>}
        <strong style={{fontWeight:selected?650:520}}>≈ {n(value)}</strong>
      </div>
    })}
  </div>
}
export function RegionReadout({m,p,g}:{m:Operation;p:ChalkViewProps;g:Grid}){
  const r=m.region!,zh=p.zh,id=m.part.id
  const a=m.f.part.id,b=m.g?.part.id??'0',probe=sampleStrip(r,m.part,m.f,m.g)
  if(r.area===undefined)return <InkLine id={id} p={p}>{regionText(r,zh)}</InkLine>
  if(!r.shown&&r.sections.length){
    const roots=r.roots.map(x=>boundName(x,r)).join(', ')
    const line=roots?(zh?'交点横坐标':'Intersections')+'  x ≈ '+roots:(zh?'区间内没有交点。':'No crossings in this interval.')
    return <InkLine id={id} p={p}>{line}</InkLine>
  }
  return <div data-chalk-id={id} onClick={()=>p.pick?.(id)} style={{fontSize:14}}>
    {r.sections.slice(0,r.shown).map((s,i)=>{
      const top=s.above?a:b,bottom=s.above?b:a
      const gap=top+' − '+bottom
      const interval='['+boundName(s.a,r)+', '+boundName(s.b,r)+']'
      const active=r.total||i===r.shown-1
      return <div key={i} style={{borderBottom:'1px solid '+mix(line,70),paddingBlock:5}}>
        <div style={{display:'flex',alignItems:'baseline',gap:'4px 11px',flexWrap:'wrap',color:active?ink:sub}}>
          <b style={{fontWeight:650,color:intervalColor(s)}}>{letter(i)}</b>
          <span style={{fontSize:13}}>x ∈ {interval}</span>
          <span style={{fontSize:13}}>{zh?'上减下':'Upper − lower'} {gap}</span>
          <span style={{marginInlineStart:'auto'}}>{zh?'面积':'Area'} ≈ {n(s.area)}</span>
        </div>
        {probe&&active&&<div style={{display:'flex',alignItems:'center',gap:'4px 14px',flexWrap:'wrap',fontSize:13,paddingTop:5}}>
          {name(a)&&(!m.g||name(b))&&<MathInk body={'\\int_{'+texNum(s.a)+'}^{'+texNum(s.b)+'}('+(s.above?name(a):name(b)||'0')+
            '-'+(s.above?name(b)||'0':name(a))+')\\,\\mathrm{d}x'}/>}
          <span style={{color:sub}}>x ≈ {n(probe.x)} · {zh?'间距':'gap'} ≈ {n(probe.distance)}</span>
        </div>}
        {active&&narrow(m,g,s)&&<Magnified m={m} s={s} zh={zh}/>}
      </div>
    })}
    {r.total&&<Totals m={m} p={p}/>}
  </div>
}
