import {astarFilm,gameFilm,mapEdges,payoffs} from '../../../model/lecture/labs/decisions-search.js'
import {space,clean} from './plot-paper.js'
import {Guide,Arrow,Tag,Drag,seq,spot,blue,teal,muted,warm,ink,faint,paper,type SceneProps} from './paper.js'
import {Tile,Tap,Options,Label} from './step-paper.js'

const names='SABG'
const route=(p:number[])=>p.map(j=>names[j]).join(' → ')
type Params=SceneProps['p']
const extent=(q:Params)=>Math.max(q.sa!+q.ha!,q.sb!+q.hb!,q.sa!+q.ag!,q.sb!+q.bg!)

export function Star({p,t,compact,zh,counterpart}:SceneProps){
  const {w,h}=space(compact),{now:a,i}=astarFilm.at(p,t)
  // Keep the actual queue just before the goal was popped, including any tie.
  const prior=a.winner?astarFilm.at(p,i-1).now:a,front=prior.frontier
  const length=Math.max(1,extent(p),counterpart?extent(counterpart):0)
  const width=compact?w:313,top=compact?29:35,bottom=compact?146:186,mid=(top+bottom)/2
  const xs=[30,width/2,width/2,width-30],ys=[mid,top,bottom,mid]
  const y0=compact?192:29,cx=compact?w/2:477,W=compact?w-12:316
  const tie=front.length===2&&front[0]!.g+front[0]!.h===front[1]!.g+front[1]!.h
  const title=(a.winner?zh?'取出前':'Before pop':zh?'候选':'Frontier')+'　'+(zh?'实线已走，虚线估计':'Solid g + dashed h')
  const head=front[0]!,first=names[head.id],cost=head.g+head.h
  const verdict=a.winner?route(a.path)+'　'+(zh?'取出代价 ':'Popped at ')+clean(a.winner.g):
    (a.done.length?route(a.path)+'　':'')+(zh?'下个取 ':'Next ')+first+'　'+clean(cost)
  const paths=[p.sa!+p.ag!,p.sb!+p.bg!]
  return <g>
    {mapEdges(p).map(([from,to,v],j)=>{
      const x=xs[from]!,y=ys[from]!,u=xs[to]!,z=ys[to]!,f=24/Math.hypot(u-x,z-y)
      const active=a.done.length>0&&a.path.includes(from)&&a.path[a.path.indexOf(from)+1]===to
      return <g key={j}>
        <Arrow x1={x+(u-x)*f} y1={y+(z-y)*f} x2={u+(x-u)*f} y2={z+(y-z)*f}
          color={active?blue:muted} width={active?3.6:1.8}/>
        <Label x={(x+u)/2} y={(y+z)/2+(j%2?26:-13)} width={width*.205}
          text={clean(v)} size={17} strong tone={active?blue:ink} id={'edge'+j}/>
      </g>
    })}
    {xs.map((x,j)=>{
      const y=ys[j]!,lit=!!a.done.length&&a.path.at(-1)===j,ctl=j===1?'ha':'hb',s=names[j]!
      return <g key={j}>
        <Tile x={x} y={y} value={s} word={s} round id={s} h={40} w={43} tone={lit?blue:a.done.includes(j)?teal:muted} lit={lit}/>
        {(j===1||j===2)&&<g>
          <Label x={x} y={y+(j===1?44:-32)} width={width*.4} text={'h('+s+') = '+clean(p[ctl]!)} tone={blue} size={17} id={ctl}/>
          <Drag cx={x} cy={y} control={ctl} fixed at="end" value={(_,v)=>p[ctl]!+(y-v)/9}/>
        </g>}
      </g>
    })}
    <Label x={cx} y={y0} width={W} text={title} tone={muted} size={16}/>
    {front.map(({id,g,h:guess,path},j)=>{
      const y=y0+(compact?36+j*40:40+j*67),x=compact?w*.52:343,u=compact?w-17:619
      const X=(v:number)=>x+(u-x)*v/length,r=X(g),end=X(g+guess),tone=j?muted:blue
      const score=names[id]+'　'+clean(g)+' + '+clean(guess)+' = '+clean(g+guess)
      const line=compact?y-5:y+19
      return <g key={id} {...spot('open'+j,route(path)+'　'+score)}>
        <Label x={compact?w*.252:cx} y={y} width={compact?w*.483:W-18} text={score} size={17} tone={tone} strong={j===0}/>
        <Guide x={x} u={u} y={line} v={line} color={faint} width={2} dash={false}/>
        {g>0&&<Guide x={x} u={r} y={line} v={line} color={tone} width={6} dash={false}/>}
        {guess>0&&<Guide x={r} u={end} y={line} v={line} color={tone} width={4}/>}
        <circle cx={end} cy={line} r={5} fill={paper} stroke={tone} strokeWidth={2.5}/>
      </g>
    })}
    <Label x={cx} y={compact?310:204} width={W} text={(tie?(zh?'同分　':'Tie　'):'')+verdict}
      strong tone={blue} size={18} id={a.winner?'winner':'next'}/>
    {a.winner&&<Tap x={cx} y={compact?305:199} w={W} h={36} control="time" value={i-1}
      label={zh?'回到取出前':'Return to the frontier before the pop'}/>}
    {paths.map((n,k)=>{
      const result=(zh?'经 ':'Via ')+names[k+1]+'　'+clean(k?p.sb!:p.sa!)+' + '+clean(k?p.bg!:p.ag!)+' = '+clean(n)
      const chosen=a.winner?.path[1]===k+1
      return <Label key={k} x={w*(k?.75:.25)} y={compact?348:251} width={w*.48} text={result} id={'route'+k}
        strong={chosen} size={17} tone={chosen?n>Math.min(...paths)?warm:teal:ink}/>
    })}
    <Label x={w/2} y={h-15} width={w-16} tone={muted} size={16}
      text={zh?'上下拖 A 或 B，只改估计':'Drag A or B vertically to change only h'}/>
  </g>
}

