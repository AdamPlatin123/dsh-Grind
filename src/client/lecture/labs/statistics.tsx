import type { ComponentType } from 'react'
import type { SceneProps } from './paper.js'
import { blue,teal,warm,faint,muted,ink,Tag,Pin,Guide,Drag,Skin,seq,spot,useMark,waitingForMark,PlaceOnAxis } from './paper.js'
import { fmt } from '../../../model/lecture/labs/lab-kit.js'
import { niceTop, digits } from '../../../model/lecture/physics/controls.js'
import { coverage,coinTrace,flagged,mix,sampling } from '../../../model/lecture/labs/statistics.js'

function Coin({p,t,zh,compact,focus}:SceneProps){
  const w=compact?400:640,left=67,right=w-38,base=compact?310:242
  const v=coinTrace(p,t,right-left),stop=focus&&v.n<=10?Math.min(p.trials!,10):p.trials!
  const X=(j:number)=>left+(right-left)*j/stop,Y=(r:number)=>base-r*(base-95)
  const head=v.n?(v.last?(zh?'正':'H'):(zh?'反':'T')):'?'
  return <g>
    <g {...spot('coin',zh?`第 ${v.n} 次 · ${head}`:`Toss ${v.n} · ${head}`)}>
      <Skin name="statistics/token" x={28} y={14} w={52} h={52}>
        <circle cx={54} cy={40} r={25} fill="#ffc82b" stroke="var(--lab-print)" strokeWidth={2}/>
        <circle cx={54} cy={40} r={19} fill="#fff2d7" stroke="#173587" strokeWidth={1}/>
      </Skin>
      <text x={54} y={47} textAnchor="middle" fontSize={21} fontWeight={600} className="dt2-lab-bare" style={{fill:'#173587'}}>{head}</text>
    </g>
    <Tag x={(w+48)/2} y={47} strong size={17}>{zh?`${v.n} 次中有 ${v.heads} 次正面`:`${v.heads} heads in ${v.n} tosses`}</Tag>
    {[0,.5,1].map(r=><g key={r}>
      <Guide x={left} y={Y(r)} u={right} v={Y(r)} color={faint}/>
      <Tag x={left-9} y={Y(r)+5} anchor="end" color={muted} size={16}>{r*100}%</Tag>
    </g>)}
    <Guide x={left} y={Y(p.chance!)} u={right} v={Y(p.chance!)} color={warm} width={2}/>
    <polyline points={v.points.map(({j,rate})=>[X(j),Y(rate)].join(',')).join(' ')} stroke={blue} fill="none" strokeWidth={2.5}
      {...spot('pHat',v.n?`${v.heads}/${v.n}`:(zh?'尚未抛出':'No toss yet'),'line')}/>
    {stop<=10&&v.points.map(({j,rate})=><circle key={j} cx={X(j)} cy={Y(rate)} r={3.2} fill={blue}/>)}
    <path d={`M${left} 84V${base}H${right+8}`} fill="none" stroke={muted}/>
    {(stop>1?[0,Math.floor(stop/2),stop]:[0,1]).map(q=><Tag key={q} x={X(q)} y={base+24} color={muted} size={16}>{q}</Tag>)}
    <Tag x={w/2} y={base+60} color={warm} size={17}>{zh?'虚线 · 设定的正面概率':'Dashed · P(heads)'} {fmt(100*p.chance!)}%</Tag>
    <Pin x={X(v.n)} y={Y(v.rate??0)} id="toss" word={v.rate===undefined?'n = 0':`${v.heads} / ${v.n} ≈ ${fmt(v.rate,4)}`} outline={!v.n}/>
    <Drag cx={X(v.n)} cy={Y(v.rate??0)} control="time" value={x=>6*stop/p.trials!*(x-left)/(right-left)}/>
  </g>
}

