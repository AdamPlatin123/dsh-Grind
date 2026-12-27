import type { ComponentType } from 'react'
import { beat,cross,pitch } from '../../../model/lecture/labs/music.js'
import { fmt,clamp } from '../../../model/lecture/labs/lab-kit.js'
import { Arrow,Drag,Skin,Tag,Pin,Guide,seq,poly,blue,warm,teal,faint,ink,muted,paper,spot,useMark,waitingForMark } from './paper.js'
import type { SceneProps } from './paper.js'

const turn=2*Math.PI
function Pitch({p,t,zh,compact,focus}:SceneProps){
  const a=pitch(p,t),w=compact?400:640,h=compact?400:320
  const X=(v:number)=>32+(w-64)*v,now=X(a.seconds/a.span),bar=h-55
  const ys=compact?[82,193]:[64,150]
  const direction=a.difference>0?(zh?'增加':'Increase'):a.difference<0?(zh?'降低':'Decrease'):(zh?'频差':'Difference')
  const readout=focus==='ratio'?(zh?'频率比　':'Ratio　')+fmt(a.ratio,6):direction+'　'+fmt(Math.abs(a.difference))+' Hz'
  return <g>
    <Guide x={now} y={ys[0]!-34} u={now} v={ys[1]!+36} dash width={1.7}/>
    {[a.low,a.high].map((f,i)=>{
      const y=ys[i]!,amp=compact?29:25,color=i?teal:blue
      const Y=(s:number)=>y-amp*Math.sin(turn*s*f)
      const amount=fmt(f)+' Hz',label=i?zh?'移调后':'Transposed':zh?'起始频率':'Start'
      return <g key={i} {...spot('signal'+i,label+' '+amount,'line')}>
        <Tag x={32} y={y-amp-16} anchor="start" color={color} size={17} strong>{label}　{amount}</Tag>
        <Guide x={32} y={y} u={w-32} v={y} color={faint} dash={false}/>
        <polyline points={poly(264,v=>[X(v*a.seconds/a.span),Y(v*a.seconds)])}
          fill="none" stroke={color} strokeWidth={2.8} strokeLinejoin="round"/>
        <Pin x={now} y={Y(a.seconds)} color={color} r={5} outline={!!i} id={'phase'+i}
          word={label+' · '+fmt(a.turns[i]!)+(zh?' 个周期':' cycles')}/>
      </g>
    })}
    {[0,1,2,3].map(n=><Tag key={n} x={X(n/3)} y={ys[1]!+(compact?55:47)} size={15} color={muted}>{fmt(n*a.span*1000/3,2)} ms</Tag>)}
    <Tag x={w/2} y={bar-(compact?46:32)} id="change" word={readout} size={compact?19:20} strong color={teal}>{readout}</Tag>
    <Guide x={32} y={bar} u={w-32} v={bar} color={muted} dash={false}/>
    {seq(25).map(n=><Guide key={n} x={X(n/24)} y={bar-(n===12?10:5)} u={X(n/24)} v={bar+(n===12?10:5)} color={muted} dash={false}/>)}
    <Tag x={w/2} y={h-15} size={17} color={blue} strong>{zh?'移动的半音数':'Semitone shift'}　{p.steps}</Tag>
    <Pin x={X((p.steps!+12)/24)} y={bar} r={8} id="interval" word={p.steps+(zh?' 个半音':' semitones')}/>
    <Drag control="steps" cx={X((p.steps!+12)/24)} cy={bar} value={x=>(x-32)*24/(w-64)-12} at="end" />
  </g>
}

function Fork({x,y}:{x:number;y:number}){
  return <Skin name="music/fork" x={x-7.5} y={y-29.5} w={15} h={59}>
    <path d={`M${x-7} ${y-25}v27a7 7 0 0 0 14 0v-27M${x} ${y+9}v16`} fill="none" strokeLinecap="round" strokeWidth={4} stroke="var(--lab-print)"/>
  </Skin>
}
function Beats({p,t,zh,compact,focus}:SceneProps){
  const a=beat(p,t),w=compact?400:640,h=compact?400:320
  const radius=compact?27:28,cy=compact?94:86
  const base=h-44,X=(v:number)=>36+(w-72)*v,Y=(v:number)=>base-(compact?60:46)*v
  const dx=Math.cos(a.phase),dy=-Math.sin(a.phase)
  const motion=a.height===0?(zh?'相互抵消':'Cancel'):a.height===2?(zh?'同向叠加':'In phase'):(zh?'部分叠加':'Partial sum')
  const readout=focus==='hz'?(zh?'拍频　':'Beat frequency　')+fmt(a.diff)+' Hz':motion
  return <g>
    {[a.low,a.high,a.height].map((v,i)=>{
      const x=(i===0?.184:i===1?.509:.825)*w
      const r=radius
      const color=[blue,warm,teal][i]!,cx=i===0?1:i===1?dx:1+dx
      const label=(i<2?fmt(v)+' Hz':(zh?'合成振幅 ':'Amplitude ')+fmt(v,2))
      return <g key={i} {...spot('fork'+i,(i<2?(zh?'音叉 ':'Fork ')+(i+1)+' · ':'')+label)}>
        <Tag x={x} y={22} strong color={color} size={compact&&i===2?15:17}>{label}</Tag>
        {i<2&&<Fork x={x-radius-22} y={cy}/>}
        <circle cx={x} cy={cy} r={i===2?2*r:r} fill="none" stroke={faint} strokeWidth={1.6}/>
        {i===2&&<g>
          <Guide x={x} y={cy} u={x+r} v={cy} color={blue} width={2.4}/>
          <Guide x={x+r} y={cy} u={x+r*(1+dx)} v={cy+r*dy} color={warm} width={2.4}/>
        </g>}
        <Arrow x1={x} y1={cy} x2={x+cx*r} y2={cy+(i===0?0:dy)*r} color={color} width={3.6}/>
        <circle cx={x} cy={cy} r={3.6} fill={color}/>
      </g>
    })}
    <Tag x={w/2} y={compact?189:167} color={teal} strong id="result" word={readout} size={17}>{readout}</Tag>
    <Guide x={36} y={base} u={w-36} v={base} dash={false} color={muted}/>
    {[0,1,2].map(n=><g key={n}>
      <Tag x={17} y={Y(n)+6} size={15} color={muted}>{n}</Tag>
      {!!n&&<Guide x={36} y={Y(n)} u={w-36} v={Y(n)} color={faint}/>}
    </g>)}
    <g {...spot('envelope',zh?'合成振幅随时间变化':'Amplitude over time','line')}>
      <polyline points={poly(480,v=>[X(v*a.seconds),Y(beat(p,v*t).height)])}
        stroke={teal} strokeWidth={2.8} fill="none" strokeLinejoin="round"/>
      <Guide x={X(a.seconds)} y={base} u={X(a.seconds)} v={Y(a.height)} color={muted}/>
      <Pin x={X(a.seconds)} y={Y(a.height)} color={teal} id="current" word={fmt(a.seconds)+' s · '+(zh?'振幅 ':'Amplitude ')+fmt(a.height)}/>
    </g>
    {[0,.5,1].map(v=><Tag key={v} x={X(v)} y={base+29} color={muted} size={16}>{v} s</Tag>)}
    <Drag control="time" cx={X(a.seconds)} cy={Y(a.height)} value={x=>6*(x-36)/(w-72)}/>
  </g>
}

