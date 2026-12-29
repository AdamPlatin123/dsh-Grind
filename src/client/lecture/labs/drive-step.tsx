import {pulses,stepAt,stepAtTime} from '../../../model/lecture/labs/drive-step.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Arrow,Drag,Guide,blue,faint,ink,muted,paper,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,Hatch,Pick,Trace,Txt,ochre,print,signed} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {VerticalGuess,arc,band,polar} from './drive-paper.js'
import {MagneticRotor} from './drive-section.js'

type Phase=ReturnType<typeof stepAt>

// 每电周期四个定子极靴。A+ 吸住右边的转子北极，B+ 在其逆时针 90/p 度处。
function StepSection({a,pairs,uid,zh}:{a:Phase;pairs:number;uid:string;zh:boolean}){
  const pitch=90/pairs,core=uid+'-stator'
  return <>
    <Hatch id={core} c={print} step={4}/>
    <circle r={98} fill={paper} stroke={print} strokeWidth={2}/>
    <circle r={93} fill="none" stroke={`url(#${core})`} strokeWidth={8} opacity={.55}/>
    <circle r={89} fill="none" stroke={print} strokeWidth={1.4}/>
    {seq(pairs*4).map(i=>{
      const v=(i%2?a.b:a.a)*(i%4>=2?-1:1),c=i%2?ochre:blue,d=pitch*i
      const [x,y]=polar(72,d),arm=i%2?'B':'A',pole=v>0?'S':v<0?'N':''
      return <g key={i} {...spot('shoe-'+i,arm+' · '+(pole||(zh?'未通电':'off')))}>
        <g transform={`rotate(${-d})`}>
          <path d="M89 -7H75V7H89" fill={paper} stroke={print} strokeWidth={1.2}/>
          {[78,81.5,85].map(k=><rect key={k} x={k} y={-10} rx={1.6} width={3.5} height={20}
            stroke={c} strokeWidth={.9} fill={c} fillOpacity={v ? .8 : .13}/>)}
          <path d={band(64,77,-.35*pitch,.35*pitch)} stroke={print} strokeWidth={1.3} fill={paper}/>
          <path d={band(64,77,-.35*pitch,.35*pitch)} fill={c} fillOpacity={v ? .3 : .04}/>
          {v!==0&&<path d={arc(65,-pitch*.34,pitch*.34)} stroke={c} strokeWidth={2.3} fill="none"/>}
        </g>
        <Txt x={x} y={y+4.8} w={17} text={pole||arm} c={pole?ink:muted} size={13} bold={!!pole}/>
      </g>
    })}
    <MagneticRotor pairs={pairs} angle={a.rotor} zh={zh}/>
    {a.step!==0&&<>
      <path d={arc(61,a.rotor-a.step,a.rotor)} stroke={ochre} strokeWidth={3.6} fill="none"
        {...spot('last-move',zh?'上一个保持位置到当前':'Last position to current','line')}/>
      <path d="M56 0H64" stroke={ochre} strokeWidth={2} transform={`rotate(${-a.rotor+a.step})`}/>
    </>}
  </>
}

function PhasePlane({a,zh}:{a:Phase;zh:boolean}){
  const X=36*a.a,Y=-36*a.b
  return <g {...spot('phase-plane',zh?'两相电流合成，横轴 A，纵轴 B':'Current vector, A horizontal, B vertical')}>
    <Guide x={-48} y={0} u={47} v={0} color={muted} width={1.2} dash={false}/>
    <Guide x={0} y={-47} u={0} v={47} color={muted} width={1.2} dash={false}/>
    <Txt x={59} y={5} w={18} text="A" c={blue} bold/>
    <Txt x={15} y={-36} w={18} text="B" c={ochre} bold/>
    {a.a!==0&&a.b!==0&&<>
      <Arrow x1={0} y1={0} x2={X} y2={0} color={blue} width={2.4}/>
      <Arrow x1={X} y1={0} x2={X} y2={Y} color={ochre} width={2.4}/>
      <Guide x={0} y={Y} u={X} v={Y} color={ochre}/>
    </>}
    <Arrow x1={0} y1={0} x2={X} y2={Y} color={a.a&&a.b?teal:a.a?blue:ochre} width={3.5}/>
    <Dot x={0} y={0} r={3.1} c={ink}/>
  </g>
}

