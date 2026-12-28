import type {ComponentType} from 'react'
import {well,gaussian,stern} from '../../../model/lecture/labs/quantum.js'
import {transmission,expText} from '../../../model/lecture/labs/quantum-tunnel.js'
import {Tag,Drag,Pin,Guide,spot,seq,poly,useMark,waitingForMark,blue,teal,warm,ink,muted,faint,paper,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {plane,space,clean} from './plot-paper.js'
import {ProbabilityLine} from './quantum-mark.js'

function Well({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=well(p,t),e=55,z=h*.325,b=h-78
  const span=Math.min(1,14/a.n),lo=Math.max(0,Math.min(1-span,(a.hi+a.lo-span)/2))
  const l=60,r=w-36,X=(f:number)=>l+(r-l)*(f-lo)/span
  const amp=z-e,rise=b-z-amp-22,dots=Math.ceil(48*span*a.n)
  const L=Math.max(l,X(a.lo)),R=Math.min(r,X(a.hi))
  const start=Math.max(lo,a.lo),end=Math.min(lo+span,a.hi)
  const imag=(u:number)=>-Math.sin(a.n*Math.PI*u)*Math.sin(Math.PI*t/2)
  const nodes=seq(Math.ceil(span*a.n)+1).map(i=>(i+Math.ceil(a.n*lo))/a.n)
  return <g>
    <Label x={w*.245} y={22} width={w*.47} text={'E  '+clean(a.E,5)+' eV'} size={17} tone={muted} id="energy"/>
    <Label x={w*.73} y={22} width={w*.51} text={(zh?'选区 ':'Region ')+clean(100*a.probability,5)+'%'} size={18} tone={teal} strong id="interval"/>
    {span<1&&<Label x={w/2} y={45} width={w-15} size={16} tone={muted} text={(zh?'局部 ':'Zoom ')+clean(lo*100,6)+'% – '+clean((lo+span)*100,6)+'%'}/>}
    <rect x={L} y={e} width={R-L} height={b-e} fill={teal} opacity={.055}/>
    <Guide x={l} y={z} u={r} v={z} dash={false}/>
    <Guide x={l} y={b} u={r} v={b} dash={false}/>
    {[0,1].map(i=>i>=lo&&i<=lo+span&&<Guide key={i} x={X(i)} y={e} u={X(i)} v={b} color={ink} width={3} dash={false}/>)}
    <Tag x={29} y={z-9} size={16} color={blue}>Re ψ</Tag>
    <Tag x={29} y={z+21} size={16} color={warm}>Im ψ</Tag>
    <Guide x={10} y={z+29} u={48} v={z+29} color={warm} width={2}/>
    {nodes.map(u=>u>0&&u<1&&u<=lo+span&&<g key={u}>
      <Guide x={X(u)} u={X(u)} y={z} v={b} color={muted}/>
      {[z,b].map(y=><circle key={y} cx={X(u)} cy={y} r={4} fill={paper} stroke={ink} strokeWidth={2}/>)}
    </g>)}
    <polyline points={poly(dots,f=>[X(lo+span*f),z-amp*imag(lo+span*f)])} stroke={warm}
      strokeDasharray="6 4" fill="none" strokeWidth={2.6} {...spot('imag',zh?'波函数虚部':'Imaginary part')}/>
    <polygon points={L+','+b+' '+poly(dots,f=>{
      const u=start+(end-start)*f
      return [X(u),b-rise*a.density(u)*a.L/2]
    })+' '+R+','+b} fill={teal} opacity={.57}/>
    <Tag x={29} y={b-rise*.42} size={17} color={teal}>|ψ|²</Tag>
    <polyline points={poly(dots,f=>[X(lo+span*f),z-amp*a.real(lo+span*f)*Math.sqrt(a.L/2)])}
      stroke={blue} fill="none" strokeWidth={2.8} {...spot('real',zh?'波函数实部':'Real part of the wavefunction')}/>
    <polygon points={l+','+b+' '+poly(dots,f=>[X(lo+span*f),b-rise*a.density(lo+span*f)*a.L/2])+' '+r+','+b}
      stroke={teal} fill={teal} fillOpacity={.1} strokeWidth={2.2} {...spot('density',zh?'位置概率密度':'Position density')}/>
    {['left','right'].map((key,i)=>{
      const f=p[key]!/100,x=X(f),y=i?b:e
      if(f<lo||f>lo+span)return null
      return <g key={key}>
        <Guide x={x} y={e} u={x} v={b} color={warm}/>
        <Pin x={x} y={y} id={key} color={warm} r={7} outline word={'x = '+clean(f*a.L,4)+' nm'}/>
        <Drag cx={x} cy={y} control={key} value={u=>100*(lo+span*(u-l)/(r-l))} fixed/>
      </g>
    })}
    <Label x={w/2} y={b+26} width={w-10} text={'x   '+clean(a.lo*a.L,5)+' – '+clean(a.hi*a.L,5)+' nm'} tone={muted} size={16}/>
    {[1,2,3,4].map((n,i)=><g key={n}>
      <Tag x={w*(i+.5)/4} y={h-14} color={n===a.n?blue:muted} size={17} strong={n===a.n}>n = {n}</Tag>
      <Tap x={w*(i+.5)/4} y={h-20} label={'n = '+n} control="level" value={n} at="keep" w={w*.23} h={36}/>
    </g>)}
  </g>
}
function Tunnel({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=transmission(p,t)
  const peer=counterpart&&transmission(counterpart,t)
  const extent=1.35*Math.max(a.w,counterpart?.width??0,.05)
  const g=plane(w,h,0,extent,0,Math.max(a.E,a.V,peer?.V??0,peer?.E??0)*1.2,{left:70,right:20,top:53,bottom:h*.54})
  const {X,Y}=g,x1=X(a.w),x=X(a.x),data=a.values.map(y=>y/Math.LN10)
  const values=peer?data.concat(peer.values.map(v=>v/Math.LN10)):data
  const lo=Math.min(-.2,...values),hi=Math.max(0,...values),b=h-66,y0=g.b+42
  const D=(v:number)=>b-(v-lo)/(hi-lo)*(b-y0),ramp=zh?'下坡 256 阶':'256 steps'
  const L=zh?'拖动势垒宽度和高度':'Change width and height',txt='T  '+expText(a.logT)
  return <g>
    <Label x={w*.24} y={23} width={w*.46} text={txt} tone={teal} strong id="transmission"/>
    <Label x={w*.73} y={23} width={w*.5} text={'R  '+(a.R<1e-24?'≈0':clean(a.R,5))} tone={muted} id="reflection"/>
    <g {...spot('flux','T + R = 1')}>
      <rect x={g.l} y={34} width={(g.r-g.l)*a.T} height={11} fill={teal}/>
      <rect x={g.l+(g.r-g.l)*a.T} y={34} width={(g.r-g.l)*(1-a.T)} height={11} fill={muted} opacity={.46}/>
      <Guide x={g.l+(g.r-g.l)*a.T} u={g.l+(g.r-g.l)*a.T} y={31} v={48} color={ink} dash={false} width={2}/>
    </g>
    <Guide x={x} y={g.b} u={x} v={g.t} color={muted}/>
    <circle cx={x} cy={Y(a.E)} r={6} fill={blue} stroke={paper} strokeWidth={2}/>
    <Guide x={g.l} y={g.b} u={g.r} v={g.b} dash={false}/>
    <polygon points={`${X(0)},${g.b} ${X(0)},${Y(a.V)} ${x1},${a.ramp?g.b:Y(a.V)} ${x1},${g.b}`}
      fill={warm} fillOpacity={.12} stroke={warm} strokeWidth={2.1} {...spot('V','V = '+a.V+' eV')}/>
    <Guide x={g.l} y={Y(a.E)} u={g.r} v={Y(a.E)} color={blue} width={2}/>
    <Tag x={26} y={Y(a.E)+5} size={17} color={blue}>E</Tag>
    <Label x={w*.28} y={g.b+21} width={w*.48} text={clean(a.w,5)+' nm'} tone={warm} size={16}/>
    <Label x={w*.74} y={g.b+21} width={w*.47} text={'V₀  '+clean(a.V,4)+' eV'} tone={warm} size={16}/>
    <Guide x={x1} u={x1} y={y0} v={b} color={faint}/>
    <Pin x={x1} y={Y(a.V)} color={warm} id="width" word={L} outline/>
    <Drag cx={x1} cy={Y(a.V)} control="width" vertical={{control:'top',value:(_,v)=>g.v(v)}} value={g.u} fixed label={L}/>
    <Tag x={32} y={y0+4} size={16} color={muted}>log₁₀ ρ</Tag>
    <Label x={33} y={b+4} text={clean(lo,3)} width={62} size={16} tone={muted}/>
    <Guide x={g.l} u={g.r} y={b} v={b} color={faint} dash={false}/>
    <Guide x={g.l} u={g.r} y={D(0)} v={D(0)} color={muted}/>
    {!a.unresolved?<polyline points={data.map((v,i)=>X(i*a.w/a.slices)+','+D(v)).join(' ')} stroke={teal} strokeWidth={2.8} fill="none"
      {...spot('density',zh?'势垒内相对概率密度的常用对数':'Base-10 log relative density')}/>:
      <Label x={w*.51} y={(b+y0)/2+4} text={zh?'波长太短，只标采样点':'Short wavelength · probe only'} width={w*.65} tone={muted} size={16}/>}
    <Guide x={x} u={x} y={g.b+28} v={b} color={muted}/>
    <Pin x={x} y={D(data[a.j]!)} id="here" word={'|ψ|² '+expText(a.here)} color={teal}/>
    {a.w>0&&<Drag cx={x} cy={D(data[a.j]!)} control="time" value={u=>4*g.u(u)/a.w}/>}
    <Label x={w/2} y={b+23} width={w-18} text={'x  '+clean(a.x,5)+' nm　·　ρ  '+expText(a.here)} size={17} tone={teal}/>
    <Options x={w*.12} y={h-11} w={w*.76} selected={p.shape!} control="shape" at="keep" items={[zh?'平顶':'Flat',ramp]}/>
  </g>
}
function WavePacket({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=gaussian(p,t),q=counterpart&&gaussian(counterpart,t),z=gaussian(p,0)
  const initial=counterpart&&gaussian(counterpart,0)
  const heightUnit=(sd:number,other:number,base:number,peerBase:number)=>
    Math.max(Math.min(sd,other)/4,Math.min(.5,base,peerBase))
  const beyond=heightUnit(a.dx,q?.dx??a.dx,z.dx,initial?.dx??z.dx)>z.dx
  const l=36,r=w-l,Y=[h*.425,h*.832],amp=h*.24
  return <g>
    <Label x={w/2} y={21} width={w-15} text={'Δx Δp / ℏ   '+clean(a.product,5)} strong id="product"/>
    {[false,true].map((mom,i)=>{
      const mean=mom?a.k:a.x,sd=mom?a.dk:a.dx,base=mom?z.dk:z.dx,other=mom?q?.dk:q?.dx
      const broad=Math.max(sd,other??sd)
      // 常见的 0.5 和 1 用同一视窗；极端输入以并排两图的共同范围定标。
      const max=3.4*(broad<.12?broad:Math.max(1,broad)),X=(v:number)=>w/2+(r-l)*v/(2*max),b=Y[i]!
      const unit=heightUnit(sd,other??sd,base,(mom?initial?.dk:initial?.dx)??base)
      const cut=base>=unit?0:base*Math.sqrt(2*Math.log(unit/base))
      const V=(v:number,s:number)=>b-amp*unit/s*Math.exp(-.5*(v/s)**2)
      const label=mom?'Δp / ℏ   '+clean(sd,4)+' nm⁻¹':'Δx   '+clean(sd,4)+' nm'
      const center=mom?'⟨p⟩ / ℏ  '+clean(mean,4):'⟨x⟩   '+clean(mean,4)+' nm'
      const tone=mom?warm:blue
      return <g key={i}>
        <Label x={w*.25} y={b-amp-14} text={label} width={w*.49} size={17} tone={tone} strong id={'spread'+i}/>
        <Label x={w*.745} y={b-amp-14} text={center} width={w*.48} size={16} tone={muted}/>
        <Guide x={l} u={r} y={b} v={b} color={muted} dash={false}/>
        <Guide x={X(0)} u={X(0)} y={b-amp} v={b} color={faint}/>
        <polygon points={X(-sd)+','+b+' '+poly(80,f=>{
          const v=(2*f-1)*sd
          return [X(v),V(v,sd)]
        })+' '+X(sd)+','+b} fill={tone} opacity={.24} {...spot('interval'+i,'±σ')}/>
        {!mom&&[-1,1].map(dir=><polyline key={dir} fill="none" points={poly(60,f=>{
          const v=dir*(cut+f*(Math.min(max,cut+3.4*base)-cut))
          return [X(v),V(v,base)]
        })} stroke={muted} strokeDasharray="5 5" strokeWidth={2.1}/>)}
        <polyline points={poly(140,f=>{const v=2*(f-.5)*Math.min(max,5*sd);return [X(v),V(v,sd)]})} stroke={tone} strokeWidth={2.7} fill="none"/>
        <Guide x={X(-sd)} u={X(sd)} y={b} v={b} color={tone} dash={false} width={4}/>
        {[-1,1].map(k=><Guide key={k} x={X(k*sd)} y={b+4} u={X(k*sd)} v={Math.min(b-8,V(sd,sd))} color={tone} width={1.9}/>)}
        {[-max,0,max].map(v=><Label key={v} x={X(v)} y={b+20} width={68} text={clean(v,3)} tone={muted} size={16}/>)}
        {!mom&&<g>
          <Pin x={X(base)} y={Math.max(b-amp,V(base,base))} id="width" color={blue} word={'σ₀ '+clean(base)+' nm'} outline/>
          <Drag cx={X(base)} cy={Math.max(b-amp,V(base,base))} control="sigma" value={x=>(x-w/2)*2*max/(r-l)} fixed at="start"/>
        </g>}

      </g>
    })}
    <Label x={w/2} y={h-12} width={w-12} text={beyond?
      (zh?'初态虚线的峰超出纵轴':'The dashed initial peak is off scale'):
      (zh?'阴影是平均值左右各一个标准差':'Shading extends one σ either side of the mean')} size={16} tone={muted}/>
  </g>
}
function Spin({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=stern(p),mark=useMark(),wait=waitingForMark(mark)
  const center=h*.415,x0=w*.1,x1=w*.45,x2=w*.835,dy=h*.14,y1=center-dy,y2=center+dy
  const stream=(xx:number,yy:number,x:number,y:number,value:number,color:string,k:string,dashed=false)=>{
    if(value<=0)return null
    return <path key={k} d={`M${xx} ${yy}C${(xx+x)/2} ${yy} ${(xx+x)/2} ${y} ${x} ${y}`}
      stroke={color} opacity={.76} strokeWidth={2+value*10} strokeDasharray={dashed?'6 4':undefined} fill="none"
      {...spot(k,k+' · '+clean(value*100,4)+'%')}/>
  }
  const view=t>=1&&!wait,out=t>=2&&!wait
  const keep=zh?['不测','两路','只留 +','只留 −']:['Bypass','Both','Only +','Only −']
  return <g>
    <Label x={x0} y={26} width={w*.19} text="+z" size={18} strong/>
    <Label x={x1} y={26} width={w*.41} text={keep[a.mode]!+(a.mode?' · '+a.a+'°':'')} size={17}/>
    <Label x={x2} y={26} width={w*.31} text={(zh?'末端 ':'Final ')+a.b+'°'} size={17}/>
    <Pin x={x0} y={center} id="input" word="+z 100%" r={9}/>
    <Tag x={x0} y={center+31} color={muted} size={16}>100%</Tag>
    {view&&(a.mode?<g>
      {stream(x0,center,x1,y1,a.first,blue,'+')}
      {stream(x0,center,x1,y2,1-a.first,teal,'−',true)}
      {out&&<g>
        {stream(x1,y1,x2,y1,a.plusA,blue,'+ → +')}
        {stream(x1,y1,x2,y2,a.minusA,blue,'+ → −')}
        {stream(x1,y2,x2,y1,a.plusB,teal,'− → +',true)}
        {stream(x1,y2,x2,y2,a.minusB,teal,'− → −',true)}
      </g>}
    </g>:<g>
      {stream(x0,center,x1,center,1,blue,'+z')}
      {out&&stream(x1,center,x2,y1,a.plus,blue,'+z → +')}
      {out&&stream(x1,center,x2,y2,a.minus,blue,'+z → −')}
    </g>)}
    {[y1,y2].map((y,i)=>{
      const v=i?a.down:a.up,q=i?a.minus:a.plus,s=i?'−':'+',off=i?a.mode===2:a.mode===3
      return <g key={i}>
        {a.mode>0&&<g>
          <Pin x={x1} y={y} id={'axis'+i} word={s} color={off?warm:i?teal:blue} r={7} outline/>
          <Label x={x1} y={y+(i?29:-17)} width={w*.32} text={s+(off?' ×':view?'  '+clean(100*v,4)+'%':'')} size={17} tone={off?warm:i?teal:blue}/>
        </g>}
        <Pin x={x2} y={y} id={'detector'+i} word={s} color={ink} r={8} outline={!out||!q}/>
        <Label x={x2} y={y+(i?29:-17)} width={w*.3} text={s+(out?'   '+clean(q*100,4)+'%':'')} size={18} tone={i?muted:blue} strong={!i}/>
      </g>
    })}
    {out&&<g {...spot('sum',zh?'末端正号占入射的比例':'Final + share of input')}>
      {a.mode>0&&<g>
        <Label x={w*.25} y={h-95} width={w*.48} size={17} tone={blue} text={'+ → +　'+clean(100*a.plusA,4)+'%'}/>
        <Label x={w*.75} y={h-95} width={w*.48} size={17} tone={teal} text={'− → +　'+clean(100*a.plusB,4)+'%'}/>
      </g>}
      <rect x={34} y={h-81} width={(w-68)*a.plusA} height={10} fill={blue}/>
      <rect x={34+(w-68)*a.plusA} y={h-81} width={(w-68)*a.plusB} height={10} fill={teal}/>
      {a.plusA>0&&a.plusB>0&&<path d={`M${34+(w-68)*a.plusA} ${h-84}v16`} stroke={paper} strokeWidth={2}/>}
    </g>}
    {!out&&!wait&&<Label x={w/2} y={h-95} width={w-12} size={17} text={
      (zh?'预计末端 +　':'Expected +　')+clean(100*a.plus,5)+'%'}/>}
    <ProbabilityLine w={w} y={h-76} answer={out?100*a.plus:undefined}/>
    {!wait&&<Options x={0} y={h-15} w={w} control="keep" selected={p.keep!} items={keep}/>}
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={boxwell:Well,tunneling:Tunnel,packet:WavePacket,spinpath:Spin}