function Rhythm({p,t,zh,compact}:SceneProps){
  const mark=useMark(),hide=waitingForMark(mark),a=cross(p,t)
  const w=compact?400:640,h=compact?400:320,cx=compact?w/2:w*.285,cy=compact?142:159
  const r=compact?113:124,r2=r*.64
  const x=(u:number,R:number)=>cx+Math.sin(turn*u)*R
  const y=(u:number,R:number)=>cy-Math.cos(turn*u)*R
  const lx=compact?200:476,ly=compact?302:81
  const readHand=(X:number,Y:number)=>{
    const f=Math.atan2(X-cx,cy-Y)/turn
    if(Math.abs(f)<.005) return a.part>.5?6:0
    return 6*clamp(f<0?f+1:f)
  }
  return <g>
    {[r,r2].map(v=><circle key={v} cx={cx} cy={cy} r={v} fill="none" stroke={faint} strokeWidth={3}/>)}
    {!hide&&a.hits.map(({k,one,two,reached})=>{
      const u=k/a.grid
      if(!reached)return null
      const title=one&&two?zh?'同时敲':'Together':one?zh?'外圈':'Outer':zh?'内圈':'Inner'
      return <g key={k} {...spot('strike'+k,title+' · '+fmt(100*u,1)+'%')}>
        {one&&two&&<Guide x={x(u,r2)} y={y(u,r2)} u={x(u,r)} v={y(u,r)} dash={false} color={teal} width={5}/>}
        {one&&<circle cx={x(u,r)} cy={y(u,r)} r={8} stroke={paper} strokeWidth={1.8} fill={blue}/>}
        {two&&<rect x={x(u,r2)-7} y={y(u,r2)-7} width={14} height={14} fill={paper} stroke={warm} strokeWidth={3}/>}
      </g>
    })}
    <Guide x={cx} y={cy} u={x(a.part,r+18)} v={y(a.part,r+18)} color={ink} width={2} dash={false}/>
    <circle cx={cx} cy={cy} r={5} fill={ink}/>
    <Pin x={x(a.part,r+17)} y={y(a.part,r+17)} color={ink} r={6} id="hand" word={fmt(100*a.part,2)+(zh?'% 圈':'% of lap')}/>
    <Drag cx={x(a.part,r+17)} cy={y(a.part,r+17)} control="time" label={zh?'指针位置':'Hand position'} value={readHand}/>
    {[a.outer,a.inner].map((n,i)=>{
      const current=i?a.two:a.one
      const value=hide||current===n?n:current+' / '+n
      const text=(i?zh?'内圈':'Inner':zh?'外圈':'Outer')+'　'+value+(zh&&!String(value).includes('/')?' 下':'')
      const X=compact?lx+(i?97:-97):lx,Y=ly+(compact?0:i*56)
      return <g key={i} {...spot('layer'+i,text)}>
        {i?<rect x={X-74} y={Y-13} width={12} height={12} fill={paper} stroke={warm} strokeWidth={3}/>:
          <circle cx={X-68} cy={Y-7} r={7} fill={blue}/>}
        <Tag x={X+11} y={Y} size={18} color={i?warm:blue} strong>{text}</Tag>
      </g>
    })}
    {!hide&&<Tag x={lx} y={compact?h-37:221} strong size={mark?17:21} color={teal} id="alignments" word={(zh?'同时敲了 ':'Together ')+a.count}>
      {mark?.phase==='done'&&mark.value!==undefined
        ?zh?'短线连着同时敲的两下':'Bridges mark shared hits'
        :zh?`同时敲了 ${a.count} 次`:`Together　${a.count}`}
    </Tag>}
    {hide&&<Tag x={lx} y={compact?h-35:218} size={18} color={muted}>{zh?'从最上面一起开始':'Both start at the top'}</Tag>}
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={temperament:Pitch,beats:Beats,polyrhythm:Rhythm}
