import type {ComponentType} from 'react'
import {classAxes,jacobian} from '../../../model/lecture/labs/learners.js'
import {Guide,Pin,Tag,Drag,seq,spot,blue,teal,warm,ink,muted,faint,paper,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Label,Options,Scale,mix,ramp} from './step-paper.js'
import {space,clean,plane} from './plot-paper.js'
import {Diffusion,Retrieval} from './c94-evidence.js'

function Shape({x,y,triangle,ghost=false}:{x:number;y:number;triangle:boolean;ghost?:boolean}){
  return <g opacity={ghost?.44:1}>
    {triangle?<path d={'M'+x+' '+(y-8)+'l7 13h-14Z'} stroke={ghost?warm:paper} fill={ghost?paper:warm} strokeWidth={1.5}/>:
      <circle cx={x} cy={y} r={ghost?7:10} fill={paper} stroke={blue} strokeWidth={ghost?1.8:2.8}/>}
  </g>
}

function Project({p,t,zh,compact,counterpart}:SceneProps){
  const mark=useMark(),hide=waitingForMark(mark),{w,h}=space(compact),a=classAxes(p),show=!hide&&t>=1
  const k=hide?0:ramp(Math.min(1,Math.max(0,(t-1)/3))),final=!hide&&t>=4
  const rad=p.angle!*Math.PI/180,origin=!hide&&compact?112:h*.45,cx=hide||compact?w/2:164
  const r=Math.max(Math.hypot(p.spread!,p.gap!),counterpart?Math.hypot(counterpart.spread!,counterpart.gap!):0)
  const unit=(origin-42)/r,X=(x:number)=>cx+x*unit,Y=(y:number)=>origin-y*unit
  const x0=a.points[1]!.x,y0=a.points[1]!.y,rx=compact?w/2:464,rw=compact?270:226
  const pairY=(i:number)=>compact?234+31*i:119+42*i,px=(s:number)=>rx+rw*.5*s/r
  const method=p.svm?(zh?'SVM 法向':'SVM normal'):'PCA'
  const row=zh?'沿排':'Along',across=zh?'跨排':'Across'
  const start=hide?'':method+(zh?' 沿轴方差 ':' variance ')+clean(a.variance)+'　'
  const intro=start+(zh?'虚线连接一对点':'Dashed lines pair samples')
  const headline=method+'　'+(p.svm?(zh?'虚线为分界线':'dashed boundary'):(a.tied?(zh?'方差相等':'equal variance'):
    (zh?'方差':'variance')))
  return <g>
    {!show?<Label x={w/2} y={25} width={w-18} text={intro} size={17} tone={muted}/>:
      <g>
        <Label x={cx} y={22} width={compact?w-16:304} size={17} tone={ink} strong id="axis"
          text={compact?method+(zh?'　方差　':'　Variance　')+row+' '+clean(a.vx)+'　'+across+' '+clean(a.vy):headline}/>
        {!compact&&[a.vx,a.vy].map((v,i)=>{
          const max=Math.max(a.vx,a.vy,counterpart?classAxes(counterpart).vx:0,counterpart?classAxes(counterpart).vy:0)
          const y=22+i*32,on=i===Number(a.normal)
          return <g key={i}>
            <Label x={362} y={y+5} width={71} text={i?across:row} size={16} tone={on?blue:muted} strong={on}/>
            <Guide x={405} y={y} u={550} v={y} color={faint} width={4} dash={false}/>
            <Guide x={405} y={y} u={405+145*v/max} v={y} color={on?blue:muted} width={on?7:4} dash={false}/>
            <Label x={590} y={y+5} width={76} text={clean(v,4)} size={17} tone={on?blue:muted} id={'variance'+i}/>
          </g>
        })}
        <Guide x={X(-r*a.f)} y={Y(-r*a.g)} u={X(r*a.f)} v={Y(r*a.g)} color={ink} dash={false} width={2.2}/>
        {!!p.svm&&<Guide x={X(-r*a.g)} y={Y(r*a.f)} u={X(r*a.g)} v={Y(-r*a.f)} color={teal} width={2.3}/>}
        <Label x={rx} y={compact?215:89} width={compact?w-18:310} text={p.svm?(zh?'虚线分界，逐对看投影':'Dashed boundary · compare pairs'):(zh?'同一根投影轴，逐对看':'One axis, one pair per line')} tone={muted} size={16}/>
        {seq(3).map(j=><g key={j}>
          <Tag x={rx-rw*.5-27} y={pairY(j)+6} color={muted} size={16}>{j+1}</Tag>
          <Guide x={px(-r)} u={px(r)} y={pairY(j)} v={pairY(j)} color={faint} dash={false}/>
          <Guide x={rx} u={rx} y={pairY(j)-6} v={pairY(j)+6} color={muted} dash={false}/>
          {final&&[j,j+3].map(id=>{
            const q=a.points[id]!
            return <g key={id} {...spot('foot'+id,(q.cls?'△ ':'○ ')+clean(q.s))}>
              <Shape x={px(q.s)} y={pairY(j)} triangle={!!q.cls}/>
            </g>
          })}
          {final&&<Tag x={rx+rw*.5+27} y={pairY(j)+6} size={18} color={a.normal?teal:warm} strong>{a.normal?'≠':'='}</Tag>}
        </g>)}
        {final&&<Label x={rx} y={compact?328:247} width={compact?w-18:315} size={18} strong id="apart" tone={a.normal?teal:warm}
          text={(zh?'分开 ':'Separated ')+a.kept+' / 3　'+(a.normal?(zh?'排间距离保留':'gap retained'):(zh?'排间距离丢失':'gap lost'))}/>}
      </g>}
    {seq(3).map(j=><Guide key={j} x={X(a.points[j]!.x)} y={Y(a.points[j]!.y)}
      u={X(a.points[j+3]!.x)} v={Y(a.points[j+3]!.y)} color={faint}/>)}
    {a.points.map(({x,y,s,cls},j)=>{
      const u=X(mix(x,a.f*s,k)),v=Y(mix(y,a.g*s,k))
      const word=(cls?zh?'三角 ':'Triangle ':zh?'圆 ':'Circle ')+(j%3+1)
      return <g key={j} {...spot('sample'+j,word+(final?'  '+clean(s):''))}>
        {k>0&&<g>
          <Guide x={X(x)} y={Y(y)} u={u} v={v} color={faint}/>
          <Shape x={X(x)} y={Y(y)} triangle={!!cls} ghost/>
        </g>}
        <Shape x={u} y={v} triangle={!!cls}/>
      </g>
    })}
    <Drag cx={X(x0)} cy={Y(y0)} fixed control="gap" at="end" label={zh?'变动两排的间隔':'Change the gap'}
      value={(x,y)=>Math.abs(((x-cx)*Math.sin(rad)+(y-origin)*Math.cos(rad))/unit)}/>
    {mark?<Scale w={w} y={h-36} start={0} n={4} answer={final?a.kept:-1} word={hide?(zh?'分开的对数':'Pairs separated'):''}/>:
      <Options x={0} y={h-20} w={w} items={zh?['PCA','SVM 法向']:['PCA','SVM normal']} control="svm" selected={p.svm!}/>}
  </g>
}

