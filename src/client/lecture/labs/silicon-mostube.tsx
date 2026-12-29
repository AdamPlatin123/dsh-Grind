import {modeName,probeMos} from '../../../model/lecture/labs/silicon-mostube.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {niceTop} from '../../../model/lecture/physics/controls.js'
import {Arrow,Drag,Guide,Pin,PlaceOnAxis,Tag,blue,muted,paper,poly,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {Axes,axes,layout,navy,sky,Wire,type Layout} from './devices-paper.js'
import {Grain,Wafer} from './silicon-paper.js'

type Device=ReturnType<typeof probeMos>
const surface=65,depth=80
const Q=(q:number)=>surface+depth*q
function Contact({x,y,s,d}:{x:number;y:number;s:number;d:boolean}){
  const sign=d?-1:1
  return <g {...spot(d?'drainContact':'sourceContact',d?'D · n⁺':'S · n⁺')}>
    <path d={`M${x} 28V${y}`} stroke={navy} strokeWidth={2.2}/>
    <rect x={x-13} y={y-6} width={26} height={6} fill={navy}/>
    <path d={`M${x-sign*s} ${y}h${2*sign*s}v29q0 13 ${-13*sign} 13h${(13-2*s)*sign}Z`}
      fill={sky} stroke={navy} strokeWidth={1.65}/>
    <Tag x={x} y={y+26} size={17} strong color={navy}>n⁺</Tag>
  </g>
}
function CrossSection({a,w,uid,trying,zh}:{a:Device;w:number;uid:string;trying:boolean;zh:boolean}){
  const m=useMark(),hide=waitingForMark(m),l=w*.204,r=w-l,s=(l-13)/2
  const X=(f:number)=>l+(r-l)*f,x=X(a.probe/100),gate=X(a.gate/4),fillId=uid+'-bulk'
  const local=`|Qi| = ${fmt(a.local,4)} μC/cm²`
  const pinched=a.state==='saturation'||a.state==='knee'
  const track=(f:number)=>Q(.5*a.charge(f))
  const left=a.probe>=50
  return <g>
    <Tag x={l-s} y={19} color={navy} size={17} strong>S · 0 V</Tag>
    <Label x={w/2} y={19} text={`G · VGS ${fmt(a.gate)} V`} width={w*.45} tone={blue} strong size={18} id="gate"/>
    <Label x={r+s} y={19} text={`D · ${fmt(a.drain)} V`} width={w*.246} tone={navy} strong size={17} id="drain"/>
    <Wafer uid={uid} x={7} y={surface} w={w-20} h={80} depth={6}>
      <Grain id={fillId} pitch={8} tilt={-37}/>
      <rect x={8} y={surface+1} width={w-22} height={78} fill={`url(#${fillId})`}/>
      <Contact x={l-s} y={surface} s={s} d={false}/>
      <Contact x={r+s} y={surface} s={s} d/>
      <Tag x={l-s} y={136} color={navy} size={16}>p · B</Tag>
      {!hide&&a.over>0&&<g {...spot('inversion',zh?'反型层的电荷分布':'Inversion charge profile')}>
        <polygon points={`${l},${surface} ${poly(144,f=>[X(f),Q(a.charge(f))])} ${r},${surface}`}
          fill={teal} fillOpacity={.34} stroke={teal} strokeWidth={2}/>
        <Guide x={r} u={r} y={surface} v={Q(a.right)} color={teal} width={3.6} dash={false}/>
      </g>}
      {!hide&&a.current>0&&<g {...spot('current',zh?'电子从源到漏，常规电流从漏到源':'Electrons S → D, conventional current D → S')}>
        {[.1,.47].map(f=><Arrow key={f} x1={X(f)} x2={X(f+.27)} y1={track(f)} y2={track(f+.27)} color={blue}
          width={Math.min(2.4,.9+a.charge(f+.27)*9)}/>)}
        <Tag x={r+s} y={136} size={16} color={blue}>e⁻ →</Tag>
      </g>}
    </Wafer>
    <g {...spot('oxide','SiO₂ · Cox = 0.2 μF/cm²')}>
      <rect x={l} y={46} width={r-l} height={19} fill={paper} stroke={navy} strokeWidth={1.4}/>
      <rect x={l} y={46} width={r-l} height={19} fill={warm} fillOpacity={.14}/>
      <Tag x={w/2} y={61} size={15} color={navy}>SiO₂</Tag>
    </g>
    <rect x={l} y={30} width={r-l} height={16} fill={sky} stroke={navy} strokeWidth={1.7}/>
    <Wire d={`M${l} 38H${r}M${X(a.threshold/4)} 29v18`} tone={muted} width={1.7}/>
    <Pin id="gatePin" x={gate} y={38} r={6.7} word={`VGS = ${fmt(a.gate)} V`}/>
    {trying&&<Drag cx={gate} cy={38} r={20} control="gate" at="end" fixed value={px=>4*(px-l)/(r-l)}/>}
    {!hide&&pinched&&<circle r={5} cx={r} cy={surface} stroke={warm} fill={paper} strokeWidth={2} {...spot('pinch',zh?'反型层末端':'End of inversion layer')}/>}
    <Guide x={x} y={surface} u={x} v={145} color={navy} width={1.9}/>
    {hide&&[0,.4,.8].map(v=>{
      return <g key={v}>
        <Guide x={l+12} u={r-12} y={Q(v)} v={Q(v)} color={muted}/>
        <Tag x={left?l+18:r-18} y={Q(v)+7} size={16} anchor={left?'start':'end'} color={navy}>{v}</Tag>
      </g>
    })}
    {!hide&&<Pin x={x} y={Q(a.local)} color={warm} r={6.2} id="operating" word={`x/L ${a.probe}% · ${local}`}/>}
    <path d={`M${x} 140l-8 12h16Z`} stroke={paper} strokeWidth={1.4} fill={navy}/>
    {trying&&<Drag cx={x} cy={146} r={21} control="probe" at="keep" fixed value={px=>100*(px-l)/(r-l)}/>}
    <Label x={w*.183} y={176} text={`x/L = ${a.probe}%`} size={17} width={w*.35} tone={navy} strong id="probe"/>
    <Label x={w*.674} y={176} text={hide?'|Qi| = ? μC/cm²':local} size={18} width={w*.596} tone={warm} strong id="output"/>
    {m?.value!==undefined&&<g {...spot('guess',m.describe(m.value))}>
      <Guide x={l+(hide&&left?46:0)} y={Q(m.value)} u={r-(hide&&!left?46:0)} v={Q(m.value)} color={blue} width={2.3}/>
      <circle data-mark="" cx={x} cy={Q(m.value)} r={10.5} fill="none" stroke={blue} strokeWidth={2.4} strokeDasharray="4 4"/>
    </g>}
    {m?.phase==='done'&&<circle cx={x} cy={Q(a.local)} r={5.5} data-answer="" fill={warm}/>}
    <PlaceOnAxis x={l-8} y={surface} width={r-l+16} height={depth*.8+10} zero={surface} unit={depth} vertical/>
  </g>
}
function Curve({a,box,upper,scale,trying,zh}:{a:Device;box:Layout;upper:number;scale:number;trying:boolean;zh:boolean}){
  const tight=box.w===400,axis=axes({...box,top:tight?249:66},0,4,0,upper)
  const {X,l,b,u,r}=axis,Y=(i:number)=>axis.Y(i*scale)
  const x=X(a.drain),y=Y(a.current),ratio=a.ratio===10?5:10
  const mark=useMark(),hide=waitingForMark(mark)
  return <g>
    <Axes axis={axis} xTicks={[0,1,3,4]} yTicks={[0,upper/2,upper]} xTitle="VDS (V)" yTitle={scale===1?'ID (mA)':'ID (μA)'}
      subtitle={`VT ${a.threshold} V · W/L ${a.ratio}`} tone={navy}/>
    {trying&&<>
      <Wire d={`M${(l+r)/2+43} ${u-11}h50`} tone={blue} width={2}/>
      <Tap x={(l+r)/2+69} y={u-22} w={94} h={34} control="ratio" value={ratio} label={`W/L = ${ratio}`} at="keep"/>
    </>}
    {hide&&<Guide x={x} y={u} u={x} v={b} color={blue} width={1.9}/>}
    {!hide&&<>
      <Characteristic a={a} X={X} Y={Y} b={b} zh={zh}/>
      <Guide x={x} u={x} y={b} v={y} color={blue}/>
      <Guide x={l} u={x} y={y} v={y} color={blue}/>
      <Pin x={x} y={y} r={7} id="iv" word={`VDS ${fmt(a.drain)} V · ID ${fmt(a.current,5)} mA`}/>
      {trying&&<Drag cx={x} cy={y} r={20} fixed control="drain" at="end" label={zh?'漏压 VDS':'Drain voltage VDS'} value={axis.value}/>}
    </>}
  </g>
}
function Characteristic({a,X,Y,b,zh}:{a:Device;X:(v:number)=>number;Y:(v:number)=>number;b:number;zh:boolean}){
  const x=X(a.over),y=Y(a.I(a.over))
  return <g {...spot('curve',zh?'当前栅压下的输出特性':'Output curve at the current gate voltage')}>
    {a.over>0&&<>
      <polyline points={poly(90,f=>[X(f*a.over),Y(a.I(f*a.over))])} fill="none" stroke={teal} strokeWidth={3.4}/>
      <Guide x={x} u={x} y={b} v={y} color={warm}/>
    </>}
    <Wire d={`M${x} ${y}H${X(4)}`} tone={a.over?warm:muted} width={3.2}/>
    {a.over>0&&<circle cx={x} cy={y} r={4.6} stroke={warm} strokeWidth={2.3} fill={paper}/>}
  </g>
}
export function MosTube(props:SceneProps){
  const {p,t,uid,zh,trying,counterpart}=props,box=layout(props),{w,h,cw}=box
  const hide=waitingForMark(useMark()),a=probeMos(p,hide?6:t)
  const top=(q:typeof p)=>probeMos(q,6).I(4)
  // 同一组和对照组在整个播放过程中用同一把纵尺，小电流切换到 μA。
  const max=Math.max(top(p),counterpart?top(counterpart):0),scale=max>0&&max<.2?1000:1
  const upper=max?niceTop(Math.max(.5,1.08*max*scale)):2.5
  const potential=a.potential===null?(zh?'无反型层':'No inversion'):`V(x) = ${fmt(a.potential)} V`
  const drop=a.extra===null?`VGS − VT = ${fmt(a.gate-a.threshold)} V`:(zh?'夹断区压降 ':'Pinch drop ')+fmt(a.extra)+' V'
  return <g>
    <g transform={w===400?'translate(0 0)':'translate(0 45)'}>
      <CrossSection a={a} w={cw} uid={uid} zh={zh} trying={!!trying}/>
      {!hide&&<>
        <Label x={cw*.223} y={203} text={potential} size={16} width={cw*.425} tone={navy} id="potential"/>
        <Label x={cw*.72} y={203} text={drop} size={16} width={cw*.54} tone={navy} id="drop"/>
      </>}
    </g>
    <Curve a={a} box={box} upper={upper} scale={scale} trying={!!trying} zh={zh}/>
    {hide?<Label x={w/2} y={h-11} width={w-18} size={17} strong tone={blue} text={zh?'沿探针向下标出 |Qi|，单位 μC/cm²':'Mark |Qi| down the probe in μC/cm²'}/>:<>
      <Label x={w*.233} y={h-11} width={w*.44} text={modeName(a.state,zh)} size={18} strong tone={a.state==='off'?muted:a.state==='linear'?teal:warm} id="region"/>
      <Label x={w*.734} y={h-11} width={w*.49} text={`ID = ${fmt(a.current*scale,5)} ${scale===1?'m':'μ'}A`} size={18} strong tone={blue} id="id"/>
    </>}
  </g>
}
