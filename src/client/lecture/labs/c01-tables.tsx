import {decompose,decompFilm,joinFilm,nestedCost} from '../../../model/lecture/labs/transactions.js'
import {Guide,MathLine,spot,muted,blue,teal,warm,ink,paper,faint,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Label,Tap,Options} from './step-paper.js'
import {Keycap,Pointer,line,navy,tint} from './c01-ink.js'

export function Normal({p,t,zh,compact}:SceneProps) {
  const {w,h}=space(compact),a=decompose(p),{now:s}=decompFilm.at(p,t),current=a.joined[s.i]
  const count=Math.min(a.joined.length,Math.max(0,s.i+1)),rows=a.joined.slice(0,count)
  const extra=rows.filter(r=>r.extra).length,common=a.common
  const code=(v:string)=>zh?v:v==='甲'?'S1':v==='乙'?'S2':v
  const short=(r:string[])=>r.map(code).join('')
  const names=zh?['人','课','室']:['S','C','R'],widths=[w*.223,w*.223,w*.34]
  const centers=[w*.124,w*.433,w*.813],Y=(j:number)=>h*(.159+j*.103)
  const room=a.data.find(r=>r[1]===current?.result[1])?.[2]
  const key=common===0?(zh?'人':'Student'):(zh?'课':'Course')
  const match=current?code(current.result[common]!):''
  const reason=current?.extra?current.result[1]+' → '+room+(zh?' 室，拼出 ':' · got ')+current.result[2]+(zh?' 室':''):
    current?key+' = '+match:zh?'课程决定教室':'Course → room'
  const source=(zh?'原表 ':'Original ')+a.data.length+(zh?' 行　':' rows　')+a.data.map(short).join(' · ')
  const column=(j:number,n:number)=>centers[j]!+widths[j]!*(j===2?(n-1.24)*.25:(n-.5)*.47)
  const cell=(j:number,k:number,r:string[])=>{
    const x=centers[j]!,y=Y(k),W=widths[j]!,H=h*.087
    const selected=j===2?s.i===k:!!current&&k===(j?current.j:current.i)
    const added=j===2&&a.joined[k]!.extra,tone=added?warm:j===2?teal:blue
    const word=r.map(code).join(' ')+(added?' ×':'')
    const link=j===1?0:common
    return <g key={k} {...spot('row'+j+k,word)}>
      <rect x={x-W/2} y={y-H/2} width={W} height={H} rx={6} fill={selected?tint(tone,12):paper}
        stroke={added||selected?tone:line} strokeWidth={selected?2.5:1.4} strokeDasharray={added?'5 3':undefined}/>
      {r.map((v,n)=>{
        const X=column(j,n),lit=n===link&&selected
        return <g key={n}>
          {lit&&<rect x={X-15} y={y-H*.39} width={30} height={H*.78} rx={4} fill={blue}/>}
          <Label x={X} y={y+6} width={j===2?W*.23:W*.45} size={17} text={code(v)}
            tone={lit?paper:added?warm:selected?tone:ink} strong={selected||added}/>
        </g>
      })}
      {added&&<Label x={x+W*.385} y={y+6} width={W*.18} text="×" size={18} tone={warm} strong/>}
      {j===2&&<Tap x={x} y={y} h={h*.099} w={W} label={word} control="time" value={k+2}/>}
    </g>
  }
  return <g>
    {s.i===-2?<g>
      <Label x={w*.24} y={29} width={w*.43} text={names.join('　　')} size={18} tone={navy} strong/>
      <Label x={w*.755} y={29} width={w*.47} text={zh?'课程 → 教室':'Course → room'} size={17} tone={navy} strong/>
      {a.data.map((r,j)=>{
        const y=h*(.214+.156*j)
        return <g key={j}>
          <Keycap x={w*.24} y={y} w={w*.414} h={36} value={r.map(code).join('　　')} id={'raw'+j} kind="tint" size={18}/>
          <Pointer x={w*.455} y={y} u={w*.577} v={y} tone={teal} width={2}/>
          <Keycap x={w*.755} y={y} w={w*.322} h={36} value={r[1]+' → '+r[2]} id={'room'+j} tone={teal} size={18} kind="tint"/>
        </g>
      })}
      <Label x={w/2} y={h*.687} width={w-15} text={(zh?'原表行数 ':'Original rows ')+a.data.length} tone={navy} id="source" strong/>
    </g>:<g>
      {[a.left,a.right,rows.map(r=>r.result)].map((table,j)=>{
        const title=j===0?names.slice(0,2):j===1?[names[common],names[2]]:names
        return <g key={j}>
          {title.map((v,n)=><Label key={'title'+n} x={column(j,n)} y={h*.069} width={widths[j]!*.28}
            text={v!} tone={n===(j===1?0:common)?blue:muted} size={17} strong/>)}
          {table.map((r,k)=>cell(j,k,r))}
        </g>
      })}
      {current&&<g>
        <Pointer x={w*.24} y={Y(current.i)} u={w*.317} v={Y(current.j)} tone={blue} width={2.5}/>
        <Pointer x={w*.55} y={Y(current.j)} u={w*.638} v={Y(s.i)} tone={current.extra?warm:teal} width={2.5}/>
      </g>}
      <Label x={w*.28} y={h*.498} width={w*.533} text={reason} tone={current?.extra?warm:navy} strong id="pair" size={18}/>
      <Label x={w*.141} y={h*.591} width={w*.26} text={(zh?'已拼 ':'Joined ')+count} tone={teal} size={17} id="joined" strong/>
      <Label x={w*.42} y={h*.591} width={w*.27} text={(zh?'多出 ':'Extra ')+extra} tone={extra?warm:muted} size={17} id="extra" strong/>
      <Label x={w/2} y={h*.724} width={w-10} text={source} id="source" size={17} tone={navy}/>
    </g>}
    {[p.both,p.same].map((on,j)=>{
      const label=j?on?zh?'同一间教室':'Same room':zh?'不同教室':'Different rooms':
        zh?'甲选 '+(on?2:1)+' 门':on?'S1 takes both':'S1 takes A'
      return <g key={j}>
        <Keycap x={w*(j?.75:.25)} y={h*.823} w={w*.435} h={28} value={label} size={16} tone={navy} kind="tint"/>
        <Tap x={w*(j?.75:.25)} y={h*.823} h={h*.103} w={w*.47} label={label} control={j?'same':'both'} value={on?0:1}/>
      </g>
    })}
    <Options x={7} y={h-17} w={w-14} items={zh?['按课程拼','按学生拼']:['Join on course','Join on student']}
      selected={p.byStudent!} control="byStudent"/>
  </g>
}
export function Plan({p,t,zh,compact,counterpart}:SceneProps) {
  const {w,h}=space(compact),{i}=joinFilm.at(p,t),a=nestedCost(p)
  const plans=counterpart?[a]:[nestedCost({...p,right:0}),nestedCost({...p,right:1})]
  const active=+!!p.right,round1=i>=1,round2=i>=2
  const max=Math.max(1,...plans.map(v=>v.cost),counterpart?nestedCost(counterpart).cost:0)
  const width=w/plans.length,bar=width*.885
  const large=compact&&plans.some(v=>v.cost>=1e5||v.inter>99999)
  const rows=(n:number)=>n+(zh?' 行':n===1?' row':' rows')
  const kept=(n:number)=>compact&&!zh&&n>=1e8?String(n):rows(n)
  const inputs=[a.r,a.s,a.t],tx=(j:number)=>w*(j+.5)/3
  const op=(u:number,v:number,total:number,y:number,x:number,color:string,id:string)=>{
    const product=u+' × '+v+' = '+total
    return <g {...spot(id,product)}>
      {large?<g>
        <Label x={x} y={y-5} width={width-12} text={u+' × '+v} tone={color} size={16}/>
        <Label x={x} y={y+15} width={width-12} text={'= '+total} tone={color} size={16} strong/>
      </g>:<MathLine x={x} y={y} w={width-10} h={34} size={Math.min(18,(width-18)/(.59*product.length))} math={u+'\\times '+v+'='+total}/>}
    </g>
  }
  return <g>
    {inputs.map((n,j)=>{
      const name='ABC'[j]!,x=tx(j)
      return <Keycap key={j} x={x} y={h*.071} w={w*.301} h={33} value={name+' '+(compact&&n>=1e6?n:rows(n))} word={name+' · '+rows(n)}
        id={'table'+name} size={18} kind={j===1?'tint':'plain'}/>
    })}
    {!counterpart&&<Guide x={w/2} y={h*.198} u={w/2} v={h*.862} color={faint} dash={false}/>}
    {plans.map((v,j)=>{
      const right=v.side==='C',chosen=active===+right,x=width*(.5+j),tone=chosen?blue:teal
      const suffix=chosen?'':'Other',first=round1?v.first:0,second=round2?v.next:0
      const sum=first+second
      const from=right?[1,2]:[0,1]
      return <g key={j}>
        {from.map((k,m)=><Pointer key={k} x={tx(k)+(k===1?(right?1:-1)*w*.066:0)} y={h*.071+18}
          u={x+(m-.5)*width*.315} v={h*.203} tone={round1?tone:line} width={2.1} head={6}/>)}
        {round1?op(v.head,v.s,first,h*.268,x,tone,'first'+suffix):
          <Label x={x} y={h*.268+6} width={width-10} text={right?'B ⋈ C':'A ⋈ B'} size={18} tone={muted}/>}
        <Keycap x={x} y={h*.389} w={width*.788} h={30} id={'intermediate'+suffix} size={17} tone={tone}
          kind={i===1&&chosen?'gold':round1?'tint':'ghost'} value={round1?(zh?'中间 ':'Keep ')+kept(v.inter):'…'}/>
        <Label x={x} y={h*.491} width={width-10} text={(zh?'再连 ':'Join ')+v.last+' · '+rows(v.tail)} tone={round2?warm:muted} size={16}/>
        {round2?op(v.inter,v.tail,second,h*.578,x,tone,'second'+suffix):
          <Label x={x} y={h*.578} width={width-10} text="…" tone={muted}/>}
        <Keycap x={x} y={h*.691} w={width*.788} h={30} id={'result'+suffix} size={17}
          kind={round2?chosen?'solid':'tint':'ghost'} tone={tone} value={round2?(zh?'结果 ':'Out ')+kept(v.out):'…'}/>
        <rect x={x-bar/2} y={h*.774} width={bar} height={10} fill={tint(navy,9)}/>
        <rect x={x-bar/2} y={h*.774} width={bar*first/max} height={10} fill={tone}/>
        <rect x={x-bar/2+bar*first/max} y={h*.774} width={bar*second/max} height={10} fill={warm}/>
        <Label x={x} y={h*.866} width={width-8} text={zh?'比较 '+sum+' 次':'Checks '+sum}
          tone={chosen?navy:teal} strong id={'checks'+suffix} size={17}/>
      </g>
    })}
    <Options x={6} y={h-16} w={w-12} items={['(A ⋈ B) ⋈ C','A ⋈ (B ⋈ C)']} control="right" selected={p.right!}/>
  </g>
}
