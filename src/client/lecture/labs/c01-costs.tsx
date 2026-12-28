import { costFilm,doubling,graphOf } from '../../../model/lecture/labs/automata-search.js'
import { Guide,MathLine,Tag,seq,spot,blue,teal,warm,muted,paper,type SceneProps } from './paper.js'
import { space } from './plot-paper.js'
import { Label,Tap,Options,ramp } from './step-paper.js'
import { Keycap,navy,line,tint } from './c01-ink.js'

function Ledger({p,compact,t,zh,counterpart}:SceneProps) {
  const {w,h}=space(compact),{now:a,f,next}=costFilm.at(p,t)
  const row=doubling(p.count!),prev=row[Math.max(0,a.i-1)]!,v=row[a.i]!,n=a.i
  const scale=Math.max(p.count!,!counterpart?.method?counterpart?.count??0:0)
  const max=Math.max(3,...doubling(scale).map(x=>x.actual))
  const top=compact?67:53,bot=compact?183:136,dx=(w-48)/scale
  const X=(i:number)=>34+dx*(i-.5),Y=(x:number)=>bot-(bot-top)*x/max
  const strip=compact?256:197,over=compact?284:223
  const left=compact?85:130,width=w-left-24
  const span=width/Math.max(a.limit,counterpart?3*scale:0,3),sum=(x:number)=>left+x*span
  const ink=v.actual>3?warm:blue
  const changes=(zh?'势能 ':'Potential ')+prev.credit+' → '+a.balance
  const desc=n?(zh?'第 '+n+' 次，写 '+a.work+' 次':'Append '+n+' · '+a.work+(a.work===1?' write':' writes')):(zh?'起点 · 空表':'Empty table')
  const copy=a.total-n,delta=v.credit-prev.credit
  return <g>
    <Label x={w*.234} y={22} width={w*.45} size={18} text={desc} tone={ink} strong id="work"/>
    <g {...spot('breakdown',(zh?'新写 ':'New ')+Number(!!n)+' + '+(zh?'搬移 ':'Copies ')+v.copy)}>
      <Label x={w*.572} y={22} width={w*.207} size={17} text={(zh?'新写 ':'New ')+Number(!!n)} tone={blue} strong/>
      <Tag x={w*.694} y={22} size={17} color={navy}>+</Tag>
      <Label x={w*.852} y={22} width={w*.269} size={17} text={(zh?'搬移 ':'Copies ')+v.copy} tone={teal} strong/>
    </g>
    <Guide x={32} y={bot} u={w-12} v={bot} color={line} dash={false}/>
    {row.slice(1).map(b=>{
      const x=X(b.i),width=dx*.73,current=b.i===n,shown=b.i<=n
      const desc=(zh?'第 ':'Append ')+b.i+(zh?' 次，写 ':' · writes ')+b.actual
      const entering=!shown&&b.i===next.i&&f>0
      return <g key={b.i} {...spot('cost'+b.i,desc)}>
        {current&&<rect x={x-dx*.444} y={top-12} width={dx*.888} height={bot-top+18} rx={4} fill={tint(blue,9)}/>}
        {entering&&<rect x={x-width/2} y={Y(b.actual*ramp(f))} width={width} height={bot-Y(b.actual*ramp(f))}
          stroke={muted} strokeWidth={1.4} strokeDasharray="3 4" fill="none"/>}
        {shown&&<rect x={x-width/2} y={Y(1)} width={width} height={bot-Y(1)} fill={blue}/>}
        {shown&&b.copy>0&&<rect x={x-width/2} y={Y(b.actual)} width={width} height={Y(1)-Y(b.actual)} fill={teal}/>}
        {shown&&b.copy>0&&(dx>=23||current)&&<Tag x={x} y={Y(Math.max(3,b.actual))-6} size={15} color={teal} strong>{b.actual}</Tag>}
        {(dx>=25||current)&&<Tag x={Math.min(w-14,x)} y={bot+19} size={15} color={current?blue:muted} strong={current}>{b.i}</Tag>}
        <Tap x={x} y={(top+bot)/2} w={dx} h={bot-top+33} control="time" value={b.i} label={desc}/>
      </g>
    })}
    <Tag x={15} y={Y(3)+5} size={16} color={warm} strong>3</Tag>
    <Guide x={32} y={Y(3)} u={w-12} v={Y(3)} color={warm} width={1.9}/>
    <Label x={w*.29} y={strip-22} width={w*.56} size={16} strong tone={navy}
      text={zh?'前 '+n+' 次，共写 '+a.total+' 次':n+(n===1?' append · ':' appends · ')+a.total+(a.total===1?' write':' writes')} id="total"/>
    <Label x={w*.788} y={strip-22} width={w*.396} size={16} tone={navy} text={(zh?'预算 ':'Budget ')+a.limit} id="limit"/>
    <Label x={left*.5} y={strip+6} width={left-7} text={zh?'实际':'Actual'} size={16} tone={navy}/>
    <Label x={left*.5} y={over+6} width={left-7} text={zh?'每次 3':'3 each'} size={16} tone={muted}/>
    <rect x={left} y={strip-8} width={span*n} height={16} fill={blue}/>
    <rect x={sum(n)} y={strip-8} width={span*copy} height={16} fill={teal}/>
    {span*n>=31&&<Tag x={sum(n*.5)} y={strip+5} color={paper} size={15} strong>{n}</Tag>}
    {span*copy>=31&&<Tag x={sum(n+copy*.5)} y={strip+5} color={paper} size={15} strong>{copy}</Tag>}
    {!!n&&<rect x={left} y={over-8} width={span*a.limit} height={16} fill={tint(navy,7)} stroke={navy}/>}
    {a.limit>0&&<Guide x={sum(a.total)} y={strip-12} u={sum(a.total)} v={over+11} color={navy} width={1.6}/>}
    {seq(n).map(i=><Guide key={i} x={sum(3*i)} y={over-8} u={sum(3*i)} v={over+8} color={muted} width={1} dash={false}/>)}
    <Label x={w*.296} y={h-(compact?64:56)} width={w*.56} text={changes} tone={teal} size={17} id="witness"/>
    <MathLine x={w*.787} y={h-(compact?69:61)} w={w*.41} h={31}
      math={a.work+(delta<0?'-':'+')+Math.abs(delta)+'='+String(a.work+delta)} size={17}/>
    <Label x={w*.27} y={h-14} width={w*.49} text={(zh?'剩余预算 ':'Unspent ')+(a.limit-a.total)}
      strong tone={navy} size={17} id="unused"/>
  </g>
}

