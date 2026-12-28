import {action} from '../../../model/lecture/labs/mechanics.js'
import {Drag,Guide,spot,poly,blue,teal,warm,faint,muted,type SceneProps} from './paper.js'
import {space,plane,Axes,clean} from './plot-paper.js'
import {Txt,Trace,Dot,Pick} from './p18-ink.js'

export function Action({p,t,compact,zh,counterpart}:SceneProps){
  const {w,h}=space(compact),a=action(p,t),knob=action(p,a.tip)
  const configs=counterpart?[p,counterpart]:[p],modes=[...new Set([1,2,p.mode!])]
  const comparison=p.mode===1?2:1
  const largest=Math.max(1,...configs.map(q=>Math.abs(q.bend!)))
  const U=2**Math.ceil(Math.log2(largest)),end=Math.max(...configs.map(q=>q.span!))
  const range=1.15*(Math.max(...configs.map(q=>Math.abs(q.amplitude!)))+U)
  const width=compact?w:340,bottom=compact?159:246
  const g=plane(width,bottom,0,end,-range,range,{left:43,right:43,top:48,bottom:12}),{X,Y}=g
  const cycles=Math.max(a.ω*a.T/Math.PI,p.mode!),dense=cycles>70
  const n=Math.max(200,Math.ceil(cycles*16))
  const half=compact?204:28,l=compact?36:width+28,r=w-34,center=(l+r)/2
  const k=compact?52:70,zero=half+k+21
  const amounts=configs.flatMap(q=>[1,2,q.mode!].map(mode=>Math.abs(action({...q,mode,bend:U},q.span!).delta)))
  const max=Math.max(...amounts)||1
  const B=(v:number)=>center+v*(r-l)/2/U,D=(delta:number)=>zero-k*delta/max
  const delta=(v:number,mode:number)=>action({...p,bend:v,mode},a.T).delta
  const label=t>=a.T?zh?'试探 − 真实':'Trial − true':zh?'途中累计差':'Running ΔS'
  const value=label+'  '+clean(a.delta,6)+' J·s'
  const names=zh?['真实','试探']:['True','Trial']
  const axis=(zh?'终点差值 ΔS':'Final ΔS')+'   ·   u = '+clean(p.bend!,5)+' m'
  return <g role="group" aria-label={value}>
    <Axes g={g} x="t/s" y="x/m" xs={[0,end/2,end]} ys={[-range*.8,0,.8*range]} grid={false} labels={false}/>
    <Txt x={g.l} y={bottom+10} w={40} text="0" size={15} c={muted}/>
    <Txt x={g.r} y={bottom+10} w={77} text={clean(end,4)+' s'} size={15} c={muted}/>
    <Guide x={X(t)} y={Y(a.x)} u={X(t)} v={Y(a.alt)} width={3} color={teal} dash={false}/>
    {[0,1].map(i=>{
      const c=i?warm:blue,position=i?a.alt:a.x,entry=names[i]+'  '+clean(position,5)+' m'
      const line=(time:number)=>poly(n,f=>{
        const q=action(p,f*time)
        return [X(f*time),Y(i?q.alt:q.x)]
      })
      const x=width*(i?.54:.04)
      return <g key={i}>
        <Guide x={x} u={x+23} y={15} v={15} color={c} dash={!!i} width={2.8}/>
        <Txt x={x+30} y={21} w={width*.38} text={entry} c={c} bold align="start" size={16} id={'place'+i}/>
        {!dense&&<g {...spot('path'+i,names[i]+'  S = '+clean(i?a.trial:a.base,6)+' J·s','line')}>
          <Trace points={line(a.T)} c={c} dash={i?'6 4':undefined} width={2} opacity={.34}/>
          <Trace points={line(t)} c={c} dash={i?'6 4':undefined} width={3}/>
        </g>}
        {i===1&&<Dot x={X(t)} y={Y(position)} c={c} r={7.5} open id="trial" name={entry}/>}
      </g>
    })}
    {dense&&<Txt x={width/2} y={bottom+10} w={width-190} size={15} c={muted}
      text={zh?'过密，仅标点':'Dense · points only'}/>}
    <Dot x={X(t)} y={Y(a.x)} c={blue} r={4.6} id="true" name={names[0]+' '+clean(a.x,5)+' m'}/>
    <Guide x={X(a.tip)} y={Y(knob.x)} u={X(a.tip)} v={Y(knob.alt)} color={warm}/>
    <Dot x={X(a.tip)} y={Y(knob.alt)} r={8} open c={warm} id="bend" name={'u = '+clean(p.bend!,6)+' m'}/>
    <Drag cx={X(a.tip)} cy={Y(knob.alt)} fixed control="bend" at="end" value={(_,y)=>g.v(y)-knob.x}
      label={zh?'拖首个波腹改幅度':'Drag the first antinode'}/>
    <Txt x={center} y={half} w={r-l+35} text={axis} size={16} bold/>
    <Guide x={l-8} y={zero} u={r+8} v={zero} dash={false}/>
    <Guide x={center} y={zero-k-6} u={center} v={zero+k+6} color={faint} dash={false}/>
    <Txt x={center-13} y={zero-10} w={22} text="0" c={muted} size={15}/>
    {[-U,U].map(b=><Txt key={b} x={B(b)+(b<0?-18:18)} y={zero+5} w={31} text={clean(b,3)} c={muted} size={15}/>)}
    {[comparison,p.mode!].map(m=>{
      const on=p.mode===m,c=on?warm:teal
      const joint=Math.abs(D(delta(p.bend!,comparison))-D(delta(p.bend!,p.mode!)))<12
      const point=delta(p.bend!,m),desc='n = '+m+' · ΔS = '+clean(point,6)+' J·s'
      return <g key={m}>
        <Trace points={poly(72,f=>{const b=U*(2*f-1);return [B(b),D(delta(b,m))]})}
          c={c} dash={on?undefined:'5 5'} opacity={on?1:.7} width={on?3.4:2.2} id={'action'+m} name={desc}/>
        <Dot x={B(p.bend!)} y={D(point)} c={c} open={!on} r={on?5.8:joint?8.5:4.5}/>
      </g>
    })}
    {!compact&&<Txt x={center} y={h-51} w={r-l+20} c={muted} text={zh?'切换扰动半波数':'Choose half waves'} size={16}/>}
    <Txt x={compact?w/2:width/2} y={compact?h-45:h-22} w={width-14} text={value} c={warm} bold id="action"/>
    {modes.map((v,j)=>{
      const u=l+(r-l)*(j+.5)/modes.length,selected=p.mode===v
      return <Pick key={v} x={u+10} y={h-13} w={(r-l)/modes.length-16}
        text={'n = '+v} c={warm} active={selected} value={v} control="mode" at="end">
        {(selected||v===comparison)&&<Dot x={u-24} y={h-18} c={selected?warm:teal} open={!selected} r={4.6}/>}
      </Pick>
    })}
  </g>
}
