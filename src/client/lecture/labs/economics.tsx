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
    <Tag x={L-12} y={top+5} anchor="end" size={16} color={muted}>{fmt(a.maxY)}</Tag>
    <Tag x={L+U} y={B+23} size={16} color={muted}>{fmt(a.maxX)}</Tag>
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
  const X=(n:number)=>L+U*n/140,Y=(n:number)=>B-(B-49)*n/14,x=X(a.amount),y=Y(a.price)
  const old=100-10*p.before!,now=X(a.base),q=t>2,knob=L+t*U/4
  return <g>
    <Tag x={L} y={28} anchor="start" size={17}>{zh?'每份价格（元）':'Price (¥)'}</Tag>
    <Tag x={L+U} y={28} anchor="end" size={17} color={q?warm:blue} strong>{q?zh?'整条线移动':'Curve shifts':zh?'沿原线移动':'Along curve'}</Tag>
    <path d={`M${L} 45V${B}H${w-38}`} fill="none" stroke={muted} strokeWidth={1.5}/>
    <Guide x={L} y={Y(10)} u={X(100)} v={B} color={muted} width={2}/>
    <Guide x={L} y={Y(10+a.move/10)} u={X(100+a.move)} v={B} color={blue} dash={false} width={3}/>
    <Pin x={X(old)} y={Y(p.before!)} id="orig" word={`${zh?'原来':'Before'} ¥${p.before} · ${fmt(old)}${zh?' 份':' units'}`} outline color={muted}/>
    <Guide x={L} y={y} u={x} v={y}/>
    <Guide x={x} y={y} u={x} v={B}/>
    {Math.abs(x-now)>6&&<>
      <Pin x={now} y={y} id="previous" word={`${zh?'原线同价':'Old demand'} ¥${fmt(a.price)} · ${fmt(a.base)}${zh?' 份':' units'}`} outline color={warm}/>
      <Arrow x1={now} x2={x} y1={y} y2={y} color={warm}/>
    </>}
    <Tag x={L-12} y={y+5} color={muted} size={17} anchor="end">{fmt(a.price,2)}</Tag>
    <Pin x={x} y={y} id="buy" word={`¥${fmt(a.price)} · ${fmt(a.amount)}${zh?' 份':' units'}`} r={7}/>
    <Tag x={L} y={B+21} anchor="start" size={16} color={muted}>○ {zh?'原来':'Start'} {fmt(old)}</Tag>
    <Tag x={L+U} y={B+21} anchor="end" size={16}>{zh?'每期需求量（份）':'Quantity per period'}</Tag>
    <Guide x={L} y={h-32} u={w-41} v={h-32} color={faint} width={4} dash={false}/>
    <Pin x={L+U/2} y={h-32} id="fixed" word={zh?'单价调整到这里结束':'End of price change'} color={muted} r={4}/>
    <Pin x={knob} y={h-32} id="slider" word={zh?'变动进度':'Progress'} outline r={7}/>
    <Drag cx={knob} cy={h-32} control="time" value={u=>4*(u-L)/U}/>
    <Drag cx={x} cy={y} control="time" value={(u,v)=>{
      const at=X(100-10*p.after!),ax=X(old)-at,ay=Y(p.before!)-Y(p.after!),A=ax*ax+ay*ay
      const f=A?clamp(((u-at)*ax+(v-Y(p.after!))*ay)/A):0
      const amount=p.shift!*U/140,k=amount?clamp((u-at)/amount):0
      return Math.hypot(u-at-f*ax,v-Y(p.after!)-f*ay)<=Math.hypot(u-at-k*amount,v-Y(p.after!))?2-2*f:2+2*k
    }}/>
  </g>
}
function Ceiling({p,t,compact,zh}:SceneProps){
  const v=shortage(p,t),mark=useMark(),wait=waitingForMark(mark)
  const w=compact?400:640,h=compact?400:320,L=58,U=w-L-44,B=h-78,top=64,P=Math.max(12,p.peak!)
  const X=(n:number)=>L+n/p.units!*U,Y=(n:number)=>B-n/P*(B-top),y=Y(wait?p.cap!:v.cap)
  const s=X(v.supplied),d=X(v.wanted),line=Y(v.price),mine=X(mark?.value??p.units!/2)
  return <g>
    <Tag x={L} y={28} size={17} anchor="start">{zh?'单价（元）':'Price (¥)'}</Tag>
    <Tag x={w-43} y={28} size={17} anchor="end" color={muted}>{zh?'● 需求　■ 供给':'● Demand   ■ Supply'}</Tag>
    <path d={`M${L} ${top-10}V${B}H${w-33}`} fill="none" stroke={muted} strokeWidth={1.5}/>
    <path d={`M${L} ${Y(p.peak!)}L${X(p.units!)} ${B}`} stroke={blue} strokeWidth={3} {...spot('demand',zh?'需求线':'Demand','line')}/>
    <path d={`M${L} ${B}L${X(p.units!)} ${Y(p.peak!)}`} stroke={teal} strokeWidth={3} strokeDasharray="9 4" {...spot('supply',zh?'供给线':'Supply','line')}/>
    <Tag x={L-12} y={Y(p.peak!)+5} anchor="end" size={16} color={muted}>{fmt(p.peak!)}</Tag>
    {!mark&&Math.abs(y-Y(p.peak!))>22&&<Tag x={L-12} y={y+5} anchor="end" size={16} color={warm}>{fmt(v.cap,2)}</Tag>}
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

function Elasticity({p,t,zh,compact}:SceneProps){
  const a=elasticity(p,t),w=compact?400:640,h=compact?400:320,L=61,U=w-L-45,B=h-104
  const X=(n:number)=>L+n/100*U,Y=(v:number)=>B-(B-50)*v/10
  const price=(y:number)=>10*(B-y)/(B-50),A=X(a.initial),E=X(a.quantity)
  return <g>
    <Tag x={L} y={26} anchor="start" size={17}>{zh?'单价（元）':'Price (¥)'}</Tag>
    <Tag x={w-45} y={26} anchor="end" size={16} color={muted}>○ {fmt(a.a)}　● {fmt(a.b)}</Tag>
    <path d={`M${L} 42V${B}H${L+U}`} fill="none" stroke={muted}/>
    <path d={`M${L} 50L${L+U} ${B}`} fill="none" stroke={blue} strokeWidth={3}/>
    <path d={`M${A} ${Y(a.a)}V${Y(a.b)}H${E}V${Y(a.a)}Z`} stroke={warm} strokeDasharray="5 5" fill={warm} fillOpacity={.1}/>
    {Math.abs(A-E)>14&&<g {...spot('midpoint',(zh?'中点 ':'Midpoint ')+fmt((a.initial+a.quantity)/2)+' · ¥'+fmt((a.a+a.b)/2))}>
      <path d={`M${(A+E)/2} ${Y((a.a+a.b)/2)-5}l5 5l-5 5l-5 -5Z`} fill={warm} stroke={paper}/>
    </g>}
    <Pin x={A} y={Y(a.a)} id="from" word={`¥${fmt(a.a)} · ${fmt(a.initial)}`} outline r={8}/>
    <Pin x={E} y={Y(a.b)} id="to" word={`¥${fmt(a.b)} · ${fmt(a.quantity)}`} r={6}/>
    <Tag x={L} y={B+22} size={16} anchor="start">{zh?'需求量（份）':'Units'}</Tag>
    <Tag x={w-45} y={B+22} size={16} anchor="end" color={muted}>○ {fmt(a.initial)}　● {fmt(a.quantity)}</Tag>
    {[[a.dp,blue],[a.dq,teal]].map(([amount,color],i)=>{
      const y=B+52+i*32,x=w*.59,n=Number(amount),txt=i?zh?'量':'Units':zh?'价':'Price'
      return <g key={i}>
        <Tag x={w*.34} y={y+5} anchor="end" color={String(color)} size={16}>{txt} {fmt(n*100,2)}%</Tag>
        <Guide x={x} y={y-12} u={x} v={y+12} color={muted} dash={false}/>
        <Arrow x1={x} y1={y} x2={x+w*.16*n} y2={y} color={String(color)} width={5}/>
      </g>
    })}
    <Drag cx={A} cy={Y(a.a)} control="a" value={(_,y)=>price(y)} at="end"/>
    <Drag cx={E} cy={Y(a.b)} control="b" value={(_,y)=>price(y)} at="end"/>
  </g>
}
function Real({p,t,compact,zh,focus}:SceneProps){
  const a=balance(p,t),w=compact?400:640,h=compact?400:320,L=78,U=w-L-42,B=h-66,year=p.years!,last=balance(p,5)
  const min=Math.min(last.real,p.cash!),max=Math.max(last.real,last.nominal,p.cash!)
  const pad=Math.max((max-min)*.12,p.cash!*.1)
  const low=Math.max(0,Math.floor(min-pad)),high=Math.ceil(max+pad)
  const X=(j:number)=>L+j/year*U,Y=(v:number)=>B-(B-77)*(v-low)/(high-low),knob=X(a.year)
  return <g>
    <Tag x={L} y={28} anchor="start" size={17} color={blue} strong>{zh?'● 账面金额':'● Balance'}</Tag>
    <Tag x={w-L} y={28} anchor="end" size={17} color={teal} strong>{zh?'□ 实际购买力':'□ Real value'}</Tag>
    <Tag x={w/2} y={55} color={muted} size={16}>{zh?'起初':'Initial'} ¥{fmt(p.cash!)}　{zh?'物价':'Prices'} × {fmt(a.index,3)}</Tag>
    <path d={`M${L} 69V${B}H${L+U}`} fill="none" stroke={muted}/>
    {[low,high].map(value=><Tag key={value} x={L-8} y={Y(value)+5} color={muted} anchor="end" size={15}>¥{value}</Tag>)}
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
    <Tag x={w/2} y={h-10} color={muted} size={16}>{focus==='nominal'?zh?'虚线按起初的物价算':'Dashed · in initial prices':(zh?'账面 ':'Balance ')+'¥'+fmt(a.nominal,2)}</Tag>
    <Drag cx={knob} cy={Y(a.nominal)} control="time" value={x=>5*Math.round((x-L)*year/U)/year}/>
    <Drag cx={knob} cy={Y(a.real)} control="time" value={x=>5*Math.round((x-L)*year/U)/year}/>
  </g>
}
function Repay({p,t,compact,zh}:SceneProps){
  const a=loan(p,t),w=compact?400:640,h=compact?400:320,L=44,n=p.periods!,U=w-L*2,step=U/n
  const B=h-83,top=99,X=(i:number)=>L+(i+.5)*step,knob=a.k?X(a.k-1):L
  return <g>
    <Tag x={w/2} y={29} strong>{zh?'每期还':'Payment'}　¥{fmt(a.payment,2)}</Tag>
    <Tag x={w/2} y={62} color={teal} size={17}>{zh?'上段是利息':'Interest on top'}　¥{fmt(a.part?.interest??0,2)}</Tag>
    {a.rows.map((r,i)=>{
      const x=X(i),wide=step*.72,part=(B-top)*r.interest/a.payment
      const word=zh?`第 ${i+1} 期，本金 ¥${fmt(r.principal,2)}，利息 ¥${fmt(r.interest,2)}`
        :`Period ${i+1}, principal ¥${fmt(r.principal,2)}, interest ¥${fmt(r.interest,2)}`
      return <g key={i} opacity={i===a.k-1?1:i<a.k?.6:.18} {...spot('period'+i,word)}>
        <rect x={x-wide/2} y={top} width={wide} height={part} fill={teal}/>
        <rect x={x-wide/2} y={top+part} width={wide} height={B-top-part} fill={blue}/>
        <path d={`M${x-wide/2} ${top+part}h${wide}`} stroke={paper} strokeWidth={1.5}/>
        {(i===0||i===n-1||n<=9)&&<Tag x={x} y={B+26} size={16}>{i+1}</Tag>}
      </g>
    })}
    <Guide x={L} y={B+51} u={L+U} v={B+51} width={4} color={faint} dash={false}/>
    <Pin x={knob} y={B+51} outline r={7} id="period" word={(zh?'还款期 ':'Period ')+a.k}/>
    <Drag cx={knob} cy={B+51} control="time" value={x=>5*(Math.floor((x-L)/step)+1)/n}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={frontier:Frontier,market:Market,ceiling:Ceiling,elasticity:Elasticity,purchasing:Real,repay:Repay}