export function StepDrive({p,t,zh,compact,uid,counterpart}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),now=waiting?0:t,a=stepAtTime(p,now)
  const steps=seq(pulses+1).map(k=>stepAt(p,k)),turn=p.turn!,reverse=turn>0&&turn<pulses?turn:3
  const panel=compact?304:516,dx=compact?61:72
  const left=compact?62:305,w=compact?309:305,table=compact?223:141
  const X=(k:number)=>left+w*k/pulses
  const span=(q:SceneProps['p'])=>Math.max(...seq(pulses+1).map(k=>Math.abs(stepAt(q,k).travel)))
  const scale=mark?180:Math.max(90,...steps.map(s=>Math.abs(s.travel)),counterpart?span(counterpart):0)
  const zero=compact?340:259,h=compact?42:41,Y=(v:number)=>zero-h*v/scale
  const points=steps.slice(0,mark?3:steps.length).map((s,i)=>{
    const x=X(i),last=steps[i-1]
    return `${last?x+','+Y(last.travel)+' ':''}${x},${Y(s.travel)}`
  }).join(' ')
  const text=(n:number)=>n>0?'+':n<0?'−':'0'
  return <>
    <g transform={compact?'translate(105 104)':'translate(127 127) scale(1.2)'}>
      <StepSection a={a} pairs={p.pairs!} uid={uid} zh={zh}/>
    </g>
    {[zh?'单相':'1 on',zh?'双相':'2 on',zh?'半步':'Half'].map((s,i)=>
      <Pick key={i} x={panel+(i-1)*dx} y={21} w={dx} text={s} control="mode" active={p.mode===i} value={i} size={16}/>)}
    {[pulses,reverse,0].map((v,i)=>{
      const label=v===pulses?(zh?'正向':'Fwd'):v===0?(zh?'反向':'Rev'):(zh?'折返 ':'Turn ')+v
      return <Pick key={i} x={panel+(i-1)*dx} y={55} w={dx} text={label} control="turn" active={turn===v} value={v} size={16} c={teal}/>
    })}
    <g transform={compact?'translate(297 119)':'translate(330 63)'}><PhasePlane a={a} zh={zh}/></g>
    <Txt x={panel} y={compact?179:87} w={180} text={`${zh?'脉冲':'Pulse'} ${a.k}  ·  p = ${p.pairs}`} c={muted} size={16}/>
    <Txt x={panel} y={compact?201:111} w={185} text={waiting?(zh?'机械位移 ?°':'Travel  ?°'):(zh?'位移  ':'Travel  ')+signed(a.travel)+'°'} c={blue} bold size={18} id="travel"/>
    {!compact&&<>
      <Txt x={127} y={273} w={235} text={`${fmt(now,4)} s   ·   ${fmt(p.rate!)} Hz`} size={17}/>
      <Txt x={127} y={299} w={231} text={(zh?'本步  ':'Last step  ')+(waiting?'?':signed(a.step))+'°'} c={ochre} size={18} id="last-step"/>
    </>}
    <Txt x={left-38} y={table} w={34} text="k" size={16} c={muted}/>
    <Txt x={left-38} y={table+23} w={34} text="A" size={17} c={blue} bold/>
    <Txt x={left-38} y={table+46} w={34} text="B" size={17} c={ochre} bold/>
    {steps.map(s=>{
      const x=X(s.k),hit=s.k===a.k,label=`${zh?'脉冲':'Pulse'} ${s.k} · A ${s.a} A · B ${s.b} A`
      return <g key={s.k} {...spot('pulse-'+s.k,label)}>
        {hit&&<rect x={x-16} y={table-16} width={32} height={69} rx={6} fill={blue} fillOpacity={.09} stroke={blue} strokeWidth={1.5}/>}
        <Txt x={x} y={table} w={25} text={String(s.k)} size={16} c={hit?blue:muted} bold={hit}/>
        <Txt x={x} y={table+23} w={26} text={text(s.a)} c={s.a?blue:muted} size={s.a?18:15} bold={!!s.a}/>
        <Txt x={x} y={table+46} w={26} text={text(s.b)} c={s.b?ochre:muted} size={s.b?18:15} bold={!!s.b}/>
        <Tap x={x} y={table+18} w={w/pulses-1} h={70} label={label} control="time" value={s.k/p.rate!} at="keep"/>
      </g>
    })}
    {[scale,0,-scale].map(m=><g key={m}>
      <Guide x={left} y={Y(m)} u={X(pulses)} v={Y(m)} color={m?faint:muted} dash={!!m}/>
      <Txt x={left-8} y={Y(m)+5} w={47} align="end" text={fmt(m)+'°'} size={15} c={muted}/>
    </g>)}
    {steps.map(s=><Guide key={s.k} x={X(s.k)} y={zero-h} u={X(s.k)} v={zero+h} width={1} color={faint} dash={false}/>)}
    {!waiting&&<>
      <Trace points={points} c={blue} width={2.6} id="positions" name={zh?'累计机械位移':'Mechanical travel'}/>
      <Guide x={X(a.k)} y={table+55} u={X(a.k)} v={Y(a.travel)} color={blue}/>
      <Dot x={X(a.k)} y={Y(a.travel)} r={6.5} c={blue}/>
      <Drag cx={X(a.k)} cy={Y(a.travel)} control="time" r={20} label={zh?'拖到指定脉冲':'Scrub pulses'}
        value={px=>Math.round((px-left)*pulses/w)/p.rate!}/>
    </>}
    <VerticalGuess x={X(2)} y={zero-h} h={2*h} zero={zero} unit={-h/scale} value={steps[2]!.travel}/>
  </>
}