function Interval({p,t,compact,zh,counterpart}:SceneProps){
  // 取完整 100 条的范围，播放中不跳动。对比时两组必须共用一把尺。
  const span=(q:typeof p)=>Math.max(...coverage(q,7).bars.map(b=>Math.max(10-b.lo,b.hi-10)))
  const bound=niceTop(Math.max(span(p),counterpart?span(counterpart):0))
  const a=coverage(p,t),w=compact?400:640,h=compact?400:320,k=(w-144)/(2*bound)
  const X=(x:number)=>w/2+(x-a.mean)*k,Y=(i:number)=>62+(h-140)*i/100
  return <g>
    <Tag x={w/2} y={29} color={ink} strong>{zh?'固定真均值':'True mean'}　10</Tag>
    <Guide x={X(10)} y={39} u={X(10)} v={Y(100)+12} color={muted} width={1.9}/>
    {[10-bound,10+bound].map(n=><g key={n}>
      <Guide x={X(n)} y={55} u={X(n)} v={Y(100)+5} color={faint}/>
      <Tag x={X(n)} y={Y(100)+31} color={muted} size={15}>{fmt(n,5)}</Tag>
    </g>)}
    {a.bars.map((bar,i)=>{
      const tag=`#${i+1} · [${fmt(bar.lo)}, ${fmt(bar.hi)}] · ${bar.covers?zh?'含 10':'covers 10':zh?'不含 10':'misses 10'}`
      return <g key={i} {...spot('ci'+i,tag,'line')}>
        <path d={`M${X(bar.lo)} ${Y(i)}H${X(bar.hi)}`} stroke={bar.covers?blue:warm} strokeOpacity={bar.covers?.69:1} strokeWidth={bar.covers?1.15:2.3}/>
        {!bar.covers&&<path d={`M${X(bar.center)-3.5} ${Y(i)-3.5}l7 7m0 -7l-7 7`} stroke={warm} strokeWidth={1.8}/>}
      </g>
    })}
    <Guide x={w-31} y={Y(0)} u={w-31} v={Y(100)} color={faint} dash={false}/>
    <Pin x={w-31} y={Y(a.n)} id="intervals" word={'n = '+a.n} outline r={7}/>
    <Tag x={w/2} y={h-17} color={warm} size={17}>{zh?`× 没盖住　共画了 ${a.n} 条`:`× Misses    ·    ${a.n} intervals`}</Tag>
    <Drag cx={w-31} cy={Y(a.n)} control="time" value={(_,y)=>7*(y-Y(0))/(h-140)}/>
  </g>
}
function Bayes({p,t,zh,compact}:SceneProps){
  const a=flagged(p,t),mark=useMark(),wait=waitingForMark(mark)
  const w=compact?400:640,h=compact?400:320,left=42,len=w-84,X=(r:number)=>left+len*r/100,mid=w/2
  const base=h-66,first=compact?79:68,side=[w*.275,w*.725],mine=mark?.value??50
  return <g>
    <Tag x={mid} y={30} strong>{zh?'共 1,000 张卡片':'1,000 cards'}</Tag>
    <path d={`M${left} 53H${w-left}`} stroke={muted} opacity={.45} strokeWidth={9}/>
    <path d={`M${left} 53H${X(p.base!)}`} stroke={blue} strokeWidth={9}/>
    <Pin x={X(p.base!)} y={53} id="split" word={(zh?'有章 ':'Stamped ')+p.base+'%'} outline/>
    {side.map((x,i)=>{
      const size=i?a.other:a.real,k=i?p.falseRate!:p.hit!,result=i?a.no:a.yes,color=i?muted:blue
      const word=i?zh?'无章':'No stamp':zh?'有章':'Stamped'
      return <g key={i}>
        <Tag x={x} y={first+22} size={17} strong color={color} id={'group'+i} word={word+' '+fmt(size)}>{word} {digits(size,5)}</Tag>
        <Guide x={x} y={first+36} u={x} v={base-98} color={color}/>
        <Tag x={x} y={(first+base-43)/2} color={color} size={17}>× {digits(k,4)}%</Tag>
        {!wait&&a.phase>=i+1&&<Tag x={x} y={base-70} color={color} strong size={17} id={'result'+i} word={word+' · '+fmt(result)}>{zh?'标记':'Flags'} {digits(result,5)}</Tag>}
        {!wait&&a.phase===3&&<Guide x={x} y={base-53} u={mid} v={base-23} color={color}/>}
      </g>
    })}
    <rect x={left} y={base-9} width={len} height={18} fill={faint}/>
    {!wait&&a.phase===3&&<g {...spot('fraction',`${fmt(a.yes)} / ${fmt(a.all)} ≈ ${fmt(a.prob)}%`)}>
      <rect x={left} y={base-9} width={len*a.prob/100} height={18} fill={blue}/>
      <circle data-answer="" cx={X(a.prob)} cy={base} r={5} fill={teal}/>
    </g>}
    {mark&&(mark.set||mark.value!==undefined)&&<g data-mark="">
      <Guide x={X(mine)} y={base-40} u={X(mine)} v={base+16} color={warm} width={3}/>
      <Pin x={X(mine)} y={base} id="idea" word={mark.describe(mine)} outline color={warm} r={7}/>
    </g>}
    <Tag x={left} y={base+36} color={muted} size={16}>0%</Tag>
    <Tag x={mid} y={base+36} size={16}>{zh?'标记中有章的占比':'Stamped among flags'}</Tag>
    <Tag x={w-left} y={base+36} color={muted} size={16}>100%</Tag>
    <PlaceOnAxis x={left-12} y={base-38} width={len+24} height={68} zero={left} unit={len/100}/>
    <Drag cx={X(p.base!)} cy={53} control="base" value={x=>(x-left)/len*100}/>
  </g>
}
function Means({p,t,zh,compact,rulers}:SceneProps){
  const a=sampling(p,t),w=compact?400:640,h=compact?400:320,mid=w/2,L=46,U=w-2*L
  const X=(x:number)=>L+x*U,base=h-66,max=Math.max(60,...a.bins),ky=(base-137)/max
  const rail=rulers?.find(c=>c.key==='sample'),lo=rail?.min??1,hi=rail?.max??Math.max(16,p.sample!)
  const knob=X((p.sample!-lo)/(hi-lo)),b=Math.floor(10*a.last)
  const dense=a.current.length>80
  const counts=Array<number>(50).fill(0)
  if(dense)for(const v of a.current){const bin=Math.floor(v*50);counts[bin]=counts[bin]!+1}
  const tallest=Math.max(1,...counts)
  return <g>
    <Tag x={mid} y={27} strong>{zh?`每组抽 ${p.sample} 个数`:`${p.sample} draws per group`}</Tag>
    <Guide x={L} y={51} u={w-L} v={51} color={faint} dash={false} width={4}/>
    <Pin x={knob} y={51} id="sample" word={'n = '+p.sample} outline r={8}/>
    <Tag x={mid} y={89} color={muted} size={16}>{dense?(zh?'本组频数 · 短柱　　该组均值 · 竖线':'Draws · bars     Mean · vertical line'):(zh?'本组原数 · 圆点　　该组均值 · 竖线':'Draws · dots     Mean · vertical line')}</Tag>
    <Guide x={L} y={108} u={w-L} v={108} color={faint} dash={false}/>
    {dense?counts.map((n,i)=><rect key={i} x={X(i/50)} y={126-28*n/tallest} width={U/50-1} height={28*n/tallest} fill={teal}
      {...spot('draw'+i,`[${i/50}, ${(i+1)/50}) · ${n}`)}/>):a.current.map((v,i)=><circle key={i} cx={X(v)} cy={108} r={4.5} fill={teal} opacity={.82} {...spot('draw'+i,fmt(v,4))}/>)}
    {a.bins.map((n,i)=><rect key={i} x={X(i/10)+1} width={U/10-2} y={base-n*ky} height={n*ky}
      {...spot('bin'+i,`[${i/10}, ${(i+1)/10}) · ${n}`)} fill={i===b?warm:blue} opacity={i===b?1:.82}/>)}
    {a.n>0&&<g {...spot('mean',(zh?'本组均值 ':'Sample mean ')+fmt(a.last))}>
      <Guide x={X(a.last)} y={97} u={X(a.last)} v={base-ky*a.bins[b]!} color={warm} width={2}/>
      <path d={`M${X(a.last)} 98v20`} stroke={warm} strokeWidth={4}/>
    </g>}
    <path d={`M${L} 137V${base}H${w-L}`} stroke={muted} fill="none"/>
    {[0,.5,1].map(i=><Tag key={i} x={X(i)} y={base+24} size={16}>{i}</Tag>)}
    <Tag x={L-9} y={143} color={muted} size={15} anchor="end">{max}</Tag>
    <Tag x={mid} y={h-14} color={muted} size={17}>{zh?`每组均值落在哪　共 ${a.n} 组`:`Histogram of means · ${a.n} groups`}</Tag>
    <Drag cx={knob} cy={51} control="sample" value={x=>lo+(hi-lo)*(x-L)/U}/>
  </g>
}
function Simpson({p,t,compact,zh}:SceneProps){
  const a=mix(p,t),w=compact?400:640,h=compact?400:320,L=compact?66:94,U=w-L-35
  const phase=a.phase,rowH=compact?167:126,scale=(rowH-66)/100
  return <g>
    <Tag x={w/2} y={27} size={17} strong>{zh?'左边简单题　右边难题':'Easy on the left, hard on the right'}</Tag>
    {a.rows.map((r,i)=>{
      const y=55+rowH*i,base=y+scale*100,cut=L+r.w*U/100,title=i?zh?'乙':'B':zh?'甲':'A'
      return <g key={i}>
        <Tag x={L*.45} y={(y+base)/2+5} strong>{title}</Tag>
        {seq(2).map(j=>{
          const acc=j?r.second:r.first,x=j?cut:L,width=j?L+U-cut:cut-L,bar=(1-phase)*acc+phase*r.total
          const label=j?(zh?'难题':'Hard'):(zh?'简单':'Easy')
          return <g key={j} {...spot('segment'+i+j,`${title} · ${label} · ${fmt(j?100-r.w:r.w)}% × ${acc}%`)}>
            <rect x={x} y={y} width={width} height={base-y} fill={faint} opacity={.48}/>
            <rect x={x} y={base-bar*scale} width={width} height={bar*scale} fill={j?teal:blue} opacity={.86}/>
            <Guide x={x} y={base-acc*scale} u={x+width} v={base-acc*scale} color={ink}/>
            {phase<1&&<Tag x={L+U*(j?.75:.25)} y={base+27} size={17} color={j?teal:blue}>{label} {acc}%</Tag>}
          </g>
        })}
        {phase===1&&<Tag x={L+U/2} y={base+27} strong id={'total'+i} word={title+' '+fmt(r.total)+'%'}>{zh?'总正确率':'Overall'} {fmt(r.total)}%</Tag>}
        <Guide x={cut} y={y-7} u={cut} v={base} color={ink} dash={false} width={1.5}/>
        <Pin x={cut} y={y} id={'weight'+i} word={title+(zh?' 简单题 ':' Easy ')+r.w+'%'} outline r={7}/>
        <Drag cx={cut} cy={y} control={i?'b':'a'} value={x=>100*(x-L)/U}/>
      </g>
    })}
    <Tag x={w/2} y={h-12} color={muted} size={16}>{zh?'宽度是题量占比　实色高度是正确率':'Width · item share     Height · accuracy'}</Tag>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={coin:Coin,coverage:Interval,bayes:Bayes,sampling:Means,simpson:Simpson}
