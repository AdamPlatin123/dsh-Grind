import { ink, muted, faint, blue, warm, teal, seq, poly, Drag, Guide, Tag, Pin, MathLine, spot, Arrow } from './paper.js'
import { useRef } from 'react'
import { fmt, tex } from '../../../model/lecture/labs/lab-kit.js'
import { elimination, warp, polar } from '../../../model/lecture/labs/math-algebra.js'
import type { SceneProps } from './paper.js'

function Rows({p,t,zh,compact}:SceneProps){
  const {step,rows,before,x,y,z}=elimination(p,t)
  const base=useRef(p.rhsA!)
  const width=compact?400:640, mx=width/2, top=compact?111:79, gap=compact?50:42
  const index=[-1,1,2,2,2,1,0][step]!, col=[-1,0,0,1,2,1,0][step]!
  const X=(i:number)=>mx+(compact?[-112,-52,12,119]:[-142,-54,34,166])[i]!
  const Y=(i:number)=>top+gap*i
  const val=(n:number)=>fmt(n,4).replace('-','−')
  const names=['x','y','z',zh?'右边':'RHS']
  const heading=names.map((name,j)=>j===3?name:zh?`${name} 的系数`:`coefficient of ${name}`)
  const rhs=(n:number)=>fmt(n,3)
  const ops=[tex`2x+y+z=${rhs(p.rhsA!)}`,tex`R_2\gets R_2-2R_1`,tex`R_3\gets R_3+R_1`,tex`R_3\gets R_3+R_2`,
    tex`z=${rhs(z)}`,tex`-8y-2(${rhs(z)})=${rhs(rows[1]![3]!)}`,tex`2x+(${rhs(y)})+(${rhs(z)})=${rhs(p.rhsA!)}`]
  return <g>
    <MathLine x={mx} y={compact?34:24} w={width-14} math={ops[step]!} size={20}/>
    {names.map((name,j)=><Tag key={name} x={X(j)} y={top-gap*.65} color={j===col?blue:muted} strong>{name}</Tag>)}
    {rows.map((row,i)=>{
      const on=i===index
      return <g key={i}>
        {on&&<rect x={mx-(compact?181:238)} y={Y(i)-gap*.47} width={compact?362:476} height={gap*.85} rx={5} fill={blue} fillOpacity={.09}/>}
        <Tag x={mx-(compact?158:213)} y={Y(i)+6} color={on?blue:muted} size={17}>R{i+1}</Tag>
        {row.map((v,j)=><g key={j} {...spot('r'+i+j,`R${i+1} · ${heading[j]} ${val(v)}`)}>
          {on&&j===col&&<circle cx={X(j)} cy={Y(i)-1} r={17} stroke={blue} strokeWidth={2.2} fill="none"/>}
          <Tag x={X(j)} y={Y(i)+6} strong={on} color={on?blue:v===0?muted:ink} size={val(v).length>5?17:21}>{val(v)}</Tag>
        </g>)}
      </g>
    })}
    <path d={`M${mx+(compact?55:88)} ${top-21}v${2*gap+40}`} stroke={muted} strokeWidth={1.6}/>
    <path data-detail="" d={`M${X(3)-20} ${Y(0)+13}h40`} stroke={teal} strokeWidth={2.4}/>
    {before && <>
      <Tag x={mx} y={Y(2)+gap} size={17} color={muted}>{zh?'原来这一行':'Before'}　{before.slice(0,3).map(val).join('　')}　│　{val(before[3]!)}</Tag>
      <MathLine x={mx} y={Y(2)+gap*1.85} w={width-14} math={tex`${rhs(before[3]!)}${step===1?'-2\\cdot': '+'}(${rhs(rows[step===3?1:0]![3]!)})=${rhs(rows[index]![3]!)}`}/>
    </>}
    {!before && step>=4 && [z,y,x].slice(0,step-3).map((n,i)=><g key={i}>
      <Pin x={mx+((i-(step-4)/2)*(compact?123:162))} y={Y(2)+gap} id={'sol'+i} word={['z','y','x'][i]+' = '+val(n)} color={i===step-4?blue:teal} r={4}/>
      <MathLine x={mx+((i-(step-4)/2)*(compact?123:162))} y={Y(2)+gap+30} w={compact?124:164} math={['z','y','x'][i]+'='+rhs(n)} size={16}/>
    </g>)}
    {!step && <Tag x={mx} y={Y(2)+gap*1.4} color={muted}>{zh?'把竖线右边的常数一起带上':'Keep the constants on the right'}</Tag>}
    <g onPointerDownCapture={()=>{base.current=p.rhsA!}}><Drag cx={X(3)} cy={Y(0)} control="rhsA" value={(_,yy)=>base.current+(Y(0)-yy)/8} r={22}/></g>
  </g>
}

