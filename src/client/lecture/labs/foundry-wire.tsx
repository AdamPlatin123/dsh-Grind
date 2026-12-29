import { wireAt,wireHorizon } from '../../../model/lecture/labs/foundry-time.js'
import { fmt } from '../../../model/lecture/labs/lab-kit.js'
import { Drag, Guide, Tag, PlaceOnAxis, blue, ink, muted, paper, poly, spot, teal, warm, faint, useMark, waitingForMark, type SceneProps } from './paper.js'
import { Label } from './step-paper.js'
import { Engrave, Slab, sheet, edge, cu, print } from './foundry-paper.js'

function Line(v:SceneProps){
  const {p,t,uid,compact:c,counterpart,trying,rulers}=v
  const {w,word}=sheet(v),mark=useMark(),wait=waitingForMark(mark)
  const a=wireAt(p,t),u=wait?0:a.value/p.vdd!
  const L=c?60:81,R=w-(c?49:74),y=c?56:46
  const span=Math.max(p.length!,counterpart?.length??0,(trying||counterpart)?rulers?.find(r=>r.key==='length')?.max??0:0)
  const k=(R-L)/span,b=L+k*p.length!,wide=8+18*Math.min(1,p.width!/1.5)
  const supply=fmt(p.vdd!)+' V'
  const out=wait?'?':fmt(a.value,3)+' V'
  const info=fmt(a.length)+' µm · '+fmt(p.width!)+' µm'
  return <g>
    <g {...spot('launch',word('驱动端 ','Source ')+supply)}>
      <path d={`M${L-44} ${y+8}h9V${y-9}h18`} stroke={teal} strokeWidth={2.8} fill="none"/>
      <path d={`M${L-25} ${y-12}l20 12 -20 12Z`} fill={paper} stroke={print} strokeWidth={2}/>
      <Guide x={L-5} u={L} y={y} v={y} color={print} width={2.5} dash={false}/>
      <Label x={L-25} y={y-21} text={supply} width={L} size={17} strong tone={teal}/>
    </g>
    <g {...spot('wire',word('线长与线宽 ','Length and width ')+info)}>
      <Guide x={L} u={R} y={y} v={y} color={faint} width={2} />
      <path d={`M${L} ${y+wide/2}l6 5H${b+6}l-6-5Z`} fill={edge}/>
      <Slab x={L} y={y-wide/2} h={wide} w={b-L} tone={cu} uid={uid} dot bold/>
      <path d={`M${b} ${y-wide/2}l6 5v${wide}l-6 -5Z`} fill="#f9be72" stroke={edge} strokeWidth={1.3}/>
      <Label x={w/2} y={y-21} width={w*.55} size={18} strong text={info} tone={print}/>
      {trying&&<g>
        <circle cx={b} cy={y} r={10} stroke={ink} strokeWidth={1.8} fill={paper}/>
        <path d={`M${b-6} ${y}l4 -4m-4 4 4 4m4-8 4 4-4 4`} stroke={ink} strokeWidth={1.5} fill="none"/>
      </g>}
    </g>
    <g {...spot('recv',word('收端 ','Received ')+out)}>
      <rect x={b+7} y={y-13} width={17} height={26} rx={3} fill={paper} stroke={print} strokeWidth={1.8}/>
      <rect x={b+10} y={y+10-20*u} width={11} height={20*u} fill={blue}/>
      <path d={`M${b+6} ${y}h20`} stroke={print} strokeDasharray="2 3"/>
      <Label x={w-(c?43:62)} y={y-21} width={c?82:116} text={out} size={17} strong tone={blue}/>
    </g>
    <Drag control="length" cx={b} cy={y} fixed value={x=>(x-L)/k} label={word('拖右端改变线长','Move the far end')}/>
    <Label x={w/2} y={y+38} width={w-25} text={word('线阻 ','Wire ')+fmt(a.rw)+' Ω    ·    '+word('线电容 ','Wire C ')+fmt(a.cw)+' fF'} tone={ink} size={17} id="wire-rc"/>
  </g>
}

