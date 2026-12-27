import { ink, muted, faint, blue, warm, teal, seq, poly, Drag, Guide, Tag, Pin, MathLine, spot } from './paper.js'
import { fmt, tex } from '../../../model/lecture/labs/lab-kit.js'
import { arcAngles, taylor, mapping } from '../../../model/lecture/labs/math-curves.js'
import type { SceneProps } from './paper.js'

function Transform({p,t,zh,uid,compact}:SceneProps){
  const {x,y,k,h}=mapping(p,t)
  const w=compact?400:640,ox=w/2,oy=compact?289:227
  const u=(w-52)/12.8,v=(oy-37)/4.6
  const X=(x:number)=>ox+u*x,Y=(y:number)=>oy-v*y
  return <g>
    <defs><clipPath id={uid+'window'}><rect x="14" width={w-28} y="20" height={oy+6}/></clipPath></defs>
    {[-6,-4,-2,0,2,4,6].map(i=><g key={i}>
      <Guide x={X(i)} y={oy} u={X(i)} v={27} color={i===0?muted:faint} dash={false}/>
      <Tag x={X(i)} y={oy+21} color={muted} size={15}>{i}</Tag>
    </g>)}
    {[0,2,4].map(i=><g key={i}>
      <Guide x={X(-6)} y={Y(i)} u={X(6)} v={Y(i)} color={i===0?muted:faint} dash={false}/>
      {!!i&&<Tag x={X(-6)-14} y={Y(i)+5} color={muted} size={15}>{i}</Tag>}
    </g>)}
    <Tag x={X(6)+17} y={oy+5}>x</Tag><Tag x={17} y={30}>y</Tag>
    <g clipPath={`url(#${uid}window)`}>
      {[0,t].map((time,i)=><polyline key={i} points={poly(120,f=>{
        const v=mapping(p,time,(f-.5)*4.8);return [X(v.x),Y(v.y)]
      })} fill="none" strokeWidth={i?3.2:2.2} stroke={i?blue:warm} strokeDasharray={i?undefined:'6 4'}
      {...spot(i?'shift':'input',i?`k=${fmt(k)}, h=${fmt(h)}`:'f(u)=u²','line')}/>)}
    </g>
    <Guide x={X(p.original!)} y={Y(y)} u={X(x)} v={Y(y)} color={teal}/>
    <Guide x={X(x)} y={Y(y)} u={X(x)} v={oy} color={blue}/>
    <Pin x={X(p.original!)} y={Y(y)} id="source" word={`u = ${p.original}`} color={warm} outline r={8}/>
    <Pin x={X(x)} y={Y(y)} id="image" word={`(${fmt(x)}, ${fmt(y)})`}/>
    <MathLine x={ox} y={oy+57} w={w-22} math={tex`f(u)=u^2\qquad ${k===1?'':fmt(k,2)}${h===0?'x':`(x${h<0?'+':'-'}${fmt(Math.abs(h),2)})`}=${fmt(p.original!)}`} size={18}/>
    {compact&&<Tag x={ox} y={383} color={warm} size={16}>{zh?'虚线是原来的图像':'Dashes show the original curve'}</Tag>}
    <Drag cx={X(p.original!)} cy={Y(y)} control="original" value={xx=>(xx-ox)/u}/>
  </g>
}
const rad=Math.PI/180
function Inscribed({p,t,zh,compact}:SceneProps){
  const {arc,position}=arcAngles(p,t),cx=compact?198:208,cy=compact?176:158,r=compact?131:121
  const X=(a:number,d=r)=>cx+d*Math.cos(a*rad),Y=(a:number,d=r)=>cy-d*Math.sin(a*rad)
  const a=arc/2,px=X(position),py=Y(position),ax=X(a),ay=Y(a),by=Y(-a)
  const boundary=12+a, last=boundary+(360-2*boundary)*p.travel!
  const angle=(x:number,y:number)=>{const z=(Math.atan2(cy-y,x-cx)/rad+360)%360;return 5*(z-boundary)/(last-boundary)}
  const wedge=(x:number,y:number,radius:number)=>{
    const start=Math.atan2(ay-y,ax-x),stop=Math.atan2(by-y,ax-x)
    return `M${x} ${y}l${radius*Math.cos(start)} ${radius*Math.sin(start)}A${radius} ${radius} 0 0 1 ${x+radius*Math.cos(stop)} ${y+radius*Math.sin(stop)}Z`
  }
  return <g>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke={muted} strokeWidth={1.6}/>
    <path d={`M${ax} ${ay}A${r} ${r} 0 0 1 ${ax} ${by}`} stroke={teal} fill="none" strokeWidth={5} {...spot('AB',`AB · ${fmt(arc)}°`,'line')}/>
    <path d={`M${ax} ${ay}L${cx} ${cy}L${ax} ${by}`} fill="none" stroke={warm} strokeDasharray="6 4" strokeWidth={2}/>
    <path d={wedge(cx,cy,25)} stroke={warm} fill={warm} fillOpacity={.16} {...spot('aob',`∠AOB = ${fmt(arc)}°`)}/>
    <path d={`M${ax} ${ay}L${px} ${py}L${ax} ${by}`} fill="none" stroke={blue} strokeWidth={2.8}/>
    <path d={wedge(px,py,23)} stroke={blue} fill={blue} fillOpacity={.24} {...spot('apb',`∠APB = ${fmt(arc/2)}°`)}/>
    <Tag x={cx-14} y={cy+6} color={warm}>O</Tag>
    {[a,-a,position].map((q,i)=><g key={i}>
      <Pin x={X(q)} y={Y(q)} id={'abc'+i} word={`${'ABP'[i]} · ${fmt(q)}°`} color={i===2?blue:teal} r={i===2?7:4}/>
      <Tag x={X(q,r+19)} y={Y(q,r+19)+6} color={i===2?blue:ink} strong>{'ABP'[i]}</Tag>
    </g>)}
    <Tag x={compact?200:501} y={compact?373:142} color={warm}>∠AOB　{fmt(arc)}°</Tag>
    {!compact && <Tag x={501} y={188} color={teal} size={17}>{zh?'盯住右边的弧 AB':'Watch the arc AB'}</Tag>}
    <Drag cx={px} cy={py} control="time" value={angle}/>
  </g>
}
function Taylor({p,t,zh,compact}:SceneProps){
  const w=compact?400:640,ox=w/2,base=compact?304:243
  const u=(w-84)/6.4, xx=p.point!, v=taylor(p,t), points=seq(161).map(i=>taylor(p,t,(i-80)/25).value)
  const a=Math.min(-1.1,...points)-.1,b=Math.max(1.1,...points)+.1
  const X=(x:number)=>ox+x*u,Y=(y:number)=>base-(y-a)/(b-a)*(base-51)
  return <g>
    <path d={`M${X(-3.2)} ${Y(0)}H${X(3.2)}M${ox} 43V${base}`} stroke={muted} strokeWidth={1.5} fill="none"/>
    {[-3,-2,-1,0,1,2,3].map(q=><Tag key={q} x={X(q)} y={base+20} color={muted} size={16}>{q}</Tag>)}
    {[-1,0,1,...(a<-4?[-4]:[])].map(q=><Tag key={q} x={X(-3.2)-7} y={Y(q)+5} anchor="end" color={muted} size={16}>{q}</Tag>)}
    <Tag x={X(3.2)+14} y={base+20} color={muted} size={16}>x</Tag>
    <Tag x={w*.29} y={25} color={muted}>cos x</Tag><Tag x={w*.69} y={25} color={blue} strong>{zh?`${v.order} 次多项式`:`Degree ${v.order}`}</Tag>
    <polyline points={poly(180,f=>[X((f-.5)*6.4),Y(Math.cos((f-.5)*6.4))])} fill="none" stroke={ink} strokeDasharray="6 4" strokeWidth={2.5} {...spot('cos','cos x','line')}/>
    <polyline points={points.map((z,i)=>[X((i-80)/25),Y(z)].join(',')).join(' ')} fill="none" stroke={blue} strokeWidth={3} {...spot('series',`P${v.order}`,'line')}/>
    <Guide x={X(xx)} y={46} u={X(xx)} v={base} color={teal}/>
    <Guide x={X(xx)} y={Y(v.value)} u={X(xx)} v={Y(Math.cos(xx))} width={4} color={warm} dash={false}/>
    <Pin x={X(xx)} y={Y(Math.cos(xx))} color={ink} id="actual" word={'cos x = '+fmt(Math.cos(xx),6)} outline r={8}/>
    <Pin x={X(xx)} y={Y(v.value)} id="probe" word={`P${v.order} = ${fmt(v.value,6)}`}/>
    <MathLine x={ox} y={base+51} w={w-10} math={tex`x=${fmt(xx)}\quad P_{${v.order}}(x)${v.order===0?'=':'\\approx'}${fmt(v.value,5)}`}/>
    <Drag cx={X(xx)} cy={Y(v.value)} control="point" value={x=>(x-ox)/u}/>
  </g>
}
export const curveViews={transform:Transform,inscribed:Inscribed,taylor:Taylor}
