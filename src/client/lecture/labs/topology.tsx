import type {ComponentType} from 'react'
import {triangle,vanish,surface,knot,braid} from '../../../model/lecture/labs/topology.js'
import {Tag,Guide,seq,Pin,Drag,spot,poly,muted,teal,blue,warm,faint,paper,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {space,clean} from './plot-paper.js'
import {Party,Flow} from './topology-edges.js'

function Metric({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=triangle(p),b=vanish(p,t),S=h-162,left=w/2-S/2,base=h-65
  const X=(v:number)=>left+S*v,Y=(v:number)=>base-S*v
  const proj=(v:number)=>w*.5+v*w*.215,low=h-72,Z=(v:number)=>78+(low-78)*v
  const degree=clean(a.angle,5)+'°',turn=a.angle*Math.PI/180
  const wedge=(j:number,f:number,r:number):[number,number]=>j?[left+r*Math.sin(turn*f),Y(1)+r*Math.cos(turn*f)]
    :[X(1)-r*Math.cos(turn*f),base-r*Math.sin(turn*f)]
  return <g>
    <Options x={10} y={28} w={w-20} control="kind" selected={p.kind!} items={zh?['欧氏平面','球面','双曲面','射影']:['Plane','Sphere','Hyperbolic','Projective']}/>
    {p.kind===3?<g>
      <Guide x={25} y={Z(0)} u={w-25} v={Z(0)} color={muted}/>
      {[-1,1].map(i=><g key={i}>
        <Guide x={proj(b.shift+i)} y={low} u={proj(b.shift)} v={Z(0)} color={muted}/>
        <Guide x={proj(b.shift+i)} y={low} u={proj(b.shift+i*b.inv)} v={Z(b.inv)} color={blue} dash={false} width={3}/>
      </g>)}
      {seq(8).map(i=><Guide key={i} x={proj(b.shift-1/(i+1))} y={Z(1/(i+1))} u={proj(b.shift+1/(i+1))} v={Z(1/(i+1))} color={faint} dash={false}/>)}
      <Guide x={proj(b.shift-1)} y={low+8} u={proj(b.shift+1)} v={low+8} color={teal} dash={false} width={3}/>
      {[-1,1].map(i=><Guide key={i} x={proj(b.shift+i)} y={low+2} u={proj(b.shift+i)} v={low+14} color={teal} dash={false}/>)}
      <Label x={proj(b.shift)} y={low+29} width={w*.45} text={zh?'原间距 2':'Original gap 2'} tone={teal} size={16}/>
      <Guide x={proj(b.left)} y={Z(b.inv)} u={proj(b.right)} v={Z(b.inv)} color={warm} width={4} dash={false}/>
      <Pin x={proj(b.shift)} y={Z(0)} id="limit" word={(zh?'消失点 ':'Vanishing point ')+b.shift} outline/>
      <Drag cx={proj(b.shift)} cy={Z(0)} control="slant" value={x=>(x-w*.5)/(w*.215)} at="keep"/>
      <Label x={w/2} y={h-22} width={w-20} text={t===6?zh?'消失点 · 深度趋于无穷':'Vanishing point · infinite-depth limit':
        (zh?'深度 ':'Depth ')+clean(1/b.inv)+'   ·   '+(zh?'像距 ':'Gap ')+clean(b.right-b.left)} size={18}/>
    </g>:<g>
      <Label x={w/2} y={64} width={w-12} text={(zh?'两直角边各 ':'Each leg ')+clean(p.side!,5)+(t>=4?(zh?'   ·   虚线为平面对边':'   ·   Dashed = flat'):'')} size={16} tone={muted}/>
      {t>=4&&<g>
        <Guide x={X(1)} y={base} u={left} v={Y(1)} color={muted}/>
        {[0,1].map(i=>{
          const [u,v]=i?[left,Y(1)]:[X(1),base],[e,f]=wedge(i,1,.32*S)
          return <g key={i}>
            <polygon points={u+','+v+' '+poly(30,q=>wedge(i,q,32))} fill={warm} opacity=".19"/>
            <polyline points={poly(30,q=>wedge(i,q,32))} stroke={warm} strokeWidth={2} fill="none"/>
            <Guide x={u} y={v} u={e} v={f} color={teal} width={2} dash={false}/>
          </g>
        })}
      </g>}
      <Guide x={left} y={base} u={X(1)} v={base} color={faint}/>
      <Guide x={left} y={base} u={left} v={Y(1)} color={faint}/>
      <Guide x={left} y={base} u={X(Math.min(1,t/2))} v={base} color={blue} dash={false} width={3}/>
      <path d={`M${left} ${base-12}h12v12`} fill="none" stroke={muted} strokeWidth={1.8}/>
      {t>2&&<polyline points={poly(70,f=>{const [x,y]=a.point(f*Math.min(1,t/2-1));return[X(x),Y(y)]})}
        fill="none" strokeWidth={3.4} stroke={warm} {...spot('arc',zh?'对边测地线':'Joining geodesic')}/>}
      {t>4&&<Guide x={left} y={Y(1)} u={left} v={Y((6-t)/2)} color={blue} width={3} dash={false}/>}
      <Tag x={left+20} y={base-19} size={17}>90°</Tag>
      {t>=4&&<g>
        <Tag x={X(1)} y={base+22} color={warm} size={17}>{degree}</Tag>
        <Tag x={left-7} y={Y(1)+5} anchor="end" color={warm} size={17}>{degree}</Tag>
      </g>}
      <Label x={w/2} y={h-14} width={w-14} text={t===6?'90° + 2 × '+degree+' ≈ '+clean(a.sum,6)+'°':zh?'沿曲线的切线读角度':'Read the angles at the tangents'} size={18} tone={blue} strong id="sum"/>
    </g>}
  </g>
}

function Surface({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=surface(p,t),stretch=p.stretch!
  const y=h*.466,max=h*.302,r=Math.min(w*.258,max/(a.hole?.46+.27*stretch:Math.hypot(.46,.89*stretch)))
  const proj=(u:number,v:number):[number,number]=>[w*.3+r*Math.sin(u)*a.radius(v),y+r*(.46*Math.cos(u)*a.radius(v)-.89*a.axis(v))]
  const gen=(u:number)=>Math.PI*(a.hole?2*u:u-.5),right=w-23,topX=w*.745,rr=Math.min(w*.124,max*.62)
  const knob=y-max*Math.tanh(stretch/2)
  return <g>
    <Options x={20} y={24} w={w-40} items={zh?['球面','环面']:['Sphere','Torus']} control="hole" selected={p.hole!}/>
    {seq(a.n).flatMap(i=>[0,1].map(j=><polyline key={i+':'+j} fill="none" stroke={muted} strokeWidth={1.3} opacity={.57}
      points={poly(70,f=>j?proj(Math.PI*2*f,gen(i/a.n)):proj(Math.PI*2*i/a.n,gen(f)))}/>))}
    <polyline fill="none" stroke={blue} strokeWidth={4} {...spot('loop',(zh?'圈半径 ':'Radius ')+clean(a.loop,4))}
      points={poly(120,f=>proj(2*Math.PI*f,a.angle))}/>
    <Pin x={proj(0,a.angle)[0]} y={proj(0,a.angle)[1]} color={warm} word={zh?'沿圈取一点':'Point on loop'} id="ringpoint"/>
    <circle cx={topX} cy={y} r={rr} stroke={muted} strokeDasharray="5 5" strokeWidth={2} fill="none"/>
    <circle cx={topX} cy={y} r={rr*a.loop} stroke={blue} strokeWidth={3} fill={blue} fillOpacity=".07"/>
    <Guide x={topX} y={y} u={topX} v={y+rr*a.loop} color={teal} dash={false} width={3}/>
    <circle cx={topX} cy={y} r={3} fill={muted}/>
    <circle cx={topX} cy={y+rr*a.loop} r={5} fill={warm}/>
    <Label x={topX} y={y-rr-12} width={w*.34} size={16} text={zh?'沿轴俯视':'Along the axis'}/>
    <Label x={topX} y={y+rr+22} width={w*.34} size={16} tone={muted} text={zh?'外圈半径 1':'Outer radius 1'}/>
    <Guide x={right} y={y-max} u={right} v={y} color={muted}/>
    <Pin x={right} y={knob} color={teal} id="stretch" word={(zh?'纵向伸缩 ':'Height factor ')+stretch} outline/>
    <Drag control="stretch" cx={right} cy={knob} value={(_,v)=>2*Math.atanh(Math.max(0,Math.min(.999999,(y-v)/max)))} fixed at="keep"/>
    <Label x={w/2} y={h-40} width={w-16} text={`V − E + F = ${a.V} − ${a.E} + ${a.F} = ${a.chi}`} id="chi" size={18}/>
    <Label x={w/2} y={h-12} width={w-16} text={(zh?'圈半径 ':'Loop radius ')+clean(a.loop,5)} id="loop" tone={blue} size={17}/>
  </g>
}

const colors=[blue,warm,teal]
function Knot({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=knot(p,t),third=!!p.third,word=third?t<2.5?[1,2,1]:[2,1,2]:a.word
  const rows=third?braid(word,[0,1,2]):a.rows,top=75,bottom=h-79,dy=(bottom-top)/word.length,dx=compact?52:69
  const X=(i:number)=>w*.34+(i-(third?1:.5))*dx,Y=(j:number)=>top+j*dy
  const exit=rows.at(-1)!,side=w*.802,sideW=w*.36
  const count=third?3:a.crossings
  return <g>
    <Options x={10} y={25} w={w-20} items={zh?['闭合辫 · 第一、二类','第三类对照']:['Closure · I and II','Move III']} control="third" selected={p.third!}/>
    {!third&&[0,1].map(i=>{
      const x=X(i),d=i?1:-1,r=x+d*dx,mid=(top+bottom)/2
      return <g key={i} fill="none" stroke={muted} strokeWidth={3}>
        <path d={`M${x} ${top}C${x} ${top-34} ${r} ${top-34} ${r} ${top}V${mid-27}`}/>
        <path d={`M${x} ${bottom}C${x} ${bottom+34} ${r} ${bottom+34} ${r} ${bottom}V${mid+27}`}/>
        {!i&&a.loop?<g>
          <path d={`M${r} ${mid-27}Q${r} ${mid-14} ${r-14} ${mid}l-7 7q-15 15 -15 -7q0 -22 15 -7l14 14Q${r} ${mid+14} ${r} ${mid+27}`}/>
          <path d={`M${r-21} ${mid-7}l14 14`} stroke={paper} strokeWidth={8}/>
          <path d={`M${r-21} ${mid-7}l14 14`}/>
        </g>:<path d={`M${r} ${mid-27}v54`}/>}
      </g>
    })}
    {word.map((s,i)=>{
      const j=Math.abs(s)-1,over=s>0?j:j+1,under=s>0?j+1:j,mid=(X(j)+X(j+1))/2,y=Y(i)+dy/2
      const row=rows[i]!,out=rows[i+1]!
      return <g key={i} strokeWidth={4.2} fill="none" {...spot('cross'+i,(zh?'交叉 ':'Crossing ')+(i+1)+' · '+row.join(' ')+' → '+out.join(' '))}>
        {third&&<path d={`M${X(j?0:2)} ${Y(i)}v${dy}`} stroke={colors[row[j?0:2]!]!}/>}
        <path d={`M${X(under)} ${Y(i)}L${mid} ${y}`} stroke={colors[row[under]!]!}/>
        <path d={`M${mid} ${y}L${X(over)} ${Y(i+1)}`} stroke={colors[out[over]!]!}/>
        <path d={`M${X(over)} ${Y(i)}L${X(under)} ${Y(i+1)}`} stroke={paper} strokeWidth={9}/>
        <path d={`M${X(over)} ${Y(i)}L${X(under)} ${Y(i+1)}`} stroke={colors[row[over]!]!}/>
      </g>
    })}
    {[rows[0]!,exit].map((r,i)=>r.map((v,j)=><g key={i+':'+j}>
      <circle cx={X(j)} cy={i?bottom:top} r={11} fill={paper} stroke={colors[v]!} strokeWidth={2}/>
      <Tag x={X(j)} y={(i?bottom:top)+5} color={colors[v]!} size={15} strong>{v}</Tag>
    </g>))}
    <Label x={side} y={h*.206} width={sideW} text={(zh?'交叉 ':'Crossings ')+count} size={18}/>
    <Label x={side} y={h*.289} width={sideW} text={third?'σ'+word.join(' σ'):(zh?'入口 0, 1 ':'Input 0, 1 ')+(exit[0]===0&&exit[1]===1?'✓':'×')} tone={warm} size={18} strong/>
    {third?rows.map((row,j)=><g key={j}>
      {row.map((v,i)=><g key={i}>
        <circle cx={side+(i-1)*38} cy={h*(.39+.102*j)} r={12} fill={paper} stroke={colors[v]!} strokeWidth={2}/>
        <Tag x={side+(i-1)*38} y={h*(.39+.102*j)+5} color={colors[v]!} size={16}>{v}</Tag>
      </g>)}
    </g>):seq(9).map(i=>{
      const j=i%3,k=Math.floor(i/3),ok=a.solutions.includes(i),x=side+(j-1)*41,y=h*(.409+.113*k)
      return <g key={i} {...spot('input'+i,j+' '+k+(ok?zh?' 闭合':' closes':zh?' 不闭合':' fails'))}>
        <rect x={x-18} y={y-14} rx={5} width={36} height={28} fill={ok?teal:faint} fillOpacity={ok?.21:.5}
          stroke={i===3?blue:'none'} strokeWidth={2}/>
        <Tag x={x} y={y+6} color={ok?teal:muted} size={16} strong={ok}>{j},{k}</Tag>
        {!ok&&<Guide x={x-15} y={y+11} u={x+15} v={y-11} color={warm} dash={false}/>}
      </g>
    })}
    <Label x={side} y={h*.8} width={sideW} text={third?(zh?'两种顺序同出口':'Same exit colors'):(zh?'合法 ':'Valid ')+a.solutions.length+' / 9'} size={18} tone={teal}/>
    {!third?<Options x={10} y={h-14} w={w-20} items={zh?['平凡结','三叶结']:['Unknot','Trefoil']} control="trefoil" selected={p.trefoil!} at="keep"/>:
      <g>
        <Label x={w/2} y={h-25} width={w-22} text={zh?'点这里换一种交叉顺序':'Tap to change the crossing order'} tone={blue}/>
        <Tap x={w/2} y={h-30} w={w-20} h={48} control="time" value={t<2.5?5:0} label={zh?'换序':'Swap'}/>
      </g>}
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  metricplane:Metric,surfaces:Surface,knot:Knot,party:Party,maxflow:Flow,
}
