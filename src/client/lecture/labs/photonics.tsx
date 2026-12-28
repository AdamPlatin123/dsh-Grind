import type {ComponentType} from 'react'
import {gap,gapValid,gapWarning,insertSlab} from '../../../model/lecture/labs/photonics.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Tag,Guide,Pin,Drag,Arrow,spot,seq,poly,blue,warm,teal,ink,muted,faint,paper,useMark,waitingForMark,PlaceOnAxis,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Tap,Label,Options} from './step-paper.js'
import {opticsViews} from './photonics-optics.js'
import {plateViews} from './photonics-plate.js'

function Maxwell({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=gap(p,t),y=h*.44,r=Math.min(w*.182,h*.209),cx=w*.238,tx=w*.746
  const scale=r/Math.max(a.R,a.r,(counterpart?.radius??0)/100,(counterpart?.distance??0)/100),R=scale*a.R,b=scale*a.r,valid=gapValid(p),U=p.current!?a.I/p.current!:0
  const covered=Math.min(R,b),fraction=(covered/R)**2
  const shade=Math.sign(a.Q),endX=w*.5+Math.sin(a.theta)*r*1.35,endY=y-Math.cos(a.theta)*r*1.35
  const mark=digits(a.power*100,4)+'%',B=valid?digits(1e6*a.B,5)+' µT':'—'
  return <g>
    <Options x={4} w={w-8} y={24} control="kind" selected={p.kind!} items={zh?['平行圆板','短偶极子']:['Disk capacitor','Short dipole']}/>
    {p.kind?<g>
      <path d={`M${w*.5} ${endY}H${endX}V${y}`} stroke={faint} strokeWidth={1.6} fill="none"/>
      <Guide x={w*.5} y={y-r*1.35} u={w*.5} v={y+r*1.35}/>
      <circle cx={w/2} cy={y} r={r*1.35} stroke={faint} strokeWidth={1.7} strokeDasharray="5 5" fill="none"/>
      <polyline points={poly(220,f=>{const q=f*2*Math.PI,d=Math.sin(q)**2*1.35*r
        return [w/2+Math.sin(q)*d,y-Math.cos(q)*d]})} stroke={blue} strokeWidth={3} fill={blue} fillOpacity=".07"/>
      {[-1,1].map(j=><Guide key={j} x={w*.5} y={y+j*5} u={w*.5} v={y+j*.63*r} color={ink} dash={false} width={5}/>)}
      <Guide x={w*.5} y={y+r*1.35+4} u={endX} v={y+r*1.35+4} color={blue} width={3} dash={false}/>
      <Guide x={w*.5} y={y} u={endX} v={endY} color={warm}/>
      <Pin x={w/2+(endX-w/2)*a.power} y={y+(endY-y)*a.power} color={blue} r={6} id="field" word={mark}/>
      <Pin x={endX} y={endY} color={warm} outline r={9} id="probe" word={'θ = '+digits((p.theta!+45*t)%360)+'°'}/>
      <Drag cx={endX} cy={endY} value={(u,v)=>(360+Math.atan2(u-w/2,y-v)*180/Math.PI)%360} at="start" control="theta"/>
      <Label x={w*.5} y={h*.848} width={w-22} text={(zh?'相对强度 ':'Intensity ')+ 'sin²θ = '+mark} tone={teal}/>
      <Label x={w*.5} y={h-11} width={w-12} size={17} text={zh?'角度从轴向量起，圆周代表最大值。':'Angle from axis. Circle marks maximum.'} tone={muted}/>
    </g>:<g>
      {[-1,1].map(j=><g key={j} {...spot('plate'+j,digits(-j*a.Q*1e6,5)+' µC')}>
        <Guide x={cx} y={y+j*46} u={cx} v={y+j*96} dash={false} width={2.5} color={ink}/>
        <Guide x={cx-r} y={y+j*46} u={cx+r} v={y+j*46} dash={false} width={6} color={ink}/>
        <Arrow x1={cx} y1={y+j*71-22*U} x2={cx} y2={y+j*71+22*U} color={warm} width={4}/>
        {!!shade&&seq(5).map(i=><Tag key={i} x={cx+r*(i-2)*.4} y={y+j*31+6} color={j*shade<0?warm:blue}>{j*shade<0?'+':'−'}</Tag>)}
      </g>)}
      {valid&&seq(5).map(i=><Arrow key={i} x1={cx+r*(i-2)*.4} y1={y-21*U} x2={cx+r*(i-2)*.4} y2={y+21*U} color={blue} dashed/>)}
      <circle cx={tx} cy={y} r={R} stroke={ink} fill={faint} fillOpacity=".44" strokeWidth={2}/>
      <circle cx={tx} cy={y} r={covered} fill={teal} opacity=".28" {...spot('area',digits(fraction*100,4)+'%')}/>
      <Guide x={tx} y={y} u={tx+b} v={y} color={teal} dash={false} width={2}/>
      <Guide x={tx} y={y} u={tx} v={y-R} color={ink} width={1.6}/>
      <circle cx={tx} cy={y} r={b} stroke={teal} fill="none" strokeWidth={3} strokeDasharray="7 4" {...spot('loop',B)}/>
      {valid&&seq(6).map(i=>{
        const theta=i*Math.PI/3,x=tx+b*Math.cos(theta),z=y+b*Math.sin(theta),k=Math.min(27,b*.6)*U*(a.r<a.R?a.r/a.R:a.R/a.r)
        return <Arrow key={i} x1={x} y1={z} x2={x-k*Math.sin(theta)} y2={z+k*Math.cos(theta)} color={teal} width={2.7}/>
      })}
      <Pin x={tx+b} y={y} id="radius" word={'r = '+p.distance+' cm'} color={teal} outline r={8}/>
      <Drag cx={tx+b} cy={y} fixed control="distance" at="keep" value={(x,v)=>100*Math.hypot(x-tx,v-y)/scale}/>
      <Label x={tx} y={h*.715} width={w*.48} size={17} text={(zh?'板内占比 ':'Plate area ')+digits(fraction*100,4)+'%'} tone={teal}/>
      <Guide x={tx-r} y={h*.746} u={tx+r} v={h*.746} color={faint} dash={false} width={6}/>
      <Guide x={tx-r} y={h*.746} u={tx-r+2*r*fraction} v={h*.746} color={teal} dash={false} width={6}/>
      <Label x={cx} y={h*.815} width={w*.47} text={(zh?'导线 ':'Wire ')+digits(a.I,5)+' A'} tone={warm}/>
      <Label x={tx} y={h*.828} width={w*.48} size={17} text={'r = '+digits(p.distance!,4)+' cm · R = '+digits(p.radius!,4)+' cm'} tone={teal}/>
      <Label x={w*.5} y={h-18} width={w-18} size={17} text={valid?(zh?'圈内位移电流 ':'Enclosed ')+digits(a.included,5)+' A　·　B = '+B:gapWarning(zh)} id="displacement" tone={valid?blue:warm}/>
    </g>}
  </g>
}
function Dielectric({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),m=useMark(),hide=waitingForMark(m),a=insertSlab(p,hide?0:t),guess=m?.value
  const x=w*.205,r=w*.92,dx=r-x,y=h*.361,edge=x+a.x*dx,c=w*.09
  const q=(a.loaded&&a.Q?a.loaded/a.Q:0),max=Math.abs(p.voltage!)||1,Y=h*.79,X=(v:number)=>42+(w-84)*(v/max+1)/3
  const info=zh?'已断开':'Isolated',action=p.fixed?zh?'接上':'Connect':zh?'断开':'Disconnect'
  return <g>
    <Label x={w*.5} y={25} width={w-12} text={(p.fixed?info:zh?'接电源':'Connected')+(zh?'　·　当前覆盖 ':'　·　Now ')+digits(a.x*100,4)+'%'} tone={muted}/>
    <path d={`M${x} ${y+47}H${c}V${y+9}M${x} ${y-47}H${c}V${y-45}M${c} ${y-19}v12`} stroke={ink} strokeWidth={2} fill="none"/>
    <path d={`M${c-16} ${y-7}h32M${c-8} ${y+9}h16`} stroke={ink} strokeWidth={3.5}/>
    <Guide x={c} y={y-19} u={p.fixed?c-22:c} v={p.fixed?y-39:y-47} dash={false} width={3} color={warm}/>
    <Pin x={c} y={y-47} r={4} id="switch" word={p.fixed?info:zh?'接电源':'Connected'} color={warm}/>
    {!hide&&<Tap x={c} y={y-33} w={58} h={50} control="fixed" value={1-p.fixed!} label={action}/>}
    {!hide&&[-1,1].map(sign=><g key={sign} {...spot('charge'+sign,zh?'自由电荷分布':'Free charge distribution')}>
      {[{start:x,width:dx*a.x,amount:q},{start:edge,width:r-edge,amount:1-q}].map(({start,width,amount},i)=>
        <rect key={i} x={start} y={y+sign*35-4} width={width} height={8} fill={i?teal:blue}
          opacity={a.Q&&width>0?Math.min(1,amount*dx/width*(p.fixed?1:a.f)/p.kappa!):0}/>)}
    </g>)}
    <rect x={x} y={y-42} width={a.x*dx} height={84} fill={blue} fillOpacity=".19" stroke={blue} strokeWidth={1.7}/>
    {[-1,1].map(j=><Guide key={j} x={x} y={y+j*47} u={r} v={y+j*47} width={6} dash={false} color={ink}/>)}
    {!hide&&<g>
      <Guide x={x} y={y-15} u={r} v={y-15} color={faint} dash={false} width={4}/>
      <Guide x={x} y={y-15} u={x+dx*(p.voltage?(p.fixed?1:a.f)/p.kappa!:0)} v={y-15} color={blue} dash={false} width={4}/>
      <Tag x={x-14} y={y-10} color={blue} size={16}>Q</Tag>
      <rect x={x-2} y={y-1} width={dx+4} height={27} fill={paper}/>
      <Label x={x+.5*dx} y={y+19} width={dx-25} size={17} tone={ink} strong
        text={'C / C₀ = '+digits(a.f,4)+'　·　'+digits(a.V,5)+' V'}/>
    </g>}
    <Pin x={edge} y={y-15} id="edge" word={digits(a.x*100,5)+'%'} r={9} color={blue}/>
    {!hide&&<g>
      <Drag cx={edge} cy={y-15} value={u=>100*(u-x)/dx} at="end" control="cover"/>
      <rect x={x} y={y+61} width={dx} height={10} rx={3} fill={a.Q?teal:faint}/>
      <rect x={x} y={y+61} width={dx*q} height={10} rx={3} fill={blue}/>
      <Label x={w*.5} y={y+98} width={w-15} size={17} text={(zh?'介质侧 ':'Slab ')+digits(a.loaded*1e12,5)+' pC　·　'+(zh?'真空侧 ':'Vacuum ')+digits(a.vacuum*1e12,5)+' pC'} id="charges"/>
    </g>}
    <Guide x={X(0)} y={Y} u={X(p.voltage!)} v={Y} color={faint} dash={false} width={6}/>
    {!hide&&<Guide x={X(0)} y={Y} u={X(a.V)} v={Y} color={warm} dash={false} width={4}/>}
    <Guide x={X(-max)} y={Y} u={X(2*max)} v={Y} dash={false} width={1}/>
    {[-max,0,max,2*max].map(v=><Tag key={v} x={X(v)} y={Y+28} color={muted} size={16}>{digits(v,4)+' V'}</Tag>)}
    {guess!==undefined&&<circle data-mark="" cx={X(guess)} cy={Y} r={13} stroke={warm} strokeWidth={2.5} strokeDasharray="5 4" fill="none" {...spot('guess',m!.describe(guess))}/>}
    {!hide&&<path data-answer="" d={`M${X(a.V)} ${Y-8}l8 8-8 8-8-8Z`} fill={blue} {...spot('voltage',digits(a.V,5)+' V')}/>}
    {m&&<PlaceOnAxis x={29} y={Y-20} width={w-58} height={52} zero={X(0)} unit={(w-84)/(3*max)}/>}
    <Label x={w/2} y={h-11} width={w-12} size={17} tone={blue} text={hide?zh?'先在尺上标一个电压。':'Mark the final voltage.':(zh?'总电荷 ':'Total charge ')+digits(a.Q*1e12,6)+' pC'}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={maxwellgap:Maxwell,dielectric:Dielectric,...opticsViews,...plateViews}
