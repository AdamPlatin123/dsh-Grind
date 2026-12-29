import {syncAt,syncCycle,syncPeak} from '../../../model/lecture/labs/drive-sync.js'
import {sinD} from '../../../model/lecture/labs/drive-angles.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Drag,Guide,blue,faint,ink,muted,poly,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,Trace,Txt,ochre} from './p18-ink.js'
import {HorizontalGuess,arc} from './drive-paper.js'
import {FieldAxis,Housing,MagneticRotor} from './drive-section.js'

export function SyncRotor({p,t,zh,compact,uid,counterpart}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),a=syncAt(p,waiting?0:t)
  const lock=a.status==='lost'?undefined:a,pairs=p.pairs!,load=p.load!,excite=p.excite!
  const state=lock?(a.status==='limit'?(zh?'临界 · 无裕量':'At the limit'):(zh?'同步运行':'In sync')):(zh?'无同步解':'No lock')
  const label=lock?state:(zh?'超出峰值 ':'Excess ')+fmt(-a.margin)+' N·m'
  const x=compact?305:376,b=compact?305:554
  const x0=compact?229:445,x1=compact?380:613,bar=compact?140:78
  const ex=x0+(x1-x0)*(excite-40)/110
  const left=compact?45:310,right=compact?353:598,y0=compact?304:224,h=compact?72:93
  const top=Math.max(32,a.peak,counterpart?syncPeak(counterpart):0)
  const X=(d:number)=>left+(right-left)*d/180,Y=(v:number)=>y0-v*h/top
  const rail=compact?357:279,L=compact?40:305,W=compact?319:303
  const A=(v:number)=>L+W*v/360,clock=`${fmt(t*1e3,2)} ms`
  const angle=(v:number)=>fmt(v,2)+'°'
  return <>
    <g transform={compact?'translate(106 105)':'translate(134 136) scale(1.22)'}>
      <Housing uid={uid} slots={6*pairs*(pairs<=2?2:1)} zh={zh}/>
      {lock?<MagneticRotor pairs={pairs} angle={lock.rotor} zh={zh}/>:<>
        <circle r={54} fill="none" stroke={muted} strokeDasharray="5 5" strokeWidth={1.6}/>
        <Txt x={0} y={6} w={94} text={state} c={warm} size={17} bold/>
      </>}
      <FieldAxis pairs={pairs} angle={a.field} zh={zh}/>
      {lock&&lock.gap>0&&<path d={arc(61,lock.rotor,a.field)} stroke={ochre} strokeWidth={4} fill="none"
        {...spot('mech-angle',zh?'实际机械夹角':'Mechanical separation','line')}/>}
    </g>
    <Txt x={x} y={21} w={174} text={waiting?`50 Hz  ·  p = ${pairs}`:label} c={a.status==='locked'||waiting?ink:warm} size={17} bold id="sync-state"/>
    <Txt x={b} y={compact?45:21} w={173} text={waiting?'20 ms':`${lock?'n =':zh?'磁场':'Field'} ${fmt(a.speed)} r/min`} size={17} c={blue} bold id="sync-speed"/>
    <Txt x={x} y={compact?71:49} w={166} text={(zh?'电角 δ   ':'Electrical   ')+(lock?angle(lock.delta):'—')} c={teal} size={17} bold id="electrical-lag"/>
    <Txt x={b} y={compact?95:49} w={168} text={(zh?'机械夹角   ':'Mechanical   ')+(lock?angle(lock.gap):'—')} c={ochre} size={17} bold id="mechanical-lag"/>
    <Txt x={compact?x:353} y={compact?122:83} w={157} text={`${zh?'励磁':'Rotor flux'}  ${fmt(excite)}%`} c={ochre} size={16} bold id="level"/>
    <Guide x={x0} y={bar} u={x1} v={bar} color={faint} dash={false} width={4}/>
    <Guide x={x0} y={bar} u={ex} v={bar} color={ochre} dash={false} width={3}/>
    <Dot x={ex} y={bar} r={7} c={ochre}/>
    <Drag cx={ex} cy={bar} r={21} control="excite" value={px=>40+110*(px-x0)/(x1-x0)}/>
    <Txt x={x} y={compact?171:114} w={171} text={`${zh?'峰值':'Peak'}  ${fmt(a.peak)} N·m`} size={17} c={teal} id="limit"/>
    <Txt x={b} y={compact?196:114} w={171} text={`${zh?'负载':'Load'}  ${fmt(load)} N·m`} size={17} c={warm} bold id="demand"/>
    {compact&&<Txt x={12} y={221} align="start" w={172} text={zh?'转矩与电角 δ':'Torque vs electrical δ'} size={16}/>}
    <Txt x={compact?385:134} y={compact?221:279} align={compact?'end':'middle'} w={193}
      text={waiting?(zh?'蓝轴转过 ?°':'Blue axis   ?°'):`${clock}  ·  ${angle(a.field)}`} c={blue} bold size={17} id="axis-travel"/>
    {[0,top/2,top].map(m=><g key={m}>
      <Guide x={left} y={Y(m)} u={right} v={Y(m)} color={m?faint:muted} dash={!!m}/>
      <Txt x={left-8} y={Y(m)+5} w={33} align="end" text={fmt(m,2)} size={15} c={muted}/>
    </g>)}
    {[0,90,180].map(d=><g key={d}>
      <Guide x={X(d)} y={y0-h} u={X(d)} v={y0} color={faint} width={1}/>
      <Txt x={X(d)} y={y0+21} w={77} text={`${!compact&&d===90?'δₑ   ':''}${d}°`} c={muted} size={16}/>
    </g>)}
    <Trace points={poly(60,f=>[X(90*f),Y(a.peak*sinD(90*f))])} c={teal} width={3} id="stable" name={zh?'稳定分支':'Stable branch'}/>
    <Trace points={poly(60,f=>[X(90+90*f),Y(a.peak*sinD(90+90*f))])} c={muted} width={2.2} dash="5 4" id="unstable" name={zh?'不稳定分支':'Unstable branch'}/>
    <Guide x={left} u={right+13} y={Y(load)} v={Y(load)} color={warm} dash={false} width={2.2}/>
    {lock&&<>
      <Guide x={X(lock.delta)} u={X(lock.delta)} y={Y(load)} v={y0} color={teal} width={2}/>
      <Dot x={X(lock.delta)} y={Y(load)} c={teal} r={6.4} id="lock-point" name={state+' · '+angle(lock.delta)}/>
    </>}
    <Dot x={right+14} y={Y(load)} r={7.5} c={warm}/>
    <Drag cx={right+14} cy={Y(load)} r={22} control="load" value={(_,py)=>top*(y0-py)/h}/>
    {!compact&&<Txt x={134} y={303} w={220} text={zh?'蓝轴转过的机械角':'Blue axis · mechanical travel'} size={16} c={blue}/>}
    <Guide x={L} y={rail} u={L+W} v={rail} dash={false} color={waiting?blue:faint} width={3}/>
    {[0,90,180,270,360].map(v=><g key={v}>
      <path d={`M${A(v)} ${rail-5}v10`} stroke={blue} strokeWidth={1.7}/>
      <Txt x={A(v)} y={rail+25} w={54} text={angle(v)} size={15} c={blue}/>
    </g>)}
    {!waiting&&<>
      <Guide x={L} y={rail} u={A(a.field)} v={rail} dash={false} color={blue} width={3}/>
      <Dot x={A(a.field)} y={rail} r={7} c={blue}/>
      <Drag cx={A(a.field)} cy={rail} r={23} control="time" label={zh?'蓝轴转过的机械角':'Blue axis travel'} value={px=>{
        const turn=(px-L)*pairs/W,quarter=Math.round(turn*4)/4
        return syncCycle*(Math.abs(turn-quarter)*W/pairs<4?quarter:turn)
      }}/>
    </>}
    <HorizontalGuess x={L} y={rail} w={W} zero={L} unit={W/360} value={360/pairs}/>
  </>
}
