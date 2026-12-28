import {omitted} from '../../../model/lecture/labs/foundations-set.js'
import {Tag,Guide,MathLine,seq,spot,blue,teal,ink,warm,muted,faint,paper,type SceneProps} from './paper.js'
import {Options,Label,Tap} from './step-paper.js'
import {space} from './plot-paper.js'

export {Ordinal} from './m17-ordinal.js'

// 对角格右侧留出一条竖直通道。原位和新位在同一列，旁边的证据逐行出现。
export function Cantor({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),a=omitted(p,t)
  const dx=compact?44:68,dy=compact?43:34
  const X=(j:number)=>(compact?58:75)+dx*j,Y=(i:number)=>(compact?81:73)+dy*i
  const row=compact?16:23,out=compact?304:250,side=compact?338:518
  const col=p.copy?warm:teal,r=compact?14:13
  const result=zh?'排除 ':'Excluded '
  return <g>
    <Options x={w*.09} y={22} w={w*.82} items={zh?['逐位翻转','原样抄']:['Flip diagonal','Copy diagonal']}
      control="copy" selected={p.copy!}/>
    <Label x={row} y={compact?54:48} width={compact?32:43} text={zh?'行':'Row'} size={15} tone={muted}/>
    {seq(5).map(j=><Tag key={j} x={X(j)} y={compact?54:48} size={15} color={muted}>{j+1}</Tag>)}
    <Label x={side} y={compact?54:48} width={compact?116:209} text={zh?'只比第 n 位':'Compare bit n'}
      size={16} tone={muted}/>
    {a.k>0&&<rect x={1} y={Y(a.k-1)-dy/2+1} width={w-2} height={dy-2} rx={6} fill={blue} fillOpacity={.055}/>}
    {a.rows.map((word,i)=>{
      const cy=Y(i),ready=i<a.k,x=X(i),bit=a.output[i]
      const proof=word[i]+(a.witness[i]?'  ≠  ':'  =  ')+bit
      const direction=x+(compact?18:23)
      return <g key={i}>
        <Tag x={row} y={cy+6} color={ready?blue:muted} size={17} strong={ready}>{i+1}</Tag>
        <Tap x={row} y={cy} w={compact?31:39} h={dy-1} label={(zh?'查到第 ':'Check through row ')+(i+1)+(zh?' 行':'')}
          control="time" value={i+1}/>
        {[...word].map((v,j)=>{
          const cx=X(j),diag=i===j
          const title=(zh?'第 ':'Row ')+(i+1)+(zh?' 行第 ':' · bit ')+(j+1)+(zh?' 位  ':'  ')+v
          return <g key={j} {...spot('grid'+i+j,title)}>
            {diag&&<circle cx={cx} cy={cy} r={r} fill={blue} fillOpacity={ready?.10:0}
              stroke={blue} strokeWidth={ready?2.2:1.6} strokeDasharray={ready?undefined:'3 3'}/>}
            <Tag x={cx} y={cy+6} size={18} strong={diag} color={diag?blue:ink}>{v}</Tag>
            <Tap x={cx} y={cy} w={dx-3} h={dy-2} label={title} control={'r'+i} value={p['r'+i]!^(16>>j)}/>
          </g>
        })}
        <Tag x={X(4)+dx*.74} y={cy+4} size={17} color={muted}>…</Tag>
        {ready&&<>
          <g {...spot('trace'+i,proof,'line')} pointerEvents="none">
            <path d={'M'+(x+r-3)+' '+(cy+8)+' L'+direction+' '+(cy+13)+' V'+Math.max(cy+14,out-24)+' L'+(x+6)+' '+(out-16)}
              stroke={col} strokeWidth={i===a.k-1?2.4:1.55} strokeDasharray={p.copy?'4 3':undefined} fill="none"/>
            <path d={'M'+(x+3)+' '+(out-14)+' l3 -9 6 6 Z'} fill={col}/>
          </g>
          <g {...spot('proof'+i,(i+1)+' · '+proof)}>
            <Tag x={side-(compact?34:48)} y={cy+6} color={blue} size={18} strong>{word[i]}</Tag>
            <Tag x={side} y={cy+6} color={col} size={19} strong>{a.witness[i]?'≠':'='}</Tag>
            <Tag x={side+(compact?34:48)} y={cy+6} color={col} size={18} strong>{bit}</Tag>
          </g>
        </>}
      </g>
    })}
    {seq(3).map(i=><circle key={i} cx={row} cy={(Y(4)+out)/2+(i-1)*4.7} r={1.6} fill={muted}/>)}
    <Tag x={row} y={out+6} color={col} size={20} strong>b</Tag>
    {seq(5).map(j=><g key={j}>
      <rect x={X(j)-16} y={out-14} width={32} height={28} rx={5} fill={paper} stroke={j<a.k?col:faint}
        strokeWidth={j<a.k?2:1.4} strokeDasharray={j<a.k?undefined:'4 4'}/>
      {j<a.k&&<Tag x={X(j)} y={out+6} color={col} strong id={'bit'+j} word={'b'+(j+1)+' · '+a.output[j]}>{a.output[j]}</Tag>}
    </g>)}
    <Tag x={X(4)+dx*.74} y={out+4} color={muted}>…</Tag>
    <Label x={side} y={out+6} width={compact?120:205} tone={col} size={17} strong
      text={a.k?result+a.distinct+' / '+a.k:'—'} id="diff"/>
    <Guide x={10} y={out+24} u={w-10} v={out+24} color={faint} dash={false}/>
    <MathLine x={compact?w/2:116} y={compact?349:h-23} w={207} h={32} math={p.copy?'b_n=a_{nn}':'b_n=1-a_{nn}'} size={18}/>
    <Label x={compact?w/2:420} y={compact?h-14:h-18} width={compact?w-16:420} size={17} tone={ink}
      text={p.copy?(zh?'这一位相同，其他位未必相同。':'Other bits can still differ.'):
        (zh?'任取第 n 行，第 n 位一定不同。':'Every row n differs at bit n.')}/>
  </g>
}
