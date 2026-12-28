import type {ComponentType} from 'react'
import {mediation} from '../../../model/lecture/labs/constructions.js'
import {Arrow,Tag,Guide,spot,ink,muted,blue,teal,warm,faint,paper,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {space} from './plot-paper.js'
import {Quintic} from './m17-quintic.js'
import {Characters,Spinors} from './constructions-rotation.js'
import {Zeta} from './constructions-primes.js'

type Fork=ReturnType<typeof mediation>
const point=(i:number)=>'P'+'₁₂₃₄₅'[i]

// 保留不同的点名。重复的投影会留下两条箭头，不能把两次命中画成同一个点。
function explain(a:Fork,zh:boolean){
  const [l,r]=a.word,flip=1-Number(r)
  const hits=a.candidates.flatMap((c,i)=>c===a.word?[point(i)]:[])
  if(a.sum){
    if(!a.current)return zh?'同一个点不能同时送到 0 和 1':'One point cannot go to both 0 and 1'
    if(a.current===2)return zh?'多出的点可送到 0 或 1':'The spare point can go to 0 or 1'
    return a.candidates.length===1?(zh?'两边要同一个值，合并后仍能送到':'Both inputs ask for the same value'):
      (zh?'两个点各有一个指定的去处':'Both images are fixed')
  }
  const label=hits.length?hits.join(zh?' 或 ':' or '):(zh?'缺少 '+a.word:'Missing '+a.word)
  if(a.limit){
    const condition=l+(a.current===null?' ≠ ':' = ')+flip+'  ←  '+(zh?'翻转 ':'Flip ')+r
    return condition+'    ·    '+(a.current===null?(zh?'不计入':'Excluded'):label)
  }
  if(!hits.length)return label+(zh?'，没有可选的点':' · no possible image')
  return label+(a.current===1?(zh?' 是唯一选择':' is the only choice'):(zh?' 都能选，箭头不唯一':' · two possible arrows'))
}

function Universal({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),a=mediation(p),count=a.candidates.length
  const start=compact?110:65,mid=compact?183:126,answer=compact?265:211
  const gap=Math.min(compact?111:132,(w-16)/count)
  const X=(i:number)=>w/2+(i-(count-1)/2)*gap
  const checked=t>=4,seen=t>=2,all=t>=6
  const x0=compact?87:122,col=(w-x0-8)/4,low=compact?310:249
  const prompt=a.sum?(zh?'分别指定 L、R 的去处':'Choose where L and R must go'):
    (zh?'找投影为 '+a.word+' 的点':'Find points projecting to '+a.word)
  const tone=a.current===null?muted:a.current===1?teal:warm
  const summary=(zh?a.allowed.length+' 组中有 '+a.passed+' 组只有一条箭头':'Unique cases  '+a.passed+' / '+a.allowed.length)+(a.unique?'  ✓':'  ×')
  return <g>
    <Options x={4} y={22} w={compact?w-8:w*.49} control="kind" selected={p.kind!}
      items={zh?['积','余积','拉回']:['Product','Coproduct','Pullback']}/>
    {!compact&&<Guide x={w*.5} u={w*.5} y={4} v={34} color={faint} dash={false}/>}
    <Options x={compact?4:w*.51} y={compact?64:22} w={compact?w-8:w*.485} control="shape" selected={p.shape!}
      items={zh?['标准','少一个','多一个']:['Standard','One fewer','One extra']}/>
    {a.sum?['L','R'].map((s,i)=>{
      const x=w*(i?.73:.27),j=a.candidates.findIndex(c=>c.includes(s))
      return <g key={s} {...spot('source'+s,s+' → '+a.word[i])}>
        <Tag x={x} y={start+4} strong color={i?teal:blue}>{s+' → '+a.word[i]}</Tag>
        {seen&&<Arrow x1={x} y1={start+11} x2={X(j)+(count===1?(i?9:-9):0)} y2={mid-20}
          color={i?teal:blue} width={2.4} dashed={!!i}/>}
      </g>
    }):<g>
      <Label x={w*.255} y={start+5} width={w*.41} text={zh?'同一个起点':'One starting point'} size={17} tone={ink}/>
      <circle cx={w/2} cy={start} r={7.5} fill={blue} {...spot('source',zh?'单点集':'Singleton')}/>
      <Label x={w*.745} y={start+5} width={w*.4} text={(zh?'要求  ':'Request  ')+a.word} size={18} tone={blue} strong/>
    </g>}
    {!seen&&<Tag x={w/2} y={mid+9} color={muted} size={28}>?</Tag>}
    {seen&&a.candidates.map((c,i)=>{
      const x=X(i),on=checked&&(a.sum||c===a.word),extra=c==='?',joined=c==='LR'
      const second=!a.sum&&a.candidates.indexOf(c)!==i
      const color=!on?muted:joined&&!a.current?warm:second||c==='R'?teal:blue
      const label=(zh?'候选点 ':'Point ')+point(i)+' · '+c
      const output=joined&&!a.current?'×':a.word[c==='R'?1:0]!
      return <g key={i}>
        {!a.sum&&on&&<g {...spot('path'+i,(zh?'可选 ':'Choose ')+point(i),'line')}>
          <Arrow x1={w/2} y1={start+10} x2={x} y2={mid-23} color={color} width={2.9} dashed={second}/>
        </g>}
        <g {...spot('point'+i,label)}>
          <rect x={x-26} y={mid-18} width={52} height={36} rx={18} fill={paper}/>
          <rect x={x-26} y={mid-18} width={52} height={36} rx={18} fill={color} fillOpacity={on?.12:0}
            stroke={on?color:faint} strokeWidth={on?2.6:1.8}/>
          <Tag x={x} y={mid+6} size={19} color={on?color:ink} strong={on}>{c}</Tag>
        </g>
        {!a.sum&&<g>
          <Tag x={x} y={mid+42} color={color} size={17} strong={on}>{point(i)}</Tag>
          <Tap x={x} y={mid+7} h={60} w={Math.min(gap-3,75)} control="probe" value={parseInt(c,2)} label={label}/>
        </g>}
        {a.sum&&checked&&(extra?['0','1']:[output]).map((s,k)=>{
          const u=x+(extra?(k?25:-25):0)
          return <g key={s} {...spot('output'+i+k,c+' → '+s)}>
            {s!=='×'&&<Arrow x1={x} y1={mid+20} x2={u} y2={mid+36} width={2.2} color={color} dashed={!!k}/>}
            <Tag x={u} y={mid+55} size={19} color={color} strong>{s}</Tag>
          </g>
        })}
      </g>
    })}
    <Label x={w/2} y={answer} width={w-18} id="result" text={checked?explain(a,zh):prompt} size={18}
      tone={checked?tone:ink} strong={checked}/>
    <Guide x={9} u={w-9} y={low-25} v={low-25} dash={false} color={faint}/>
    <Label x={x0/2} y={low+4} width={x0-8} text={zh?'要求':'Pair'} size={16} tone={muted}/>
    <Label x={x0/2} y={low+34} width={x0-8} text={zh?'箭头数':'Arrows'} size={16} tone={muted}/>
    {a.counts.map((v,j)=>{
      const x=x0+col*(j+.5),word=j.toString(2).padStart(2,'0'),on=j===p.probe,show=all||checked&&on
      const amount=show?v===null?'—':String(v):'?',label=(zh?'要求 ':'Pair ')+word+' · '+amount
      const color=!show||v===null?muted:v===1?teal:warm
      return <g key={j} {...spot('pair'+j,label)}>
        {on&&<rect x={x-col*.41} y={low-16} width={col*.82} height={58} rx={7}
          stroke={blue} strokeWidth={1.8} fill={blue} fillOpacity={.06}/>}
        <Tag x={x} y={low+4} color={on?blue:ink} size={17} strong={on}>{word}</Tag>
        <Tag x={x} y={low+34} color={color} size={19} strong={show}>{amount}</Tag>
        <Tap x={x} y={low+12} h={57} w={col-3} value={j} label={label} control="probe"/>
      </g>
    })}
    <Label x={w/2} y={h-9} width={w-12} id="test" size={17} strong={all} tone={!all?muted:a.unique?teal:warm}
      text={all?summary:(zh?'点下排换一组要求':'Tap a pair to change the request')}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={
  universal:Universal,quintic:Quintic,characters:Characters,spinors:Spinors,zetawaves:Zeta,
}
