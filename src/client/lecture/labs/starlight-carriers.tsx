import {diode,channel} from '../../../model/lecture/labs/starlight-carriers.js'
import {Arrow,Guide,Pin,Drag,spot,poly,seq,blue,warm,teal,ink,muted,faint,paper,type SceneProps} from './paper.js'
import {space,clean} from './plot-paper.js'
import {Options} from './step-paper.js'
import {Txt,Dot,Trace,ochre,num} from './p18-ink.js'
export {Band} from './p18-band.js'

function Diode({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=diode(p,t)
  const site=(j:number)=>w*(.134+.119*j),y=compact?155:127,r=compact?12:16
  const rail=compact?48:40,ion=y+rail+(compact?52:39)
  const edge=37,scale=Math.max(.4,Math.abs(p.bias!),Math.abs(counterpart?.bias??0))
  const X=(v:number)=>edge+(w-2*edge)*(.5+.5*v/scale)
  // 恰好停在整数格时，仍指着刚完成的那一次交接。
  const begin=a.sign<0?4:0,hop=Math.max(0,Math.ceil(a.x)-1)
  const from=begin+(hop+1)*a.sign,to=begin+hop*a.sign
  const next=a.progress?a.electron:!a.x?from:to
  const label=a.sign?(zh?'空穴与电子反向':'Opposite motion'):(zh?'零偏压 · 无净移动':'Zero bias · no net motion')
  const status=(zh?'固定离子':'Fixed ions')+'   ·   '+label
  return <g>
    <Txt x={w*.347} y={compact?66:57} w={w*.61} text={zh?'P 侧 · 电子补位':'P side · filling a vacancy'} bold/>
    <Txt x={w*.84} y={compact?66:57} w={w*.29} text={zh?'N 侧':'N side'} c={muted}/>
    <rect x={w*.662} y={y-rail-12} width={w*.048} height={ion-y+rail+26}
      stroke={faint} strokeDasharray="4 4" fill={muted} fillOpacity=".065"/>
    <Guide x={site(0)} y={y} u={site(4)} v={y} color={faint} dash={false}/>
    <Txt x={site(0)-17} y={y-rail+5} w={site(0)-20} text={zh?'空穴':'Hole'} c={warm} size={16} align="end"/>
    <Txt x={site(0)-17} y={y+rail+5} w={site(0)-20} text={zh?'电子':'e⁻'} c={blue} size={16} align="end"/>
    {seq(5).map(i=><g key={i}>
      <Guide x={site(i)} u={site(i)} y={y-rail} v={ion-13} color={faint}/>
      <circle cx={site(i)} cy={y} r={r+4} stroke={faint} strokeWidth={2} fill={paper}/>
      <circle cx={site(i)} cy={y-rail} r={2.9} fill={muted}/>
      <Txt x={site(i)} y={ion+6} w={32} size={20} c={muted} text="⊖"
        id={'fixed'+i} word={zh?'固定受主离子':'Fixed acceptor ion'}/>
    </g>)}
    {seq(3).map(i=><g key={i}>
      <Txt x={w*(.763+i*.089)} y={y+6} w={28} size={20} c={blue} text="−"/>
      <Txt x={w*(.763+i*.089)} y={ion+6} w={28} size={20} c={muted} text="⊕"
        id={'donor'+i} word={zh?'固定施主离子':'Fixed donor ion'}/>
    </g>)}
    {!!a.sign&&<g>
      {seq(hop).map(i=><g key={i} opacity={.38}>
        <Arrow x1={site(begin+i*a.sign)} y1={y-rail} x2={site(begin+(i+1)*a.sign)} y2={y-rail} color={warm} width={2}/>
        <Arrow x1={site(begin+(i+1)*a.sign)} y1={y+rail} x2={site(begin+i*a.sign)} y2={y+rail} color={blue} width={2}/>
      </g>)}
      <Arrow x1={site(to)} y1={y-rail} x2={site(from)} y2={y-rail} color={warm} dashed={a.x===0}/>
      <Arrow x1={site(from)} y1={y+rail} x2={site(to)} y2={y+rail} color={blue} dashed={a.x===0}/>
      <Guide x={site(next)} y={y+r+5} u={site(next)} v={y+rail} color={blue}/>
      <Dot x={site(next)} y={y+rail} c={blue} r={5.2}/>
    </g>}
    <g {...spot('hole',(zh?'空位移动 ':'Hole displacement ')+num(a.x*a.sign,6)+(zh?' 格':' sites'))}>
      <Guide x={site(a.hole)} u={site(a.hole)} y={y-rail} v={y-r-5} color={warm}/>
      <Dot x={site(a.hole)} y={y-rail} c={warm} r={6.5} open/>
      {!a.progress&&<circle cx={site(a.gap)} cy={y} r={r+4} fill="none" stroke={warm} strokeWidth={2.5} strokeDasharray="5 3"/>}
    </g>
    {seq(5).filter(i=>i!==a.gap).map(i=>{
      const j=i===a.from?a.electron:i,active=!!a.sign&&j===next
      return <g key={i} {...spot('electron'+i,active?zh?'补位电子':'Filling electron':zh?'价电子':'Valence electron')}>
        <circle cx={site(j)} cy={y} r={r} fill={active?blue:paper} stroke={blue} strokeWidth={1.7}/>
        <path d={`M${site(j)-5} ${y}h10`} stroke={active?paper:blue} strokeWidth={2.4}/>
      </g>
    })}
    <Txt x={w/2} y={h-81} w={w-20} text={status} c={muted} size={16}/>
    <Guide x={edge} y={h-53} u={w-edge} v={h-53} color={muted} dash={false}/>
    <Guide x={X(0)} y={h-62} u={X(0)} v={h-44} dash={false}/>
    {[-1,1].map(j=><Txt key={j} x={X(scale*j)+j*17} y={h-48} w={24} text={j>0?'+':'−'} size={17}/>)}
    <Pin x={X(a.V)} y={h-53} id="voltage" r={7} word={clean(a.V,7)+' V'} color={warm} outline/>
    <Drag cx={X(a.V)} cy={h-53} fixed control="bias" value={x=>2*scale*(x-w/2)/(w-2*edge)}/>
    <Txt x={w*.233} y={h-14} w={w*.41} text={'V = '+clean(a.V,6)+' V'} c={warm}/>
    <Txt x={w*.718} y={h-14} w={w*.53} text={'I = '+clean(a.current,6)+' nA'} id="pn" bold c={blue} size={18}/>
  </g>
}

function Mos({p,t,zh,compact,counterpart,rulers}:SceneProps){
  const {w,h}=space(compact),a=channel(p,t),q=counterpart?.device?counterpart:p,b=channel(q,t)
  // 从原栅压往下拖时保持厚度和电流的刻度，避免夹断平台被自动撑满。
  const given=(key:string)=>{
    const ruler=rulers?.find(c=>c.key===key)
    return ruler&&ruler.initial>=ruler.min&&ruler.initial<=ruler.max?ruler.initial:p[key]!
  }
  const ref=channel({...p,gate:given('gate'),threshold:given('threshold'),factor:given('factor')},t)
  const gate=Math.max(5,Math.abs(p.gate!),Math.abs(q.gate!),p.threshold!,q.threshold!)
  const gateX=(v:number)=>w/2+(w-76)*v/(2*gate)
  const gy=compact?88:83,V=Math.max(5,a.over*1.35,b.over*1.35,p.drain!*1.08,q.drain!*1.08)
  const src=40,dst=compact?w-40:262,x=(f:number)=>src+(dst-src)*f
  const base=compact?120:132,unit=(compact?46:60)/Math.max(a.over,b.over,ref.over,1e-12)
  const left=compact?46:364,right=w-36,top=compact?236:129,bottom=h-73
  const current=Math.max(a.I(V),b.I(V),ref.I(V))||1,D=(v:number)=>left+(right-left)*v/V
  const Y=(i:number)=>bottom-(bottom-top)*i/current
  const end=a.over?Math.max(0,a.over-a.v)/a.over:null
  const state=(zh?['截止','线性区','饱和区']:['Cutoff','Linear','Saturation'])[a.regime]!
  const pinch=a.regime===2
  const name=end===null?(zh?'无反型沟道':'No inversion layer'):
    (zh?'漏端电荷 / 源端电荷 = ':'Charge D / S = ')+clean(end*100,4)+'%'
  const voltage='VDS = '+clean(a.v,5)+' V'
  return <g>
    <Txt x={w*.25} y={gy-19} w={w*.47} text={'VGS = '+clean(p.gate!,6)+' V'} c={blue} bold/>
    <Txt x={w*.75} y={gy-19} w={w*.47} text={(zh?'阈值 ':'Threshold ')+clean(p.threshold!,5)+' V'} c={muted} size={16}/>
    <Guide x={38} y={gy} u={w-38} v={gy} color={faint} dash={false} width={3}/>
    <Guide x={gateX(p.threshold!)} y={gy-11} u={gateX(p.threshold!)} v={gy+12} color={muted} dash={false} width={2.3}/>
    <Pin x={gateX(p.gate!)} y={gy} id="gate" r={8} word={'VGS = '+clean(p.gate!,7)+' V'}/>
    <Drag cx={gateX(p.gate!)} cy={gy} fixed control="gate" value={u=>gate*2*(u-w/2)/(w-76)}/>
    <Guide x={src} y={base} u={dst} v={base} color={ink} dash={false} width={1.9}/>
    <Txt x={src-19} y={base+5} w={24} text="S" c={muted}/>
    <Txt x={dst+19} y={base+5} w={24} text="D" c={muted}/>
    {a.over>0&&<g {...spot('inversion',name)}>
      <polygon points={src+','+base+' '+poly(150,f=>[x(f),base+unit*a.charge(f)])+' '+dst+','+base}
        fill={teal} fillOpacity=".25" stroke={teal} strokeWidth={1.8}/>
      {!pinch&&<Guide x={dst} y={base} u={dst} v={base+unit*a.charge(1)} color={ochre} width={4} dash={false}/>}
      <Dot x={dst} y={base+unit*a.charge(1)} c={ochre} r={5.8}/>
    </g>}
    <Txt x={x(.5)} y={compact?193:225} w={dst-src+40} size={16} c={pinch?ochre:teal} text={name}/>
    <Guide x={left} y={bottom} u={right} v={bottom} color={muted} dash={false}/>
    <Guide x={left} y={bottom} u={left} v={top-7} color={muted} dash={false}/>
    <Txt x={left-12} y={top+5} w={18} text="I" c={muted} size={16}/>
    <Txt x={left-12} y={bottom+5} w={18} text="0" c={muted} size={15}/>
    <Txt x={right+11} y={bottom+5} w={18} text="V" c={muted} size={15}/>
    {a.over>0&&<g>
      <Guide x={D(a.over)} u={D(a.over)} y={Y(a.I(a.over))} v={bottom} color={ochre}/>
      <Dot x={D(a.over)} y={Y(a.I(a.over))} r={8} c={ochre} open id="pinch"
        name={(zh?'夹断始于 ':'Pinch-off at ')+clean(a.over,7)+' V'}/>
    </g>}
    <Trace points={poly(140,f=>[D(V*f),Y(a.I(V*f))])} c={blue} width={2.2} opacity={.44}/>
    <Trace points={poly(100,f=>[D(a.v*f),Y(a.I(a.v*f))])} c={blue} width={3.3}/>
    <Guide x={D(a.v)} y={Y(a.current)} u={D(a.v)} v={bottom} color={blue}/>
    <Pin x={D(a.v)} y={Y(a.current)} word={clean(a.current,8)+' mA'} id="ids" r={6.5}/>
    <Drag cx={D(a.v)} cy={Y(a.current)} fixed control="drain" value={u=>V*(u-left)/(right-left)} at="end"/>
    <Txt x={(left+right)/2} y={h-44} w={right-left} text={voltage} size={16}/>
    <Txt x={w/2} y={h-12} w={w-14} text={state+'    I = '+clean(a.current,6)+' mA'} id="region" c={blue} size={19} bold/>
  </g>
}

export function Junction(props:SceneProps){
  const {w}=space(props.compact)
  return <g>
    <Options x={w*.125} w={w*.75} y={24} control="device" selected={props.p.device!}
      items={props.zh?['PN 结','nMOS']:['PN junction','nMOS']}/>
    {props.p.device?<Mos {...props}/>:<Diode {...props}/>}
  </g>
}