export function Game({p,t,compact,zh,counterpart}:SceneProps){
  const {w,h}=space(compact),{now:a,i,end}=gameFilm.at(p,t),n=payoffs(p)
  const step=(w-12)/6,X=(k:number)=>6+(k+.5)*step
  const root=29,y=compact?95:81,leaf=compact?164:139,line=compact?241:201
  const all=counterpart?[...n,...payoffs(counterpart)]:n,lo=Math.min(0,...all)-1,hi=Math.max(0,...all)+1
  const score=(v:number)=>24+(w-48)*(v-lo)/(hi-lo)
  const right=a.mins[1]??null,cut=a.skip.length>0,left=a.alpha,full=a.seen.length===6
  const reason=left===null?(zh?'对手总选更小的收益':'The opponent takes the smaller payoff'):
    right===null?(zh?'左边至少可得 ':'Left guarantees ')+left:
    cut?(zh?'右侧上界 ':'Right ≤ ')+right+' ≤ '+left+(zh?'，可停':' · stop'):
    full?(zh?'两边保底 ':'Guarantees ')+a.mins[0]+'　'+right:
    (zh?'右侧至多 ':'Right at most ')+right+'　'+(p.prune?zh?'继续读':'read on':zh?'全看':'full search')
  const rootLabel='max '+(left===null?'?':(i===end?'':'≥ ')+left)
  const visits=(zh?'已读 ':'Read ')+a.seen.length+(zh?'　跳过 ':'　Skip ')+a.skip.length
  return <g>
    {seq(2).map(j=>{
      const x=X(3*j+1),val=a.mins[j]!,partial=a.seen.filter(k=>Math.floor(k/3)===j).length<3
      const label=(val===null?'':j?'○ ':'│ ')+'min '+(val===null?'?':(partial?'≤ ':'')+val),chosen=a.best===j
      const tone=chosen?teal:cut&&j?warm:blue
      return <g key={j}>
        <Guide x={w/2} y={root} u={x} v={y} color={chosen?teal:muted} dash={false} width={chosen?3.4:1.6}/>
        {seq(3).map(m=>{
          const k=3*j+m,u=X(k),pos=a.seen.indexOf(k),seen=pos>=0,skip=a.skip.includes(k)
          const value=n[k]!,min=val===value&&seen
          const sequence=seen?String(pos+1):skip?'×':'·'
          const word=(zh?'叶 ':'Leaf ')+(k+1)+'　'+value+(skip?zh?' 跳过':' skipped':seen?' #'+sequence:'')
          return <g key={k}>
            <Guide x={x} y={y} u={u} v={leaf} color={min?tone:seen?blue:muted} dash={!seen} width={min?3:1.5}/>
            <Tile x={u} y={leaf} value={value} w={step*.85} h={36} id={'leaf'+k} word={word}
              tone={min?tone:seen?blue:muted} dash={!seen} lit={a.at===k} size={18}/>
            <Tag x={u} y={leaf+39} color={skip?warm:seen?blue:muted} strong={skip} size={16}>{seen?'#'+sequence:sequence}</Tag>
            <Drag cx={u} cy={leaf} fixed control={'leaf'+k} value={(_,v)=>value+(leaf-v)/9} at="end"/>
          </g>
        })}
        <Tile x={x} y={y} value={label} id={'branch'+j} word={label} w={w*.34} h={36} tone={tone} lit={chosen} size={17}/>
      </g>
    })}
    <Tile x={w/2} y={root} w={w*.36} h={36} id="root" tone={teal} value={rootLabel} word={rootLabel} lit={left!==null}/>
    <Guide x={24} u={w-24} y={line} v={line} color={faint} dash={false} width={2}/>
    {right!==null&&<g {...spot('limit',(full?'min = ':'min ≤ ')+right)}>
      {!full&&<Arrow x1={score(right)} y1={line} x2={24} y2={line} color={warm} width={3.2}/>}
      <circle cx={score(right)} cy={line} r={6} fill={paper} stroke={warm} strokeWidth={3}/>
    </g>}
    {a.mins[0]!=null&&<Guide x={score(a.mins[0])} y={line-11} u={score(a.mins[0])} v={line+11} color={teal} width={3} dash={left===null}/>}
    <Label x={w/2} y={line+(compact?44:32)} width={w-18} text={reason} size={17} tone={cut?warm:ink} strong id="proof"/>
    <Label x={w/2} y={h-62} width={w-18} text={visits+(i===end?(a.best?zh?'　选右':'　Right':zh?'　选左':'　Left'):'')}
      size={17} tone={muted} id="seen"/>
    <Options x={0} y={h-18} w={w/2} control="prune" selected={p.prune!} items={zh?['全看','α–β 剪枝']:['Full','α–β prune']}/>
    <Options x={w/2} y={h-18} w={w/2} control="reverse" selected={p.reverse!} items={zh?['从左读','从右读']:['Left first','Right first']}/>
  </g>
}
