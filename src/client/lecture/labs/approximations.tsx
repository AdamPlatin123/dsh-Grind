import type {ComponentType} from 'react'
import {unilateral,spectrumName,multiresolution,elements} from '../../../model/lecture/labs/approximations.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Guide,Tag,Pin,Drag,spot,seq,useMark,waitingForMark,PlaceOnAxis,blue,teal,warm,ink,muted,faint,paper,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {Axes,plane,space} from './plot-paper.js'
import {Voronoi,Branches} from './approximations-cells.js'

function Shift({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=unilateral(p),r=Math.min(w*.18,h*.14)/Math.max(1,a.r/1.03,(counterpart?.radius??0)/1.03)
  const x=w*.26,y=h*.32,s=w*.748,bw=w*.455,X=x+a.re*r,Y=y-a.im*r
  const base=h*.884,unit=h*.112/Math.max(1,a.r,counterpart?.radius??0)
  const phasor=(cx:number,cy:number,angle:number,radius:number,color:string)=>{
    if(!radius)return <Tag x={cx} y={cy+5} size={15} color={muted}>0</Tag>
    const len=10
    return <g transform={`translate(${cx} ${cy}) rotate(${-angle*180/Math.PI})`}>
      <circle r={11} stroke={faint} fill="none"/>
      <path d={`M${-len*.7} 0H${len}l-5 -3m5 3-5 3`} stroke={color} strokeWidth={2} fill="none"/>
    </g>
  }
  const count=Math.min(a.n+1,9),dx=(w-92)/count
  return <g>
    {[.6,1,1.4].map((v,i)=>{
      const cx=(i+.5)*w/3,name=(zh?['圆内','单位圆上','圆外']:['Inside','Unit circle','Outside'])[i]!
      return <g key={i}>
        <Label x={cx} y={25} text={name} width={w/3-8} tone={i===a.part?blue:muted} size={17}/>
        {i===a.part&&<Guide x={cx-13} y={33} u={cx+13} v={33} dash={false} color={blue} width={2.5}/>}
        <Tap x={cx} y={21} w={w/3} h={40} label={name} value={v} control="radius"/>
      </g>
    })}
    <circle cx={x} cy={y} r={r} fill={teal} fillOpacity={t>=6?.11:.018} stroke={t>=6?teal:muted} strokeWidth={2}/>
    <Guide x={x-w*.238} y={y} u={x+w*.238} v={y} dash={false} color={faint}/>
    <Guide x={x} y={y-h*.181} u={x} v={y+h*.159} dash={false} color={faint}/>
    <Guide x={x} y={y} u={X} v={Y} color={blue} width={2.5} dash={false}/>
    <Pin id="lambda" x={X} y={Y} word={'λ · r = '+digits(a.r,6)+' · θ = '+p.angle+'°'} outline/>
    <Drag cx={X} cy={Y} control="radius" label={zh?'λ 的模':'Modulus of λ'} fixed
      value={(u,v)=>Math.hypot(u-x,v-y)/r} vertical={{control:'angle',value:(u,v)=>Math.atan2(y-v,u-x)*180/Math.PI}}/>
    <Label x={s} y={h*.195} width={bw} text={'r = '+digits(a.r,5)+'  ·  θ = '+digits(p.angle!,4)+'°'} tone={blue} id="polar"/>
    <Label x={s} y={h*.282} width={bw} text={'N = '+a.n+(a.n>8?(zh?'  ·  省略中间项':'  ·  Middle omitted'):'')} size={16} id="sequence"/>
    {t>=2&&<Label x={s} y={h*.369} width={bw} text={zh?'特征向量  ∅':'Eigenvectors  ∅'} size={17}/>}
    {t>=6&&<Label x={s} y={h*.455} width={bw} text={spectrumName(a.part,zh)} strong tone={teal} id="region"/>}
    {['x','Sx','λx'].map((v,i)=>(!i||t>=2)&&<Tag key={v} x={37} y={h*(.53+i*.098)+5} size={16}
      color={[blue,teal,ink][i]!}>{v}</Tag>)}
    {t>=4&&<Tag x={37} y={base} size={16}>{zh?'残差':'Error'}</Tag>}
    {seq(count).map(i=>{
      const cx=77+(i+.5)*dx,end=i===count-1,bar=end?a.last:i?a.inside:a.first,j=end?a.n:i
      const angle=(1-j)*a.angle
      return <g key={i}>
        {end&&a.n>8&&<Tag x={cx-.48*dx} y={h*.53+5} size={14} color={muted}>…</Tag>}
        {phasor(cx,h*.53,-j*a.angle,Number(!end),blue)}
        {t>=2&&<g>
          {phasor(cx,h*.628,angle,Number(i!==0),teal)}
          {phasor(cx,h*.726,angle,end?0:a.r,ink)}
        </g>}
        {t>=4&&<rect x={cx-9} width={18} y={base-Math.max(1,unit*bar)} height={Math.max(1,unit*bar)} fill={bar?warm:muted}
          {...spot('resid'+i,(end?'N':i)+' · '+digits(bar,6))}/>}
      </g>
    })}
    <Guide x={77} y={base} u={w-15} v={base} dash={false} color={muted}/>
    {t>=4&&<g>
      <Label x={w*.264} y={h-12} width={w*.5} size={17} text={(zh?'残差范数 ':'Norm ')+digits(a.residual,6)} tone={warm} id="residual"/>
      <Label x={w*.757} y={h-12} width={w*.454} size={17} text={(zh?'末项模 ':'Tail ')+digits(a.last,6)} id="tail"/>
    </g>}
  </g>
}

function Haar({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),level=Math.max(0,Math.floor(t-2)),a=multiresolution(p,level)
  const x=66,dx=(w-80)/16,X=(i:number)=>x+(i+.5)*dx,v=a.bins[1]!
  function bars(arr:number[],name:string,y:number,scale:number,color:string,k:string){
    return <g>
      <Label x={33} y={y-7} text={name} tone={color} width={59} size={16}/>
      <Guide x={x} y={y} u={w-14} v={y} dash={false} color={faint}/>
      {arr.map((u,i)=><rect key={i} x={X(i)-dx*.36} y={y-Math.max(u*scale,1)} height={Math.max(1,scale*u)} width={dx*.72}
        fill={u<1e-11?muted:k==='mod'&&i===1?warm:color} {...spot(k+i,name+' ['+i+'] '+digits(u,6))}/>)}
    </g>
  }
  return <g>
    <rect x={X(p.start!)-dx*.5} width={dx} y={4} height={h*.15} fill={blue} opacity=".065"/>
    {t>=2&&<rect x={X(p.start!)-dx*.5} width={dx} y={h*.441} height={h*.47} fill={blue} opacity=".065"/>}
    {bars(a.input,zh?'输入':'Input',h*.14,h*.078,blue,'in')}
    <Pin x={X(p.start!)} y={h*.055} id="start" r={6} word={'n = '+p.start} outline/>
    <Drag control="start" value={u=>(u-x)/dx-.5} label={zh?'移动脉冲':'Shift pulse'} cx={X(p.start!)} cy={h*.055}/>
    {[0,4,8,12,15].map(i=><Tag key={i} x={X(i)} y={h*.14+16} size={14} color={muted}>{i}</Tag>)}
    {t>=1&&<g>
      {bars(a.bins.map(q=>q.mod),zh?'幅度/宽':'DFT/w',h*.33,h*.088/p.width!,ink,'mod')}
      <circle cx={34} cy={h*.4} r={16} fill="none" stroke={muted} strokeWidth={1.4}/>
      {v.mod>1e-10&&<path transform={`translate(34 ${h*.4}) rotate(${-v.phase})`}
        d="M0 0H15L9 -3M15 0L9 3" stroke={warm} strokeWidth={2.2} fill="none"/>}
      <Label x={w*.568} y={h*.402} width={w-75} size={16} id="bin1"
        text={'k = 1     '+(zh?'幅度 ':'Magnitude ')+digits(v.mod,5)+'     '+(zh?'相位 ':'Phase ')+(v.mod<1e-10?'—':digits(v.phase,5)+'°')}/>
    </g>}
    {t>=2&&<g>
      {[...a.bands].reverse().map((row,j)=>{
        const width=dx*16/row.length,cy=h*(.483+.09*j),show=level>j
        return <g key={j}>
          <Label x={33} y={cy+5} text={'D'+(4-j)} tone={show?ink:muted} size={16} width={52}/>
          {row.map((v,i)=><g key={i} {...spot('d'+j+'-'+i,'D'+(4-j)+' ['+i+'] '+(show?digits(v,5):'…'))}>
            <rect x={x+i*width+1.5} width={width-3} y={cy-11} height={22} rx={4} fill={v>=0?teal:warm}
              fillOpacity={show?Math.min(.65,Math.abs(v)*.7):0} stroke={show&&v?(v>0?teal:warm):faint} strokeDasharray={show?undefined:'3 3'}/>
            {show&&<Tag x={x+(i+.5)*width} y={cy+5} size={16} color={v?ink:muted}>{v>0?'+':v<0?'−':'·'}</Tag>}
          </g>)}
          <Tap x={w/2} y={cy} w={w-12} h={.09*h} label={(zh?'重建到 ':'Include ')+'D'+(4-j)} control="time" value={j+3}/>
        </g>
      })}
      {bars(a.out,zh?'重建':'Output',h*.899,h*.083,teal,'out')}
      {a.input.map((u,i)=><rect key={i} x={X(i)-dx*.41} width={dx*.82} y={h*(.899-.083*u)}
        height={h*.083*u} stroke={blue} strokeWidth={1.7} fill="none" strokeDasharray="3 2"/>)}
      <Label x={w/2} y={h-9} width={w-22} size={17} text={(zh?'重建误差范数 ':'Error norm ')+digits(a.error,6)} id="error"/>
    </g>}
  </g>
}

function FEM({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),m=useMark(),waiting=waitingForMark(m),a=elements(p)
  const g=plane(w,h,0,1,0,.3,{top:58,left:54,bottom:89,right:30}),{X,Y}=g
  const stride=Math.ceil(a.n/20),x=X(a.a),solved=!waiting&&t>=4,exact=!waiting&&t>=6
  const dots=a.u.map((v,i)=>[i,v] as const).filter(([i])=>i%stride===0||i===a.n||i===a.j||i===a.j+1)
  return <g>
    <Label x={w*.24} y={25} width={w*.45} text={'a = '+digits(a.a,6)+'   ·   n = '+a.n} size={17} id="mesh"/>
    <Label x={w*.727} y={25} width={w*.49} text={waiting?(zh?'在图里标高度':'Mark a height'):exact?(zh?'误差 ':'Error ')+digits(a.error,6):
      t>=2?(zh?'蓝底是受力单元':'Shaded load element'):zh?'左右端固定':'Fixed ends'} tone={warm} size={17} id="weights"/>
    <Axes g={g} x="x" y="u" xs={[0,.5,1]} ys={[.1,.2,.3]}/>
    {!waiting&&t>=2&&<g>
      <rect x={X(a.j/a.n)} width={g.sx/a.n} y={g.t} height={g.b-g.t} fill={blue} opacity=".08"/>
      {[1-a.f,a.f].map((weight,j)=>weight>0&&<Guide key={j} x={X((a.j+j)/a.n)} y={g.b}
        u={X((a.j+j)/a.n)} v={g.b-36*weight} color={teal} width={5} dash={false}/>)}
      {exact&&<polygon fill={warm} opacity=".25" points={[
        [X(a.j/a.n),Y(a.u[a.j]!)],[x,Y(a.exact)],[X((a.j+1)/a.n),Y(a.u[a.j+1]!)],
      ].join(' ')}/>}
    </g>}
    {dots.map(([i])=><g key={i}>
      <Guide x={X(i/a.n)} u={X(i/a.n)} y={g.t} v={g.b} color={faint}/>
      <circle cx={X(i/a.n)} cy={g.b} r={3} fill={muted}/>
    </g>)}
    <Guide x={x} y={g.t} v={g.b} u={x} color={blue}/>
    {exact&&<polyline points={[[X(0),Y(0)],[x,Y(a.exact)],[X(1),Y(0)]].join(' ')} stroke={ink} strokeWidth={2.6} fill="none" strokeDasharray="6 4"/>}
    {solved&&<g>
      <polyline points={dots.map(([i,u])=>[X(i/a.n),Y(u)]).join(' ')} fill="none" stroke={blue} strokeWidth={3}/>
      {dots.map(([i,u])=><circle key={i} cx={X(i/a.n)} cy={Y(u)} r={3.4} stroke={blue} fill={paper} {...spot('node'+i,'u'+i+' = '+digits(u,6))}/>)}
      {exact&&<Guide x={x} y={Y(a.value)} u={x} v={Y(a.exact)} color={warm} dash={false} width={4}/>}
      <circle data-answer="" cx={x} cy={Y(a.value)} r={6} fill={blue} {...spot('solution','FEM '+digits(a.value,7))}/>
      <Label x={w*.262} y={h-22} width={w*.48} text={'FEM '+digits(a.value,7)} tone={blue} size={18} id="answer"/>
      {exact&&<Label x={w*.75} y={h-22} width={w*.46} text={(zh?'真值 ':'Exact ')+digits(a.exact,7)} size={18} id="exact"/>}
    </g>}
    {!waiting&&t>=2&&<Label x={w/2} y={h-45} width={w-16} size={16} tone={teal}
      text={(zh?'绿色载荷权重 ':'Green load weights ')+digits(1-a.f,4)+' + '+digits(a.f,4)+' = 1'}/>}
    {m?.value!==undefined&&<circle data-mark="" cx={x} cy={Y(m.value)} r={11} stroke={warm} fill="none" strokeDasharray="5 3" strokeWidth={3} {...spot('guess',m.describe(m.value))}/>}
    <Pin x={x} y={g.t} word={'a = '+a.a} id="position" outline/>
    <Drag cx={x} cy={g.t} control="load" value={g.u} label={zh?'集中力位置':'Point load'} at="end"/>
    <PlaceOnAxis vertical x={g.l-8} y={g.t} width={g.r-g.l+16} height={g.b-g.t} zero={g.b} unit={-g.sy}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={
  spectrumshift:Shift,haar:Haar,finiteelement:FEM,voronoi:Voronoi,branchbound:Branches,
}
