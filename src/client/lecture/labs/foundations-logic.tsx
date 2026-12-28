import {meeting,people} from '../../../model/lecture/labs/foundations-logic.js'
import {Tag,Guide,MathLine,Arrow,seq,spot,blue,teal,ink,warm,muted,faint,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {space} from './plot-paper.js'

export {Godel} from './m17-godel.js'

// 蓝圈是一行的见证。竖线只走到第一个不能来的人，换一行仍要查同一列。
export function Quantifiers({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),a=meeting(p,t),done=a.k===3
  const area=compact?w:393,dx=area*.19,dy=compact?65:66
  const X=(j:number)=>area*.195+j*dx,Y=(i:number)=>71+dy*i
  const name=zh?['周一','周二','周三']:['Mon','Tue','Wed']
  const bottom=compact?262:274,tip=area*.87
  return <g>
    <Label x={tip} y={25} width={96} text={zh?'各自最早':'First day'} size={16} tone={blue}/>
    {name.map((day,j)=>{
      const x=X(j),block=a.rows.slice(0,a.k).findIndex(v=>!(v&(1<<j)))
      const good=a.k>0&&!!(a.common&(1<<j)),edge=x+25
      const absent=a.rows.slice(0,a.k).map((r,i)=>r&(1<<j)?'':'ABC'[i]).join('')
      const word=a.k===0?'—':good?'✓':(zh?'缺 ':'− ')+absent
      return <g key={day}>
        <Label x={x} y={25} width={dx-5} text={day} size={17} tone={good?teal:ink} strong={good}/>
        {a.k>0&&<g>
          {good&&<rect x={x-27} width={54} y={Y(0)-26} height={dy*(a.k-1)+52} rx={11}
            fill={teal} fillOpacity={.105} stroke={teal} strokeWidth={1.8}/>}
          {block>=0&&<>
            <Guide x={edge} y={39} u={edge} v={Y(block)} color={warm} width={2.3} dash={false}/>
            <Guide x={edge-8} y={Y(block)} u={edge+6} v={Y(block)} color={warm} width={2.5} dash={false}/>
            <Guide x={edge} y={Y(block)+7} u={edge} v={bottom-20} color={faint}/>
          </>}
          {good&&<Arrow x1={done?x:edge} y1={Y(a.k-1)+27} x2={done?x:edge} y2={bottom-19} color={teal} width={2.2} dashed={!done}/>}
        </g>}
        <Label x={x} y={bottom} text={word} tone={a.k===0?muted:good?teal:warm} size={17} width={dx-6}
          strong id={'shared'+j}/>
      </g>
    })}
    {a.rows.map((row,i)=>{
      const cy=Y(i),seen=i<a.k,who='ABC'[i]!,first=a.witness[i]!
      const choice=seen?(first<0?(zh?'没空':'None'):name[first]!):'—'
      return <g key={i}>
        <Tag x={21} y={cy+6} size={19} strong color={seen?ink:muted}>{who}</Tag>
        <Tap x={21} y={cy} w={36} h={48} label={(zh?'读到 ':'Read through ')+who} control="time" value={(i+1)*2}/>
        {seq(3).map(j=>{
          const x=X(j),ok=!!(row&(1<<j)),word=who+' '+name[j]+(ok?' ✓':' ×')
          const tone=!seen?muted:ok?blue:warm
          return <g key={j} {...spot('check'+i+j,word)}>
            <Tag x={x} y={cy+7} size={23} strong color={tone}>{ok?'✓':seen?'×':'–'}</Tag>
            {first===j&&seen&&<circle cx={x} cy={cy} r={18} fill="none" stroke={blue} strokeWidth={2.3}/>}
            <Tap x={x} y={cy} w={dx-7} h={dy-9} label={word} value={row^(1<<j)} control={people[i]!}/>
          </g>
        })}
        {seen&&<Arrow x1={area*.68} y1={cy} x2={area*.765} y2={cy} width={2.1} color={row?blue:warm}/>}
        <Label x={tip} y={cy+6} text={choice} width={area*.2} size={17} strong={seen}
          id={'day'+i} tone={seen?row?blue:warm:muted}/>
      </g>
    })}
    {compact?<Guide x={13} y={284} u={w-13} v={284} dash={false} color={faint}/>:
      <Guide x={area+1} y={25} u={area+1} v={h-25} dash={false} color={faint}/>}
    {[false,true].map((together,i)=>{
      const ok=together?!!a.common:a.each===a.k,judge=done?(ok?'  ✓':'  ×'):''
      const tone=!a.k?muted:!ok?warm:together?teal:blue
      const label=together?(zh?'共同日期':'Shared days'):(zh?'有空的人':'People free')
      const count=together?(a.k?a.count+(zh?' 天':''):'—'):(a.k?a.each+' / '+a.k:'0')
      const cx=compact?80:(area+w)/2,cy=compact?316+54*i:89+135*i
      const math=together?'\\exists y\\,\\forall x\\ R(x,y)':'\\forall x\\,\\exists y\\ R(x,y)'
      return <g key={i}>
        <MathLine x={cx} y={compact?cy:cy-24} w={compact?155:222} h={33} math={math} size={17}/>
        <Label x={compact?272:cx} y={compact?cy+6:cy+22} text={label+'  '+count+judge}
          tone={tone} size={17} strong width={compact?243:234} id={'truth'+i}/>
      </g>
    })}
  </g>
}
