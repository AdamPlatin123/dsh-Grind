import {bending,beamMessage} from '../../../model/lecture/labs/continuum-elastic.js'
import type {Params} from '../../../model/lecture/labs/lab-kit.js'
import {Drag,Guide,Arrow,spot,seq,poly,blue,teal,ink,warm,muted,faint,paper,type SceneProps} from './paper.js'
import {clean,space} from './plot-paper.js'
import {Tap,Options} from './step-paper.js'
import {Txt,Trace,Dot} from './p18-ink.js'

const flip=(p:Params)=>({...p,flip:1-p.flip!})
type BeamState=ReturnType<typeof bending>
const mm=(a:BeamState)=>1000*(a.axial?a.shortening:a.deflect(a.L))
// 两根梁统一放大到各自有效区间的最大值。临界点以后不延长曲线。
function validFraction(q:Params){
  const a=bending(q,6)
  if(a.issue==='deep')return 0
  return Math.min(1,.01/Math.abs(a.strain),a.axial?a.critical/a.force:.1/a.slope)
}

export function Beam({p,t,compact,zh,counterpart,rulers}:SceneProps){
  const {w,h}=space(compact),a=bending(p,t),other=bending(flip(p),t),ax=a.axial
  const configs=counterpart?[p,counterpart]:[p],pairs=configs.flatMap(q=>[q,flip(q)])
  const scale=Math.max(...pairs.map(q=>mm(bending(q,6))*validFraction(q)))||1,spanMax=Math.max(...configs.map(q=>q.length!))
  const arrow=44/Math.max(...configs.map(q=>q.force!),Math.min(1,rulers?.find(r=>r.key==='force')?.initial||1))
  const left=25,right=w*(ax?.50:.558),span=(right-left)*a.L/spanMax
  const y=compact?125:104,depth=compact?68:55
  const end=left+span,tip=end-(ax&&!a.issue?mm(a)/scale*span*.23:0)
  const Y=(b:BeamState,f:number)=>y+(ax||b.issue?0:depth*1000*b.deflect(f*b.L)/scale)
  const sx=w*.818,M=compact?88:82,side=M/Math.max(...configs.flatMap(q=>[q.width!,q.height!]))
  const W=side*a.b*1000,H=side*a.h*1000
  const dims=clean(1000*a.b,5)+' × '+clean(1000*a.h,5)+' mm',area=clean(a.area*1e6,5)+' mm²'
  const U=tip+(ax?6:0),V=Y(a,1)-(ax?0:6),hx=U+(ax?arrow*a.force:0),hy=V-(ax?0:arrow*a.force)
  const load=(x:number,j:number)=>Math.max(0,(ax?x-U:V-j)/arrow)
  const switchAt=compact?217:179,table=compact?255:207,cell=compact?30:24
  const issue=beamMessage(a.issue,zh),mode=a.issue==='critical'
  const long=zh?'上表面受拉':'Top in tension'
  const label=ax?(mode?zh?'屈曲形状示意':'Mode shape only':zh?'轴向压缩':'Axial load'):zh?'端部下垂':'Tip deflection'
  const active=(q:BeamState)=>q.issue?'—':clean(mm(q),6)+' mm'
  const pc=(q:BeamState)=>q.issue==='deep'?'—':clean(q.critical,5)+' N'
  const stress=(q:BeamState)=>clean(q.stress/1e6,6)+' MPa'
  const valid=pairs.map(q=>bending(q,6*validFraction(q)))
  const maxStress=Math.max(...valid.map(q=>Math.abs(q.stress)))||1
  const maxStrain=Math.max(...valid.map(q=>Math.abs(q.strain)))||1
  const last=valid[0]!
  const plotX=compact?35:40,plotW=compact?75:125,plotY=h-18,plotH=compact?35:30
  const sxPlot=(q:BeamState)=>plotX+plotW*Math.abs(q.strain)/maxStrain
  const syPlot=(q:BeamState)=>plotY-plotH*Math.abs(q.stress)/maxStress
  const warning=a.issue==='deep'?(zh?'高跨比超过 0.1':'Depth/span > 0.1'):mode?
    (zh?'达到临界力':'Critical load reached'):a.issue==='slope'?(zh?'端部斜率超过 0.1':'Tip slope > 0.1'):(zh?'应变超过 1%':'Strain > 1%')
  return <g>
    <Options x={5} y={20} w={w-10} items={zh?['悬臂端载','铰支压杆']:['Cantilever','Pinned column']}
      selected={p.axial!} control="axial"/>
    <Txt x={w*.165} y={52} w={w*.29} text={'F = '+clean(a.force,6)+' N'} bold c={warm} id="load"/>
    <Txt x={sx} y={52} w={w*.34} text={dims} bold size={16}/>
    <Guide x={left} y={y} u={end} v={y} color={muted}/>
    {ax?[left,tip].map((x,i)=><g key={i}>
        <path d={`M${x} ${y+3}l-10 19h20Z`} fill={faint} stroke={ink} strokeWidth={2}/>
        <Dot x={x} y={y} r={4.5} c={ink}/>
      </g>):<g>
      <Guide x={left} y={y-31} u={left} v={y+31} dash={false} width={4} color={ink}/>
      {seq(6).map(i=><path key={i} d={`M${left-10} ${y-20+10*i}l10 -10`} stroke={muted} strokeWidth={1.6}/>)}
    </g>}
    {!ax&&a.issue&&!other.issue&&<Trace points={poly(68,f=>[left+f*span,Y(other,f)])} c={teal} dash="6 4" width={3}
      id="rotated" name={(zh?'转 90° 后下垂 ':'After 90° turn ')+active(other)}/>}
    {mode?<Trace points={poly(72,f=>[left+span*f,y+depth*Math.sin(Math.PI*f)])}
      c={warm} width={3.6} dash="7 5" id="shape" name={label}/>:
      !a.issue&&<g {...spot('shape',label+' '+active(a))}>
        <Trace points={poly(72,f=>[left+f*(tip-left),Y(a,f)])} c={ink} width={9}/>
        <Trace points={poly(72,f=>[left+f*(tip-left),Y(a,f)-2])} c={blue} width={4.5}/>
        {!ax&&!other.issue&&<Trace points={poly(72,f=>[left+f*span,Y(other,f)])} c={teal} dash="6 4" width={2}/>}
        {ax&&tip<end&&<path d={`M${tip} ${y-18}v-10m0 5H${end}m0 5v-10`} stroke={blue} strokeWidth={1.8} fill="none"/>}
        {!ax&&a.force>0&&<path d={`M${tip+9} ${y}h12m-6 0V${Y(a,1)}m-6 0h12`}
          stroke={blue} strokeWidth={1.7} fill="none"/>}
      </g>}
    <Arrow x1={hx} y1={hy} x2={U} y2={V} color={warm} width={3.3}/>
    <Dot x={hx} y={hy} r={6.5} c={warm} id="force" name={clean(a.force,6)+' N'}/>
    <Drag cx={hx} cy={hy} control="force" value={load} at="end" fixed/>
    <g transform={`translate(${sx} ${y})`} {...spot('section',dims+' · '+area)}>
      <rect x={-H/2} y={-W/2} width={H} height={W} fill={teal} fillOpacity={.07}
        stroke={teal} strokeWidth={1.8} strokeDasharray="5 4"/>
      <rect x={-W/2} y={-H/2} width={W} height={H} fill={paper}/>
      {seq(12).map(i=><rect key={i} x={-W/2} y={H*(i/12-.5)} width={W} height={H/12}
        fill={blue} fillOpacity={ax?.24:.12+.48*((i-5.5)/5.5)**2}/>)}
      <rect x={-W/2} y={-H/2} width={W} height={H} fill="none" stroke={blue} strokeWidth={2.4}/>
      {!ax&&<Guide x={-M/2-10} y={0} u={M/2+10} v={0} color={ink} width={1.4}/>}
    </g>
    <Txt x={sx} y={switchAt} w={w*.33} text="↻ 90°" c={blue} bold/>
    <Tap x={sx} y={(switchAt+y-M/2)/2} w={M+24} h={switchAt+12-y+M/2} control="flip"
      value={1-p.flip!} label={zh?'截面转 90°':'Rotate section by 90°'}/>
    <Txt x={w*.3} y={switchAt} w={w*.54} size={16} c={mode?warm:ink}
      text={label+'  ·  A = '+area} id="area"/>
    {[a,other].map((q,i)=>{
      const j=table+cell*i,c=i?teal:blue
      const text=i?(zh?'再转 90°':'+90°'):(zh?'当前':'Now')
      const endText=ax?'Pcr '+pc(q):'δ '+active(q)
      return <g key={i}>
        <Guide x={9} y={j-5} u={28} v={j-5} color={c} width={3.1} dash={!!i}/>
        <Txt x={33} y={j} w={w*.24-35} text={text} c={c} align="start" size={16}/>
        <Txt x={w*.255} y={j} w={w*.396} align="start" text={'I '+clean(q.I*1e12,6)+' mm⁴'}
          c={c} id={i?'turnMoment':'moment'} size={16}/>
        <Txt x={w-8} y={j} w={w*.32} text={endText} c={c} align="end" bold={!i}
          id={i?'turnShift':ax?'limit':'shift'} size={17}/>
      </g>
    })}
    {issue?<g>
      <Txt x={w/2} y={h-43} w={w-16} text={warning} c={warm} bold id="warning" word={issue}/>
      <Txt x={w/2} y={h-14} w={w-12} size={16} text={mode?
        (zh?'虚线不表示实际挠度':'Dashed shape gives no deflection scale'):
        (zh?'不再用线性细长梁估算':'Linear slender beam estimate stopped')}/>
    </g>:<g>
      <Guide x={plotX} y={plotY} u={plotX+plotW+7} v={plotY} dash={false}/>
      <Guide x={plotX} y={plotY} u={plotX} v={plotY-plotH-5} dash={false}/>
      {last.force>0&&<Guide x={plotX} y={plotY} u={sxPlot(last)} v={syPlot(last)} color={blue} dash={false} width={2.5}/>}
      <Dot x={sxPlot(a)} y={syPlot(a)} id="stress" name={stress(a)}/>
      <Txt x={plotX-17} y={plotY-plotH+7} w={35} size={15} text="|σ|"/>
      <Txt x={plotX+plotW+6} y={plotY+12} w={35} size={15} text="|ε|"/>
      <Txt x={w*.65} y={h-41} w={w*.64} c={blue} size={16}
        text={(!a.force?zh?'无载荷':'Unloaded':ax?zh?'受压':'Compression':long)+'  ·  σ = '+stress(a)}/>
      <Txt x={w*.65} y={h-12} w={w*.64} size={16} id="strain"
        text={'ε = '+clean(a.strain,6)+(ax?'   ΔL = '+active(a):'')}/>
    </g>}
  </g>
}
