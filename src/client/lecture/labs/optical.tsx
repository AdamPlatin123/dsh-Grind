import type {ComponentType} from 'react'
import {pairSlit,interferenceAt,singleAt,doubleAt,polar} from '../../../model/lecture/labs/optical.js'
import {photon,boost} from '../../../model/lecture/labs/optical-frames.js'
import {Tag,Arrow,Drag,Pin,Guide,spot,seq,poly,PlaceOnAxis,useMark,waitingForMark,blue,teal,warm,ink,muted,faint,paper,amber,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {plane,space,clean,FreePoint,Axes} from './plot-paper.js'

// 横轴 sin θ。远处围绕探针局部放大，避免稀疏采样把高线数光栅画出假的宽峰。
function Slits({name,p,t,zh,compact,counterpart:q}:SceneProps){
  const pair=name==='twoslit',{w,h}=space(compact),a=pair?doubleAt(p,t):singleAt(p,t)
  const period=(b:typeof p)=>b.wavelength!/1000/(pair?b.spacing!:b.count===1?b.width!:b.width!+b.gap!)
  const unit=period(p),n=pair?2:p.count!
  const spanFor=(b:typeof p)=>{
    const u=period(b)
    if(pair)return 2.25*u
    if(b.count!>36)return 4*u/b.count!
    return Math.min(Math.max(.125,1.18*b.wavelength!/1000/b.width!),u*(b.count===1?5:7))
  }
  const same=q&&Math.min(unit,period(q))*3>=Math.max(unit,period(q))&&n<=36&&(q.count??2)<=36
  const span=Math.min(1,Math.max(spanFor(p),same?spanFor(q!):0))
  const zoom=Math.abs(a.s)>span||n>36||!!q&&!same
  const left=zoom?Math.max(-1,Math.min(1-2*span,a.s-span)):-span
  const g=plane(w,h,left,left+2*span,0,pair?4:1,{top:137,bottom:81,left:47,right:41})
  const {X,Y}=g
  const samples=Math.min(2500,Math.max(240,Math.ceil(span/unit*(pair?48:n*12))))
  const scale=pair?4:1,read=(s:number)=>pair?pairSlit(p,s).I:interferenceAt(p,s).I
  const point=zh?'拖光强探针':'Drag the detector'
  const phi=pair?doubleAt(p,t).phase:0
  const alt={...p,block:p.block?0:1},opposite=pair?pairSlit(alt,a.s).I:0
  const first=pair?0:singleAt(p,t).first
  const within=(s:number)=>s>=left&&s<=left+2*span
  const side=pair?(p.block?zh?'双缝':'Both':zh?'单缝':'One'):n===1?(zh?'首暗纹':'First zero'):(zh?'包络零点':'Envelope zero')
  const note=pair?side+'  I = '+clean(opposite,4):side+'  '+(first>1?'—':clean(first,4))
  const multi=pair||n===1?null:singleAt(p,t)
  const intensity=multi?(zh?'缝间 × 包络   ':'Array × envelope   ')+clean(multi.gain,4)+' × '+clean(multi.envelope,4)+
    (a.I===0||a.I===1?' = ':' ≈ ')+clean(a.I,4)
    :'θ  '+clean(a.degree,4)+'°　·　I  '+clean(a.I,5)
  const title=pair?(zh?'光程差 ':'Path gap ')+clean(doubleAt(p,t).delta,5)+' nm':
    (zh?'缝宽 ':'Slit ')+clean(p.width!,4)+' µm  ·  N = '+n+(multi?'  ·  θ '+clean(a.degree,4)+'°':'')
  const x0=w*.09,x1=x0+29,y0=34,x2=x1+29*Math.cos(phi),y2=y0-29*Math.sin(phi)
  return <g>
    {pair&&<g {...spot('phasor',zh?'两束光的振幅相加':'Adding amplitudes')}>
      <Arrow x1={x0} y1={y0} x2={x1} y2={y0} color={teal}/>
      {!p.block&&<Arrow x1={x1} y1={y0} x2={x2} y2={y2} color={warm} dashed width={2.5}/>}
      <Arrow x1={x0} x2={p.block?x1:x2} y1={y0+7} y2={p.block?y0+7:y2+7} color={blue} width={2.3}/>
    </g>}
    <Label x={w*(pair?.64:.5)} y={23} width={w*(pair?.65:.92)} text={title} id="optical" size={17} tone={ink}/>
    <Label x={w*(pair?.64:.5)} y={52} width={w*(pair?.65:.94)} text={intensity} tone={blue} strong id="intensity"/>
    <g {...spot('strip',zh?'屏上相对亮度':'Relative brightness')}>
      {seq(180).map(i=>{
        const s=g.u(g.l+(i+.5)*(g.r-g.l)/180)
        return <rect key={i} x={g.l+i*(g.r-g.l)/180} y={75} width={(g.r-g.l)/180+.2} height={25} fill={blue} opacity={read(s)/scale}/>
      })}
    </g>
    {pair?<g {...spot('compare',note)}>
      <polyline points={poly(samples,f=>{const s=left+2*span*f;return [X(s),Y(pairSlit(alt,s).I)]})}
        fill="none" stroke={warm} strokeWidth={1.9} strokeDasharray="5 5"/>
      <Guide x={w*.142} y={116} u={w*.142+22} v={116} color={warm}/>
    </g>:<g {...spot('zeros',note)}>
      {[-first,first].filter(within).map(u=><Guide key={u} x={X(u)} y={g.t} u={X(u)} v={g.b} color={teal}/>)}
      {within(first)&&within(-first)&&<path d={`M${X(-first)} 137v-6H${X(first)}v6`}
        stroke={teal} strokeWidth={2.2} fill="none"/>}
      {n>1&&Math.abs(singleAt(p,t).v-Math.round(singleAt(p,t).v))<1e-7&&
        <Guide x={X(a.s)} y={Y(singleAt(p,t).gain)} u={X(a.s)} v={Y(a.I)} color={warm} width={5}/>}
    </g>}
    <Label x={pair?w*.326:w*.26} y={121} width={pair?w*.33:w*.43} text={note} size={16} tone={pair?warm:teal}/>
    <Label x={w*.747} y={121} width={w*.445} size={16} text={'sin θ = '+clean(a.s,5)} tone={teal}/>
    <Guide x={g.l} y={g.b} u={g.r} v={g.b} color={muted} dash={false}/>
    <Guide x={g.l} y={g.t} u={g.r} v={g.t} color={faint}/>
    {[0,scale].map(i=><Tag key={i} x={25} y={Y(i)+5} size={16} color={muted}>{i}</Tag>)}
    {[left,left+span,left+2*span].map((s,i)=>
      <Label key={i} x={X(s)} y={g.b+22} width={80} text={clean(s,zoom?6:4)} size={16} tone={muted}/>)}
    <Label x={w*.5} y={g.b+44} width={130} text={zoom?(zh?'局部 sin θ':'Zoom · sin θ'):'sin θ'} size={16} tone={muted}/>
    {!pair&&<polyline points={poly(samples,f=>{const s=left+2*span*f;return [X(s),Y(interferenceAt(p,s).envelope)]})}
      stroke={warm} strokeWidth={2.3} strokeDasharray="6 4" fill="none" {...spot('envelope',zh?'单缝包络':'Single-slit envelope')}/>}
    <polyline points={poly(samples,f=>{const s=left+2*span*f;return [X(s),Y(read(s))]})}
      stroke={blue} fill="none" strokeLinejoin="round" strokeWidth={2.6} {...spot('fringe',zh?'光强曲线':'Intensity curve')}/>
    <Guide x={X(a.s)} y={68} u={X(a.s)} v={101} color={teal} dash={false} width={3}/>
    <Guide x={X(a.s)} y={g.t} u={X(a.s)} v={g.b} color={teal} dash={false} width={2}/>
    {pair&&<Pin x={X(a.s)} y={Y(opposite)} id="other" word={note} color={warm} r={4}/>}
    <Pin x={X(a.s)} y={Y(a.I)} id="sensor" word={point+' · '+clean(a.I,5)} outline color={teal}/>
    <Drag cx={X(a.s)} cy={Y(a.I)} control="degree" at="end" fixed value={x=>Math.asin(Math.min(1,Math.max(-1,g.u(x))))*180/Math.PI} label={point}/>
    {pair?<Options x={w*.15} y={h-12} w={w*.7} selected={p.block!} control="block" at="keep" items={zh?['两缝开','挡一条']:['Both open','Block one']}/>:
      [1,4,12].map((v,i)=><g key={v}>
        <Label x={w*(i+.5)/3} y={h-12} width={w*.29} text={'N = '+v} tone={n===v?blue:muted} size={17} strong={n===v}/>
        <Tap x={w*(i+.5)/3} y={h-15} h={30} w={w*.3} label={'N = '+v} control="count" value={v} at="keep"/>
      </g>)}
  </g>
}
function Malus({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=polar(p,t),mark=useMark(),wait=waitingForMark(mark)
  const r=Math.min(43,w*.115),y=h*.37,step=w*.325,pred=mark?.value??0
  const X=(i:number)=>w/2+step*(i-1),bar=()=>y+r+12,ax=(v:number)=>35+v*(w-70)/100,b=h-74
  return <g>
    <Label x={w/2} y={20} width={w-20} text={wait?zh?'标出末片后的光强':'Mark output intensity':
      (zh?'第 1 片后为 100%':'100% after the first sheet')} size={17} tone={muted}/>
    {[0,1].map(i=>{
      const power=i?a.i:1,progress=Math.max(0,Math.min(1,t-i))
      return <g key={i}>
        <Guide x={X(i)+r} u={X(i+1)-r} y={y} v={y} color={faint}/>
        {!wait&&<Guide x={X(i)+r} u={X(i)+r+(step-2*r)*progress} y={y} v={y}
          color={amber} width={power*13} dash={false}/>}
      </g>
    })}
    {[0,a.a,a.b].map((theta,i)=>{
      const x=X(i),angle=theta*Math.PI/180,dx=r*Math.cos(angle),dy=-r*Math.sin(angle),blank=i===1&&!a.insert
      const v=i===0?1:i===1?a.i:a.out,word=blank?zh?'已抽出':'Removed':theta+'°'
      const prev=i===2&&a.insert?a.a*Math.PI/180:0
      const amp=r*.82*(i===2&&a.insert?Math.cos(prev):1)
      const u=x+amp*Math.cos(prev),v0=y-amp*Math.sin(prev)
      const factor=amp*Math.cos(prev-angle)/r
      return <g key={i}>
        <g {...spot('filter'+i,word)}>
          <circle cx={x} cy={y} r={r} stroke={blank?faint:muted} strokeDasharray={blank?'6 4':undefined} strokeWidth={2} fill={paper}/>
          {!blank&&<Guide x={x-dx} y={y-dy} u={x+dx} v={y+dy} color={i===1?teal:blue} width={3.4} dash={false}/>}
          <Label x={x} y={y-r-10} width={step-8} text={word} tone={i===1?teal:ink}/>
        </g>
        {!wait&&!blank&&t>=i&&<g {...spot('project'+i,zh?'电场在透光轴上的投影':'Field projected on the axis')}>
          {i>0&&<g>
            <Arrow x1={x} y1={y} x2={u} y2={v0} color={warm} width={2.4} dashed/>
            <Guide x={u} y={v0} u={x+dx*factor} v={y+dy*factor} color={muted}/>
          </g>}
          <Arrow x1={x} y1={y} x2={x+dx*factor} y2={y+dy*factor} color={ink} width={4}/>
        </g>}
        {!wait&&i>0&&!blank&&<g>
          <Pin x={x+dx} y={y+dy} word={word} id={'angle'+i} color={i===1?teal:blue} r={6}/>
          <Drag control={i===1?'middle':'last'} cx={x+dx} cy={y+dy} value={(u,v)=>Math.atan2(y-v,u-x)*180/Math.PI} at="end" fixed/>
        </g>}
        {(i===0||!wait&&t>=i)&&<g>
          <rect x={x-r} y={bar()} width={2*r} height={7} rx={3} fill={faint}/>
          <rect x={x-r} y={bar()} width={2*r*v} height={7} rx={3} fill={blue}/>
          <Label x={x} y={bar()+30} width={step-6} id={'read'+i} text={clean(100*v,4)+'%'} size={17} tone={blue} strong/>
        </g>}
      </g>
    })}
    {!wait&&!mark&&<Label x={w/2} y={45} width={w-12} size={16} tone={muted}
      text={zh?'虚箭头入射，实箭头透过':'Dashed input · solid projection'}/>}
    <Guide x={ax(0)} u={ax(100)} y={b} v={b} color={muted} dash={false}/>
    {[0,25,50,75,100].map(v=><Tag x={ax(v)} y={b+30} key={v} size={15} color={muted}>{v}%</Tag>)}
    {mark&&(mark.set||mark.value!==undefined)&&<circle data-mark="" cx={ax(pred)} cy={b} r={12} fill="none" stroke={warm} strokeDasharray="5 3" strokeWidth={2.6} {...spot('guess',mark.describe(pred))}/>}
    {!wait&&t>=2&&<path data-answer="" fill={blue} d={`M${ax(a.out*100)} ${b-9}l9 9-9 9-9-9Z`}/>}
    <PlaceOnAxis x={24} y={b-20} width={w-48} height={50} zero={35} unit={(w-70)/100}/>
    {!wait&&<Options x={w*.06} w={w*.88} y={h-12} items={zh?['抽出中间片','插入中间片']:['Remove middle','Insert middle']} control="insert" selected={p.insert!}/>}
  </g>
}
// 两组惯性系看同一发光、反射、返回。按长度比作图，镜子的宽度只作标记。
function Clock({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=photon(p,t),mid=w*.34
  const x0=mid*.51,x1=(w+mid)/2,top=66,bottom=h-103
  const other=counterpart?photon(counterpart,4):a
  const s=Math.min((bottom-top)/Math.max(a.h,other.h),(w-mid-70)/Math.max(Math.abs(a.dx),Math.abs(other.dx),.01*a.h))
  const span=s*a.h,y0=(top+bottom+span)/2,y1=y0-span
  const read=(v:number)=>clean(v*1e9,5)+' ns',now=t<2?t:4-t
  return <g>
    <Guide x={mid} y={7} u={mid} v={h-41} color={faint}/>
    {[false,true].map((lab,i)=>{
      const center=lab?x1:x0,dx=lab?a.dx*s:0,start=center-dx/2,x=lab?start+a.x*s:center
      const y=y0-a.y*s,time=lab?a.time:a.proper
      const word=lab?zh?'地面看':'Lab frame':zh?'随钟看':'Rider'
      return <g key={i}>
        <Label x={center} y={24} width={mid-12} text={word} size={17} tone={muted}/>
        <Label x={center} y={48} width={lab?w-mid-8:mid-8} size={17} tone={blue}
          text={clean(lab?a.travel:a.proper*299792458,5)+' m'}/>
        {lab&&<g {...spot('triangle',zh?'光路、镜距与横移':'Light path, separation and shift')}>
          <path d={`M${start} ${y0}H${x}V${y}${t>2?'L'+center+' '+y1:''}Z`} fill={teal} opacity=".13"/>
          <path d={`M${start} ${y0}H${x}V${y}`} fill="none" stroke={teal} strokeWidth={2} strokeDasharray="5 3"/>
          <Label x={center} y={h-78} width={w-mid-12} size={16} tone={teal}
            text={(zh?'镜子横移 ':'Mirror shift ')+clean(a.x,4)+' m'}/>
        </g>}
        <path d={`M${start} ${y0}L${center} ${y1}L${start+dx} ${y0}`} stroke={muted} strokeWidth={1.6} strokeDasharray="5 4" fill="none"/>
        <path d={`M${start} ${y0} ${t>2?`L${center} ${y1}`:''}L${x} ${y}`} fill="none" stroke={blue} strokeWidth={3.2}/>
        {[y0,y1].map((v,j)=><Guide key={j} x={x-23} y={v} u={x+23} v={v} color={ink} width={4} dash={false}/>)}
        <Pin x={x} y={y} id={'photon'+i} word={word+' · '+read(time)} color={warm} r={8}/>
        <Guide x={center-mid*.36} u={center+mid*.36} y={h-38} v={h-38} color={faint} width={5} dash={false}/>
        <Guide x={center-mid*.36} u={center-mid*.36+mid*.72*time/Math.max(a.period,other.period)}
          y={h-38} v={h-38} color={blue} width={5} dash={false}/>
        <Label x={center} y={h-55} width={mid-12} text={read(time)} tone={blue} strong id={'tick'+i}/>
        <Drag label={zh?'沿光路拖光点':'Drag along the path'} cx={x} cy={y} control="time"
          value={(u,v)=>Math.abs(dx)>span?4*(u-start)/dx:t<2?now+2*(y-v)/span:4-now-2*(y-v)/span}/>
      </g>
    })}
    {[0,.6,.8].map((v,i)=><g key={i}>
      <Tag x={w*(i+.5)/3} y={h-13} color={v===p.beta?blue:muted} strong={v===p.beta} size={17}>{v}c</Tag>
      <Tap x={w*(i+.5)/3} y={h-18} w={w*.31} h={34} label={v+'c'} control="beta" value={v} at="keep"/>
    </g>)}
  </g>
}
function Simultaneous({p,t,compact,zh,counterpart}:SceneProps){
  const {w,h}=space(compact),a=boost(p,t),m=1.16*Math.max(Math.abs(a.x),Math.abs(a.u),Math.abs(counterpart?.dx??0),Math.abs(counterpart?.dt??0),1)
  const g=plane(w,h,-m,m,-m,m,{equal:true,top:66,bottom:87}),{X,Y}=g
  const x=X(a.x),y=Y(a.u),zero=Y(a.bound)
  const word=zh?'B 的新时刻':'New time of B',reverse=zh?'反向运动':'Reverse velocity'
  return <g>
    <Label x={w/2} y={24} width={w-12} text={word+'  '+clean(a.next,5)+' s'} id="dt" tone={blue} strong/>
    {[-1,1].map(i=><polygon key={i} points={`${X(0)},${Y(0)} ${g.l},${Y(i*m)} ${g.r},${Y(i*m)}`}
      fill={teal} opacity=".12" {...spot('cone'+i,zh?'光锥内部':'Inside the light cone')}/>)}
    <Axes g={g} x="" y=""/>
    <Tag x={g.r+31} y={Y(0)+6} size={16} color={muted}>x</Tag>
    <Tag x={g.l-34} y={g.t+6} size={16} color={muted}>ct ↑</Tag>
    {[-1,1].map(i=><Guide key={i} x={g.l} y={Y(-m*i)} u={g.r} v={Y(m*i)} color={muted}/>)}
    <g {...spot('sim',zh?'与 A 同时的事件':'Simultaneous with A')}>
      <Guide x={g.l} y={Y(-m*a.v)} u={g.r} v={Y(m*a.v)} color={blue} dash={false} width={2.5}/>
    </g>
    <Arrow x1={x} y1={zero} x2={x} y2={y} color={warm} width={3}/>
    <Label x={w*.5} y={h-64} width={w-14} size={17} tone={a.interval>=0?teal:muted}
      text={a.interval<0?(zh?'光锥外 · 可改变先后':'Outside cone · order can flip'):
        a.x===0&&a.u===0?(zh?'同一事件':'Same event'):(zh?'光锥内或边界 · 先后不变':'On or inside cone · fixed order')}/>
    <Pin x={x} y={zero} r={4} color={blue} id="same" word={zh?'与 A 同时':'Same time as A'}/>
    <Pin x={X(0)} y={Y(0)} id="A" word="A (0,0)" color={ink}/>
    <Tag x={X(0)+(a.x<0?14:-14)} y={Y(0)+43} size={16}>A</Tag>
    <Tag x={x+(a.x>=0?15:-15)} y={y-14} color={warm} strong>B</Tag>
    <FreePoint g={g} x={a.x} y={a.u} xkey="dx" ykey="dt" tone={warm} label={zh?'移动事件 B':'Move event B'}/>
    <Label x={w/2} y={h-40} width={w-10} size={16} text={'B   ('+clean(a.x,5)+' ls, '+clean(a.u,5)+' s)　　v/c  '+clean(a.v,4)}/>
    <Label x={w*.25} y={h-12} width={w*.45} text={reverse} tone={blue} size={17}/>
    <Tap x={w*.25} y={h-15} w={w*.43} h={28} control="beta" value={a.v?-p.beta!:.6} label={reverse}/>
    <Label x={w*.75} y={h-12} width={w*.45} text={zh?'地面同时':'Same ground time'} tone={blue} size={17}/>
    <Tap x={w*.75} y={h-15} w={w*.43} h={28} control="dt" value={0} label={zh?'地面同时':'Same ground time'}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={twoslit:Slits,grating:Slits,malus:Malus,lightclock:Clock,simultaneity:Simultaneous}
