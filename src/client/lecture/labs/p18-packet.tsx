import {packetPair} from '../../../model/lecture/labs/continuum-waves.js'
import {Drag,Guide,spot,seq,poly,blue,teal,warm,muted,faint,paper,ink,useMark,waitingForMark,PlaceOnAxis,
  type SceneProps} from './paper.js'
import {space,clean} from './plot-paper.js'
import {Txt,Trace,Dot,turn} from './p18-ink.js'

export function Group({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),m=useMark(),hide=waitingForMark(m),guess=m?.value
  const a=packetPair(p,hide?0:t),X=(x:number)=>42+(w-65)*x/5,Y=compact?201:161
  const A=compact?44:33,pair=compact?62:52,H=A/2,axis=compact?267:213
  const wave=compact?120:102,amplitude=compact?22:15
  const P=X(a.phase),G=X(a.envelope),K=(d:number)=>w*(.5+.42*d/100)
  const measured=(v:number)=>clean(v,6)+' λ'
  const crest=zh?'载波相位':'Carrier',packet=zh?'包络峰':'Envelope'
  const carrier=crest+(hide?'':'  '+measured(a.phase))
  const envelope=packet+(hide?'':'  '+measured(a.envelope))
  const phaseHeight=Y-A*a.height(a.phase)
  // 各支的振幅都是主图最大振幅的一半。菱形沿相位差为零的那一支解前进。
  const tone=(x:number,i:number)=>Math.cos(turn*(1+i*a.d)*x-(i<0?a.lo:a.hi)*a.time)
  const matched=pair-H*tone(a.envelope,1)
  const band=clean(p.band!,5)+'%',key=zh?'波数半宽 ':'Half-spacing '
  return <g>
    <Txt x={w*.246} y={22} w={w*.47} text={'○ '+carrier} c={blue} bold id="phaseLabel"/>
    <Txt x={w*.744} y={22} w={w*.49} text={'◆ '+envelope} c={teal} bold id="peakLabel"/>
    {[Y,pair,wave].map(y=><Guide key={y} x={X(0)} y={y} u={X(5)} v={y} color={faint} dash={false}/>)}
    {seq(6).map(i=><Guide key={i} x={X(i)} y={pair-H} u={X(i)} v={axis} color={faint} width={1}/>)}
    {[-1,1].map(i=>{
      const c=i<0?blue:warm
      return <g key={i}>
        <Trace points={poly(288,f=>[X(5*f),pair-H*tone(f*5,i)])} c={c} width={2}
          dash={i<0?undefined:'5 3'} id={'tone'+i} name={clean(a.k*(1+i*a.d),6)+' rad/m'}/>
        <Txt x={17} y={pair+5+11*i} w={30} text={i<0?'k−':'k+'} c={c} size={16}/>
      </g>
    })}
    <Trace points={poly(240,f=>[X(f*5),wave-amplitude*Math.cos(turn*(f*5-a.phase))])}
      c={blue} width={1.9} opacity={.82} id="carrier" name={zh?'载波相位 · 振幅另设比例':'Carrier phase · separate amplitude scale'}/>
    <Txt x={19} y={wave+5} w={32} text={zh?'载波':'cos'} c={blue} size={15}/>
    <Guide x={G} y={pair-H-4} u={G} v={axis+2} color={teal} width={1.7}/>
    <Dot x={G} y={matched} r={5.4} c={teal} open id="match"
      name={zh?'两支分波在这里同相':'Both components in phase here'}/>
    <path d={'M'+poly(200,f=>[X(f*5),Y-A*Math.abs(a.outline(f*5))])+
      'L'+poly(200,f=>[X(5-5*f),Y+A*Math.abs(a.outline(5-5*f))])+'Z'} fill={teal} fillOpacity={.055}/>
    {[-1,1].map(i=><Trace key={i} points={poly(240,f=>[X(f*5),Y+i*A*Math.abs(a.outline(f*5))])}
      c={teal} width={2.25} dash="6 4"/>)}
    <Trace points={poly(360,f=>[X(f*5),Y-A*a.height(f*5)])} width={2.9}
      id="surface" name={zh?'两支波相加':'Sum of both components'}/>
    <Txt x={17} y={Y+5} w={30} text={zh?'和':'Σ'} c={ink} size={16}/>
    <Guide x={P} y={wave-amplitude} u={P} v={axis-9} color={blue} width={1.6}/>
    <Dot x={P} y={wave-amplitude} r={6.3} open id="phase" name={carrier}/>
    {!hide&&<Dot x={P} y={phaseHeight} r={4} id="sample"
      name={zh?'蓝圈所在位置的合成波高':'Sum at the carrier mark'}/>}
    <path d={`M${G} ${Y-A-7}l7 7-7 7-7-7Z`} stroke={paper} strokeWidth={1.5} fill={teal}
      {...spot('peak',envelope)}/>
    <Guide x={X(0)} y={axis} u={X(5)} v={axis} dash={false}/>
    {!hide&&<g>
      <path d={`M${X(0)} ${axis-10}H${P}`} stroke={blue} strokeWidth={3}/>
      <path d={`M${X(0)} ${axis}H${G}`} stroke={teal} strokeWidth={3.5}/>
      <Dot x={P} y={axis-10} r={4.6} open/>
      <path d={`M${G} ${axis-5}l5 5-5 5-5-5Z`} fill={teal}/>
    </g>}
    {seq(6).map(i=><g key={i}>
      <path d={`M${X(i)} ${axis+2}v6`} stroke={ink} strokeWidth={1.6}/>
      <Txt x={X(i)} y={axis+26} w={38} text={i+'λ'} c={muted} size={16}/>
    </g>)}
    {m&&<g>
      {guess!==undefined&&<circle data-mark="" cx={X(guess)} cy={axis} r={12.5} stroke={warm}
        strokeWidth={2.5} strokeDasharray="5 3" fill="none" {...spot('guess',m.describe(guess))}/>}
      {m.phase==='done'&&<path data-answer="" d={`M${G} ${axis-8}l8 8-8 8-8-8Z`} fill={teal}/>}
      <PlaceOnAxis x={16} y={axis-24} width={w-19} height={56} zero={X(0)} unit={X(1)-X(0)}/>
    </g>}
    {hide?<g>
      <Txt x={w/2} y={h-45} w={w-16} text={zh?'两种标记都从 0 出发':'Both marks start at 0'} c={muted}/>
      <Txt x={w/2} y={h-17} w={w-14}
        text={zh?'在横轴上标出包络峰会到哪儿':'Mark the envelope peak on the axis'} c={warm}/>
    </g>:<g>
      <Txt x={w*.265} y={h-48} w={w*.5} text={key+band} c={ink} size={16}/>
      <Txt x={w*.742} y={h-48} w={w*.48} text={(zh?'包络 ':'Envelope ')+clean(a.u,6)+' m/s'}
        c={teal} id="speed" size={16}/>
      <Guide x={K(-100)} y={h-20} u={K(100)} v={h-20} color={faint} dash={false} width={3}/>
      <Guide x={K(-p.band!)} y={h-20} u={K(p.band!)} v={h-20} color={muted} dash={false} width={2.5}/>
      <Guide x={K(0)} y={h-30} u={K(0)} v={h-10} color={ink} dash={false} width={1.6}/>
      {[-1,1].map(i=><g key={i}>
        <Dot x={K(i*p.band!)} y={h-20} r={7} c={i<0?blue:warm}
          id={'waveNumber'+i} name={clean(a.k*(1+i*a.d),6)+' rad/m'}/>
        <Drag cx={K(i*p.band!)} cy={h-20} r={i<0&&K(p.band!)-K(0)<18?0:24}
          control="band" value={u=>Math.abs(u-w*.5)/(w*.42)*100} at="keep"/>
      </g>)}
    </g>}
  </g>
}
