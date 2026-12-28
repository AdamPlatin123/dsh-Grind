import { race,reduceGraph } from '../../../model/lecture/labs/processor-os.js'
import { Guide,spot,blue,teal,warm,muted,seq,paper,useMark,waitingForMark,type SceneProps } from './paper.js'
import { Label,Scale,Options,Tap,mix,ramp } from './step-paper.js'
import { Keycap,Pointer,line,tint,navy } from './c01-ink.js'

export function Race({p,t,compact,zh}:SceneProps) {
  const w=compact?400:640,h=compact?400:320,mark=useMark(),hide=waitingForMark(mark)
  const time=hide?0:Math.min(6,t),c=Math.floor(time),a=race(p,time)
  const left=compact?79:105,dx=(w-left-6)/6,X=(i:number)=>left+(i+.5)*dx
  const first=compact?110:84,dy=compact?75:59,Y=(i:number)=>first+i*dy
  const box=Math.min(68,dx-5),ops=zh?['读','加','写']:['Read','Add','Write']
  const intro=p.lock?(zh?'一把锁保护三步':'Three steps per lock'):(zh?'两份副本各加 1':'Increment two private copies')
  const tone=(who:number)=>who===0?blue:teal
  const prompt=hide?(zh?'按 1 到 6 的顺序读、加、写':'Read left to right, steps 1 through 6'):
    c===6?(zh?'最终共享值 '+a.x+'   ·   少加 '+a.lost+' 次':'Final shared value '+a.x+'   ·   Lost '+a.lost):
      (zh?'当前共享值 ':'Shared now ')+a.x
  return <g>
    <Label x={w*.22} y={22} width={w*.405} text={(zh?'初值 ':'Start ')+'x = '+p.x} size={17} tone={muted}/>
    <Label x={w*.70} y={22} width={w*.56} text={intro} tone={navy} size={18} strong/>
    {p.lock===1&&[0,3].map(j=>{
      const color=tone(a.order[j]!)
      return <path key={j} d={`M${X(j)-box/2} ${first-40}v-7H${X(j+2)+box/2}v7`}
        stroke={color} strokeWidth={2.5} fill="none"/>
    })}
    {seq(3).map(j=>{
      const word=j<2?'AB'[j]+'  '+(a.local[j]??'—'):(zh?'共享 x':'Shared x')
      return <g key={j}>
        <Label x={left/2} y={Y(j)+5} width={left-8} text={word} size={17}
          tone={j<2?tone(j):navy} strong id={j<2?'local'+j:'shared-row'}/>
        <Guide x={left} y={Y(j)} u={w-8} v={Y(j)} color={line} dash={j!==2}/>
      </g>
    })}
    {a.actions.map(({who,op},i)=>{
      const x=X(i),y=Y(who),seen=i<c,hot=i+1===c
      const snapshot=seen?race(p,i+1):null,value=snapshot?.local[who]??'—'
      const role='AB'[who]!,name=ops[op]!,word=String(i+1)+' · '+role+' '+name
      const writing=op===2,from=writing?y+22:Y(2)-16,to=writing?Y(2)-17:y+22
      const moving=op!==1&&i===c&&time>c,overwrite=hot&&a.lost>0
      const color=tone(who),light=overwrite?warm:color
      return <g key={i}>
        <Label x={x} y={first-26} width={dx-4} text={String(i+1)} tone={hot?navy:muted} size={16} strong={hot}/>
        {op!==1&&(seen||moving)&&<g {...spot('flow'+i,word+(writing?' → x':' ← x'))}>
          <Pointer x={x} y={from} u={x} v={to} tone={light} head={6} width={hot?3:2}
            dash={!seen||overwrite}/>
          {moving&&<circle cx={x} cy={mix(from,to,ramp(time-c))} fill={light} r={5}/>}
        </g>}
        <g {...spot('action'+i,word+(seen?' · '+value:''))}>
          <rect x={x-box/2} y={y-21} width={box} height={42} rx={6} stroke={color}
            fill={hot?color:seen?tint(color,10):paper} strokeDasharray={seen?undefined:'4 3'} strokeWidth={hot?2.4:1.6}/>
          <Label x={x} y={y+(seen?-4:5)} width={box-3} text={name} size={seen?15:17}
            tone={hot?paper:color} strong/>
          {seen&&<Label x={x} y={y+15} width={box-3} text={String(value)} size={17} tone={hot?paper:navy} strong/>}
        </g>
        <Keycap x={x} y={Y(2)} w={box} h={30} value={snapshot?.x??'·'} size={17} tone={light}
          kind={seen?writing?hot?'gold':'tint':'plain':'ghost'}
          id={'memory'+i} word={word+' · x = '+(snapshot?.x??'—')}/>
        <Tap x={x} y={y} w={dx} h={51} control="time" value={i+1} label={word}/>
      </g>
    })}
    <Label x={w/2} y={h-(compact?85:74)} width={w-26} text={prompt} size={19}
      strong tone={a.lost?warm:navy} id="shared"/>
    {mark?<Scale w={w} y={h-43} n={4} start={p.x!} answer={c===6?a.x:p.x!-1}/>:
      <Options x={12} y={h-21} w={w-24} control="lock" selected={p.lock!} items={zh?['不加锁','同一把锁']:['No lock','Mutex']}/>}
  </g>
}
export function Deadlock({p,t,compact,zh}:SceneProps) {
  const w=compact?400:640,h=compact?400:320,a=reduceGraph(p,t)
  const center=w/2,top=compact?84:66,bot=compact?237:187,mid=(top+bot)/2
  const px=[w*.145,w*.855,w*.855],py=[mid,mid,top]
  const goal=a.next,ended=t>=a.done.length+1,last=a.done.at(-1)
  const owners=[[0,p.extra===2?2:-1],[1,-1]]
  const slot=(k:number,j:number)=>center+(j-(a.cap[k]!-1)/2)*(compact?55:72)
  const cx=(j:number)=>w/2+(j-(a.hold.length-1)/2)*(w*.313)
  const progress=ramp(Math.min(1,Math.max(0,t-a.done.length)))
  const transferring=goal>=0&&progress>0
  const returning=transferring&&(goal===2||progress>=.5)
  const resource=transferring?(returning?a.hold:a.need)[goal]!.findIndex(v=>v>0):-1
  const step=transferring?'ABC'[goal]+(returning?(zh?' 正还 ':' releasing '):(zh?' 正取 ':' taking '))+'RS'[resource]:''
  const status=transferring?step:ended?(zh?'死锁进程 '+a.blocked:'Deadlocked '+a.blocked):
    goal<0?(zh?'没有下一位':'No next process'):(zh?'可先完成 ':'Ready now   ')+'ABC'[goal]
  const traceY=compact?319:254,bw=Math.min(142,w*.268)
  const occ=(k:number,j:number)=>{
    const owner=owners[k]![j]!
    return owner>=0&&!a.done.includes(owner)?owner:-1
  }
  function edge(j:number,k:number,request:boolean) {
    const instance=request?seq(a.cap[k]!).findIndex(v=>occ(k,v)<0):owners[k]!.indexOf(j)
    const x=px[j]!,y=py[j]!,u=instance<0?center:slot(k,instance),v=k?bot:top
    // 从方块朝向进程的一侧接线，第二份资源不会挡住第一份的箭头。
    const x1=j===2?u+(compact?26:31):u,y1=j===2?v:v+(k?-18:18)
    const length=Math.hypot(x-x1,y-y1),dx=(x-x1)/length,dy=(y-y1)/length
    const x0=x-28*dx,y0=y-28*dy
    const moving=goal===j&&transferring,receiving=request&&moving&&!returning
    const released=!request&&(last===j||moving&&returning),possible=request&&a.free[k]!>0
    if((a.done.includes(j)&&!released)||(moving&&request&&returning))return null
    const text=receiving?step:'ABC'[j]+(zh?released?' 归还 ':request?' 申请 ':' 持有 ':
      released?' released ':request?' requests ':' holds ')+'RS'[k]
    const f=receiving?1-progress*2:j===2?progress:(progress-.5)*2
    const arrow=(request&&!receiving)||released,tone=released||possible?teal:request?warm:blue
    return <g key={k} {...spot('edge'+j+k,text)}>
      <Pointer x={arrow?x0:x1} y={arrow?y0:y1} u={arrow?x1:x0} v={arrow?y1:y0}
        tone={tone} head={7} width={possible||released?3.2:2.5} dash={request&&!receiving}/>
      {moving&&(receiving||released)&&<circle cx={mix(x0,x1,f)} cy={mix(y0,y1,f)} r={5} fill={teal}/>}
    </g>
  }
  return <g>
    <Label x={w/2} y={18} width={w-12} size={16} tone={muted}
      text={zh?'蓝线分配   虚线申请   绿线归还或可领':'Blue held · Dashed request · Green transfer'}/>
    {a.hold.map((values,j)=><g key={j}>
      {values.map((v,k)=>v||a.need[j]![k]?edge(j,k,!v):null)}
      <Keycap x={px[j]!} y={py[j]!} w={52} h={48} round size={20} value={'ABC'[j]!+(a.done.includes(j)?' ✓':'')}
        kind={goal===j?'gold':a.done.includes(j)?'ghost':a.blocked?'tint':'plain'} tone={a.blocked?warm:navy} id={'job'+j}/>
    </g>)}
    {[top,bot].map((y,k)=>{
      const free=a.free[k]!,cap=a.cap[k]!,label='RS'[k]+(zh?'  空闲 ':'  free ')+free+' / '+cap
      return <g key={k}>
        <Label x={center} y={y+(k?38:-23)} width={w*.45} text={label}
          id={k?'s':'r'} tone={free?teal:navy} strong size={17}/>
        <g {...spot('resource'+k,label)}>
          {seq(cap).map(j=>{
            const owner=occ(k,j),word=owner<0?(zh?'空':'Free'):'ABC'[owner]!
            return <Keycap key={j} x={slot(k,j)} y={y} value={word} w={compact?48:58} h={32}
              tone={owner<0?teal:blue} kind={owner<0?'tint':'solid'} size={16}/>
          })}
        </g>
        <Tap x={center} y={y} w={compact?118:150} h={46} control={k?'second':'extra'}
          value={k?1-p.second!:(p.extra!+1)%3} label={label}/>
      </g>
    })}
    <Label x={center} y={mid+5} width={w*.38} size={16} text={(zh?'未完成 ':'Unfinished ')+a.left} tone={muted} id="left"/>
    <g {...spot('order',a.done.map(i=>'ABC'[i]).join(' → ')||'—')}>
      {seq(a.hold.length).map(j=>{
        const done=a.done[j],x=cx(j),word=done===undefined?'·':'ABC'[done]+(zh?' 还 ':' → ')+(done===1?'S':'R')
        return <g key={j}>
          {j>0&&<Pointer x={cx(j-1)+bw/2} y={traceY} u={x-bw/2} v={traceY}
            width={2} tone={done!==undefined?teal:line} head={6}/>}
          <Keycap x={x} y={traceY} w={bw} h={32} value={word} tone={teal}
            kind={done===undefined?'ghost':done===last?'gold':'tint'} size={17}/>
          {done!==undefined&&<Tap x={x} y={traceY} w={bw} h={40} value={j+1} label={word} control="time"/>}
        </g>
      })}
    </g>
    <Label x={w*.257} y={h-(compact?24:13)} width={w*.478} size={17} text={zh?'完成并归还 ↑':'Finish and return ↑'} tone={teal}/>
    <Label x={w*.75} y={h-(compact?24:13)} width={w*.46} size={19} text={status}
      strong tone={a.blocked?warm:navy} id="blocked"/>
  </g>
}
