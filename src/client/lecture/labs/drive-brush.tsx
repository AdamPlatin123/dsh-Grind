import {rad,wrap} from '../../../model/lecture/labs/drive-angles.js'
import {brushAt,brushScale} from '../../../model/lecture/labs/drive-brush.js'
import {fmt,type Params} from '../../../model/lecture/labs/lab-kit.js'
import {Arrow,Drag,Guide,blue,faint,ink,muted,paper,poly,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Dot,Hatch,Pick,Trace,Txt,print,signed} from './p18-ink.js'
import {Tap} from './step-paper.js'
import {Shaft,VerticalGuess,arc,band,polar} from './drive-paper.js'

type Snapshot=ReturnType<typeof brushAt>
function Wire({x,y,amp,force,c,name,zh}:{x:number;y:number;amp:number;force:number;c:string;name:string;zh:boolean}){
  const dir=amp===0?'0 A':amp>0?(zh?'出纸面':'out'):(zh?'入纸面':'in')
  // 箭头只表示方向。标字避开向内的力，直连过中性位时箭头仍可见。
  const r=Math.hypot(x,y),dy=-Math.sign(force)*Math.min(28,r-9)
  const avoid=dy*y<0&&Math.abs(x)<27,side=x===0?Math.sign(y):Math.sign(x)
  const tx=avoid?x-18*side:x*.5,ty=avoid?y*.78:y*.5
  return <g {...spot('wire-'+name,name+' · '+dir+' · '+signed(force)+' N')}>
    {force!==0&&<Arrow x1={x} y1={y} x2={x} y2={y+dy} color={c} width={3.6}/>}
    <circle cx={x} cy={y} r={10} stroke={print} strokeWidth={1.5} fill={paper}/>
    <circle cx={x} cy={y} r={8.4} stroke={c} strokeWidth={2.6} fill={c} fillOpacity={.12}/>
    {amp>0&&<circle cx={x} cy={y} r={3.6} fill={ink}/>}
    {amp<0&&<path d={`M${x-3.7} ${y-3.7}l7.4 7.4m0 -7.4l-7.4 7.4`} stroke={ink} strokeWidth={2.1} strokeLinecap="round"/>}
    <circle cx={tx} cy={ty} r={7} fill={paper}/>
    <Txt x={tx} y={ty+5} w={14} text={name} size={14} c={c} bold/>
  </g>
}

function Armature({a,uid,p,zh}:{a:Snapshot;uid:string;p:Params;zh:boolean}){
  const [x,y]=polar(p.radius!*.94,a.angle),texture=uid+'-iron'
  return <>
    <Hatch id={texture} c={print} step={4}/>
    <circle r={98} stroke={print} strokeWidth={1.6} fill="none"/>
    <circle r={94} stroke={`url(#${texture})`} strokeOpacity={.48} strokeWidth={6} fill="none"/>
    <circle r={91} stroke={print} strokeWidth={1} fill="none"/>
    {[0,180].map((axis,i)=>{
      const c=i?warm:blue
      return <g key={axis} transform={`rotate(${axis})`} {...spot('pole-'+i,i?'N':'S')}>
        <path d={band(70,91,-32,32)} fill={paper} stroke={print} strokeWidth={1.5}/>
        <path d={band(70,91,-32,32)} fill={c} fillOpacity={.19}/>
        <path d={arc(73,-32,32)} stroke={c} strokeWidth={5} fill="none"/>
        <path d={band(86,91,-32,32)} fill={`url(#${texture})`} opacity={.5}/>
        <path d={arc(76,-30,30)} stroke={paper} strokeWidth={1.6} fill="none" opacity={.8}/>
        <g transform={`rotate(${axis})`}><Txt x={i?-82:82} y={6} w={17} text={i?'N':'S'} bold c={c} size={17}/></g>
      </g>
    })}
    <g {...spot('air-field',zh?'从 N 指向 S 的磁场':'Field from N to S','line')} opacity={p.field ? .65 : 0}>
      {[-34,0,34].map(h=><Arrow key={h} x1={h?-60:-69} y1={h} x2={h?60:69} y2={h} color={blue} width={1.6}/>)}
    </g>
    <Guide x={0} y={-90} u={0} v={89} color={faint}/>
    <circle r={p.radius!*.94} fill="none" stroke={muted} strokeDasharray="3 5" strokeWidth={1}/>
    <g transform={`rotate(${-a.angle})`}>
      <rect x={-p.radius!*.94} width={1.88*p.radius!} y={-6} height={12} fill={paper} stroke={print} strokeWidth={1.4} rx={4}/>
      <path d={`M${-p.radius!*.94} -2h${1.88*p.radius!}`} stroke={print} opacity={.22} strokeWidth={3}/>
    </g>
    <Shaft r={7} angle={a.angle}/>
    <g {...spot('lever',zh?'从轴心到 P 的水平力臂':'Horizontal moment arm of P','line')}>
      <Guide x={x} y={y} u={x} v={69} color={warm} width={1.2}/>
      <path d={`M0 64v10M${x} 64v10M0 69H${x}`} stroke={warm} strokeWidth={2.3} fill="none"/>
    </g>
    <Wire x={x} y={y} force={a.force} amp={a.current} c={warm} name="P" zh={zh}/>
    <Wire x={-x} y={-y} force={-a.force} amp={-a.current} c={teal} name="Q" zh={zh}/>
  </>
}

