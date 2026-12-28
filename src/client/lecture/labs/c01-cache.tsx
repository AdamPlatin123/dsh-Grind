import { scan } from '../../../model/lecture/labs/processor.js'
import { Guide,MathLine,spot,blue,warm,teal,seq,muted,paper,ink,type SceneProps } from './paper.js'
import { Tap,Label,Options } from './step-paper.js'
import { Keycap,Pointer,line,tint,navy } from './c01-ink.js'

export function CacheView({p,t,zh,compact}:SceneProps) {
  const a=scan(p,t),now=a.now,w=compact?400:640,h=compact?400:320,n=p.side!,L=p.lines!,B=p.block!
  const end=h-(compact?143:114),start=compact?48:36,middle=(start+end)/2
  const sx=compact?207:295,cx=sx/2,step=Math.min((sx-12)/n,(end-start)/n)
  const tx=(j:number)=>cx+(j-(n-1)/2)*step,ty=(i:number)=>middle+(i-(n-1)/2)*step
  const bank=sx+8,span=w-bank-6,bx=bank+span/2
  const hits=new Map(a.log.map(r=>[r.addr,r.hit]))
  const word=now?.addr??'—'
  const block=now?(zh?'块 ':'Block ')+now.id+'  ·  '+now.id*B+'–'+(now.id*B+B-1):(zh?'整块装入':'Whole blocks')
  const prior=now?a.log.filter(r=>r.slot===now.slot).slice(-3):[]
  const header=now?(zh?'行 ':'Line ')+now.slot+(zh?' · 近期块号':' · recent blocks'):(zh?'还没有读入':'No reads yet')
  const scale=Math.min(70,span/3),ry=start+29
  const height=end-ry-37,cols=L>5?2:1,rows=Math.ceil(L/cols),delta=Math.min(35,height/rows)
  const names=(zh?'行 → 块':'Line → block')
  const title=(zh?'地址 ':'Addr ')+word+(zh?'  ·  读 ':'  ·  Read ')+a.log.length+' / '+a.total
  const math=String(a.log.length)+'+'+a.misses+'\\times '+p.penalty+'='+a.cycles
  const size=Math.min(17,(w*.68)/(math.length*.67))
  return <g>
    <Label x={cx} y={22} width={sx-14} text={title} size={17} tone={navy} strong id="addr"/>
    <Label x={bx} y={22} width={span} text={block} size={17} tone={blue} strong id="block"/>
    {seq(a.total).map(k=>{
      const i=Math.floor(k/n),j=k%n,addr=i*(n+p.pad!)+j,x=tx(j),y=ty(i)
      const here=addr===now?.addr,same=now?.id===Math.floor(addr/B),known=hits.has(addr),hit=hits.get(addr)
      const outcome=known?(hit?(zh?' 命中':' Hit'):(zh?' 缺失':' Miss')):''
      const label='['+i+', '+j+'] · '+addr+outcome
      const id=String(addr),room=step>29&&step>id.length*9+6
      const color=here||same?blue:line
      const sy=y-(room?step*.228:0),d=Math.min(6,step*.156)
      return <g key={k} {...spot('cell'+k,label)}>
        <rect x={x-step*.47} y={y-step*.47} width={step*.94} height={step*.94} rx={Math.min(5,step*.08)}
          stroke={color} strokeWidth={here?3:same?1.8:1}
          fill={here?tint(blue,22):same?tint(blue,7):paper}/>
        {known&&(hit?<circle cx={x} cy={sy} fill={teal} r={d}/>:
          <Guide x={x-d} y={sy+d} u={x+d} v={sy-d} color={warm} width={Math.min(3,step*.17)} dash={false}/>)}
        {room&&<Label x={x} y={y+(known?step*.245:5)} width={step-3} text={id}
          tone={same?blue:ink} size={17} strong={here}/>}
        {here&&<path d={`M${x-step*.43} ${y-step*.43}h${d*1.7}l-${d*1.7} ${d*1.7}z`} fill={blue}/>}
        <Tap x={x} y={y} w={step} h={step} value={(p.order?j*n+i:k)+1} label={label} control="time"/>
      </g>
    })}
    <Guide x={sx} u={sx} y={start-6} v={end+3} color={line}/>
    <Label x={bx} y={start+4} width={span} text={header} size={16} tone={muted}/>
    {prior.map((r,i)=>{
      const x=bx+scale*(i-(prior.length-1)/2),current=i===prior.length-1,cap=scale*.69
      const label=(zh?'行 ':'Line ')+r.slot+' · '+(zh?'块 ':'Block ')+r.id
      return <g key={i}>
        {i>0&&<Pointer x={x-scale+cap/2} y={ry} u={x-cap/2} v={ry} tone={r.hit?teal:warm}
          width={2.2} head={5.5}/>}
        <Keycap x={x} y={ry} w={cap} h={28} value={r.id} size={17} id={'visit'+i} word={label}
          kind={current?'gold':'plain'}/>
      </g>
    })}
    {!now&&<Label x={bx} y={ry+5} width={span} text="—" size={17} tone={muted}/>}
    <Label x={bx} y={ry+37} width={span} text={'cache   '+names} tone={muted} size={15}/>
    {a.contents.map((v,i)=>{
      const active=i===now?.slot,y=ry+44+delta*(Math.floor(i/cols)+.5),cap=span/cols
      const x=bank+cap*(i%cols+.5),label=i+' → '+(v<0?'—':v)
      return <g key={i}>
        {active&&<rect x={x-cap*.47} y={y-delta*.46} width={cap*.94} height={delta*.92} rx={4} fill={tint(blue,13)}/>}
        <Label x={x} y={y+Math.min(5,delta*.32)} width={cap-6} text={label} size={Math.min(17,delta*.93)}
          tone={active?blue:muted} strong={active} id={'line'+i}/>
      </g>
    })}
    <Guide x={14} y={end+13} u={w-14} v={end+13} color={line}/>
    <Label x={w*.18} y={end+(compact?43:35)} width={w*.34} text={(zh?'● 命中 ':'● Hits ')+a.hits}
      tone={teal} id="hit" size={17} strong/>
    <Label x={w*.51} y={end+(compact?43:35)} width={w*.32} text={(zh?'╱ 缺失 ':'╱ Misses ')+a.misses}
      tone={warm} id="miss" size={17} strong/>
    <Label x={w*.833} y={end+(compact?43:35)} width={w*.305} text={now?(now.hit?(zh?'本次命中':'Hit now'):
      now.old<0?(zh?'装入空行':'Cold fill'):(zh?'挤出块 ':'Evict ')+now.old):(zh?'全空':'Empty')}
      tone={navy} strong size={16} id="victim"/>
    <g {...spot('cost',(zh?'累计周期 ':'Elapsed cycles ')+a.cycles)}>
      <Label x={w*.17} y={h-(compact?58:45)} width={w*.30} text={zh?'总周期':'Cycles'} tone={muted} size={16}/>
      <MathLine x={w*.63} y={h-(compact?64:51)} w={w*.70} h={29} math={math} size={size}/>
    </g>
    <Options x={8} y={h-14} w={w-16} control="order" selected={p.order!} items={zh?['按行读','按列读']:['Scan rows','Scan columns']}/>
  </g>
}
