import {fronts} from '../../../model/lecture/labs/waveflow.js'
import {Arrow,Drag,Guide,spot,blue,teal,warm,muted,ink,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Txt,Dot,Pick,num} from './p18-ink.js'

export function Doppler({p,t,zh,compact,uid}:SceneProps){
  const {w,h}=space(compact),a=fronts(p,t),id=uid+'-wave-window'
  const unit=(w-46)/11,X=(v:number)=>23+unit*(v+2.5),y=compact?141:111
  const source=X(a.x),receive=X(a.observer),gap=Math.abs(a.x-a.observer)*a.lambda
  const sub=a.ratio<1,passing=t===2&&a.v!==0,forward=!a.v||t<2,direction=forward?1:-1
  const frequency=a.measured!==null?num(a.measured)+' Hz':passing?zh?'经过接收点':'At passage':
    t<2?zh?'波还没到':'No arrival':zh?'不能读作单一音调':'No single tone'
  const sourceName=zh?'声源':'Source',receiver=zh?'接收点':'Receiver'
  const ma='Ma = '+num(a.ratio,4),label=zh?'拖声源经过接收点':'Move the emitter'
  const inAir=a.waves.map(q=>X(q.x+direction*q.r))
  const pick=inAir[2]!<12?0:1,one=inAir[pick]!,two=inAir[pick+1]!
  const front=(a.c-a.v)/a.f,rear=(a.c+a.v)/a.f
  const spacing=forward?front:rear
  const dist=(zh?'相距 ':'Gap ')+num(gap,4)+' m'
  const dY=y-(compact?70:49),height=h-152,dim=zh?'相邻波面':'Two fronts'
  const after=!a.v?zh?'波距':'Spacing':forward?zh?'前方波距':'Ahead':zh?'后方波距':'Behind'
  const call=passing?(a.angle?'μ = '+num(a.angle*180/Math.PI)+'°':zh?'波距不适用':'No local spacing'):
    sub?after+' '+num(spacing)+' m':a.angle?'μ = '+num(a.angle*180/Math.PI)+'°':zh?'前方波面堆叠':'Fronts pile up'
  const spec='c = '+num(a.c)+' m/s',motion='v = '+num(a.v)+' m/s'
  return <g role="group" aria-label={[ma,dist,call,frequency].join(' · ')}>
    <Txt x={w*.23} y={23} w={w*.43} text={ma} id="mach" bold/>
    <Txt x={w*.726} y={23} w={w*.52} text={dist} id="separation"/>
    <defs><clipPath id={id}><rect x={7} y={35} width={w-14} height={height}/></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <Guide x={12} y={y} u={w-12} v={y}/>
      {a.waves.map(v=><circle key={v.i} cx={X(v.x)} cy={y} r={v.r*unit} fill="none"
        stroke={v.i%2?teal:blue} strokeWidth={1.75} strokeOpacity={.57}
        {...spot('burst'+v.i,(zh?'波面半径 ':'Wavefront radius ')+num(v.r*a.lambda)+' m')}/>)}
      {sub&&!passing&&<g {...spot('width',dim+' '+num(spacing)+' m')}>
        {[one,two].map((u,i)=><g key={i}>
          <Guide x={u} y={y} u={u} v={dY} color={ink} width={1.3}/>
          <Dot x={u} y={y} r={4} c={ink}/>
        </g>)}
        <path d={`M${one} ${dY+5}v-10m0 5H${two}m0 -5v10`} stroke={ink} strokeWidth={2.4} fill="none"/>
        <Txt x={(one+two)/2} y={dY-10} w={60} text="λ′" bold size={17}/>
      </g>}
      {a.angle!==null&&[-1,1].map(i=>{
        const angle=a.angle!
        return <Guide key={i} x={source} y={y} u={source-w*4*Math.cos(angle)} v={y+i*4*w*Math.sin(angle)}
          color={warm} width={3} dash={false}/>
      })}
      {a.angle!==null&&<g>
        <path d={`M${source-42} ${y}a42 42 0 0 1 ${42-42*Math.cos(a.angle)} ${-42*Math.sin(a.angle)}`}
          fill="none" stroke={warm} strokeWidth={2.3}/>
        <Guide x={source-60} y={y} u={source} v={y} color={warm} width={1.8}/>
      </g>}
      {a.ratio===1&&<path d={`M${source} ${y-36}v72`} stroke={warm} strokeWidth={2.5} strokeDasharray="4 4"/>}
      <Dot x={receive} y={y} c={warm} r={11} open id="listener" name={receiver}/>
      <Dot x={source} y={y} r={7} id="source" name={sourceName}/>
      {a.v>0&&<Arrow x1={source} y1={y} x2={source+25} y2={y} color={blue} width={2.7}/>}
    </g>
    <Txt x={source} y={y-19} w={88} text={sourceName} c={blue} bold/>
    <Txt x={receive} y={y+35} w={98} text={receiver} c={warm} bold/>
    {!!a.v&&<Drag cx={source} cy={y} control="time" value={u=>(u-X(0))/(1.5*unit)} label={label}/>}
    <Txt x={w*.24} y={h-92} w={w*.45} text={spec} size={16} c={muted}/>
    <Txt x={w*.74} y={h-92} w={w*.45} text={motion} size={16} c={muted}/>
    {sub&&a.v>0?<g>
      {[front,rear].map((z,i)=>{
        const active=!passing&&forward===(i===0)
        const name=(i?zh?'后方 ':'Behind ':zh?'前方 ':'Ahead ')+num(z,4)+' m'
        const x=w*(i+.5)/3
        return <g key={i}>
          <Txt x={x} y={h-58} w={w*.32} text={name} c={active?ink:muted} bold={active} id={'spacing'+i} size={17}/>
          {active&&<path d={`M${x-w*.095} ${h-50}h${w*.19}`} stroke={teal} strokeWidth={2.5}/>}
        </g>
      })}
      <Txt x={w*5/6} y={h-58} w={w*.31} text={frequency} bold size={20} id="pitch" c={blue}/>
    </g>:<g>
      <Txt x={w*.24} y={h-58} w={w*.46} text={call} c={sub?ink:warm} bold id={sub?'spacing':'angle'}/>
      <Txt x={w*.75} y={h-58} w={w*.47} text={frequency} bold size={20} id="pitch" c={blue}/>
    </g>}
    {[.25,1,1.5].map((k,i)=>k*a.c<=1e6&&<Pick key={k} x={w*(i+.5)/3} y={h-14} w={w*.31}
      text={'Ma = '+k} value={k*a.c} active={k===a.ratio} control="velocity"/>)}
  </g>
}