function Eigen({p,t,zh,uid,compact}:SceneProps){
  const {x,y,u,a,b}=warp(p,t)
  const cx=compact?200:211,cy=compact?169:159
  const extent=Math.max(1,Math.abs(p.stretch!),Math.abs(p.shear!),Math.abs(p.stretch!+p.shear!),Math.hypot(p.stretch!,p.shear!))
  const k=Math.min(compact?63:68,170/extent)
  const X=(z:number)=>cx+z*k, Y=(z:number)=>cy-z*k
  const line=(q:number,r:number,c:number,d:number)=>`M${X(a*q+b*r)} ${Y(r)}L${X(a*c+b*d)} ${Y(d)}`
  return <g>
    <defs><clipPath id={uid+'plane'}><rect x={cx-183} y={cy-132} width={366} height={264}/></clipPath></defs>
    <g clipPath={`url(#${uid}plane)`}>
      {seq(13).map(i=><path key={i} d={line(i-6,-3,i-6,3)+line(-6,i-6,6,i-6)} stroke={i===6?muted:faint} fill="none" strokeWidth={i===6?1.5:1}/>)}
      <polygon points={[[cx,cy],[X(a),cy],[X(a+b),Y(1)],[X(b),Y(1)]].map(q=>q.join(',')).join(' ')}
        stroke={teal} strokeWidth={1.7} fill={teal} fillOpacity={.12} {...spot('det',(zh?'单位方格的新面积 ':'Transformed unit area ')+fmt(Math.abs(a)))}/>
      <Guide x={X(-3*x)} y={Y(-3*y)} u={X(3*x)} v={Y(3*y)} color={warm} width={2}/>
      <Arrow x1={cx} y1={cy} x2={X(x)} y2={Y(y)} color={warm} dashed/>
      <g {...spot('new',`Aₛv = (${fmt(u)}, ${fmt(y)})`,'line')}><Arrow x1={cx} y1={cy} x2={X(u)} y2={Y(y)} color={blue} width={4}/></g>
      <Pin x={X(x)} y={Y(y)} outline color={warm} id="original" word={`v = (${fmt(x)}, ${fmt(y)})`} r={8}/>
      <Pin x={X(u)} y={Y(y)} r={4} id="mapped" word={`Aₛv = (${fmt(u)}, ${fmt(y)})`}/>
    </g>
    <MathLine x={compact?200:515} y={compact?338:111} h={65} w={compact?350:224}
      math={tex`A_s=\begin{pmatrix}${fmt(a,2)}&${fmt(b,2)}\\0&1\end{pmatrix}`}/>
    <Tag x={compact?200:515} y={compact?389:201} color={warm} size={17}>{zh?'虚线 · 原向量所在的直线':'Dash · original line'}</Tag>
    <Drag cx={X(x)} cy={Y(y)} control="direction" value={(xx,yy)=>Math.atan2(cy-yy,xx-cx)*180/Math.PI}/>
  </g>
}
function Complex({p,t,zh,compact}:SceneProps){
  const {angle,r,x,y}=polar(p,t),v=polar(p,0)
  const cx=compact?200:216,cy=compact?171:159,k=(compact?135:124)/Math.max(p.radius!,p.radius!*p.factor!)
  const X=(z:number)=>cx+z*k,Y=(z:number)=>cy-z*k
  return <g>
    <circle cx={cx} cy={cy} r={p.radius!*k} fill="none" stroke={faint} strokeWidth={1.5}/>
    <Guide x={cx-161} y={cy} u={cx+158} v={cy} dash={false}/>
    <Guide x={cx} y={cy-147} u={cx} v={cy+147} dash={false}/>
    <Tag x={cx+178} y={cy+5}>Re</Tag><Tag x={cx+18} y={cy-141}>Im</Tag>
    <polyline points={poly(84,q=>{const z=polar(p,t*q);return [X(z.x),Y(z.y)]})} fill="none" strokeWidth={2} stroke={teal} {...spot('arc',`${fmt(angle-v.angle)}°`,'line')}/>
    <Arrow x1={cx} y1={cy} x2={X(v.x)} y2={Y(v.y)} color={warm} dashed/>
    <Arrow x1={cx} y1={cy} x2={X(x)} y2={Y(y)} color={blue} width={3.6}/>
    <Pin x={X(v.x)} y={Y(v.y)} id="input" word={`r = ${p.radius}, θ = ${p.start}°`} outline color={warm} r={8}/>
    <Pin x={X(x)} y={Y(y)} id="new" word={`r = ${fmt(r)}, θ = ${fmt(angle)}°`} r={5}/>
    <Tag x={compact?200:509} y={compact?347:134} color={warm} size={17}>{zh?'空心点 · 原复数':'Open dot · input'}</Tag>
    <Tag x={compact?200:509} y={compact?379:182} color={blue} strong size={18}>{zh?'转过':'Turn'} {fmt(angle-v.angle,2)}°　× {fmt(r/p.radius!,2)}</Tag>
    <Drag cx={X(v.x)} cy={Y(v.y)} control="start" value={(xx,yy)=>Math.atan2(cy-yy,xx-cx)*180/Math.PI}/>
  </g>
}
export const algebraViews={elimination:Rows,eigen:Eigen,complex:Complex}
