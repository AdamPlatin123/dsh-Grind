import { niceTop, digits } from '../../../model/lecture/physics/controls.js'
import type { ComponentType } from 'react'
import type { SceneProps } from './paper.js'
import { blue,muted,warm,faint,teal,paper,Tag,Drag,Pin,Guide,Skin,seq,spot,useMark,waitingForMark,PlaceOnAxis,Arrow } from './paper.js'
import { fmt,clamp } from '../../../model/lecture/labs/lab-kit.js'
import { allocation,demand,shortage,elasticity,balance,loan } from '../../../model/lecture/labs/economics.js'

function Frontier({p,t,compact,zh}:SceneProps){
  const a=allocation(p,t),w=compact?400:640,h=compact?400:320,L=68,U=w-L-48,B=h-68,top=104
  const X=(n:number)=>L+U*n/a.maxX,Y=(n:number)=>B-(B-top)*n/a.maxY
  const x=X(a.wheat),y=Y(a.machines),time=(x:number)=>5*(x-L)/U
  return <g>
    <Skin name="economics/grain" x={16} y={10} w={34} h={43}>
      <g stroke="var(--lab-print)" strokeWidth={1.6} fill="#ffc833">
        <path d="M33 50V26M33 45L24 29M33 45L42 29" fill="none"/>
        {[0,-1,1].map(n=><ellipse key={n} cx={33+9*n} cy={20+8*Math.abs(n)} rx={4} ry={9}/>)}
      </g>
    </Skin>
    <Tag x={L} y={30} color={blue} size={17} anchor="start">{zh?'收麦':'Wheat'} {fmt(a.h)} h</Tag>
    <Tag x={w-44} y={30} color={teal} size={17} anchor="end">{zh?'造机器':'Machines'} {fmt(a.rest)} h</Tag>
    <path d={`M${L} 49H${L+U}`} stroke={teal} strokeWidth={10}/>
    <path d={`M${L} 49H${x}`} stroke={blue} strokeWidth={10}/>
    <Pin x={x} y={49} id="hours" word={zh?`收麦 ${fmt(a.h)} h，造机器 ${fmt(a.rest)} h`
      :`Wheat ${fmt(a.h)} h, machines ${fmt(a.rest)} h`} outline r={6}/>
    <Tag x={L} y={85} anchor="start" color={teal} size={17}>{zh?'机器（台）':'Machines (units)'}</Tag>
    <path d={`M${L} ${top-7}V${B}H${w-36}`} stroke={muted} fill="none" strokeWidth={1.5}/>
    <path d={`M${L} ${top}L${L+U} ${B}`} stroke={blue} strokeWidth={3} {...spot('ppf',zh?'生产可能性边界':'Production possibilities frontier','line')}/>
    <path d={`M${x} ${B}V${y}H${L}`} stroke={muted} fill="none" strokeDasharray="5 5"/>
    <Tag x={L-12} y={top+5} anchor="end" size={16} color={muted}>{digits(a.maxY,4)}</Tag>
    <Tag x={L+U} y={B+23} size={16} color={muted}>{digits(a.maxX,4)}</Tag>
    <Tag x={L-12} y={B+19} anchor="end" size={16} color={muted}>0</Tag>
    <Tag x={L+U/2} y={h-13} size={17} color={blue}>{zh?'小麦（斤）':'Wheat (jin)'}</Tag>
    <Pin x={x} y={y} id="plan" word={zh?`小麦 ${fmt(a.wheat)} 斤，机器 ${fmt(a.machines)} 台`
      :`Wheat ${fmt(a.wheat)} jin, machines ${fmt(a.machines)} units`} r={7}/>
    <Drag cx={x} cy={y} control="time" value={(u,v)=>5*((u-L)*U+(v-top)*(B-top))/(U*U+(B-top)**2)}/>
    <Drag cx={x} cy={49} control="time" value={time}/>
  </g>
}
function Market({p,t,compact,zh}:SceneProps){
  const a=demand(p,t),w=compact?400:640,h=compact?400:320,L=65,U=w-L-41,B=h-86
  const Q=niceTop(a.c+Math.max(0,p.shift!)),P=niceTop(Math.max(Q/10,p.before!,p.after!))
  const X=(n:number)=>L+U*n/Q,Y=(n:number)=>B-(B-49)*n/P,x=X(a.amount),y=Y(a.price)
  const old=demand(p,0).base,now=X(a.base),q=t>2,knob=L+t*U/4
  const curve=(c:number)=>`M${L} 49V${Y(c/10)}L${X(c)} ${B}`
  // 最靠近手指的那一段。除了价格和需求分段，还要在需求量降为 0 处折一次。
  function nearest(u:number,v:number){
    let time=t,best=Infinity
    const corner=2*(a.c/10-p.before!)/(p.after!-p.before!)
    const start=2+2*(10*p.after!-a.c)/p.shift!
    const breaks=[0,...(corner>0&&corner<2?[corner]:[]),2,...(start>2&&start<4?[start]:[]),4]
    for(let i=1;i<breaks.length;i++){
      const lo=breaks[i-1]!,hi=breaks[i]!,b=demand(p,lo),e=demand(p,hi)
      const x=X(b.amount),y=Y(b.price),dx=X(e.amount)-x,dy=Y(e.price)-y
      if(!dx&&!dy)continue
      const part=clamp(((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy))
      const d=Math.hypot(u-x-part*dx,v-y-part*dy)
      if(d<best){best=d;time=lo+part*(hi-lo)}
    }
    return time
  }
  return <g>
    <Tag x={L} y={28} anchor="start" size={17}>{zh?'每份价格（元）':'Price (¥)'}</Tag>
    <Tag x={L+U} y={28} anchor="end" size={17} color={q?warm:blue} strong>{q?zh?'整条线移动':'Curve shifts':zh?'沿原线移动':'Along curve'}</Tag>
    <path d={`M${L} 45V${B}H${w-38}`} fill="none" stroke={muted} strokeWidth={1.5}/>
    <path d={curve(a.c)} fill="none" stroke={muted} strokeDasharray="6 4" strokeWidth={2}/>
    <path d={curve(Math.max(0,a.c+a.shift))} fill="none" stroke={blue} strokeWidth={3}/>
    {a.amount===0&&<Tag x={L+U} y={75} anchor="end" size={17} color={blue}>{zh?'需求量为 0':'No demand'}</Tag>}
    <Pin x={X(old)} y={Y(p.before!)} id="orig" word={`${zh?'原来':'Before'} ¥${p.before} · ${fmt(old)}${zh?' 份':' units'}`} outline color={muted}/>
    <Guide x={L} y={y} u={x} v={y}/>
    <Guide x={x} y={y} u={x} v={B}/>
    {Math.abs(x-now)>6&&<>
      <Pin x={now} y={y} id="previous" word={`${zh?'原线同价':'Old demand'} ¥${fmt(a.price)} · ${fmt(a.base)}${zh?' 份':' units'}`} outline color={warm}/>
      <Arrow x1={now} x2={x} y1={y} y2={y} color={warm}/>
    </>}
    <Tag x={L-12} y={y+5} color={muted} size={17} anchor="end">{digits(a.price,4)}</Tag>
    <Pin x={x} y={y} id="buy" word={`¥${fmt(a.price)} · ${fmt(a.amount)}${zh?' 份':' units'}`} r={7}/>
    <Tag x={L} y={B+21} anchor="start" size={16} color={muted}>○ {zh?'原来':'Start'} {fmt(old)}</Tag>
    <Tag x={L+U} y={B+21} anchor="end" size={16}>{zh?'每期需求量（份）':'Quantity per period'}</Tag>
    <Guide x={L} y={h-32} u={w-41} v={h-32} color={faint} width={4} dash={false}/>
    <Pin x={L+U/2} y={h-32} id="fixed" word={zh?'单价调整到这里结束':'End of price change'} color={muted} r={4}/>
    <Pin x={knob} y={h-32} id="slider" word={zh?'变动进度':'Progress'} outline r={7}/>
    <Drag cx={knob} cy={h-32} control="time" value={u=>4*(u-L)/U}/>
    <Drag cx={x} cy={y} control="time" value={nearest}/>
  </g>
}
function Ceiling({p,t,compact,zh,rulers}:SceneProps){
  const v=shortage(p,t),mark=useMark(),wait=waitingForMark(mark)
  const w=compact?400:640,h=compact?400:320,L=58,U=w-L-44,B=h-78,top=64,P=niceTop(Math.max(p.peak!,rulers?.find(c=>c.key==='cap')?.max??p.cap!))
  const X=(n:number)=>L+n/p.units!*U,Y=(n:number)=>B-n/P*(B-top),y=Y(wait?p.cap!:v.cap)
  const s=X(v.supplied),d=X(v.wanted),line=Y(v.price),mine=X(mark?.value??p.units!/2)
  return <g>
    <Tag x={L} y={28} size={17} anchor="start">{zh?'单价（元）':'Price (¥)'}</Tag>
    <Tag x={w-43} y={28} size={17} anchor="end" color={muted}>{zh?'● 需求　■ 供给':'● Demand   ■ Supply'}</Tag>
    <path d={`M${L} ${top-10}V${B}H${w-33}`} fill="none" stroke={muted} strokeWidth={1.5}/>
    <path d={`M${L} ${Y(p.peak!)}L${X(p.units!)} ${B}`} stroke={blue} strokeWidth={3} {...spot('demand',zh?'需求线':'Demand','line')}/>
    <path d={`M${L} ${B}L${X(p.units!)} ${Y(p.peak!)}`} stroke={teal} strokeWidth={3} strokeDasharray="9 4" {...spot('supply',zh?'供给线':'Supply','line')}/>
    <Tag x={L-12} y={Y(p.peak!)+5} anchor="end" size={16} color={muted}>{fmt(p.peak!)}</Tag>
    {!mark&&Math.abs(y-Y(p.peak!))>22&&<Tag x={L-12} y={y+5} anchor="end" size={16} color={warm}>{digits(v.cap,4)}</Tag>}
    <Guide x={L-5} y={y} u={L+U+6} v={y} color={warm} dash={false} width={2}/>
    <Pin x={L+U} y={y} id="cap" word={(zh?'上限 ':'Ceiling ')+'¥'+fmt(wait?p.cap!:v.cap)} color={warm} outline r={7}/>
    {!wait&&<g>
      <Guide x={d} y={line} u={d} v={B} color={blue}/>
      <Guide x={s} y={line} u={s} v={B} color={teal}/>
      <Pin x={d} y={line} id="d" word={(zh?'需求量 ':'Demand ')+fmt(v.wanted)} r={8}/>
      <rect x={s-5} y={line-5} width={10} height={10} fill={teal} stroke={paper} {...spot('s',(zh?'供给量 ':'Supply ')+fmt(v.supplied))}/>
      <path d={`M${L} ${B}H${s}`} stroke={teal} strokeWidth={5}/>
      {mark?.phase==='done'&&<circle data-answer="" cx={s} cy={B} r={6} fill={teal}/>}
    </g>}
    {mark&&(mark.set||mark.value!==undefined)&&<g data-mark="">
      <Guide x={mine} y={B-38} u={mine} v={B+9} width={3} color={warm}/>
      <Pin x={mine} y={B} id="mark" word={mark.describe(mark.value??p.units!/2)} color={warm} outline r={7}/>
    </g>}
    {[0,.5,1].map(m=><Tag key={m} x={L+m*U} y={B+26} size={16}>{fmt(m*p.units!)}</Tag>)}
    <Tag x={L+U/2} y={h-14} size={17} color={muted}>{zh?'每期数量（份）':'Units per period'}</Tag>
    <PlaceOnAxis x={L-12} y={B-36} width={U+24} height={70} zero={L} unit={U/p.units!}/>
    <Drag cx={L+U} cy={y} control="cap" at="end" value={(_,v)=>P*(B-v)/(B-top)}/>
  </g>
}

function Elasticity({p,t,zh,compact,rulers,pairHeight,counterpart}:SceneProps){
  const a=elasticity(p,t),w=compact?400:640,h=pairHeight??(compact?400:320)
  const L=pairHeight?26:61,U=pairHeight?164:w-L-45,B=pairHeight?h-44:h-104,top=pairHeight?40:50
  const Q=Math.max(a.c,counterpart?.intercept??0)
  const P=niceTop(Math.max(Q/10,p.a!,p.b!,counterpart?.a??0,counterpart?.b??0,
    ...rulers?.filter(c=>c.key==='a'||c.key==='b').map(c=>c.max)??[]))
  const X=(n:number)=>L+n/Q*U,Y=(v:number)=>B-(B-top)*v/P
  const price=(y:number)=>P*(B-y)/(B-top),A=X(a.initial),E=X(a.quantity)
  return <g>
    <Tag x={L} y={26} anchor="start" size={17}>{zh?'单价（元）':'Price (¥)'}</Tag>
    {!pairHeight&&<Tag x={w-45} y={26} anchor="end" size={16} color={muted}>○ {fmt(a.a)}　● {fmt(a.b)}</Tag>}
    <path d={`M${L} ${top-4}V${B}H${L+U}`} fill="none" stroke={muted}/>
    <path d={`M${L} ${top}V${Y(a.c/10)}L${X(a.c)} ${B}`} fill="none" stroke={blue} strokeWidth={3}/>
    <path d={`M${A} ${Y(a.a)}V${Y(a.b)}H${E}V${Y(a.a)}Z`} stroke={warm} strokeDasharray="5 5" fill={warm} fillOpacity={.1}/>
    {(Math.abs(A-E)>14||Math.abs(Y(a.a)-Y(a.b))>24)&&<g {...spot('midpoint',(zh?'中点 ':'Midpoint ')+fmt((a.initial+a.quantity)/2)+' · ¥'+fmt((a.a+a.b)/2))}>
      <path d={`M${(A+E)/2} ${Y((a.a+a.b)/2)-5}l5 5l-5 5l-5 -5Z`} fill={warm} stroke={paper}/>
    </g>}
    <Pin x={A} y={Y(a.a)} id="from" word={`¥${fmt(a.a)} · ${fmt(a.initial)}`} outline r={8}/>
    <Pin x={E} y={Y(a.b)} id="to" word={`¥${fmt(a.b)} · ${fmt(a.quantity)}`} r={6}/>
    <Tag x={L} y={B+22} size={16} anchor="start">{zh?'需求量（份）':'Units'}</Tag>
    {pairHeight?<g>
      {([a.dp,a.dq]).map((rate,i)=>{
        const y=28+i*89,color=i?teal:blue,first=i?a.initial:a.a,last=i?a.quantity:a.b
        const msg=rate===undefined?(zh?'中点为 0':'Zero midpoint'):`${rate>0?'+':''}${fmt(100*rate,2)}%`
        return <g key={i}>
          <Tag x={307} y={y} size={16} color={muted}>{i?zh?'数量':'Units':zh?'价格':'Price'}　○ {digits(first,4)}　● {digits(last,4)}</Tag>
          <Tag x={307} y={y+29} strong color={color} size={19}>{msg}</Tag>
          <Guide x={307} y={y+42} u={307} v={y+68} color={muted} dash={false}/>
          {!!rate&&<Arrow x1={307} y1={y+55} x2={307+38*rate} y2={y+55} color={color} width={5}/>}
        </g>
      })}
    </g>:<>
    <Tag x={w-45} y={B+22} size={16} anchor="end" color={muted}>○ {fmt(a.initial)}　● {fmt(a.quantity)}</Tag>
    {a.dq===undefined?<g>
      <Tag x={w/2} y={B+57} color={warm} size={18} strong>{zh?'平均需求量为 0，不能作分母':'Mean demand is zero'}</Tag>
      <Tag x={w/2} y={B+84} color={muted} size={16}>{zh?'这两点算不出弧弹性':'Arc elasticity is undefined here'}</Tag>
    </g>:[a.dp,a.dq].map((n,i)=>{
      const y=B+52+i*32,x=w*.66,color=i?teal:blue,txt=i?zh?'量':'Units':zh?'价':'Price'
      return <g key={i}>
        <Tag x={w*.37} y={y+5} anchor="end" color={color} size={16}>{txt} {n===undefined?'—':fmt(n*100,2)+'%'}</Tag>
        <Guide x={x} y={y-12} u={x} v={y+12} color={muted} dash={false}/>
        {!!n&&<Arrow x1={x} y1={y} x2={x+w*.12*n} y2={y} color={color} width={5}/>}
      </g>
    })}</>}
    <Drag cx={A} cy={Y(a.a)} control="a" value={(_,y)=>price(y)} at="end"/>
    <Drag cx={E} cy={Y(a.b)} control="b" value={(_,y)=>price(y)} at="end"/>
  </g>
}
function Real({p,t,compact,zh,focus}:SceneProps){
  const a=balance(p,t),w=compact?400:640,h=compact?400:320,L=78,U=w-L-42,B=h-66,year=p.years!,last=balance(p,5)
  const min=Math.min(last.real,last.nominal,p.cash!),max=Math.max(last.real,last.nominal,p.cash!)
  const pad=Math.max((max-min)*.12,p.cash!*.1)
  const low=Math.max(0,Math.floor(min-pad)),high=Math.ceil(max+pad)
  const X=(j:number)=>L+j/year*U,Y=(v:number)=>B-(B-77)*(v-low)/(high-low),knob=X(a.year)
  return <g>
    <Tag x={L} y={28} anchor="start" size={17} color={blue} strong>{zh?'● 账面金额':'● Balance'}</Tag>
    <Tag x={w-L} y={28} anchor="end" size={17} color={teal} strong>{zh?'□ 实际购买力':'□ Real value'}</Tag>
    <Tag x={w/2} y={55} color={muted} size={16}>{zh?'起初':'Initial'} ¥{digits(p.cash!,5)}　{zh?'物价':'Prices'} × {digits(a.index,4)}</Tag>
    <path d={`M${L} 69V${B}H${L+U}`} fill="none" stroke={muted}/>
    {[low,high].map(value=><Tag key={value} x={L-8} y={Y(value)+5} color={muted} anchor="end" size={15}>¥{digits(value,3)}</Tag>)}
    <Guide x={L} y={Y(p.cash!)} u={L+U} v={Y(p.cash!)} color={faint} dash={false}/>
    <Guide x={knob} y={B} u={knob} v={Y(Math.max(a.real,a.nominal))}/>
    {(['nominal','real'] as const).map((key,i)=>{
      const amount=a[key],y=Y(amount),series=seq(a.year+1).map(j=>[X(j),Y(balance(p,5*j/year)[key])].join(',')).join(' ')
      const content=(i?zh?'实际':'Real':zh?'账面':'Nominal')+' ¥'+fmt(amount,2)
      return <g key={i} {...spot(key,content)}>
        <polyline points={series} fill="none" stroke={i?teal:blue} strokeDasharray={i?'8 5':undefined} strokeWidth={3}/>
        {i?<rect x={knob-6} y={y-6} width={12} height={12} fill={paper} stroke={teal} strokeWidth={3}/>:<circle cx={knob} cy={y} r={7} fill={blue}/>}
      </g>
    })}
    {[0,year].map(v=><Tag key={v} x={X(v)} y={B+26} size={16}>{v}{zh?' 年':' yr'}</Tag>)}
    <Tag x={w/2} y={h-10} color={muted} size={16}>{focus==='nominal'?zh?'虚线按起初的物价算':'Dashed · in initial prices':(zh?'账面 ':'Balance ')+'¥'+(a.nominal<1e9?fmt(a.nominal,2):digits(a.nominal,5))}</Tag>
    <Drag cx={knob} cy={Y(a.nominal)} control="time" value={x=>5*Math.round((x-L)*year/U)/year}/>
    <Drag cx={knob} cy={Y(a.real)} control="time" value={x=>5*Math.round((x-L)*year/U)/year}/>
  </g>
}
function Repay({p,t,compact,zh}:SceneProps){
  const a=loan(p,t),w=compact?400:640,h=compact?400:320,L=44,n=p.periods!,U=w-L*2,step=U/n
  const B=h-83,top=99,X=(i:number)=>L+(i+.5)*step,knob=a.k?X(a.k-1):L
  const dense=n>18
  const edge=a.rows.map((r,i)=>`${X(i)} ${top+(B-top)*r.interest/a.payment}`).join('L')
  return <g>
    <Tag x={w/2} y={29} strong>{zh?'每期还':'Payment'}　¥{fmt(a.payment,2)}</Tag>
    <Tag x={w/2} y={62} color={teal} size={17}>{zh?'上段是利息':'Interest on top'}　¥{fmt(a.part?.interest??0,2)}</Tag>
    {dense&&<>
      <rect x={L} y={top} width={U} height={B-top} fill={blue} opacity={.48}/>
      <path d={`M${L} ${top}L${edge}L${L+U} ${top+(B-top)*a.rows[n-1]!.interest/a.payment}V${top}Z`} fill={teal} opacity={.9}/>
      <path d={`M${edge}`} fill="none" stroke={paper} strokeWidth={2}/>
      <Tag x={L} y={B+26} size={16}>1</Tag>
      <Tag x={L+U} y={B+26} size={16}>{n}</Tag>
      <Tag x={w/2} y={B+26} size={17} strong>{zh?`第 ${a.k} 期`:`Period ${a.k}`}</Tag>
    </>}
    {a.rows.map((r,i)=>{
      if(dense&&i!==a.k-1)return null
      const x=X(i),wide=dense?7:step*.72,part=(B-top)*r.interest/a.payment
      const word=zh?`第 ${i+1} 期，本金 ¥${fmt(r.principal,2)}，利息 ¥${fmt(r.interest,2)}`
        :`Period ${i+1}, principal ¥${fmt(r.principal,2)}, interest ¥${fmt(r.interest,2)}`
      return <g key={i} opacity={i===a.k-1?1:i<a.k?.6:.18} {...spot('period'+i,word)}>
        <rect x={x-wide/2} y={top} width={wide} height={part} fill={teal}/>
        <rect x={x-wide/2} y={top+part} width={wide} height={B-top-part} fill={blue}/>
        <path d={`M${x-wide/2} ${top+part}h${wide}`} stroke={paper} strokeWidth={1.5}/>
        {!dense&&(i===0||i===n-1||n<=9)&&<Tag x={x} y={B+26} size={16}>{i+1}</Tag>}
      </g>
    })}
    <Guide x={L} y={B+51} u={L+U} v={B+51} width={4} color={faint} dash={false}/>
    <Pin x={knob} y={B+51} outline r={7} id="period" word={(zh?'还款期 ':'Period ')+a.k}/>
    <Drag cx={knob} cy={B+51} control="time" value={x=>5*(Math.floor((x-L)/step)+1)/n}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={frontier:Frontier,market:Market,ceiling:Ceiling,elasticity:Elasticity,purchasing:Real,repay:Repay}
