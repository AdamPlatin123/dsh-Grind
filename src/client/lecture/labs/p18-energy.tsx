import {cartEnergy,driven} from '../../../model/lecture/labs/rigid.js'
import {Ball,Cart} from '../physics/mechanics-art.js'
import {Tag,Arrow,Drag,Guide,spot,seq,poly,blue,teal,warm,ink,muted,faint,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Txt,Hatch,Trace,Dot,Pick,num,ochre,print,clamp01,turn} from './p18-ink.js'

type CartState=ReturnType<typeof cartEnergy>
function stores(a:CartState){return [a.H,a.K,a.U,a.heat]}
const run=(a:CartState)=>a.hill*Math.cos(a.alpha)
const pos=(a:CartState)=>a.s*Math.cos(a.alpha)+a.flat+a.x

export function CartRun({p,t,zh,compact,uid,counterpart}:SceneProps){
  const {w,h}=space(compact),a=cartEnergy(p,t),other=counterpart?cartEnergy(counterpart,0):a
  // 留足无摩擦时的压缩行程。换路面时不移动墙，也不改变弹簧原长。
  const free=cartEnergy({...p,mu:0},0).max
  const freeOther=counterpart?cartEnergy({...counterpart,mu:0},0).max:free
  const span=Math.max(run(a)+a.length+free,run(other)+other.length+freeOther)
  const margin=compact?36:48,y=compact?178:153,size=compact?.61:.76,front=size*43
  const room=w-margin-front-43,scale=Math.min(room/span,(y-(compact?94:104))/Math.max(a.h,other.h))
  const left=margin+(room-span*scale)/2
  const toe=left+scale*run(a),edge=toe+scale*a.length,contact=edge+front
  const x=left+scale*pos(a),cy=y-scale*a.h*(1-a.s/a.hill)
  const coil=contact+scale*a.x,wall=contact+scale*free+28
  const colors=[blue,teal,ochre,warm],pattern=uid+'-spring'
  const labels=zh?['重力势能','动能','弹性势能','内能']:['Gravity','Motion','Spring','Heat']
  const title=a.phase===0?(zh?'下坡':'Descent'):a.phase===1?(zh?'通过平地':'Level track'):
    a.stopHere?(zh?'车已停下':'Cart stopped'):t>=a.end?(zh?'压缩最大':'Most compressed'):(zh?'压缩弹簧':'Compression')
  const before=t>=a.t1,marker=zh?'沿轨道拖车':'Cart position'
  const offset=13*size/.65
  const toTime=(u:number,v:number)=>{
    if(u<=toe&&a.phase===0){
      const q=(u-left)*Math.cos(a.alpha)+(v+offset-y+scale*a.h)*Math.sin(a.alpha)
      return a.t1*Math.sqrt(clamp01(q/(scale*a.hill)))
    }
    let lo=0,hi=a.end
    for(let i=0;i<48;i++){
      const m=(lo+hi)/2
      if(left+scale*pos(cartEnergy(p,m))<u)lo=m
      else hi=m
    }
    return (lo+hi)/2
  }
  const l=13,right=compact?205:386,top=y+45,base=h-49
  const time=Math.max(a.end,other.end),limit=Math.max(a.energy,other.energy)
  const X=(dt:number)=>l+(right-l)*dt/time,Y=(energy:number)=>base-(base-top)*energy/limit
  // 每个分界处补上精确的端点。四层只铺到本帧，包括已经留在路面的内能。
  const curve=seq(65).map(i=>i*t/64).concat([a.t1,a.t2].filter(m=>m<t)).sort((u,v)=>u-v)
    .map(m=>({x:X(m),values:stores(cartEnergy(p,m))}))
  const boundary=(n:number)=>curve.map(q=>q.x+','+Y(q.values.slice(0,n).reduce((s,b)=>s+b,0)))
  const tick=zh?'时刻':'Time'
  const parts=stores(a),gx=right+24,gw=w-gx-5
  const travel=(zh?'平地已走 ':'On flat ')+num(a.flat)+' m'
  const compression=(zh?'弹簧压缩 x = ':'Compression x=')+num(a.x)+' m'
  return <g role="group" aria-label={[title,travel,compression,...parts.map((q,i)=>labels[i]+' '+num(q)+' J')].join(' · ')}>
    <Hatch id={pattern} c={ochre}/>
    <Txt x={10} y={21} align="start" w={w*.55-14} text={title} bold/>
    <Txt x={w-9} y={21} align="end" w={w*.45-12} text={(zh?'总量 ':'Total ')+num(a.energy)+' J'} id="total" bold/>
    <Txt x={10} y={45} align="start" w={w*.48-14} text={travel} c={warm} bold id="flatTravel"/>
    <Txt x={w-9} y={45} align="end" w={w*.52-14} text={compression} c={ochre} bold id="compression"/>
    <path d={`M${left} ${y-scale*a.h}V${y}H${toe}Z`} fill={blue} opacity={.07}/>
    <path d={`M${left} ${y-scale*a.h}L${toe} ${y}H${wall}V${y-43}`} stroke={print} strokeWidth={3} fill="none"/>
    <Guide x={left-9} y={y-scale*a.h} u={left-9} v={y} color={blue} width={2}/>
    <path d={`M${left-9} ${y}v${-scale*a.h*(1-a.s/a.hill)}`} stroke={blue} strokeWidth={4}/>
    {a.length>0&&<g {...spot('road',(zh?'平地已走 ':'On the level ')+num(a.flat)+' m')}>
      {p.mu!==0&&seq(Math.ceil((edge-toe)/7)).map(i=>
        <path key={i} d={`M${toe+3+i*7} ${y+2}l-4 8`} stroke={muted} strokeWidth={1.5}/>)}
      <path d={`M${toe} ${y-5}v13M${edge} ${y-5}v13`} stroke={ink} strokeWidth={1.6}/>
      {a.heat>0&&<path d={`M${toe} ${y+3}h${a.flat*scale}`} stroke={warm} strokeWidth={5}/>}
    </g>}
    <Guide x={contact} y={y-38} u={contact} v={y-3} color={ochre}/>
    {a.x>0&&<g {...spot('stroke',(zh?'压缩量 ':'Compression ')+num(a.x)+' m')}>
      <path d={`M${contact} ${y-49}v11m0 -5.5H${coil}m0 -5.5v11`} stroke={ochre} strokeWidth={1.9} fill="none"/>
      <Tag x={(contact+coil)/2} y={y-55} color={ochre} size={17} strong>x</Tag>
    </g>}
    <Trace points={poly(64,f=>[coil+(wall-coil)*f,y-16+Math.sin(14*Math.PI*f)*8])} c={ochre}
      id="spring" name={(zh?'弹簧压缩 ':'Compression ')+num(a.x)+' m'} width={2.5}/>
    <g transform={`translate(${x} ${cy}) rotate(${before?0:p.angle})`} {...spot('cart',marker)}>
      <Cart x={0} y={0} size={size} color={blue} name="" roll={(a.s+a.flat+a.x)*scale}/>
    </g>
    <Drag cx={x} cy={cy-offset} control="time" label={marker} value={toTime} fixed/>
    <Txt x={l} y={y+31} w={w*.41-l} align="start" size={16} text={tick+'  '+num(t)+' s'} id="elapsed"/>
    <Txt x={w-8} y={y+31} w={w*.59-12} align="end" size={16} c={muted}
      text={'μ = '+num(p.mu!)+(zh?'  ·  平地长 ':'  ·  Strip ')+num(a.length)+' m'}/>
    <rect x={l} y={Y(a.energy)} width={X(a.end)-l} height={base-Y(a.energy)} stroke={muted}
      fill="none" strokeDasharray="4 5"/>
    {parts.map((v,i)=>{
      const word=labels[i]+' '+num(v)+' J',yy=top+8+(base-top-11)*i/3
      const c=colors[i]!,fill=i===2?`url(#${pattern})`:c
      return <g key={i} {...spot('energy'+i,word)}>
        <polygon points={boundary(i).concat(boundary(i+1).reverse()).join(' ')} fill={fill} opacity={.73}/>
        <rect x={gx} y={yy-9} width={11} height={10} fill={fill}/>
        <Txt x={gx+18} y={yy+2} w={gw*.52-18} text={labels[i]!} align="start" size={16}/>
        <Txt x={w-8} y={yy+2} w={gw*.46} text={num(v)+' J'} align="end" bold size={16} c={c}/>
      </g>
    })}
    {[a.t1,a.t2].map((dt,i)=><Guide key={i} x={X(dt)} y={top} u={X(dt)} v={base} color={muted} width={1.2}/>)}
    {parts.map((v,i)=>{
      const bottom=Y(parts.slice(0,i).reduce((s,b)=>s+b,0)),height=base-Y(v)
      return <rect key={i} x={X(t)-4} width={8} y={bottom-height} height={height} fill={i===2?`url(#${pattern})`:colors[i]}/>
    })}
    <rect x={X(t)-4} y={Y(a.energy)} width={8} height={base-Y(a.energy)} stroke={ink} strokeWidth={1} fill="none"/>
    <Dot x={X(t)} y={Y(a.energy)} c={ink} r={4}/>
    <Drag cx={X(t)} cy={(top+base)/2} r={19} control="time" label={tick} value={u=>(u-l)*time/(right-l)} fixed/>
    {[0,.25,1.5].map((v,i)=><Pick key={i} x={w*(i+.5)/3} y={h-13} w={w*.32}
      text={'μ = '+v} control="mu" value={v} at="end" active={p.mu===v}/>)}
  </g>
}

