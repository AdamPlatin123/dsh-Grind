import {niceTop} from '../../../model/lecture/physics/controls.js'
import {ampState,inverter,invScale} from '../../../model/lecture/labs/signalguide-inv.js'
import {blue,Drag,faint,Guide,muted,Pin,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {axes,layout,navy,Prediction,Wire} from './devices-paper.js'
import {Txt} from './p18-ink.js'
import {AmpCircuit,Grip,val,volts} from './signalguide-circuit.js'

type Amp=ReturnType<typeof inverter>
function extents({p,rulers,reference}:SceneProps){
  const scale=rulers?.find(c=>c.key==='vin')
  const given=Math.abs(reference?.vin??p.vin!)
  return Math.max(Math.abs(p.vin!),scale?Math.max(Math.abs(scale.min),scale.max):niceTop(given?1.45*given:1))
}

function Characteristic({props,a,span,edit}:{props:SceneProps;a:Amp;span:number;edit:boolean}){
  const {p,zh,compact,counterpart}=props,box=layout(props),mark=useMark(),hide=waitingForMark(mark)
  const reach=(s:Amp)=>Math.min(s.limit||Infinity,-s.gain*span)
  const other=counterpart?inverter(counterpart,6):undefined
  const domain=Math.max(reach(a),other?reach(other):0)
  const rail=mark?invScale(p).max:niceTop(domain*1.09)
  const base={...box,left:compact?67:392,right:compact?372:612,top:compact?238:69,bottom:compact?340:237}
  const axis=axes(base,-span,span,-rail,rail)
  const {X,Y,l,r,u,b}=axis,x=X(a.vin),y=Y(a.output),m=(l+r)/2,zero=Y(0)
  const limit=Math.min(a.knee??span,span),extent=Math.min(limit,rail/-a.gain)
  const line=hide?(mark?.choice?'Vo = ?':zh?'标出 Vo':'Mark Vo'):'G = −Rf/Rin = '+val(a.gain)
  return <g data-transfer="inverting">
    <Txt x={l-30} y={u-15} w={61} text="Vo (V)" c={navy} size={16}/>
    <Txt x={m+9} y={u-15} w={r-l-13} text={line} size={17} c={hide?blue:navy} bold id="gain"/>
    {[-1,0,1].map(k=><g key={k}>
      <Guide x={l} u={r} y={Y(k*rail)} v={Y(k*rail)} dash={!!k} color={k?faint:muted} width={k?1.1:1.6}/>
      <Guide x={X(k*span)} u={X(k*span)} y={u} v={b} dash={!!k} color={k?faint:muted} width={k?1.1:1.6}/>
      <Txt x={l-7} y={Y(k*rail)+5} w={57} align="end" text={val(k*rail)} c={muted} size={15}/>
      <Txt x={X(k*span)} y={b+20} w={k?72:100} text={k?val(k*span):'Vin (V)'} c={navy} size={16}
        align={k===1?'end':k===-1?'start':'middle'}/>
    </g>)}
    {!hide&&<g data-answer="">
      <g {...spot('linear',zh?'反相放大线性区':'Linear inverting region')}>
        <Wire d={`M${X(-extent)} ${Y(-extent*a.gain)}L${X(extent)} ${Y(extent*a.gain)}`} tone={teal} width={3.2}/>
      </g>
      {a.knee!==null&&a.knee<=span&&[-1,1].map(sign=>{
        const sx=X(sign*limit),sy=Y(-sign*a.limit),end=Math.min(span,rail/-a.gain)
        return <g key={sign} {...spot('sat'+sign,zh?'输出限幅':'Output limit')}>
          <path d={`M${sx} ${sy}H${X(sign*span)}`} fill="none" stroke={warm} strokeWidth={3.4}/>
          <Guide x={sx} u={X(sign*end)} y={sy} v={Y(sign*end*a.gain)} color={muted} width={1.8}/>
          <circle cx={sx} cy={sy} r={4.3} fill={warm}/>
        </g>
      })}
      <Guide x={x} y={zero} u={x} v={y} color={blue}/>
      <Guide x={l} y={y} u={x} v={y} color={a.clipped?warm:teal}/>
      <Pin x={x} y={y} color={a.clipped?warm:teal} word={volts(a.output)} id="op" r={6.2}/>
      {edit&&<>
        <Grip x={x} y={y} c={navy}/>
        <Drag cx={x} cy={y} fixed control="vin" at="end" r={23} value={axis.value} label={zh?'横拖改变输入电压':'Slide to change the input voltage'}/>
      </>}
    </g>}
    {hide&&<Guide x={x} y={u} u={x} v={b} color={blue} width={2.2}/>}
    <Pin x={x} y={zero} id="vin" word={volts(a.vin)} color={blue} r={4.6}/>
    <Prediction axis={axis} value={a.output} x={x}/>
  </g>
}

export function InvAmp(props:SceneProps){
  const {p,t,zh,compact,counterpart}=props,m=useMark(),hide=waitingForMark(m)
  const a=inverter(p,hide?6:t),edit=!m&&!(props.paired&&!props.trying)
  const span=Math.max(extents(props),counterpart?niceTop(1.45*Math.abs(counterpart.vin!)):0)
  const x=compact?200:167,y=compact?0:35
  const nums={vin:a.vin,rin:a.rin,rf:a.rf,out:a.output,minus:a.minus,range:span,edit}
  const swing=a.limit?(zh?'限幅 ±':'Limit ±')+volts(a.limit):(zh?'理想 · 不限幅':'Unlimited swing')
  const current='I = '+val(a.current)+' mA'
  const state=ampState(a,zh),tone=a.clipped||a.edge?warm:teal
  const output=zh?'虚地 · 两电阻电流相等':'Virtual ground · Equal currents'
  const estimate=(zh?'线性外推 ':'Linear estimate ')+volts(a.linear)
  return <g>
    <g transform={`translate(${x-167} ${y})`}>
      <AmpCircuit zh={zh} invert sign={Math.sign(a.vin)} hidden={hide} nums={nums} clipped={a.clipped}/>
    </g>
    <Txt x={compact?97:x} y={compact?193:23} text={swing} w={compact?187:315} c={muted} size={16} id="limit"/>
    <Characteristic props={props} a={a} span={span} edit={edit}/>
    {hide?<Txt x={compact?200:x} y={compact?390:256} w={compact?376:300} c={blue} size={17}
      text={m?.choice?'Vo = ?':zh?'在蓝色虚线上标输出':'Mark the output on the blue line'}/>:
      <g data-answer="">
        <Txt x={compact?299:92} y={compact?193:247} w={compact?186:158} text={state} c={tone} bold size={17} id="region"/>
        <Txt x={compact?97:240} y={compact?389:247} w={compact?184:157} text={current} c={navy} size={17} id="currentValue"/>
        <Txt x={compact?296:493} y={compact?389:296} text={estimate} c={muted} size={16} w={compact?193:280} id="target"/>
        {!compact&&<Txt x={x} y={296} text={a.clipped?(zh?'限幅后，反相端离开零伏':'Clipping breaks virtual ground'):output}
          c={tone} size={17} w={314} bold id="virtual"/>}
      </g>}
  </g>
}
