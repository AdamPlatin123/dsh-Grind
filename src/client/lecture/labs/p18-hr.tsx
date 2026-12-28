import {endTrack,masses,reached,starAt} from '../../../model/lecture/labs/starlight.js'
import {Drag,Guide,blue,teal,ink,faint,muted,paper,spot,type SceneProps} from './paper.js'
import {clean,space} from './plot-paper.js'
import {Options} from './step-paper.js'
import {Txt,Dot,Trace,ochre} from './p18-ink.js'

const ends=masses.map((_,track)=>endTrack({track}))
const giants=masses.map((_,track)=>reached({track},3)!)
const maxTime=Math.max(...ends)
const wide=(v:number)=>clean(v,6)+' Gyr'

export function HR({p,t,compact,zh,counterpart,elapsed}:SceneProps){
  const {w,h}=space(compact),k=p.track!,a=starAt(p,t),end=ends[k]!
  const alt=counterpart&&counterpart.track!==k?counterpart.track!:(k?0:3)
  const l=42,r=w*.61,top=compact?64:52,b=compact?211:160
  const X=(v:number)=>l+(r-l)*(3.933-v)/.315,Y=(v:number)=>b-(b-top)*(v+.23)/1.8
  const cx=w*.824,cy=compact?105:86,unit=compact?5.35:4.9
  const gate=3*unit,y=compact?269:213,dy=compact?42:31
  const start=compact?80:100,span=w-start-(compact?116:149)
  const A=(time:number)=>start+span*time/maxTime
  const estimate=10*starAt(p,0).requirement
  const done=t>=end-1e-9
  const atGate=Math.abs(t-giants[k]!)<1e-8
  const label=atGate?(zh?'同从 '+wide(starAt(p,0).age)+' 起':'Start at '+wide(starAt(p,0).age)):(zh?'星龄 ':'Age ')+clean(a.age,6)+' Gyr'
  const age=(u:number)=>maxTime*(u-start)/span
  return <g>
    <Options x={5} y={22} w={w-10} control="track" items={masses.map(m=>m+' M☉')} selected={k} at="keep"/>
    <Guide x={l} y={top} u={l} v={b} dash={false}/>
    <Guide x={l} y={b} u={r} v={b} dash={false}/>
    <Txt x={l-7} y={top-4} w={l-12} text="L☉" c={muted} align="end" size={16}/>
    {[1,5,20].map(L=><g key={L}>
      <Guide x={l} y={Y(Math.log10(L))} u={r} v={Y(Math.log10(L))} color={faint}/>
      <Txt x={l-7} y={Y(Math.log10(L))+5} align="end" w={31} text={String(L)} c={muted} size={15}/>
    </g>)}
    {[8000,6000,4500].map(T=><g key={T}>
      <Guide x={X(Math.log10(T))} y={b} u={X(Math.log10(T))} v={b+6} dash={false}/>
      <Txt x={X(Math.log10(T))} y={b+22} w={51} text={String(T)} c={muted} size={15}/>
    </g>)}
    <Txt x={r+13} y={b+22} w={20} text="K" c={muted} size={15}/>
    {[alt,k].map((track,i)=>{
      const q={track},last=ends[track]!,gate=giants[track]!,stamp=Math.min(elapsed??t,last)
      const now=starAt(q,stamp),initial=starAt(q,0),stop=starAt(q,gate),final=starAt(q,last)
      const tone=i?blue:teal,j=y+dy*(2-i)
      // 包含原表每个转折点，每条曲线严格截在 8 R☉。
      const path=(v:typeof a)=>[[X(initial.logT),Y(initial.logL)],
        ...now.arr.filter(row=>row[0]!>200&&row[0]!<1000*v.age).map(d=>[X(d[1]!),Y(d[2]!)]),
        [X(v.logT),Y(v.logL)]].map(pt=>pt.join(',')).join(' ')
      const mass=now.mass+' M☉',time=wide(stop.age)
      const name=mass+' · '+clean(now.T,6)+' K · '+clean(now.L,6)+' L☉ · '+wide(now.age)
      return <g key={track}>
        <Trace points={path(final)} width={2} c={tone} dash="4 4" opacity={.52}/>
        <Trace points={path(now)} width={i?3.3:2.5} c={tone} dash={i?undefined:'8 3'} id={'track'+i} name={name}/>
        <Dot x={X(now.logT)} y={Y(now.logL)} r={i?6.8:5} c={tone} open={!i} id={i?'star':'other'} name={name}/>
        <path d={`M${X(stop.logT)} ${Y(stop.logL)-4.6}l4.6 4.6-4.6 4.6-4.6-4.6Z`}
          fill={ochre} stroke={paper} strokeWidth={1.3} {...spot('giant'+i,mass+' · 3 R☉ · '+time)}/>
        <Txt x={9} y={j+5} w={start-18} text={mass} align="start" c={tone} bold={!!i}/>
        <Guide x={start} y={j} u={A(maxTime)} v={j} color={faint} dash={false} width={1.4}/>
        <Guide x={start} y={j} u={A(last)} v={j} color={tone} dash width={2.1}/>
        <Guide x={start} y={j} u={A(stamp)} v={j} color={tone} dash={false} width={3.5}/>
        <path d={`M${A(gate)} ${j-7}l7 7-7 7-7-7Z`} fill={ochre} stroke={paper} strokeWidth={1.5}/>
        <Dot x={A(stamp)} y={j} c={tone} open r={6.5} id={'age'+i} name={mass+' · '+wide(now.age)}/>
        {Math.abs(stamp-gate)<1e-8&&<Dot x={A(gate)} y={j} r={4} c={ochre}/>}
        <Txt x={w-9} y={j+5} w={w-start-span-16} text={time} c={tone}
          align="end" bold={!!i} size={16} id={'threshold'+i} word={mass+' · 3 R☉ · '+time}/>
        {i===1&&<Drag cx={A(stamp)} cy={j} r={22} control="time" value={age}
          label={zh?'沿星龄尺拖动':'Drag model age'}/>}
      </g>
    })}
    <g {...spot('radius',clean(a.R,6)+' R☉')}>
      <circle cx={cx} cy={cy} r={unit*a.R} fill={blue} fillOpacity={.14} stroke={blue} strokeWidth={2.2}/>
      <circle cx={cx} cy={cy} r={gate} stroke={ochre} fill="none" strokeDasharray="4 4" strokeWidth={2}/>
      <circle cx={cx} cy={cy} r={unit} fill={ink} fillOpacity={.62}/>
    </g>
    <Txt x={cx} y={cy+62} w={w*.3} text={clean(a.R,5)+' R☉'} c={blue} bold/>
    <Txt x={cx} y={cy+85} w={w*.29} text={clean(a.T,5)+' K'} c={blue} size={16} id="temperature"/>
    <Txt x={cx} y={cy+108} w={w*.293} text={clean(a.L,5)+' L☉'} c={blue} size={16} id="luminosity"/>
    <Txt x={9} y={y+5} w={w*.47} text={label} align="start" c={blue} bold size={17} id="age" word={(zh?'星龄 ':'Age ')+wide(a.age)}/>
    <Txt x={w-9} y={y+5} w={w*.47} align="end" text={zh?'◆ 到达 3 R☉ 的星龄':'◆ Age at 3 R☉'} c={ochre} size={16}/>
    <Txt x={w/2} y={h-9} w={w-16} size={16} c={muted} id="life"
      text={(done?zh?'节选结束 · ':'Track ends · ':'')+(zh?'按早期光度粗估主序寿命 ':'Early-light estimate ')+wide(estimate)}/>
  </g>
}