function Gradient({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),n=p.depth!,j=Math.min(n,Math.floor(t)),limit=Math.max(n,counterpart?.depth??1)
  const make=(q:typeof p):Array<typeof p>=>[0,1].map(residual=>({...q,residual}))
  const paths=make(p),setups=counterpart?[...paths,...make(counterpart)]:paths
  const ends=setups.map(q=>jacobian(q,q.depth!).log)
  const hi=Math.max(0,...ends.map(v=>v??0)),lo=Math.min(0,...ends.map(v=>v??0)),zero=ends.includes(null)
  const pad=Math.max(.15,(hi-lo)*.09),g=plane(w,h,0,limit,lo-pad,hi+pad,{top:compact?125:100,bottom:zero?111:86,left:68,right:29})
  const y=(v:number|null)=>v===null?g.b+25:g.Y(v),selected=jacobian(p,j)
  const ticks=hi===lo?[0]:[...new Set([hi,0,lo])].filter(x=>!x||Math.abs(g.Y(x)-g.Y(0))>=20)
  const title=(zh?'回传 ':'Back ')+j+' / '+n+'　'+(zh?'纵轴 log₁₀ |梯度|':'log₁₀ |gradient|')
  return <g>
    <Label x={w/2} y={23} width={w-10} size={17} text={title} tone={muted} id="depth"/>
    {paths.map((q,i)=>{
      const a=jacobian(q,j),x=w*(i?.75:.25),on=i===p.residual,color=on?blue:teal
      return <g key={i}>
        <Label x={x} y={compact?61:52} width={w*.48} text={i?'1 + ('+clean(p.weight!,5)+') = '+clean(a.m,5):
          (zh?'原路 ':'Plain ')+clean(a.m,5)} size={17} tone={color} strong={on}/>
        <Label x={x} y={compact?95:78} width={w*.47} text={'g = '+a.text} size={19} tone={color} strong={on}
          id={on?'gradient':'reference'}/>
      </g>
    })}
    <Guide x={g.l} y={g.t} u={g.l} v={g.b} dash={false}/>
    {ticks.map((v,i)=><g key={i}>
      <Guide x={g.l} y={g.Y(v)} u={g.r} v={g.Y(v)} color={v?faint:muted} dash={v!==0}/>
      <Label x={32} y={g.Y(v)+5} width={59} size={16} text={clean(v)} tone={muted}/>
    </g>)}
    {zero&&<g>
      <Guide x={g.l} y={g.b+25} u={g.r} v={g.b+25} color={faint} dash={false}/>
      <Tag x={32} y={g.b+30} size={16} color={warm}>g = 0</Tag>
    </g>}
    <Guide x={g.X(j)} y={g.t} u={g.X(j)} v={h-86} color={muted}/>
    {[1-p.residual!,p.residual!].map(i=>{
      const selected=i===p.residual,series=seq(j+1).map(k=>jacobian(paths[i]!,k)),tone=selected?blue:teal
      const vanish=series[1]?.m===0
      return <g key={i}>
        <polyline points={series.map((a,k)=>g.X(k)+','+y(a.log)).join(' ')} stroke={tone} fill="none"
          strokeDasharray={vanish?'3 5':selected?undefined:'7 5'} strokeWidth={selected?3:2.3}/>
        {series.map(({log,sign,text},k)=>k===j||n<=20?<Pin key={k} x={g.X(k)} y={y(log)} word={'k = '+k+' · '+text}
          id={'step'+i+'-'+k} color={sign<0?warm:tone} r={k===j?selected?7:10:selected?4:5} outline={sign<0||!selected}/>:null)}
      </g>
    })}
    {[0,limit].map(k=><Tag x={g.X(k)} y={h-55} key={k} size={16}>{k}</Tag>)}
    <Label x={w/2} y={h-55} width={w*.56} size={16} tone={muted}
      text={paths.some(q=>jacobian(q,1).m<0)?(zh?'橙点表示负值':'Orange means negative'):(zh?'回传步数':'Steps back')}/>
    <Drag cx={g.X(j)} cy={y(selected.log)} control="time" value={g.u}/>
    <Options x={0} y={h-17} w={w} items={zh?['普通','加残差']:['Plain','Residual']} control="residual" selected={p.residual!}/>
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  axesfit:Project,unroll:Gradient,diffusion:Diffusion,retrieval:Retrieval,
}
