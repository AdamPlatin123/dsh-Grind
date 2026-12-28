import {bandState} from '../../../model/lecture/labs/starlight-carriers.js'
import {Guide,Drag,Pin,spot,poly,seq,blue,warm,teal,muted,faint,paper,ink,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Options} from './step-paper.js'
import {Txt,Trace,num,signed,ochre,turn} from './p18-ink.js'

export function Band({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=bandState(p,t)
  const edge=compact?365:336,X=(k:number)=>34+(edge-34)*(.5+k/turn)
  const height=(v:typeof p)=>v.gap!/2+v.hopping!*4
  const limit=Math.max(height(p),counterpart?height(counterpart):0)
  const mid=compact?112:140,Y=(e:number)=>mid-e*(compact?43:64)/limit
  const letter=(m:number)=>'ABCDEF'[(m+6)%6]!
  const left=compact?41:400,dx=(w-left-9)/6,center=(n:number)=>left+dx*(n+.5)
  const cy=compact?254:120,unit=compact?25:42
  const shift=t*p.kick!/6,max=Math.max(90,Math.abs(p.kick!),Math.abs(counterpart?.kick??0))
  const start=compact?153:193,end=w-32,slider=(f:number)=>start+(f/max+1)*(end-start)/2
  const tag=(v:number)=>Math.abs(v)<1e-12?'0':signed(v,4)
  const val=a.modes[6]!.speed
  const focus=p.states===2?
    (Math.abs(val)<1e-12?zh?'移走和添入的电流项都为 0':'Both current terms are zero':
      zh?'价带少 '+tag(val)+'  ·  导带添 '+tag(-val):'Lost '+tag(val)+'  ·  added '+tag(-val)):
    p.states===1?(zh?'A 组 ':'Pair A ')+tag(val)+'  '+(tag(-val)==='0'?'+ 0':tag(-val))+' = 0':
    zh?'五项都缺少相隔 π 的搭档':'Five terms without π partners'
  const describe=(j:number)=>{
    const m=a.modes[j]!,n=a.modes[j+6]!
    const contribution=(v:typeof m)=>v.pair||v.valence?signed(v.chargeFlow,8):zh?'空':'Empty'
    return letter(j)+' · '+contribution(n)+' / '+contribution(m)
  }
  return <g>
    <Options x={8} w={w-16} y={23} control="states" selected={p.states!}
      items={zh?['部分填充','价带全满','激发一对']:['Partial','Full','One pair']}/>
    <Txt x={X(0)} y={compact?54:57} w={edge-40} c={muted} size={16}
      text={zh?'横轴 ka   ·   上导带，下价带':'ka   ·   conduction above valence'}/>
    <Guide x={34} y={mid} u={edge} v={mid} color={faint} dash={false}/>
    <Txt x={15} y={mid+5} w={31} text="−π" size={15} c={muted}/>
    <Txt x={edge+19} y={mid+5} w={22} text="π" size={15} c={muted}/>
    {[false,true].map(high=><Trace key={Number(high)} c={muted} width={1.75}
      points={poly(144,f=>[X(turn*(f-.5)),Y(a.level(high,turn*(f-.5)))])}/>)}
    {a.modes.map(m=>{
      const x=X(m.k),L=letter(m.m),lit=L==='A',y=Y(m.upper)
      const row=compact?181:230
      // 零带隙处的圆点可以相接。两条能量曲线仍在原位，用细线标回真实位置。
      return <g key={m.m}>
        {lit&&<path d={`M${x} ${y-9}V${row-17}`} stroke={ochre} strokeWidth={2.3} strokeDasharray="4 4"/>}
        {[true,false].map(high=>{
          const on=high?m.pair:m.valence,v=high?m.upper:m.lower
          const cy=mid+(high?-1:1)*Math.max(8.9,mid-y),c=high?warm:blue
          const title=L+' · '+(high?zh?'导带 ':'Conduction ':zh?'价带 ':'Valence ')+num(v,6)+' eV · '+
            (on?(zh?'电流项 ':'Current ')+signed(m.chargeFlow,8):zh?'空态':'Empty')
          return <g key={Number(high)} {...spot((high?'up':'low')+m.m,title)}>
            {Math.abs(cy-Y(v))>.1&&<Guide x={x} u={x} y={Y(v)} v={cy} color={muted} dash={false}/>}
            <circle cx={x} cy={cy} r={on?6.4:4.6} stroke={on?paper:m.pair?warm:muted}
              fill={on?c:paper} strokeWidth={1.6} strokeDasharray={!on&&m.pair?'4 2':undefined}/>
            {lit&&(on||m.pair)&&<circle cx={x} cy={cy} r={8.4} stroke={ochre} strokeWidth={1.6} fill="none"/>}
          </g>
        })}
        <Txt x={x} y={row} w={22} text={L} size={15} c={lit?ochre:muted} bold={lit}/>
      </g>
    })}
    <Txt x={(w+left-12)/2} y={compact?211:56} w={w-left+5} size={16} c={ink}
      text={zh?'相隔 π 的两项电流':'Current pairs, π apart'}/>
    {[-1,0,1].map(j=><g key={j}>
      <Guide x={left} u={w-9} y={cy-j*unit} v={cy-j*unit} color={j?faint:muted} dash={!!j}/>
      <Txt x={left-19} y={cy-j*unit+5} w={30} text={tag(j)} size={15} c={j>0?teal:j<0?warm:muted}/>
    </g>)}
    {seq(6).map(j=>{
      const x=center(j),L=letter(j)
      return <g key={j} {...spot('terms'+L,describe(j))}>
        {!j&&<rect x={x-dx*.43} width={dx*.86} y={cy-unit-5} height={2*unit+10} rx={6} fill={ochre} opacity={.12}/>}
        {[j+6,j].map((i,k)=>{
          const m=a.modes[i]!,current=m.chargeFlow,u=x+(k?1:-1)*dx*.16
          if(!m.valence&&!m.pair)return null
          const c=current>0?teal:warm
          return <g key={i}>
            {m.pair&&<path d={`M${u} ${cy}v${-unit*m.speed}`} stroke={muted} strokeDasharray="3 3" strokeWidth={3}/>}
            {Math.abs(current)<1e-12?<circle cx={u} cy={cy} r={3.6} fill={ink}/>:
              <Guide x={u} y={cy} u={u} v={cy-unit*current} color={c} width={dx*.18} dash={false}/>}
          </g>
        })}
        <Txt x={x} y={cy+unit+21} w={dx-4} text={L} c={j?muted:ochre} bold={!j} size={16}/>
      </g>
    })}
    <Txt x={compact?w/2:505} y={compact?323:219} w={compact?376:252} text={focus} c={muted} size={16} id="change"/>
    <Txt x={compact?w/2:505} y={compact?350:248} w={compact?354:246} c={blue} size={20} bold
      text={(zh?'合电流 ':'Net current ')+num(a.total,6)} id="sum"/>
    <Txt x={10} y={h-20} w={start-31} text={'Δka = '+num(shift,5)+'°'} align="start" size={17} c={blue}/>
    <Guide x={start} y={h-26} u={end} v={h-26} dash={false} color={muted}/>
    {[-max,0,max].map(k=><Guide key={k} x={slider(k)} u={slider(k)} y={h-32} v={h-20} dash={false}/>)}
    <Pin x={slider(shift)} y={h-26} id="shift" r={8} word={'Δka = '+num(shift,8)+'°'}/>
    <Drag cx={slider(shift)} cy={h-26} fixed control="kick" value={x=>max*(2*(x-start)/(end-start)-1)} at="end"/>
  </g>
}