function Contacts({a,split,zh}:{a:Snapshot;split:boolean;zh:boolean}){
  // 左正右负。P 向纸外时，电流从 P 流入右刷；直连时两只完整滑环分属两条边。
  return <g {...spot('brush',split?(zh?'分裂环与固定电刷':'Split ring and fixed brushes'):(zh?'两个滑环':'Two slip rings'))}>
    <circle r={38} stroke={print} strokeWidth={1.5} fill={paper}/>
    {split?[0,180].map((offset,i)=>{
      const angle=a.angle+offset,c=i?teal:warm,[x,y]=polar(26,angle)
      return <g key={i}>
        <path d={band(15,37,angle-86,angle+86)} fill={c} fillOpacity={.24} stroke={print} strokeWidth={1.3}/>
        <path d={arc(34,angle-84,angle+84)} fill="none" stroke={c} strokeWidth={5}/>
        <Txt x={x} y={y+5} w={16} text={i?'Q':'P'} c={c} size={15} bold/>
      </g>
    }):[teal,warm].map((c,i)=><g key={i}>
      <circle r={31-i*14} stroke={c} strokeWidth={11} strokeOpacity={.62} fill="none"/>
      <Txt x={0} y={i?22:-26} w={16} text={i?'P':'Q'} c={ink} size={15} bold/>
    </g>)}
    <Shaft angle={a.angle} r={9}/>
    {[-1,1].map(sign=><g key={sign} transform={`scale(${sign} 1)`}>
      <path d="M55 0h3l3 -4 4 8 4 -8 4 4h3" fill="none" stroke={print} strokeWidth={2}/>
      <rect x={split?39:sign===1?17:29} y={-6} width={split?16:sign===1?38:26} height={12} fill={print} rx={1.5}/>
      <path d={`M${split?41:sign===1?19:31} -3H53`} stroke={paper} opacity={.55} strokeWidth={1.5}/>
      <path d={sign<0?'M76 0h12m-6 -6v12':'M76 0h12'} stroke={ink} strokeWidth={2.3}/>
    </g>)}
  </g>
}

