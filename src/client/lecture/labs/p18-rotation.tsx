import {niceTop} from '../../../model/lecture/physics/controls.js'
import {galaxy,models,rowAt} from '../../../model/lecture/labs/starlight.js'
import {spiral} from '../../../model/lecture/labs/starlight-data.js'
import {Drag,Guide,spot,seq,poly,blue,teal,warm,muted,paper,faint,useMark,waitingForMark,
  PlaceOnAxis,type SceneProps} from './paper.js'
import {clean,space} from './plot-paper.js'
import {Tap} from './step-paper.js'
import {Txt,Dot,Trace,signed,ochre} from './p18-ink.js'

export function Rotation({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),m=useMark(),hide=waitingForMark(m),mine=m?.value
  const sites=(q:typeof p)=>spiral.map((_,j)=>galaxy(q,j))
  const all=sites(p),anchor=all[25]!,final=all.at(-1)!,i=hide?25:rowAt(t),q=all[i]!,shown=all.slice(0,i+1)
  const both=counterpart?[...all,...sites(counterpart)]:all
  const top=compact?46:40,b=compact?206:154,l=46,r=w-33
  const max=hide?260:Math.max(260,...both.map(d=>1.06*(d.total??0)))
  const X=(v:number)=>l+(r-l)*v/final.R,Y=(v:number)=>b-v/max*(b-top),x=X(q.R)
  const nearest=(u:number)=>{
    let j=0
    for(let k=1;k<all.length;k++)if(Math.abs(X(all[k]!.R)-u)<Math.abs(X(all[j]!.R)-u))j=k
    return 8*j/(all.length-1)
  }
  const observed=q.data+' ± '+q.sigma+' km/s',where=q.R+' kpc'
  const maxError=niceTop(Math.max(1,...both.map(s=>s.total===null?0:Math.abs(s.data-s.total))))
  const errY=compact?273:217,errA=compact?29:24
  const residue=(n:number)=>errY-errA*n/maxError
  const error=q.total===null?null:q.data-q.total
  // 气体项可能为负。一段没有圆轨道解时，曲线在这里断开。
  const curve=(field:'total'|'baryon')=>shown.map((s,j)=>{
    const v=s[field]
    return v===null?'':(j&&shown[j-1]![field]!==null?'L':'M')+X(s.R)+' '+Y(v)
  }).join('')
  const at=(v:number|null)=>v===null?'—':clean(v,6)
  const disk=(zh?'盘和气体 ':'Disk + gas ')+at(q.baryon)
  const model=(zh?'合计 ':'Model ')+at(q.total)
  const point=(zh?'点质量 ':'Kepler ')+(i<25?'—':clean(q.kepler,5))
  const gap=(zh?'观测−合计 ':'Data−model ')+(error===null?'—':'≈ '+signed(error,4))
  const withHalo=!!p.flat,halo=withHalo?0:models.rotationdata!.study.compare!(p).flat!
  const toggle=withHalo?(zh?'撤晕':'Remove halo'):(zh?'加晕':'Add halo')
  const row=compact?336:269
  return <g>
    <Txt x={9} y={23} align="start" w={w*.47} text={'NGC 3198 · '+where} size={16} id="radius"/>
    <Txt x={w-9} y={23} align="end" w={w*.49} text={observed} bold c={blue} id="observed"/>
    {seq(5).map(j=><g key={j}>
      <Guide x={l} y={Y(max*j/4)} u={r} v={Y(max*j/4)} color={j?faint:muted} dash={false}/>
      <Txt x={l-7} y={Y(max*j/4)+5} w={34} text={clean(max*j/4,3)} c={muted} align="end" size={15}/>
    </g>)}
    {[0,anchor.R,22,33,final.R].map(v=><g key={v}>
      <Guide x={X(v)} y={top} u={X(v)} v={b+5} color={faint}/>
      <Txt x={X(v)} y={b+24} w={60} text={String(v)} size={16} c={muted}/>
    </g>)}
    {!hide&&<g>
      {i>25&&<Trace points={poly(100,f=>{
        const R=anchor.R+(q.R-anchor.R)*f
        return [X(R),Y(anchor.data*Math.sqrt(anchor.R/R))]
      })} c={warm} dash="6 4" width={2.4} id="fixed" name={point+' km/s'}/>}
      {withHalo&&<path d={curve('baryon')} fill="none" stroke={muted} strokeDasharray="3 5" strokeWidth={2.1}
        {...spot('disk',disk+' km/s')}/>}
      <path d={curve('total')} fill="none" stroke={teal} strokeWidth={2.9} strokeLinejoin="round"
        {...spot('model',model+' km/s')}/>
      <Guide x={x} y={top} u={x} v={b} color={muted}/>
      {q.total!==null&&<Guide x={x} y={Y(q.data)} u={x} v={Y(q.total)} color={ochre} width={3} dash={false}/>}
    </g>}
    {shown.map((v,j)=>{
      const u=X(v.R),lo=Y(v.data-v.sigma),hi=Y(v.data+v.sigma)
      return <g key={j} {...spot('r'+j,v.R+' kpc · '+v.data+' ± '+v.sigma+' km/s')}>
        <path d={`M${u} ${lo}V${hi}m-2 0h4M${u-2} ${lo}h4`} fill="none" stroke={blue} strokeWidth={1.4}/>
        <circle cx={u} cy={Y(v.data)} r={j===i?6:2.9} fill={blue} stroke={paper} strokeWidth={1}/>
      </g>
    })}
    {hide?<g>
      <Guide x={r} y={top} u={r} v={b} color={warm} width={2}/>
      <path d={`M${X(anchor.R)} ${errY-8}v16m0 -8H${r}m0 -8v16`} fill="none" stroke={muted} strokeWidth={2}/>
      <Txt x={(X(anchor.R)+r)/2} y={errY+27} w={r-X(anchor.R)}
        text={anchor.R+' → '+final.R+' kpc'} size={17}/>
      <Txt x={w/2} y={h-19} w={w-20} text={(zh?'半径比 ':'Radius ratio ')+clean(final.R/anchor.R,4)+' ×'} c={warm}/>
    </g>:<g>
      {i>25&&<Dot x={x} y={Y(q.kepler)} r={4.6} c={warm}/>}
      {q.total!==null&&<circle cx={x} cy={Y(q.total)} r={7.4} stroke={teal} strokeWidth={2.3} fill="none"/>}
      <Guide x={l} y={errY} u={r} v={errY} color={muted} dash={false} width={1.2}/>
      {[-1,1].map(side=><g key={side}>
        <Guide x={l} y={residue(side*maxError)} u={r} v={residue(side*maxError)} color={faint}/>
        <Txt x={l-6} y={residue(side*maxError)+5} w={36} align="end" text={signed(side*maxError,3)} size={15} c={muted}/>
      </g>)}
      {shown.map((d,j)=>d.total===null?null:<path key={j}
        d={`M${X(d.R)} ${errY}V${residue(d.data-d.total)}`} stroke={j===i?ochre:teal}
        strokeOpacity={j===i?1:.75} strokeWidth={j===i?4:compact?1.8:2.7}/>)}
      {error!==null&&<Dot x={x} y={residue(error)} r={4.5} c={ochre} id="error" name={gap+' km/s'}/>}
      <Txt x={10} y={row} w={w*.47} align="start" text={point} c={warm} size={16} id="point"/>
      <Txt x={w-10} y={row} w={w*.49} align="end" text={gap} c={ochre} size={16} id="gap"/>
      <Txt x={9} y={h-17} w={w*(withHalo?.356:.53)} align="start" text={disk}
        c={withHalo?muted:teal} size={16} id="visible"/>
      {withHalo&&<Txt x={w*.548} y={h-17} w={w*.35} text={model} c={teal} bold size={16} id="total"/>}
      <Txt x={w-9} y={h-17} w={w*.25} align="end" c={blue} text={toggle} bold size={16}/>
      <Tap x={w*.86} y={h-22} w={w*.25} h={34} control="flat" value={halo} at="keep" label={toggle}/>
      {!m&&<Drag cx={x} cy={Y(q.data)} control="time" value={nearest} label={zh?'横拖观测半径':'Drag observed radius'}/>}
    </g>}
    {m&&(m.set||mine!==undefined)&&<circle data-mark="" r={11} cx={r} cy={Y(mine??m.axis.start)}
      stroke={warm} strokeWidth={2.6} strokeDasharray="6 3" fill="none" {...spot('mark',m.describe(mine??m.axis.start))}/>}
    {m?.phase==='done'&&<circle data-answer="" cx={x} cy={Y(q.data)} r={5} fill={blue}/>}
    <PlaceOnAxis x={l-8} y={top-10} width={r-l+25} height={b-top+20} zero={b} unit={-(b-top)/max} vertical/>
  </g>
}
