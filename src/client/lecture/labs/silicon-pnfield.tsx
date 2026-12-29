import {abrupt,halfSpan} from '../../../model/lecture/labs/silicon-pnfield.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Arrow,Drag,Guide,Pin,PlaceOnAxis,Tag,blue,faint,muted,paper,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {navy,Wire} from './devices-paper.js'
import {DotCharge,Grain,Wafer} from './silicon-paper.js'

type Depletion=ReturnType<typeof abrupt>
const span=374,center=197
const number=(v:number,d=3)=>fmt(v,d).replace('-','−')
const biasText=(v:number)=>(v>0?'+':'')+number(v)+' V'

function Bias({a,trying,zh}:{a:Depletion;trying:boolean;zh:boolean}){
  const l=center-56,x=l+112*(a.bias+.8)/1.2
  return <g>
    {[true,false].map(p=>{
      const key=p?'na':'nd',v=p?a.na:a.nd,tone=p?warm:blue,cx=center+(p?-136:136)
      return <g key={key}>
        <Label x={cx} y={19} text={(p?'p · NA ':'n · ND ')+fmt(v)} width={113} size={17} tone={tone} strong id={key}/>
        <Tag x={cx} y={40} size={15} color={muted}>×10¹⁶ cm⁻³</Tag>
        {trying&&<>
          <Guide x={cx-22} y={24} u={cx+22} v={24} dash={false} color={tone} width={1.8}/>
          <Tap x={cx} y={24} w={108} h={45} control={key} value={v===4?1:4} at="keep"
            label={(p?'NA = ':'ND = ')+(v===4?1:4)+' ×10¹⁶ cm⁻³'}/>
        </>}
      </g>
    })}
    <Label x={center} y={19} size={17} text={'Va = '+biasText(a.bias)} width={146} strong tone={navy} id="bias"/>
    <Wire d={`M${l} 36h112 M${l+112*2/3} 32v8`} tone={muted} width={1.6}/>
    <Pin x={x} y={36} r={6} color={blue} id="applied" word={'Vp − Vn = '+biasText(a.bias)}/>
    {trying&&<Drag cx={x} cy={36} r={18} fixed at="end" control="bias" label={zh?'外加偏压':'Applied bias'} value={px=>1.2*(px-l)/112-.8}/>}
  </g>
}