function VertexCover({p,compact,t,zh}:SceneProps) {
  const {w,h}=space(compact),{now:a}=costFilm.at(p,t),n=p.vertices!
  const {edges,pages,best}=graphOf(p),v=pages[a.i]!
  const cy=compact?142:117,ry=compact?82:65,rx=Math.min(w*.187,124)
  const star=p.shape===1,active=v.matching.at(-1),size=compact?30:32
  const xy=(i:number,cx:number)=>{
    if(star&&i===0)return {x:cx,y:cy}
    const theta=2*Math.PI*(i-Number(star))/(n-Number(star))-Math.PI/2
    return {x:cx+rx*Math.cos(theta),y:cy+ry*Math.sin(theta)}
  }
  const graph=(direct:boolean)=>{
    const cx=w*(direct?.25:.75),prefix=direct?'':'min-',tone=direct?blue:teal
    const selected=direct?v.chosen:best
    const name=direct?(zh?'取两端 ':'Both ends '):(zh?'最少取 ':'Minimum ')
    const subtitle=direct?(zh?'剩 '+v.left.length+' 条未盖':v.left.length+' uncovered'):
      (zh?'每条边都已盖住':'All edges covered')
    return <g>
      <Label x={cx} y={22} width={w*.47} text={name+selected.length+(zh?' 点':'')} size={18} strong tone={tone} id={prefix+'total'}/>
      {edges.map((e,j)=>{
        const r=xy(e[0],cx),s=xy(e[1],cx),bold=direct&&v.matching.includes(e)
        const covered=e.some(k=>selected.includes(k))
        const label=(zh?'先取边 ':'Start at ')+e.join('–'),x=(r.x+s.x)/2,y=(r.y+s.y)/2
        return <g key={j} {...spot(prefix+'edge'+j,label)}>
          <Guide x={r.x} y={r.y} u={s.x} v={s.y} color={bold?tone:covered?line:warm} width={bold?4:2} dash={covered&&!bold}/>
          {bold&&<circle cx={x} cy={y} r={5} fill={tone} stroke={paper} strokeWidth={1.3}/>}
          <Tap x={x} y={y} w={compact?24:29} h={compact?24:29} control="first" value={j} label={label}/>
        </g>
      })}
      {seq(n).map(k=>{
        const {x,y}=xy(k,cx),on=selected.includes(k)
        return <Keycap key={k} x={x} y={y} round w={size} h={size} value={k} size={17} id={prefix+'v'+k}
          word={(zh?'顶点 ':'Vertex ')+k+(on?zh?' 已选':' selected':'')} tone={on?tone:muted}
          kind={direct&&active?.includes(k)?'gold':on?'solid':'plain'}/>
      })}
      <Label x={cx} y={cy+ry+40} width={w*.47} text={subtitle} size={16} tone={direct&&v.left.length?warm:muted} id={prefix+'left'}/>
    </g>
  }
  const lower=zh?'独立边 '+a.balance+' 条，至少要 '+a.balance+' 个点':
    a.balance+' disjoint edges · need at least '+a.balance+' vertices'
  return <g>
    <Guide x={w/2} y={10} u={w/2} v={cy+ry+40} color={line}/>
    {graph(true)}
    {graph(false)}
    <Label x={w/2} y={h-(compact?99:78)} width={w-12} text={lower} tone={blue} strong size={17} id="matching"/>
    <Label x={w*.277} y={h-(compact?61:49)} width={w*.51} text={zh?'所取点数 ≤ 两倍最优':'Taken ≤ twice optimum'} size={16} tone={navy}/>
    <MathLine x={w*.77} y={h-(compact?67:55)} w={w*.43} h={28} math={a.work+'\\le 2\\times '+a.total+'='+a.limit} size={18}/>
    <Options x={5} y={h-15} w={w*.51} selected={p.shape!} control="shape" items={zh?['链','星','环']:['Path','Star','Ring']}/>
  </g>
}

export function Costs(props:SceneProps) {
  const {w,h}=space(props.compact)
  return <g>
    {props.p.method?<VertexCover {...props}/>:<Ledger {...props}/>}
    <Options x={w*.54} w={w*.45} y={h-15} items={props.zh?['均摊','覆盖']:['Cost','Cover']} control="method" selected={props.p.method!}/>
  </g>
}
