import type { ComponentType } from 'react'
import { attachment,reading,dial,wordParts,wording } from '../../../model/lecture/labs/language.js'
import { clamp } from '../../../model/lecture/labs/lab-kit.js'
import { Drag,Skin,Tag,Pin,Guide,seq,blue,warm,teal,faint,ink,muted,paper,spot } from './paper.js'
import type { SceneProps } from './paper.js'

function Attachment({p,t,zh,compact}:SceneProps){
  const a=attachment(p,t),w=compact?400:640,h=compact?400:320
  const y=compact?81:67,words=['I','saw','a guide','with binoculars.']
  const pos=[.09,.21,.414,.739].map(z=>z*w)
  const link=pos[a.noun?2:1]!,pp=pos[3]!,selected=a.noun?teal:blue
  const move=a.noun?1:-1,cx=w*(.5+.238*move*a.join),cy=compact?211:159
  const dx=compact?70:78,dy=dx*163/188
  const who=zh?['我','向导']:['I','Guide']
  const label=zh?(a.noun?'向导带着望远镜':'我用望远镜看'):(a.noun?'The guide has them':'I use them')
  return <g>
    <path d={`M${pp} ${y-24}Q${(pp+link)/2} ${y-(compact?84:69)} ${link} ${y-24}`}
      pathLength="1" strokeDasharray="1" strokeDashoffset={1-a.join} stroke={selected} strokeWidth={2.7} fill="none"/>
    {a.join===1&&<circle cx={link} cy={y-24} r={4} fill={selected}/>}
    {words.map((text,i)=>{
      const x=pos[i]!,on=i===3||(a.join===1&&i===(a.noun?2:1))
      const half=(compact?1:1.23)*[6,19,36,76][i]!
      return <g key={text} {...spot('word'+i,text+' · '+(i===3?'PP':i===2?'NP':i===1?'verb':'subject'))}>
        <Tag x={x} y={y} strong={on} size={compact?19:23} color={on?selected:ink}>{text}</Tag>
        {on&&<Guide x={x-half} y={y+10} u={x+half} v={y+10} dash={i===3} width={2.2} color={selected}/>}
      </g>
    })}
    {who.map((text,i)=><g key={i}>
      <Tag x={w*(i ? .738 : .262)} y={cy+dy/2+29} strong color={a.join===1&&a.noun===!!i?selected:muted}>{text}</Tag>
      <Guide x={w*(i ? .738 : .262)-44} y={cy+dy/2+4} u={w*(i ? .738 : .262)+44} v={cy+dy/2+4} color={faint} dash={false} width={2.8}/>
    </g>)}
    <g {...spot('binoculars',a.join===1?label:zh?'双筒望远镜':'Binoculars')}>
      <Skin name="language/binoculars" x={cx-dx/2} y={cy-dy/2} w={dx} h={dy}>
        <path d={`M${cx-18} ${cy}h36`} stroke="var(--lab-print)" strokeWidth={10}/>
        {[-1,1].map(s=><circle key={s} cx={cx+s*17} cy={cy+4} r={15} fill="var(--lab-sky)" stroke="var(--lab-print)" strokeWidth={3.2}/>)}
      </Skin>
    </g>
    <Drag control="attach" at="end" cx={cx} cy={cy} r={36} label={zh?'拖到我或向导这边':'Move to me or to the guide'} value={v=>v<w/2?0:1}/>
    {a.join===1&&<Tag x={w/2} y={h-68} size={17} color={selected} id="meaning" word={label}>
      {a.noun?(zh?'修饰名词短语':'Modifies the noun phrase'):(zh?'修饰动作':'Modifies the action')}
    </Tag>}
    {a.reveal===1&&<Tag x={w/2} y={h-26} size={compact?18:21} strong id="sentence" word={a.paraphrase}>{zh?a.gloss:a.paraphrase}</Tag>}
  </g>
}

