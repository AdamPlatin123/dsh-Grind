import { algebraViews } from './math-algebra.js'
import { curveViews } from './math-curves.js'
import type { ComponentType } from 'react'
import { chord, sums, sinePoint } from '../../../model/lecture/labs/math.js'
import { clamp, fmt } from '../../../model/lecture/labs/lab-kit.js'
import { ink, muted, faint, blue, warm, teal, seq, poly, useMark, waitingForMark, PlaceOnAxis, Drag, Guide, Tag, Pin, MathLine, spot } from './paper.js'
import type { SceneProps } from './paper.js'

function Secant({p,t,zh,uid,compact}:SceneProps){
  const {a,b,h,slope,limit}=chord(p,t),mark=useMark(),hidden=waitingForMark(mark)
  const k=compact?39:30, x0=compact?202:206, y0=compact?264:206
  const X=(v:number)=>x0+k*v,Y=(v:number)=>y0-k*v
  const x=X(a),y=Y(a*a),qx=X(b),qy=Y(b*b)
  const l=x0-158,r=x0+158,top=14,bottom=compact?325:249
  const path=(m:number)=>`M${l} ${y-m*(l-x)}L${r} ${y-m*(r-x)}`
  const line=`${zh?(h?'割线':'切线'):(h?'Secant':'Tangent')} · ${zh?'斜率':'slope'} ${fmt(slope)}`
  const arm=k*.64,ghost=mark?.value??0
  const title=zh?'切点':'Anchor'
  return <g>
    <defs><clipPath id={uid+'chart'}><rect x={l} y={top} width={r-l} height={bottom-top}/></clipPath></defs>
    <g clipPath={`url(#${uid}chart)`}>
      {seq(11).map(i=><path key={i} d={`M${l} ${Y(i-2)}H${r} M${X(i-5)} ${top}V${bottom}`} stroke={faint} strokeWidth={.9}/>)}
      <path d={`M${l} ${y0}H${r}M${x0} ${top}V${bottom}`} stroke={muted} strokeWidth={1.6}/>
      <polyline points={poly(140,v=>[X(v*6-3),Y((v*6-3)**2)])} stroke={ink} fill="none" strokeWidth={2.7} {...spot('curve','y = x²','line')}/>
      {!hidden && <>
        {Math.abs(h)>.11 && <path d={`M${x} ${y}H${qx}V${qy}Z`} stroke={teal} strokeDasharray="4 3" fill={teal} fillOpacity={.1}/>}
        <path d={path(slope)} stroke={blue} strokeWidth={3} {...spot('slope',line,'line')}/>
      </>}
      {mark && (mark.value!==undefined||mark.set) && <path data-mark="" d={path(ghost)} stroke={warm} strokeWidth={2.6} strokeDasharray="8 6" fill="none"
        {...spot('proposed',mark.describe(ghost),'line')}/>}
    </g>
    <Tag x={r+12} y={y0+5}>x</Tag><Tag x={x0+14} y={25}>y</Tag>
    {[-2,-1,0,1,2].map(v=><Tag key={v} x={X(v)} y={y0+19} color={muted} size={15}>{v}</Tag>)}
    {[2,4,6].map(v=><Tag key={v} x={x0-12} y={Y(v)+5} color={muted} size={15}>{v}</Tag>)}
    <Pin x={x} y={y} id="anchor" word={`${title} P (${a}, ${fmt(a*a,6)})`} />
    <Tag x={x+(a<0?18:-17)} y={y-12} color={blue} strong>P</Tag>
    {!hidden && Math.abs(h)>.08 && <Pin x={qx} y={qy} id="edge" word={`Q (${fmt(b)}, ${fmt(b*b)})`} color={teal} outline/>}
    {!hidden && Math.abs(h)>.55 && <Tag x={qx+18*Math.sign(h)} y={qy+6} color={teal} strong>Q</Tag>}
    {mark && (mark.value!==undefined||mark.set) && <Pin x={x+arm} y={y-arm*ghost} id="pred" word={mark.describe(ghost)} outline color={warm} r={8}/>}
    {mark?.phase==='done' && <circle data-answer="" cx={x+arm} cy={y-arm*limit} r={4.8} fill={blue}/>}
    <MathLine x={compact?200:498} y={compact?362:79} w={206} math="f(x)=x^2" size={20}/>
    {!compact && <>
      <Tag x={498} y={130} color={blue}>P ({fmt(a)}, {fmt(a*a)})</Tag>
      {!mark && <Tag x={498} y={173} color={teal}>{h?`Q (${fmt(b)}, ${fmt(b*b)})`:(zh?'两点重合':'Points coincide')}</Tag>}
      <Tag x={498} y={220} color={mark?warm:blue} size={17}>{mark?(zh?'虚线表示你的预测':'Dashed line · your mark'):h?(zh?'过 P、Q 的割线':'Secant through P and Q'):(zh?'极限位置 · 切线':'Limit · tangent')}</Tag>
    </>}
    <PlaceOnAxis x={l} y={top} width={r-l} height={bottom-top} zero={y} unit={-arm} vertical/>
    <Drag cx={qx} cy={qy} control="stepX" at="start" value={xx=>(xx-x)/k} r={16}/>
    <Drag cx={x} cy={y} control="point" value={xx=>(xx-x0)/k} r={15}/>
  </g>
}