export function Commutator({p,t,zh,compact,uid,counterpart}:SceneProps){
  const mark=useMark(),waiting=waitingForMark(mark),u=waiting?0:t,a=brushAt(p,u),split=!p.mode
  const left=compact?55:328,width=compact?315:281,zero=compact?301:231,h=compact?54:52
  const max=Math.max(brushScale(p).max,counterpart?brushScale(counterpart).max:0)
  const X=(v:number)=>left+width*v,Y=(v:number)=>zero-v*h/max
  const [px,py]=polar(p.radius!*.94,a.angle)
  const view=compact?'translate(104 105)':'translate(133 139) scale(1.27)'
  const tx=compact?302:369,rx=compact?301:544,ry=compact?151:53,head=compact?222:156
  const status=a.open?(zh?'绝缘缝 · 断流':'Gap · open'):`P  ${a.current>0?'⊙':a.current<0?'⊗':'○'}  ${fmt(Math.abs(a.current))} A`
  return <>
    <g transform={view}>
      <Armature a={a} p={p} zh={zh} uid={uid}/>
    </g>
    <Pick x={tx-46} y={22} w={92} text={zh?'电刷换向':'Split ring'} active={split} control="mode" value={0} size={16}/>
    <Pick x={tx+46} y={22} w={92} text={zh?'滑环直连':'Slip rings'} active={!split} control="mode" value={1} size={16}/>
    <g transform={`translate(${tx} 86)`}><Contacts a={a} split={split} zh={zh}/></g>
    <Txt x={rx} y={ry} w={173} text={status} c={warm} bold size={18} id="wire-i"/>
    <Txt x={rx} y={ry+24} w={172} text={`Fᵧ = ${signed(a.force,4)} N`} size={17} id="wire-f"/>
    <Txt x={rx} y={ry+48} w={172} text={`x = ${signed(a.x,4)} mm`} size={17} id="wire-x"/>
    {!compact&&<Txt x={133} y={297} w={255} text={zh?'⊙ 出纸面    ⊗ 入纸面':'⊙ out of page    ⊗ into page'} size={16} c={muted}/>}
    <Txt x={compact?11:273} y={head} align="start" w={217} text={waiting?'T   /   mN·m':`T = ${signed(a.torque,5)} mN·m`} size={18} c={teal} bold id="sum-torque"/>
    <Txt x={compact?385:629} y={head} w={130} align="end" text={`θ = ${fmt(a.angle,2)}°`} size={17} bold/>
    {[max,0,-max].map(v=><g key={v}>
      <Guide x={left} u={X(1)} y={Y(v)} v={Y(v)} color={v?faint:muted} dash={!!v}/>
      <Txt x={left-9} y={Y(v)+5} w={42} text={String(v)} align="end" c={muted} size={15}/>
    </g>)}
    {[0,.25,.5,.75,1].map(f=><g key={f}>
      <Guide x={X(f)} y={zero-h} u={X(f)} v={zero+h} color={faint} dash={false} width={1}/>
      <Txt x={X(f)} y={zero+h+25} w={53} size={16} text={f*360+'°'} c={waiting&&f===.5?blue:ink}/>
      <Tap x={X(f)} y={zero+h+20} w={53} h={31} control="time" at="keep" label={f*360+'°'} value={f}/>
    </g>)}
    {!waiting&&<>
      <Trace points={poly(144,v=>[X(v),Y(brushAt(p,v).torque)])} c={teal} width={2.7} id="torque-curve" name={zh?'转矩随机械角变化':'Torque vs mechanical angle'}/>
      <Guide x={X(u)} y={zero-h} u={X(u)} v={zero+h} color={blue}/>
      <Dot x={X(u)} y={Y(a.torque)} c={blue} r={6.5}/>
      <Drag cx={X(u)} cy={Y(a.torque)} control="time" r={24} label={zh?'转动线圈':'Turn the coil'} value={x=>{
        const f=(x-left)/width,q=Math.round(f*4)/4
        return Math.abs(f-q)*width<5?q:f
      }}/>
    </>}
    <g transform={view}>
      <Drag cx={px} cy={py} control="time" label={zh?'拖动 P 边转过线圈':'Rotate the coil by side P'} r={20} value={(x,y)=>{
        const degrees=wrap(Math.atan2(-y,x)/rad),quarter=Math.round(degrees/90)
        return Math.abs(degrees-quarter*90)<4?quarter/4:degrees/360
      }}/>
    </g>
    <VerticalGuess x={X(.5)} y={zero-h} h={2*h} zero={zero} unit={-h/max} value={brushAt(p,.5).torque}/>
  </>
}