function Tense({p,t,zh,compact}:SceneProps){
  const a=reading(p,t),w=compact?400:640,h=compact?400:320,base=compact?236:197
  const X=(v:number)=>40+v*(w-80)/12,time=(x:number)=>12*(x-40)/(w-80)
  const start=X(a.start),end=X(a.end),now=X(a.now),call=X(a.bell),color=a.relation==='inside'?teal:warm
  const safe=Math.max(75,Math.min(w-75,call))
  const result=wording(p,t,zh)
  return <g>
    <Tag x={w/2} y={31} size={compact?18:21} strong>I was reading when the phone rang.</Tag>
    <Guide x={40} y={base} u={w-40} v={base} dash={false} color={muted}/>
    {seq(13).map(n=><g key={n}>
      <Guide x={X(n)} y={base} u={X(n)} v={base+(n%3?5:10)} dash={false} color={muted}/>
      {n%3===0&&<Tag x={X(n)} y={base+31} size={15} color={muted}>{dial(n)}</Tag>}
    </g>)}
    <g {...spot('span',`${zh?'读书':'Reading'} ${dial(a.start)}–${dial(a.end)}`,'line')}>
      <path d={`M${start} ${base-35}H${end}`} stroke={faint} strokeWidth={14} strokeLinecap="round"/>
      <path d={`M${start} ${base-35}H${X(a.start+a.read)}`} stroke={blue} strokeWidth={11} strokeLinecap="round"/>
    </g>
    <Guide x={now} y={base-47} u={now} v={base} dash={false} color={ink} width={2.3}/>
    <path d={`M${now-5} ${base+1}l5-9 5 9Z`} fill={ink}/>
    <Pin x={end} y={base-35} r={8} outline id="stop" word={(zh?'放下书 ':'Stop reading ')+dial(a.end)}/>
    <g {...spot('bell',(zh?'铃响 ':'Call ')+dial(a.bell))}>
      <Guide x={call} y={base-105} u={call} v={base} width={2.4} color={warm}/>
      <path d={`M${call} ${base-118}l10 10 -10 10 -10 -10Z`} stroke={warm} strokeWidth={2.5} fill={a.seen?warm:paper}/>
      <Tag x={safe} y={base-132} size={17} color={warm} strong>{zh?'铃响':'Call'}　{dial(a.bell)}</Tag>
    </g>
    <Tag x={(start+end)/2} y={base-60} color={blue} strong>{zh?'读书':'Reading'}</Tag>
    <Drag control="bell" cx={call} cy={base-108} at="end" value={time} label={zh?'铃响的分钟':'Minute of the call'}/>
    <Drag control="put" cx={end} cy={base-35} at="end" value={time} label={zh?'放下书的分钟':'Minute I stopped reading'}/>
    <Tag x={w/2} y={h-68} color={a.seen?color:muted} strong size={compact?17:19} id="comparison" word={result}>
      {!zh&&a.seen&&a.relation==='inside'?'Call within the reading interval':result}
    </Tag>
    {a.seen&&<Tag x={w/2} y={h-30} color={muted} size={16}>
      {a.relation==='inside'?zh?'原句没有交代几点放下书':'The sentence leaves the end time open':
        a.relation==='edge'?zh?'需要更细的时间或上下文':'We need more context or finer timing':
          zh?'这份时间记录不符合原句':'This record does not fit the sentence'}
    </Tag>}
  </g>
}

function Morphology({p,t,zh,compact}:SceneProps){
  const a=wordParts(p,t),w=compact?400:640,h=compact?400:320
  const X=(v:number)=>(.22+.28*v)*w
  const A=X(a.inner[0]!),B=X(a.inner[1]!),cx=(A+B)/2,y=compact?123:106,outer=h-87
  const first=clamp(t/2),last=clamp((t-2)/2)
  const sense=zh?a.zh:a.meaning,stage=zh?a.stage:a.en
  return <g>
    <Tag x={w/2} y={30} color={muted} size={17}>{zh?'同一串字母':'Same spelling'} · unlockable</Tag>
    {a.bits.map((text,i)=><g key={text} {...spot('morph'+i,[zh?'前缀 un-':'Prefix un-',zh?'动词 lock':'Verb lock',zh?'后缀 -able':'Suffix -able'][i]!)}>
      <Tag x={X(i)} y={y-29} size={26} color={a.inner.some(n=>n===i)?blue:ink} strong>{text}</Tag>
      <Guide x={X(i)-31} y={y-19} u={X(i)+31} v={y-19} color={faint} dash={false} width={2}/>
    </g>)}
    <path d={`M${A} ${y-8}v16H${B}v-16`} pathLength="1" strokeDasharray="1" strokeDashoffset={1-first} stroke={blue} strokeWidth={2.5} fill="none"/>
    <Pin x={cx} y={y+8} r={7} id="joinFirst" word={(zh?'先构成 ':'Join first ')+a.intermediate}/>
    <Drag cx={cx} cy={y+8} control="first" at="end" value={x=>x>=w/2?1:0} label={zh?'第一层括号的位置':'Inner bracket'}/>
    {first===1&&<g {...spot('firstword',a.intermediate+' · '+stage)}>
      <Tag x={cx} y={y+47} color={blue} strong size={21}>{a.intermediate}</Tag>
      <Tag x={cx} y={y+74} size={17}>{stage}</Tag>
    </g>}
    {last>0&&<path d={`M${X(a.reverse?2:0)} ${y-4}V${outer-25}H${cx}V${y+85}`} pathLength="1" strokeDasharray="1" strokeDashoffset={1-last} stroke={teal} strokeWidth={2.6} fill="none"/>}
    {last===1&&<g {...spot('full',sense)}>
      <Tag x={w/2} y={outer+20} color={teal} strong size={compact?21:24}>{a.reverse?'[un + lock] + able':'un + [lock + able]'}</Tag>
      <Tag x={w/2} y={h-25} strong size={21}>{sense}</Tag>
    </g>}
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={attachment:Attachment,pastContinuous:Tense,unlockable:Morphology}
