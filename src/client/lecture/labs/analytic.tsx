import type {ComponentType} from 'react'
import {deformation,contour,harmonicPair} from '../../../model/lecture/labs/analytic.js'
import {Tag,Guide,Pin,seq,poly,Drag,spot,teal,warm,blue,muted,faint,type SceneProps} from './paper.js'
import {Tap,Options,Label} from './step-paper.js'
import {plane,FreePoint,clean,space,Axes,Clipped,Grip} from './plot-paper.js'
import {Geodesic,Transport} from './analytic-surfaces.js'

function Conformal({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=deformation(p,t)
  const l=Math.max(2.25,Math.abs(a.x)+1.2,Math.abs(a.y)+1.2),step=Math.max(.25,l/11)
  const scale=p.stretch?2*step*4.5:step*3.4*(2*(Math.abs(a.x)+Math.abs(a.y))+6*step)
  const panel=(i:number,x:number,y:number,L:number)=>plane(w,h,x-L,x+L,y-L,y+L,
    {equal:true,top:70,bottom:compact?125:97,left:i*w/2+19,right:(1-i)*w/2+19})
  const panels=[panel(0,0,0,l),panel(1,a.a,a.b,scale)],label=(v:readonly number[])=>'('+v.map(x=>clean(x,6)).join(', ')+')'
  const lift=compact?0:28
  const ruler=(q:number)=>w*(compact?.09+.82*q/Math.SQRT2:.06+.39*q/Math.SQRT2)
  return <g>
    <Options x={w*.06} y={25} w={w*.88} items={zh?['复平方','纵向拉伸 2 倍']:['Square','Double y']} selected={p.stretch!} control="stretch" at="keep"/>
    {panels.map((g,i)=>{
      const map=(u:number,v:number):[number,number]=>{
        const [x,y]=i?a.map(u,v):[u,v]
        return [g.X(x),g.Y(y)]
      }
      const cx=w*(i+.5)/2
      return <g key={i}>
        <Tag x={cx} y={g.t-9} size={16} color={muted}>{i?(zh?'像 · 局部放大':'Output · local'):(zh?'起点 z':'Input z')}</Tag>
        <rect x={g.l} y={g.t} width={g.r-g.l} height={g.b-g.t} fill="none" stroke={faint}/>
        <Clipped g={g}>
          {!i&&<Axes g={g} x="" y="" labels={false}/>}
          {seq(7).flatMap(k=>[0,1].map(axis=>{
            const d=(k-3)*step
            return <polyline key={k+':'+axis} points={poly(45,f=>{const z=(f*6-3)*step;return map(a.x+(axis?d:z),a.y+(axis?z:d))})}
              fill="none" stroke={axis?warm:blue} strokeWidth={k===3?2.6:1.4} opacity={k===3?1:.48}/>
          }))}
          {[map(a.x+a.h,a.y),map(a.x,a.y+a.h)].map(([x,y],j)=>{
            const [u,v]=map(a.x,a.y),tone=j?warm:blue
            return <g key={j}>
              <Guide x={u} y={v} u={x} v={y} color="var(--lab-paper)" width={7} dash={false}/>
              <Guide x={u} y={v} u={x} v={y} color={tone} width={4} dash={!!j}/>
              <circle cx={x} cy={y} r={4.5} fill={tone}/>
            </g>
          })}
          {i===1&&<Pin x={g.X(a.a)} y={g.Y(a.b)} id="image" word={'f(z) = '+label([a.a,a.b])} color={teal}/>}
        </Clipped>
        {!i&&<FreePoint g={g} x={a.x} y={a.y} tone={teal} label={'z = '+label([a.x,a.y])}/>}
        <Label x={cx} y={h-99+lift} width={w*.49} text={i?(zh?'沿虚轴差商':'Imaginary step'):(zh?'沿实轴差商':'Real step')} tone={i?warm:blue} size={16}/>
        <Label x={cx} y={h-75+lift} width={w*.49} text={label(i?a.vertical:a.horizontal)} tone={i?warm:blue} size={18} strong id={i?'above':'right'}/>
      </g>
    })}
    <Guide x={ruler(0)} y={h-46+lift} u={ruler(Math.SQRT2)} v={h-46+lift} color={faint} width={2} dash={false}/>
    <Guide x={ruler(0)} y={h-46+lift} u={ruler(a.difference)} v={h-46+lift} color={teal} width={5} dash={false}/>
    {[0,1,Math.SQRT2].map(i=><Guide key={i} x={ruler(i)} y={h-54+lift} u={ruler(i)} v={h-38+lift} color={muted} dash={false}/>)}
    <circle cx={ruler(a.difference)} cy={h-46+lift} r={6} fill={teal}/>
    <Label x={compact?w/2:w*.736} y={h-12} width={compact?w-14:w*.505} size={17} tone={teal} id="gap"
      text={'h = '+clean(a.h,6)+(zh?'   ·   差商距离 ':'   ·   Gap ')+clean(a.difference,7)}/>
  </g>
}

function Contour({p,t,zh,compact}:SceneProps){
  const a=contour(p,t),{w,h}=space(compact),r=p.radius!,c=p.center!
  const L=Math.max(1.5,Math.abs(c)+r*1.15)
  const g=plane(w,h,-L,L,-r*1.19,r*1.19,{equal:true,top:47,bottom:113}),{X,Y}=g
  const sum='∮ f dz / 2πi = '+a.terms.map(k=>'('+clean(k.turn*k.weight,5)+')').join(' + ')+' = '+clean(a.turns,6)
  const desc=a.invalid?(zh?'路径过极点 · 无定义':'Pole on path · no integral'):t===6?sum:(zh?'两根线各转了多少圈？':'Count turns of the two spokes')
  return <g>
    <Label x={w/2} y={25} width={w-10} text={desc} size={19} tone={a.invalid?warm:teal} strong id="sum"/>
    <Guide x={22} y={Y(0)} u={w-22} v={Y(0)} dash={false}/>
    <circle cx={X(c)} cy={Y(0)} r={r*g.sx} fill={blue} fillOpacity={.045} stroke={a.invalid?warm:blue} strokeWidth={2.3} strokeDasharray="5 5"/>
    <polyline points={poly(120,f=>{const d=contour(p,t*f);return [X(d.u),Y(d.v)]})} fill="none" stroke={blue} strokeWidth={3.4}/>
    {a.terms.map((k,i)=>{
      const color=i?teal:warm,x=X(k.x),y=Y(0),u=w*(i+.5)/2
      const label=(!k.weight?(zh?'右项移除':'Right term absent'):k.hits?(zh?'碰到极点':'On path'):(zh?'转了 ':'Turns ')+clean(k.turn,4)+(zh?' 圈':''))
      return <g key={i}>
        {!!k.weight&&<g>
          <Guide x={x} y={y} u={X(a.u)} v={Y(a.v)} color={color} width={2.2}/>
          <path d={`M${x-5} ${y-5}l10 10m-10 0l10 -10`} fill="none" stroke={color} strokeWidth={3.8} {...spot('pole'+i,'z = '+k.x+' · '+label)}/>
        </g>}
        {!!k.weight&&!k.hits&&<g {...spot('turns'+i,label)}>
          <Guide x={u-.208*w} y={h-82} u={u+.208*w} v={h-82} color={muted} dash={false}/>
          <polyline fill="none" stroke={color} strokeWidth={2.6} points={poly(96,f=>[
            u+w*.416*(f*t/6-.5),h-82-23*contour(p,t*f).terms[i]!.turn])}/>
          <circle cx={u+.416*w*(t/6-.5)} cy={h-82-23*k.turn} r={4.5} fill={color}/>
        </g>}
        <Label x={u} y={h-34} width={w*.485} text={'z = '+k.x+'   ·   '+(zh?'留数 ':'Res ')+k.weight} size={16} tone={color}/>
        <Label x={u} y={h-9} width={w*.485} text={label} size={17} tone={color} strong/>
      </g>
    })}
    <Pin x={X(a.u)} y={Y(a.v)} color={blue} id="tip" word={zh?'当前积分位置':'Current position'}/>
    {a.terms.map((k,i)=>k.hits&&Math.hypot(k.x-a.u,a.v)*g.sx<8&&
      <path key={i} d={`M${X(k.x)-7} ${Y(0)-7}l14 14m-14 0l14 -14`} stroke={warm} strokeWidth={3.4}/>)}
    <circle cx={X(c)} cy={Y(0)} r={10} stroke={blue} fill="none" strokeWidth={2.5}/>
    <Drag cx={X(c)} cy={Y(0)} fixed control="center" value={g.u} at="keep"/>
    <Pin x={X(c)} y={Y(r)} outline color={blue} id="radius" word={'r = '+r}/>
    <Grip cx={X(c)} cy={Y(r)} avoid={{x:X(c),y:Y(0),w,h,name:'r',tone:blue}} fixed control="radius" value={(_,v)=>g.v(v)} at="keep"/>
  </g>
}

function Hilbert({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=harmonicPair(p,t),X=(u:number)=>24+(w-48)*u,top=h*.29,bottom=h*.596,amp=h*.093
  const samples=Math.max(160,12*a.m,12*a.n),max=Math.SQRT2*(Math.abs(p.a!)+Math.abs(p.b!))||1
  const total=a.coefficient**2+a.residual**2,split=total?a.coefficient**2/total:0
  const y=h-80
  return <g>
    <Label x={w/2} y={29} width={w-10} size={18} text={`${zh?'虚线':'Dashed'} m = ${a.m}   ·   ${zh?'实线':'Solid'} n = ${a.n}   ·   ${zh?'距离':'Distance'} ${a.inner?'0':'√2'}`} id="distance"/>
    {[top,bottom].map(y=><Guide key={y} x={X(0)} u={X(1)} y={y} v={y} color={faint} dash={false}/>)}
    {[a.n,a.m].map((n,i)=><polyline key={i} fill="none" points={poly(samples,x=>[X(x),top-amp*a.basis(n,x)/Math.SQRT2])}
      stroke={i?warm:blue} strokeWidth={i?2:3.2} strokeDasharray={i?'5 4':undefined} {...spot('e'+i,'e'+n)}/>)}
    <Label x={w/2} y={h*.45} width={w-12} text={(zh?'下图 · 虚线 f，实线投影，系数 ':'Below · dashed f, solid projection, factor ')+clean(a.coefficient)} size={17} id="coeff"/>
    {seq(60).map(i=>{
      const u=(i+.5)/60
      return <Guide key={i} x={X(u)} y={bottom-amp*a.f(u)/max} u={X(u)}
        v={bottom-amp*a.proj(u)/max} color={warm} width={1.4} dash={false}/>
    })}
    {[a.f,a.proj].map((fn,i)=><polyline key={i} fill="none" stroke={i?teal:muted} strokeWidth={i?3:2} strokeDasharray={i?undefined:'5 4'}
      points={poly(samples,x=>[X(x),bottom-amp*fn(x)/max])} {...spot('f'+i,i?(zh?'投影':'Projection'):'f')}/>)}
    <Guide x={X(0)} y={y} u={X(1)} v={y} color={total?warm:faint} width={8} dash={false}/>
    {split>0&&<Guide x={X(0)} y={y} u={X(split)} v={y} color={teal} width={8} dash={false}/>}
    <Label x={w/2} y={y+23} width={w-12} size={16} text={(zh?'长度²   投影 ':'Norm²   projected ')+clean(a.coefficient**2,5)
      +(zh?' + 余项 ':' + residual ')+clean(a.residual**2,5)+' = '+clean(total,5)}/>
    {seq(6).map(i=>{
      const x=w*(i+.5)/6,on=i+1===a.m
      return <g key={i}>
        <Tag x={x} y={h-18} size={16} color={on?warm:muted} strong={on}>m={i+1}</Tag>
        <Tap x={x} y={h-23} w={w/6} h={42} value={i+1} label={'m = '+(i+1)} control="fixed" at="keep"/>
      </g>
    })}
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  conformal:Conformal,contour:Contour,hilbert:Hilbert,geodesic:Geodesic,transport:Transport,
}