function Riemann({p,t,zh,compact}:SceneProps) {
  const sig=(v:number)=>Number(v.toPrecision(6))
  const {n,b,dx,total}=sums(p,t),w=compact?400:640,base=compact?308:248
  const u=(w-112)/4, v=(base-47)/16, left=57, x=(a:number)=>left+u*a
  // 横向尺固定，纵向随区间放大。b 变成原来的一半时，图上仍能看清取样点。
  const scale=v*16/(b*b), y=(a:number)=>base-scale*a
  return <g>
    {[.5,1].map(f=><g key={f}>
      <Guide x={left} y={y(f*b*b)} u={x(4)} v={y(f*b*b)} color={faint}/>
      <Tag x={left-8} y={y(f*b*b)+5} size={15} anchor="end" color={muted}>{fmt(f*b*b,2)}</Tag>
    </g>)}
    {seq(n).map(i=>{
      const a=dx*i,z=a+dx*p.sample!,h=z*z
      const word=zh?`第 ${i+1} 条 · 宽 ${sig(dx)}，高 ${sig(h)}，面积 ${sig(h*dx)}`
        :`Strip ${i+1} · width ${sig(dx)}, height ${sig(h)}, area ${sig(h*dx)}`
      return <g key={i} {...spot('part'+i,word)}>
        <rect x={x(a)} y={y(h)} width={u*dx} height={h*scale} fill={blue} fillOpacity={.12+i%2*.045} stroke={blue} strokeWidth={Math.min(1.6,u*dx*.22)}/>
        <circle cx={x(z)} cy={y(h)} r={Math.min(3.6,Math.max(1,u*dx/4))} fill={warm} />
      </g>
    })}
    <polyline {...spot('parabola','y = x²','line')} points={poly(120,f=>[x(f*b),y((f*b)**2)])} stroke={ink} fill="none" strokeWidth={3}/>
    <path d={`M${left} 25V${base}H${x(4)+16}`} stroke={muted} strokeWidth={1.8} fill="none"/>
    <Tag x={left-19} y={23}>y</Tag><Tag x={x(4)+30} y={base+5}>x</Tag>
    {seq(5).map(i=><g key={i}><path d={`M${x(i)} ${base}v6`} stroke={muted}/><Tag x={x(i)} y={base+24} color={muted} size={16}>{i}</Tag></g>)}
    <Guide x={x(b)} y={base} u={x(b)} v={y(b*b)} color={teal}/>
    <Pin x={x(b)} y={y(b*b)} color={teal} id="right" word={`b = ${b}, f(b) = ${fmt(b*b)}`}/>
    <Tag x={x(b)} y={26} color={teal} size={17}>b = {fmt(b)}</Tag>
    <MathLine x={b>=1.7?x(b*.32):x(2.9)} y={y(.68*b*b)} w={128} math="y=x^2"/>
    <Tag x={w/2} y={base+59} color={blue} strong id="partition" word={`n = ${n}, S = ${fmt(total)}`}>{zh?`${n} 份${p.sample===0?' · 取左端':p.sample===1?' · 取右端':p.sample===.5?' · 取中点':' · 区间内取样'}`:`n = ${n}   ·   ${p.sample===0?'left endpoints':p.sample===1?'right endpoints':'inside'}`}</Tag>
    <Drag cx={x(b)} cy={y(b*b)} control="endX" value={xx=>(xx-left)/u} r={23}/>
  </g>
}