// 离子位置只取决于固定的掺杂，偏压改变时由两条边界依次露出。两面用同一份面密度。
function FixedIons({a,left,scale}:{a:Depletion;left:boolean;scale:number}){
  const sign=left?-1:1,d=left?a.na:a.nd,tone=left?warm:blue
  const perPixel=Math.max(a.na,a.nd)/scale,pad=5.5*perPixel
  // 窄侧放不下正负号时，用引线标出这对等量电荷，保留两侧实际宽度。
  const first=Math.min(.097,.097*Math.sqrt(Math.min(a.na,a.nd)))
  if(a.fixed<first+pad||first<pad){
    const width=scale*a.fixed/d,x=center+sign*width/2
    const label=width<100?center+sign*(width+36):x+sign*31
    return <g>
      <Wire d={`M${x} 69l${sign*11} -7H${label-sign*16}`} width={1.6} tone={tone}/>
      <circle cx={x} cy={69} r={1.9} fill={tone}/>
      <Tag x={label} y={68} size={16} color={tone} strong>{left?'−Q':'+Q'}</Tag>
    </g>
  }
  return <g>
    {seq(5).map(i=>{
      const index=first+Math.max(.19,10*perPixel)*i,x=center+scale*sign*index/d
      return index+pad>a.fixed?null:<g key={i}>
        {[67,99].map(y=><Wire key={y} d={`M${x-3.4} ${y}h6.8`+(left?'':`M${x} ${y-3.4}v6.8`)} tone={tone} width={2.15}/>)}
      </g>
    })}
  </g>
}
function Junction({a,uid,zh,trying,peakBound,half}:{a:Depletion;uid:string;zh:boolean;trying:boolean;peakBound:number;half:number}){
  const scale=span/(2*half),X=(x:number)=>center+x*scale
  const m=useMark(),hide=waitingForMark(m),x1=X(-a.xp),x2=X(a.xn),l=X(-half),r=X(half)
  const base=172,tip=base-55*a.peak/peakBound,edge=uid+'-silicon'
  const text=zh?'耗尽区':'Depletion region'
  return <g>
    <Wafer x={l} y={51} w={span} h={64} uid={uid} depth={6}>
      <rect x={l} y={52} width={span/2} height={62} fill={warm} opacity={.13}/>
      <rect x={center} y={52} width={span/2} height={62} fill={blue} opacity={.13}/>
      <Grain id={edge} pitch={7}/>
      <rect x={l+1} y={52} width={span-2} height={62} fill={`url(#${edge})`}/>
      {!hide&&<g {...spot('depletion',`${text}  ${number(a.width,4)} μm`)}>
        <rect x={x1} y={52} width={x2-x1} height={62} fill={paper}/>
        <FixedIons a={a} left scale={scale}/><FixedIons a={a} left={false} scale={scale}/>
        <Wire d={`M${x1} 52V115M${x2} 52V115`} tone={teal}/>
      </g>}
      <Guide x={center} y={51} u={center} v={115} width={1.6} color={navy}/>
    </Wafer>
    {hide?<g>
      <Guide x={center} y={144} u={r} v={144} color={navy} dash={false}/>
      {[0,half/2,half].map(x=><g key={x}>
        <Guide x={X(x)} u={X(x)} y={138} v={149} color={navy} dash={false}/>
        <Tag x={X(x)} y={169} size={16}>{x}</Tag>
      </g>)}
      <Label x={94} y={151} text="xn = ? μm" width={150} size={19} tone={blue} id="output"/>
      <Label x={center} y={212} text={zh?'从结面向右标出耗尽区边界':'Mark the n edge to the right of the junction'} width={366} size={18} tone={blue}/>
    </g>:<>
      {[x1,x2].map(x=><g key={x}>
        <Guide x={x} u={x} y={114} v={138} color={teal}/>
        <Guide x={x} u={x} y={163} v={base} color={teal}/>
      </g>)}
      <Tag x={x1-12} y={137} color={navy} size={16} strong>E</Tag>
      <Arrow x1={x2-4} x2={x1+4} y1={132} y2={132} color={navy} width={2.6}/>
      <Label x={100} y={157} text={'xp '+number(a.xp,4)+' μm'} width={169} size={17} id="xp" tone={warm} strong/>
      <Label x={294} y={157} text={'xn '+number(a.xn,4)+' μm'} width={169} size={17} id="output" tone={blue} strong/>
      <Guide x={l} u={r} y={base} v={base} color={faint} dash={false}/>
      <Guide x={center} u={center} y={base-5} v={tip} color={muted}/>
      <path d={`M${x1} ${base}L${center} ${tip} ${x2} ${base}Z`} fill={teal} fillOpacity={.16}/>
      <path d={`M${l} ${base}H${x1}L${center} ${tip} ${x2} ${base}H${r}`} stroke={teal} fill="none" strokeWidth={2.7}
        {...spot('curve',zh?'电场的空间分布':'Electric field profile')}/>
      <Tag x={l+2} y={base+19} size={15} color={muted} anchor="start">0</Tag>
      <Pin x={center} y={tip} r={5.1} word={'E(0) = '+number(a.peak,2)+' kV/cm'} id="peak" color={teal}/>
      <Pin x={x2} y={83} r={trying?7.2:4.9} word={`xn = ${number(a.xn,4)} μm`} id="operating" color={teal}/>
      {trying&&<Drag cx={x2} cy={83} r={23} control="bias" at="end" fixed label={zh?'拖动 n 侧边界':'Drag the n edge'}
        value={px=>a.biasAtN((px-center)/scale)}/>}
      <Label x={93} y={231} width={177} size={16} text={'E(0) '+number(a.peak,2)+' kV/cm'} tone={teal} id="field"/>
      <Label x={300} y={231} width={175} size={17} text={(zh?'势垒 ':'Barrier ')+number(a.barrier)+' V'} tone={navy} id="barrier"/>
      <Label x={132} y={258} width={251} size={18} strong text={'W = xp + xn = '+number(a.width,4)+' μm'} id="width"/>
      <Label x={328} y={258} width={129} size={16} tone={muted} text={`x (±${half} μm)`} id="scale"/>
    </>}
    {m?.value!==undefined&&<g {...spot('guess',m.describe(m.value))}>
      <Guide x={X(m.value)} y={46} u={X(m.value)} v={135} color={warm} width={2.2}/>
      <circle data-mark="" cx={X(m.value)} cy={83} r={10} fill="none" stroke={warm} strokeWidth={2.5} strokeDasharray="4 4"/>
    </g>}
    {m?.phase==='done'&&<circle cx={x2} cy={83} r={5} fill={teal} data-answer=""/>}
    <PlaceOnAxis x={center-5} y={48} width={span/2+10} height={124} zero={center} unit={scale}/>
  </g>
}
function Directions({a,zh,tight}:{a:Depletion;zh:boolean;tight:boolean}){
  const w=tight?400:235,mid=tight?88:53
  const balance=zh?'扩散与漂移平衡':'Balanced'
  const reason=a.flow>0?(zh?'扩散占优':'Diffusion dominates'):a.flow<0?(zh?'漂移占优':'Drift dominates'):balance
  const result=a.flow===0?'0':a.flow>0?'p → n':'n → p'
  return <g>
    {[true,false].map(e=>{
      const y=e?52:86,c=e?blue:warm
      return <g key={String(e)}>
        <DotCharge x={tight?24:16} y={y} r={8} tone={c} positive={!e} open={!e}/>
        <Tag x={tight?57:41} y={y+5} color={c} size={16}>{e?'e⁻':'h⁺'}</Tag>
        {[true,false].map(diff=>{
          const x=mid+(w-mid)*(diff?.236:.736),dir=e===diff?-1:1
          const d=tight?46:29,lit=!a.flow||diff===(a.flow>0)
          return <g key={String(diff)} opacity={lit?1:.55}>
            {e&&<Label x={x} y={24} width={(w-mid)*.48} size={17} strong={lit} text={diff?(zh?'扩散':'Diffusion'):(zh?'漂移':'Drift')} tone={lit?navy:muted}/>}
            <g {...spot((e?'e':'h')+(diff?'Diff':'Drift'),(e?'e⁻ ':'h⁺ ')+(dir>0?'p → n':'n → p'))}>
              <Arrow x1={x-dir*d} x2={x+dir*d} y1={y} y2={y} color={c} width={lit?3.1:2}/>
            </g>
          </g>
        })}
      </g>
    })}
    <Label x={tight?101:w/2} y={tight?119:144} width={tight?188:w-8} size={17} text={reason} tone={navy} strong/>
    <Label x={tight?293:w/2} y={tight?119:180} width={tight?196:w-4} size={18} text={(zh?'净电流 ':'Net current ')+result} tone={teal} strong id="flow"/>
  </g>
}

export function PnField({p,t,compact,zh,trying,uid,counterpart}:SceneProps){
  const hide=waitingForMark(useMark()),a=abrupt(p,hide?6:t)
  const peakBound=Math.max(-abrupt(p,0).peak,counterpart?-abrupt(counterpart,0).peak:0)
  const half=Math.max(halfSpan(p),counterpart?halfSpan(counterpart):0)
  return <g>
    <g transform={compact?'translate(0 0)':'translate(1 25)'}>
      <Bias a={a} zh={zh} trying={!!trying}/>
      <Junction a={a} zh={zh} uid={uid} trying={!!trying} peakBound={peakBound} half={half}/>
    </g>
    {hide?<g transform={compact?'translate(200 286)':'translate(518 109)'}>
      <Tag x={0} y={0} size={18} strong color={navy}>Si · 300 K</Tag>
      <Tag x={0} y={31} size={17}>ni = 10¹⁰ cm⁻³</Tag>
      <Tag x={0} y={60} size={17}>εSi = 11.7 ε₀</Tag>
    </g>:<g transform={compact?'translate(0 269)':'translate(401 67)'}><Directions a={a} tight={!!compact} zh={zh}/></g>}
  </g>
}