export function WireLag(v:SceneProps){
  const {p,t,compact:c,uid,zh,counterpart}=v
  const {w,h,word}=sheet(v),mark=useMark(),wait=waitingForMark(mark)
  const a=wireAt(p,t),b=wireAt(p,t,.5),L=c?61:72,R=w-(c?30:42),Y=c?147:125,F=h-70
  const span=Math.max(wireHorizon(p),counterpart?wireHorizon(counterpart):0)
  const dx=(R-L)/span,x=(s:number)=>L+s*dx,y=(value:number)=>F-(F-Y)*value/p.vdd!
  const mid=(F+Y)/2,guess=mark?.value
  const cross=t>=a.half*(1-1e-10)
  const curve=(end:number,factor:number)=>poly(128,z=>[x(end*z),y(wireAt(p,end*z,factor).value)])
  const shortText=word('半长线 ','Half ')+fmt(b.length)+' µm'
  const result=word('本线 ','Full ')+fmt(a.half,2)+' ps'
  const detail=wait?word('虚线对应一半线长','Dashed curve · half the length'):
    cross?(zh?'升到一半，用时是半长线的 '+fmt(a.tau/b.tau,3)+' 倍':'Half-rise time · '+fmt(a.tau/b.tau,3)+'×'):
      word('收端电压还没到一半','The far end is still below half')
  return <g data-foundry="wirelag">
    <Engrave uid={uid}/>
    <Line {...v}/>
    <g {...spot('delayplot',word('横轴时间 ps，纵轴收端电压 V','Time in ps vs far-end voltage in V'))}>
      {[0,.5,1].map(f=><g key={f}>
        <Guide x={L} u={R} y={y(p.vdd!*f)} v={y(p.vdd!*f)} color={f===0?muted:f===1?faint:muted} dash={!!f}/>
        <Label x={L*.45} y={y(p.vdd!*f)+6} width={L-7} size={16} tone={muted} text={fmt(f*p.vdd!,4)+' V'}/>
      </g>)}
      <Guide x={L} u={L} y={Y-7} v={F} dash={false}/>
      {[0,.25,.5,.75,1].map(f=><g key={f}>
        <path d={`M${x(f*span)} ${F}v5`} stroke={muted} strokeWidth={1.5}/>
        <Label x={x(f*span)} y={F+22} width={f===1?60:(R-L)/4-5} size={16} tone={muted} text={fmt(f*span,4)}/>
      </g>)}
      <Tag x={R+3} y={F-7} anchor="end" color={muted} size={15}>ps</Tag>
    </g>
    <g {...spot('short',shortText)}>
      <polyline points={curve(span,.5)} stroke={teal} fill="none" strokeWidth={2.6} strokeDasharray="6 5"/>
      <path d={`M${x(b.half)} ${mid-6}l6 6-6 6-6-6Z`} fill={teal} stroke={paper} strokeWidth={1.5}/>
      <Label x={w*.71} y={Y-9} width={w*.52} text={'◇ '+shortText} tone={teal} size={16} strong/>
    </g>
    {!wait&&<g>
      <polyline points={curve(v.trying?span:Math.min(t,span),1)} stroke={blue} fill="none" strokeWidth={3.5}/>
      <Guide x={x(t)} u={x(t)} y={Y-1} v={F} color={print} dash={false} width={1.3}/>
      {cross&&<g {...spot('half',result)}>
        <circle cx={x(a.half)} cy={mid} r={5} fill={blue} stroke={paper} strokeWidth={1.6}/>
        <Label x={L+.64*(R-L)} y={mid+28} width={.66*(R-L)} text={'● '+result} tone={blue} size={18} strong/>
      </g>}
      <circle cx={x(t)} cy={y(a.value)} r={6.5} stroke={paper} strokeWidth={2.4} fill={blue}/>
      <Drag control="time" cx={x(t)} cy={y(a.value)} r={33} value={n=>(n-L)/dx} label={word('沿曲线拖动时刻','Scrub along the response')}/>
    </g>}
    {guess!==undefined&&<g {...spot('predicted',(zh?'你标的时刻 ':'Your mark ')+fmt(guess,4)+' ps')}>
      <Guide x={x(guess)} u={x(guess)} y={Y-2} v={F-4} color={warm} width={2.5}/>
      <path d={`M${x(guess)} ${F}l-7 -12h14Z`} fill={warm}/>
    </g>}
    <PlaceOnAxis x={L-18} y={Y-10} width={R-L+36} height={F-Y+39} zero={L} unit={dx}/>
    <Label x={w/2} y={h-10} width={w-18} text={detail} tone={wait?muted:print} size={18} strong={!wait} id="factor"/>
  </g>
}