function Sine({p,t,zh,compact}:SceneProps) {
  const mark=useMark(), hidden=waitingForMark(mark)
  const {angle,x,y}=sinePoint(p,t), end=p.angle!
  const r=compact?70:107,cx=compact?91:137,cy=compact?197:157,l=cx+r+(compact?36:54),right=compact?370:605
  const X=(a:number)=>l+(right-l)*a/end,Y=(v:number)=>cy-r*v
  const px=cx+x*r,py=Y(y),sx=X(angle)
  const label=`${fmt(angle,1)}° · sin θ = ${fmt(y)}`
  const last=(a:number,b:number)=>{
    const rad=Math.atan2(cy-b,a-cx)*180/Math.PI
    const turns=[rad-360,rad,rad+360,rad+720].filter(n=>n>=0&&n<=end)
    return 6*(turns.sort((a,b)=>Math.abs(a-angle)-Math.abs(b-angle))[0]??clamp(rad,0,end))/end
  }
  return <g>
    <circle cx={cx} cy={cy} r={r} fill={blue} fillOpacity={.035} stroke={ink} strokeWidth={2}/>
    <Guide x={cx-r-9} y={cy} u={cx+r+7} v={cy} dash={false}/>
    <Guide x={cx} y={Y(1)-12} u={cx} v={Y(-1)+12} dash={false}/>
    <path d={`M${l} ${Y(1)-8}V${Y(-1)+8}M${l} ${cy}H${right+10}`} fill="none" stroke={muted} strokeWidth={1.4}/>
    <Guide x={right} y={Y(1)} u={right} v={Y(-1)} color={mark?warm:faint}/>
    {[1,-1].map(v=><g key={v}><Guide x={l} y={Y(v)} u={right} v={Y(v)} color={faint}/>
      <Tag x={l-8} y={Y(v)+5} anchor="end" size={16}>{v}</Tag></g>)}
    <Tag x={l} y={Y(-1)+31} color={muted} size={16}>0°</Tag>
    {(hidden || angle<end) && <Tag x={right} y={Y(-1)+31} color={muted} size={16}>{fmt(end)}°</Tag>}
    <Tag x={cx} y={Y(1)-28} strong>{zh?'单位圆':'Unit circle'}</Tag>
    <MathLine x={(l+right)/2} y={Y(1)-33} w={168} math="y=\sin\theta"/>
    {!hidden && <>
      <path d={`M${cx} ${cy}L${px} ${py}V${cy}`} stroke={blue} strokeWidth={2.6} fill={blue} fillOpacity={.12}/>
      <Guide x={px} y={py} u={sx} v={py} color={teal}/>
      <polyline points={poly(164,f=>[X(angle*f),Y(Math.sin(angle*f*Math.PI/180))])} stroke={blue} fill="none" strokeWidth={3} {...spot('sine',label,'line')}/>
      <Pin x={px} y={py} id="tip" word={label} color={teal}/>
      <rect x={sx-5} y={py-5} width={10} height={10} fill={blue} {...spot('sample',label)}/>
      <Tag x={cx} y={Y(-1)+31} color={teal} strong>{fmt(angle,1)}°</Tag>
    </>}
    {mark && (mark.value!==undefined||mark.set) && <g data-mark="">
      <Guide x={right-49} y={Y(mark.value??0)} u={right+16} v={Y(mark.value??0)} color={warm} width={2.5}/>
      <Pin x={right} y={Y(mark.value??0)} id="suggest" word={mark.describe(mark.value??0)} color={warm} outline r={8}/>
    </g>}
    {mark?.phase==='done' && <circle data-answer="" cx={sx} cy={py} r="4" fill={blue}/>}
    <PlaceOnAxis x={l} y={Y(1)-16} width={right-l+20} height={2*r+32} zero={cy} unit={-r} vertical/>
    <Drag cx={px} cy={py} control="time" value={last} r={22}/>
    <Drag cx={sx} cy={py} control="time" value={xx=>6*(xx-l)/(right-l)} r={23}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={secant:Secant,riemann:Riemann,sine:Sine,...algebraViews,...curveViews}
