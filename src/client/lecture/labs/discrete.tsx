import type {ComponentType} from 'react'
import {unionCount,clockCalc,continuation} from '../../../model/lecture/labs/discrete.js'
import {links,linkKey,walk} from '../../../model/lecture/labs/discrete-graph.js'
import {Tag,Guide,Pin,seq,blue,teal,warm,ink,faint,muted,paper,amber,type SceneProps} from './paper.js'
import {space,clean,plane,Axes} from './plot-paper.js'
import {Label,Tile,Options,Tap} from './step-paper.js'
import {geometryViews} from './discrete-geometry.js'
const digits=(v:number)=>v.toLocaleString('en-US')
function Inclusion({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=unionCount(p,t),step=(h-171)/3
  const expression=['+ '+digits(a.once),'− '+digits(a.twice),'+ '+digits(a.all)]
  return <g>
    <Label x={w/2} y={23} width={w-18} size={18} text={`n = ${a.n}   k = ${a.k}    ·    `+(zh?'现在计了 ':'Count ')+digits(a.current)}/>
    {(zh?['标记数 · 实际数','计数示例','剩几份']:['Marks · Groups','Example','Copies']).map((s,i)=>
      <Label key={i} x={w*[.176,.53,.87][i]!} y={53} width={w*.3} size={16} text={s} tone={muted}/>)}
    {a.groups.map((r,i)=>{
      const y=66+(i+.5)*step
      return <g key={i}>
        <Guide x={w*.05} y={y-step*.5} u={w*.95} v={y-step*.5} color={faint} dash={false}/>
        <Label x={w*.176} y={y+6} width={w*.32} text={(i+1)+' · '+digits(r.number)} size={17} id={'true'+i}/>
        {i===2&&!!r.number&&<path d={'M'+w*.35+' '+y+'H'+w*.941} stroke={amber} strokeWidth={step*.8} opacity={.24}/>}
        {!!r.number&&seq(i+1+Number(i===2&&a.stage===3)).map(j=>{
          const x=w*.53+(j-i/2-.25)*(compact?33:43),cut=a.stage>1&&j<[0,1,3][i]!
          return <g key={j}>
            <circle cx={x} cy={y} r={13} stroke={j===3?teal:blue} strokeWidth={2} fill={paper}/>
            <Tag x={x} y={y+5} size={16} color={j===3?teal:blue} strong>{j===3?'+1':'ABC'[j]}</Tag>
            {cut&&<Guide x={x-12} y={y+12} u={x+12} v={y-12} color={warm} width={3.2} dash={false}/>}
          </g>
        })}
        <Label x={w*.87} y={y+7} width={w*.23} text={r.number?'× '+r.weight:'—'} tone={r.weight===1?teal:warm} strong size={21} id={'copies'+i}/>
      </g>
    })}
    {expression.map((v,i)=>{
      const x=w*(i+.5)/3
      return <g key={i}>
        <Label x={x} y={h-67} width={w*.31} text={v} size={18} tone={i>a.stage-1?muted:i===1?warm:blue}/>
        {a.stage===i+1&&<Guide x={x-18} y={h-59} u={x+18} v={h-59} color={blue} dash={false} width={2.7}/>}
        <Tap x={x} y={h-71} w={w*.32} label={v} control="time" value={2*i}/>
      </g>
    })}
    <Options control="ordered" selected={p.ordered!} items={zh?['组合','排列']:['Combinations','Permutations']} x={0} w={w} y={h-18} at="keep"/>
  </g>
}
function Graph({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),g=walk(p,t),m=p.mode!,labels='ABCD'
  const span=compact?w:382,bot=compact?212:244
  const u=[.5,.105,.895,.5].map(q=>q*span),v=[53,bot,bot,53+.59*(bot-53)]
  const fill=[blue,warm,teal,ink],symbol=['●','■','▲','◆']
  const shapes=seq(4).map(i=>p['color'+i]!)
  const text=m===0?(zh?'奇度点 ':'Odd vertices ')+g.odd+(zh?'   ·   已走 ':'   ·   Traversed ')+g.advance+'/'+g.active.length:
    m===1?(zh?'相邻同色的边 ':'Conflicting edges ')+g.conflicts.length:
      !g.match?(zh?'共用端点 · 最多 ':'Shared vertex · Maximum ')+g.maximum:(zh?'选中 ':'Selected ')+g.chosen.length+(zh?'  ·  最多 ':'  ·  Maximum ')+g.maximum
  return <g>
    <Label x={w/2} y={20} width={w-12} text={text} size={18}/>
    {links.map(([r,s],i)=>{
      const key=linkKey(i),present=!!p[key],x=u[r]!,y=v[r]!,a=u[s]!,b=v[s]!,pos=g.route.indexOf(i)
      const used=pos>=0&&pos<g.advance,chosen=p[key]===2
      const lit=m===0?used:m===1?g.conflicts.includes(i):chosen
      const stranded=!m&&present&&!used&&g.advance===g.route.length
      const tone=stranded?warm:lit?(m===1||m===2&&!g.match?warm:blue):present?muted:faint
      const label=key.toUpperCase(),id='edge'+i
      const action=m===2?(chosen?1:2):present?0:1
      return <g key={i}>
        {!m&&used&&<g transform={`translate(${x+(a-x)*(g.visited[pos]===r?.73:.27)} ${y+(b-y)*(g.visited[pos]===r?.73:.27)}) rotate(${Math.atan2(b-y,a-x)*180/Math.PI+(g.visited[pos]===r?0:180)})`}>
          <path d="M-6 -5L6 0L-6 5Z" fill={blue}/>
        </g>}
        <path d={`M${x} ${y}L${a} ${b}`} stroke={tone} strokeDasharray={!present||m===1&&lit?'5 5':'none'}
          fill="none" strokeWidth={lit?3.5:1.7}/>
        <Tile x={(x+a)/2} y={(y+b)/2} w={28} h={26} round id={id} word={label+(present?' ✓':' ×')}
          value={!present?'+':m===0&&used?pos+1:m===2&&chosen?'✓':m===1&&lit?'!':'·'} tone={tone} size={16}/>
        {(!m||m===1||present)&&<Tap x={(x+a)/2} y={(y+b)/2} w={36} h={36} control={key} value={action} label={label}/>}
      </g>
    })}
    {seq(4).map(i=>{
      const x=u[i]!,y=v[i]!,val=labels[i]!,lit=m===0?g.visited[g.advance]===i:m===1?true:g.used[i]!>0
      const text=m===0?val+' '+g.degrees[i]:m===1?val+symbol[shapes[i]!]!:val
      return <g key={i}>
        <Tile x={x} y={y} w={50} h={35} round id={'vertex'+i} word={val+(zh?' 度 ':' degree ')+g.degrees[i]}
          value={text} lit={lit} tone={m===1?fill[shapes[i]!]!:m===2&&g.used[i]!>1?warm:blue} size={17}/>
        {m!==2&&<Tap x={x} y={y} w={50} control={m?'color'+i:'start'} value={m?(shapes[i]!+1)%4:i} label={val}/>}
      </g>
    })}
    <Label x={compact?w/2:511} y={compact?254:55} width={compact?w-16:245} size={16} tone={muted}
      text={m===1?(zh?'相邻同色':'Color conflicts'):m===2?(zh?'选中边的两端':'Partners on selected edges'):
        zh?'每两条边配一对，圈出落单的':'Pair edges · ring the spare'}/>
    {g.degrees.map((d,i)=>{
      const x=compact?52+98*i:495,y=compact?284:88+35*i
      if(m){
        const partners=links.flatMap(([a,b],j)=>(i===a||i===b)&&(m===1?g.conflicts:g.chosen).includes(j)?[labels[i===a?b:a]]:[])
        const bad=m===1?partners.length>0:g.used[i]!>1
        return <Label key={i} x={x} y={y} text={labels[i]+(m===1?' = ':' ↔ ')+(partners.join('')||'—')} width={compact?89:195} size={18} tone={bad?warm:teal}/>
      }
      return <g key={i}>
        <Tag x={x-29} y={y+5} size={17} strong color={d%2?warm:ink}>{labels[i]}</Tag>
        {d>=2&&<path d={`M${x-5} ${y}h18`} stroke={teal} strokeWidth={18} opacity={.23} strokeLinecap="round"/>}
        {seq(d).map(j=><circle key={j} cx={x-5+j*18} cy={y} r={5} fill={d%2&&j===d-1?warm:teal}/>)}
        {d%2===1&&<circle cx={x-5+(d-1)*18} cy={y} r={10} stroke={warm} fill="none" strokeWidth={2}/>}
      </g>
    })}
    <Label x={compact?w/2:511} y={compact?h-65:247} width={compact?w-12:245} text={m===0?g.visited.slice(0,g.advance+1).map(i=>labels[i]).join(' → '):
      m===1?zh?'点顶点换颜色和形状':'Tap a vertex to change its color and shape':zh?'点边中点选或撤':'Toggle an edge at its midpoint'} size={17}/>
    <Options selected={m} x={0} w={w} y={h-14} items={zh?['一笔画','着色','匹配']:['Trail','Color','Match']} control="mode"/>
  </g>
}
function Modular({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=clockCalc(p),R=compact?76:106,x=compact?106:157,y=compact?139:152,rx=w*.762
  const pos=(j:number,r=R)=>[x+r*Math.sin(j*2*Math.PI/a.n),y-r*Math.cos(j*2*Math.PI/a.n)] as const
  const rows=a.rows.slice(0,Math.max(0,Math.floor(t)-1)).slice(-4)
  const stride=Math.max(1,Math.ceil(a.n/52)),wide=w*.44
  const inputs=[...new Set([...seq(Math.ceil(a.n/stride)).map(i=>i*stride),a.x,a.y,...(t>=1?[a.ax,a.ay]:[])])]
  const done=t>=a.rows.length+2
  const rowX=compact?w/2:rx
  return <g>
    <Label x={w/2} y={22} width={w-12} size={18} strong
      text={`x = ${p.x}     y = ${p.y}      ·      mod ${a.n}`}/>
    <circle cx={x} cy={y} r={R} stroke={muted} fill="none" strokeWidth={1.5}/>
    {inputs.map(j=>{
      const [u,v]=pos(j),[tx,ty]=pos(j,R+20)
      return <g key={j}>
        <circle cx={u} cy={v} r={2.7} fill={muted}/>
        {a.n<=20&&<Tag x={tx} y={ty+5} size={15} color={muted}>{j}</Tag>}
      </g>
    })}
    {[a.x,a.y].map((start,i)=>{
      const end=i?a.ay:a.ax,q=t<1?start:end,col=i?warm:blue
      const [sx,sy]=pos(start),[xx,yy]=pos(q)
      return <g key={i}>
        {t>=1&&start!==end&&<g>
          <circle cx={sx} cy={sy} r={i?7:12} stroke={col} fill="none" strokeWidth={2.5} strokeDasharray="3 3"/>
          <path d={`M${sx} ${sy}Q${x} ${y+(i?20:-20)} ${xx} ${yy}`} fill="none" stroke={col} strokeWidth={2.5} strokeDasharray={i?'6 3':undefined}/>
        </g>}
        <Pin x={xx} y={yy} r={i?7:12} outline={!i} id={'number'+i} color={col} word={`${i?'y':'x'} → ${q}`}/>
        <Label x={rx} y={i?131:91} width={wide} tone={col} strong size={19}
          text={(i?'y':'x')+'   '+start+(t<1?'':'  × '+(a.a<0?'('+a.a+')':a.a)+'  →  '+end)}/>
      </g>
    })}
    {a.n<=20&&inputs.map(j=><Tap x={pos(j)[0]} y={pos(j)[1]} control="y" value={j} w={Math.min(42,4*R/a.n)} label={`y = ${j}`} key={j}/>)}
    <Label x={rx} y={55} width={wide} size={16} tone={muted} text={zh?'出发格 → 余数':'Start → remainder'}/>
    <Label x={rx} y={166} width={wide} tone={teal} strong size={17}
      text={t<1?'× '+a.a:a.equal?(zh?'重合':'Same position'):(zh?'不同格':'Separate')}/>
    <Label x={rowX} y={compact?253:196} width={wide} size={16} tone={muted} text={zh?'辗转相除':'Euclidean algorithm'}/>
    {rows.map(({u,v,q,r},i)=><Label key={i} x={rowX} y={(compact?277:216)+21*i} width={compact?w-20:wide}
      text={`${u} = ${q}×${v} + ${r}`} size={16} id={'row'+i} tone={r===0?teal:ink}/>)}
    {done&&<Label x={w/2} y={h-12} width={w-16} size={18} strong tone={a.equal?blue:warm}
      text={`gcd = ${a.d}    ·    `+(a.equal?`x ≡ y  (mod ${a.small})`:(zh?'不能约分':'Products differ'))}/>}
  </g>
}
function Sequence({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=continuation(p,t),last=a.rows[a.now-2]
  const range=(data:typeof a)=>data.rows.slice(0,Math.max(data.m,data.now)).flatMap(q=>[q.a,q.b])
  const vals=[...range(a),...(counterpart?range(continuation(counterpart,t)):[])]
  const g=plane(w,h,1,Math.max(a.count,(counterpart?.prefix??0)+4),Math.min(0,...vals),Math.max(...vals),
    {left:55,right:24,bottom:compact?132:100,top:50})
  const {X,Y}=g
  return <g>
    <Label x={w/2} y={23} width={w-16} size={19} strong text={(zh?'共同开头 ':'Shared prefix ')+a.m+'     ·     n = '+a.now}/>
    <rect x={g.l} width={X(a.m)-g.l} y={g.t} height={g.b-g.t} fill={teal} opacity={.08}/>
    <Axes g={g} xs={[]} x="n" y="" ys={[g.y0,g.y1]}/>
    <Guide x={X(a.m)} y={g.t} u={X(a.m)} v={g.b} color={muted}/>
    {last&&<g>
      <Guide x={X(a.now)} y={Y(last.b)} u={X(a.now)} v={Y(a.point.b)} color={amber} width={9} dash={false}/>
      <Guide x={X(a.now-1)} y={Y(last.b)} u={X(a.now)} v={Y(last.b)} color={muted}/>
      <Guide x={X(a.now)} y={Y(last.b+2*a.now-1)} u={X(a.now)} v={Y(a.point.b)} color={warm} width={5} dash={false}/>
    </g>}
    {(['a','b'] as const).map((k,i)=><g key={k}>
      <polyline points={a.rows.slice(0,a.now).map(v=>[X(v.n),Y(v[k])].join(',')).join(' ')}
        fill="none" stroke={i?warm:blue} strokeDasharray={i?'4 4':undefined} strokeWidth={2}/>
      {a.rows.slice(0,a.now).map(q=><Pin key={q.n} id={k+q.n} x={X(q.n)} y={Y(q[k])} r={i?4:7}
        color={i?warm:blue} outline={!i} word={`${k}(${q.n}) = ${q[k]}`}/>)}
    </g>)}
    {a.rows.map(q=><g key={q.n}>
      <Tag x={X(q.n)} y={g.b+24} color={q.n===a.now?blue:ink} size={15}>{q.n}</Tag>
      <Tap x={X(q.n)} y={g.b+22} w={Math.min(45,g.sx)} h={39} control="time" value={6*(q.n-1)/(a.count-1)} label={'n = '+q.n}/>
    </g>)}
    {(['a','b'] as const).map((k,i)=>{
      const step=last?clean(last[k],7)+' + '+(2*a.now-1)+(i?(a.point.bonus<0?' − ':' + ')+clean(Math.abs(a.point.bonus),7):'')+' = ':''
      return <Label key={k} x={compact?w/2:w*(i?.728:.23)} y={compact?h-64+40*i:h-24} width={compact?w-16:w*(i?.53:.43)}
        tone={i?warm:blue} strong size={19} text={(i?'B    ':'A    ')+step+clean(a.point[k],7)}/>
    })}
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={
  inclusion:Inclusion,eulerwalk:Graph,modulo:Modular,sequence:Sequence,...geometryViews,
}