export function Response({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=driven(p,t),other=counterpart?driven(counterpart,0):a
  const peak=driven(p,0,a.peak).A,max=Math.max(peak,counterpart?driven(counterpart,0,other.peak).A:peak)
  const high=Math.max(a.w0*2,other.w0*2,1.1*a.f,1.1*other.f)
  const span=compact?w:302,mid=span/2,y=compact?49:67
  const origin=compact?107:164,amp=compact?27:50
  const X=(v:number)=>18+(span-36)*v/turn
  const angle=a.theta%turn,lag=a.phase*360/turn
  const edge=compact?169:245
  const start=compact?36:355,top=compact?221:63,right=w-24,bottom=h-69
  const U=(v:number)=>start+(right-start)*v/high,Y=(v:number)=>bottom-(bottom-top)*v/max
  const knots=seq(241).map(i=>high*i/240).concat([a.peak,a.w0,a.f],seq(81).map(i=>a.peak+(i-40)*a.b/(8*a.m)))
    .filter(f=>f>=0&&f<=high).sort((u,v)=>u-v)
  const freq=zh?'驱动角频率':'Drive angular frequency'
  const bx=mid+span*.28*a.x/a.A
  const force='F = '+num(a.force)+' N',shift='x = '+num(a.x)+' m',phase='φ = '+num(lag)+'°'
  const amplitude='A = '+num(a.A)+' m'
  return <g role="group" aria-label={[force,shift,phase,amplitude].join(' · ')}>
    <Txt x={span*.24} y={21} w={span*.46} text={force} c={warm} id="drive" bold/>
    <Txt x={span*.76} y={21} w={span*.46} text={shift} c={blue} id="x" bold/>
    <Guide x={span*.08} y={y} u={span*.92} v={y} color={faint} dash={false}/>
    <Guide x={mid} y={y-15} u={mid} v={y+16}/>
    <Ball x={bx} y={y} r={12}/>
    <Arrow x1={bx} y1={y} x2={bx+span*.17*a.force/a.F} y2={y} color={warm} width={3.5}/>
    <Guide x={X(0)} y={origin} u={X(turn)} v={origin} color={muted} width={1.3}/>
    {a.f>0&&<g>
      <rect x={X(0)} y={origin-amp} width={X(a.phase)-X(0)} height={amp*2} fill={teal} opacity={.09}/>
      <Guide x={X(a.phase)} y={origin-amp} u={X(a.phase)} v={origin+amp} color={teal}/>
      <path d={`M${X(0)} ${origin-amp-5}v-5H${X(a.phase)}v5`} stroke={teal} strokeWidth={2} fill="none"/>
    </g>}
    {[1,0].map(i=>{
      const v=i?a.phase:0,c=i?blue:warm
      return <g key={i}>
        <Trace points={poly(128,f=>[X(turn*f),origin-amp*Math.cos((a.f?turn*f:0)-v)])}
          c={c} id={i?'motionWave':'driveWave'} name={i?shift:force} dash={i?undefined:'6 4'}/>
      </g>
    })}
    <Guide x={X(angle)} y={origin-amp-2} u={X(angle)} v={origin+amp+2} color={ink} dash={false} width={1.3}/>
    <Dot x={X(angle)} y={origin-amp*Math.cos(angle)} c={warm} open r={6}/>
    <Dot x={X(angle)} y={origin-amp*Math.cos(angle-a.phase)} c={blue} r={4}/>
    <Txt x={span*.23} y={edge} w={span*.43} text={a.f?(zh?'各按幅值 · 一周期':'Scaled · 1 cycle'):(zh?'恒力':'Constant force')} size={16}/>
    <Txt x={span*.74} y={edge} w={span*.46} text={phase} c={teal} id="lag" bold/>
    <Txt x={start} y={compact?200:28} w={(right-start)*.53} text={amplitude} align="start" id="amp" bold c={blue}/>
    <Txt x={right} y={compact?200:28} w={(right-start)*.46} text={'ω '+num(a.f)+' rad/s'} align="end" size={16} id="omega"/>
    <path d={`M${start} ${top-8}V${bottom}H${right+5}`} fill="none" stroke={muted} strokeWidth={1.6}/>
    <Tag x={start-16} y={top+4} size={16}>A</Tag>
    <Tag x={right+9} y={bottom+3} size={16}>ω</Tag>
    <Guide x={U(a.w0)} y={top-5} u={U(a.w0)} v={bottom} color={muted}/>
    <Guide x={start} y={Y(a.A)} u={U(a.f)} v={Y(a.A)} color={blue}/>
    <Trace points={knots.map(f=>U(f)+','+Y(driven(p,0,f).A)).join(' ')} c={teal}
      id="response" name={zh?'位移振幅随角频率变化':'Displacement amplitude versus angular frequency'}/>
    <Dot x={U(a.peak)} y={Y(peak)} c={teal} r={5} open/>
    <Dot x={U(a.w0)} y={Y(driven(p,0,a.w0).A)} c={ink} r={4}/>
    <Dot x={U(a.f)} y={Y(a.A)} c={blue} r={7} id="driveFrequency" name={freq+' '+a.f+' rad/s'}/>
    <Drag cx={U(a.f)} cy={Y(a.A)} control="omega" value={u=>(u-start)*high/(right-start)} label={freq} fixed/>
    <Txt x={(start+right)/2} y={bottom+22} w={right-start+12} size={15}
      text={a.peak?(zh?'峰值偏移  ':'Peak shift  ')+num(a.w0-a.peak,4)+' rad/s':zh?'最大振幅在零频':'Largest at zero frequency'} c={muted}/>
    {[a.peak,a.w0].map((v,i)=><Pick key={i} x={w*(.25+i*.5)} y={h-13} control="omega" value={v}
      text={(i?zh?'固有频率 ':'Natural ':zh?'位移峰 ':'Peak ')+num(v)+' rad/s'} w={w*.48} active={a.f===v} c={i?ink:teal}/>)}
  </g>
}
