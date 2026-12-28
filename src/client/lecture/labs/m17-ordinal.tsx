import {order} from '../../../model/lecture/labs/foundations-set.js'
import {Tag,Guide,MathLine,Arrow,seq,spot,blue,teal,ink,warm,muted,faint,paper,type SceneProps} from './paper.js'
import {Options,Label,Tap} from './step-paper.js'
import {space} from './plot-paper.js'

// 每一级把现有前缀接上该集合的每一项。集合为空就没有下一层。
function Choices({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=order(p,t)
  const known=Math.floor(t/2),valid=a.hits.every(Boolean)
  const y=compact?145:118,base=compact?219:177,dy=compact?51:42
  const levels:number[][][]=[[[]]]
  for(const row of a.rows){
    levels.push(levels.at(-1)!.flatMap(prefix=>row.map(v=>[...prefix,v])))
  }
  const X=(d:number,i:number)=>35+(w-45)*(i+.5)/levels[d]!.length
  const Y=(d:number)=>base+dy*(d-1)
  const result=a.total===0?(zh?'C 是空集，无法选择':'C is empty · no choice'):
    valid?(zh?'每组各选了一项':'One item per set'):(zh?'有的组没选到有效项':'Missing or invalid choice')
  return <g>
    <Options x={10} y={compact?64:62} w={w-20} items={zh?['每组 2 项','含空集','不等长']:['Pairs','Empty member','Mixed sizes']}
      control="set" selected={p.set!}/>
    {a.rows.map((row,i)=>{
      const center=w*(i+.5)/3,delta=Math.min(w/9-2,54),picked=a.select[i]!,seen=i<known,ok=a.hits[i]
      const selected='ABC'[i]+' → '+(picked||'—')+(seen?ok?'  ✓':'  ×':'')
      return <g key={i}>
        <Label x={center} y={y-(compact?34:24)} width={w/3-9} text={selected} tone={seen?ok?teal:warm:muted}
          size={17} strong={seen} id={'choice'+i}/>
        {!row.length&&<Tag x={center} y={y+6} size={22} color={warm} strong>∅</Tag>}
        {row.map((n,j)=>{
          const x=center+(j-(row.length-1)/2)*delta,on=n===picked
          const word='ABC'[i]+' · '+n+(on?(zh?' 已选':' selected'):'')
          return <g key={j} {...spot('pick'+i+n,word)}>
            <circle cx={x} cy={y} r={15} fill={on?blue:paper} stroke={on?blue:muted} strokeWidth={1.7}/>
            <Tag x={x} y={y+6} color={on?paper:ink} size={18} strong>{n}</Tag>
            <Tap x={x} y={y} value={on?0:n} w={delta-1} h={compact?42:36} control={'v'+i} label={word}/>
          </g>
        })}
      </g>
    })}
    <Guide x={10} y={y+(compact?38:25)} u={w-10} v={y+(compact?38:25)} dash={false} color={faint}/>
    {seq(3).map(j=>{
      const d=j+1,row=levels[d]!,cy=Y(d)
      return <g key={j}>
        <Tag x={16} y={cy+5.5} size={16} color={muted}>{'ABC'[j]}</Tag>
        {!row.length&&<Label x={w/2} y={cy+6} text="∅" width={96} tone={warm} size={20}/>}
        {row.map((prefix,i)=>{
          const hit=d<=known&&prefix.every((v,k)=>a.select[k]===v)
          const x=X(d,i),u=X(d-1,Math.floor(i/a.rows[j]!.length)),text=prefix.join('')
          const tone=hit?teal:d<=known?ink:muted,room=Math.min(61,(w-45)/row.length-3)
          return <g key={i} {...spot('path'+j+'-'+i,prefix.map((v,k)=>'ABC'[k]+'→'+v).join('  '))}>
            {j>0&&<Guide x={u} y={cy-dy+13} u={x} v={cy-14} dash={d>known}
              color={hit?teal:faint} width={hit?3.5:1.6}/>}
            {hit&&<rect x={x-room/2} y={cy-13} width={room} height={26} fill={teal} fillOpacity={.14}
              stroke={teal} strokeWidth={1.8} rx={5}/>}
            <Label x={x} y={cy+5.5} width={room} text={text} tone={tone} size={17} strong={hit}/>
          </g>
        })}
      </g>
    })}
    <Label x={w/2} y={compact?h-39:h-14} width={w-12} tone={ink} size={17} strong id="total"
      text={(zh?'选法 ':'Choices ')+a.rows.map(r=>r.length).join(' × ')+' = '+a.total+
        (!compact&&known===3?'   ·   '+result:'')}/>
    {compact&&known===3&&<Label x={w/2} y={h-12} width={w-10} size={16} text={result} tone={valid?teal:warm}/>}
  </g>
}

export function Ordinal(props:SceneProps){
  const {p,t,compact,zh}=props,{w,h}=space(compact),a=order(p,t)
  const labels=a.mode===0?[...a.labels,'…']:a.labels
  const step=(w-22)/labels.length
  const X=(i:number)=>11+(i+.5)*step
  const from=(i:number)=>11+(i+.5)*(w-22)/7
  const y=compact?127:110,base=compact?258:205
  const j=a.k||1,show=a.visible>j
  const formula=a.mode?'\\omega+'+a.k+(a.k?'':'=\\omega'):a.k+'+\\omega=\\omega'
  const last=a.maximum?(zh?'最后一项 ':'Last ')+a.image[a.k-1]:(zh?'没有最后一项':'No last point')
  const law=a.maximum?(zh?'顺序颠倒':'Reversed'):(zh?'保持顺序':'In order')
  const sample='0 < '+j+'    →    '+a.image[0]+(a.maximum?' > ':' < ')+a.image[j]
  return <g>
    <Options x={4} y={22} w={w-8} selected={p.mode!} control="mode" items={zh?['前添','末添','选取函数']:['Prepend','Append','Choice']}/>
    {a.mode===2?<Choices {...props}/>:<g>
      <Label x={compact?34:57} y={69} width={compact?64:108} text={zh?'新增':'Extra'} size={16} tone={muted}/>
      <Options x={compact?71:122} w={compact?170:221} y={69} items={['0','1','2','3']} control="tail" selected={a.k} at="keep"/>
      <MathLine x={compact?319:490} y={64} w={compact?150:263} h={37} math={formula} size={19}/>
      <Guide x={15} y={y} u={w-15} v={y} color={faint} dash={false}/>
      <Guide x={15} y={base} u={w-15} v={base} color={faint} dash={false}/>
      {seq(6).map(i=>{
        const dest=labels.indexOf(a.image[i]!),x=from(i),u=X(dest),anchor=i===0||i===j
        const tone=i<a.k?warm:blue,seen=i<a.visible
        return <g key={i}>
          {seen&&<g {...spot('map'+i,i+' → '+a.image[i],'line')}>
            <Arrow x1={x} y1={y+20} x2={u} y2={base-20} color={anchor?tone:muted} width={anchor?3:1.6} dashed={!anchor}/>
          </g>}
          <circle cx={x} cy={y} r={16} fill={paper} stroke={anchor&&seen?tone:paper} strokeWidth={2}/>
          <Tag x={x} y={y+6} color={seen?anchor?tone:ink:muted} strong={anchor&&seen}>{i}</Tag>
          <Tap x={x} y={y} w={Math.min(64,(w-22)/7-1)} h={42} label={(zh?'配到 ':'Pair through ')+i} control="time" value={i+1}/>
        </g>
      })}
      <Tag x={from(6)} y={y+4} color={muted}>…</Tag>
      {labels.map((word,i)=>{
        const x=X(i),star=word.startsWith('★'),tone=star?warm:blue
        const focus=word===a.image[0]||word===a.image[j],hot=focus&&a.image.indexOf(word)<a.visible
        return <g key={i} {...spot('label'+i,word)}>
          <rect x={x-17} y={base-16} width={34} height={32} fill={paper} stroke={hot?tone:paper} strokeWidth={2} rx={7}/>
          <Label x={x} y={base+6} width={step-4} tone={star||hot?tone:word==='…'?muted:ink} text={word} size={17} strong={hot}/>
        </g>
      })}
      {a.maximum&&<Guide x={X(labels.length-1)-14} y={base+22} u={X(labels.length-1)+14} v={base+22}
        color={warm} width={3} dash={false}/>}
      <Label x={w/2} y={compact?325:262} width={w-16} tone={show?a.maximum?warm:teal:muted} strong size={19}
        text={show?sample+'    ·    '+law:(zh?'点上排数字，跟着箭头看配对':'Tap the top row to follow the pairs')} id="order"/>
      <Label x={w/2} y={h-(compact?25:14)} width={w-12} tone={ink} size={17}
        text={last+(zh?'    ·    仍然可数':'    ·    Still countable')} id="last"/>
    </g>}
  </g>
}
