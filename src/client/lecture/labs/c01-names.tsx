import { binding, closureFilm, closureSteps } from '../../../model/lecture/labs/program.js'
import { Guide, Tag, seq, spot, paper, muted, teal, blue, warm, type SceneProps } from './paper.js'
import { Label, Options, ramp, mix } from './step-paper.js'
import { Keycap, Pointer, line, navy, tint } from './c01-ink.js'

export function Names({p,t,compact,zh}:SceneProps) {
  const w=compact?400:640,h=compact?400:320,q=binding(p,t),pointer=p.mode===3
  const labels=zh?['改元素','复制','重绑 y','C 指针']:['Mutate','Copy','Rebind y','C pointer']
  const done=q.i===3,second=binding(p,2)
  const intro=pointer?'C':'Python'
  const moving=p.mode===2&&q.i===2&&t>2
  const status=q.i<2?(zh?'先给 x 一个初值':'Initialize x first'):
    pointer?(zh?'y 存的是 x 的地址':'y stores the address of x'):
    moving?(zh?'虚线指向 y 即将绑定的列表':'Dashed arrow previews the new list for y'):
    q.shared?(zh?'两条箭头指向同一张列表':'Both arrows reach the same list'):
    p.mode===2?(zh?'y 换了目标，原列表还在':'y changes target · the old list stays'):
    (zh?'复制后是两张不同的列表':'The copy is a separate list')
  function snapshot(state:typeof q,old:boolean) {
    const two=done&&!compact
    const width=two?w/2:w,offset=two&&!old?w/2:0
    const center=done?(compact?old?109:235:143):h*.44
    const sep=done&&compact?45:compact?88:71
    const cx=offset+width*.69,source=offset+width*.17
    const release=!old&&state.i===2&&p.mode===2?ramp(t-2):0
    const top=center-sep/2,bot=center+sep/2,slot=state.shared||state.i<2?mix(center,top,release):top
    const box=Math.min(width*.44,194),half=box/2,tag=old?'before-':''
    const initialized=state.i>0,assigned=state.i>1
    const operation=old?second.line:moving?'y = ['+p.after+']':state.line||intro
    const titleY=compact&&done?center-53:done?center-77:56
    const code=(old?(zh?'写前  ':'Before  '):done?(zh?'写后  ':'After  '):'')+operation
    const written=state.i===3
    const x0=source+29,target=cx-half-2
    function cell(i:number,value:number,y:number) {
      const hot=written&&(i===1||state.shared)
      const caption=pointer?'x':(zh?'列表 ':'List ')+(i+1)
      const contents=pointer?String(value):'[ '+value+' ]'
      return <g {...spot(tag+'id'+i,caption+' · '+contents)}>
        <rect x={cx-half} y={y-19} width={box} height={38} fill={hot?tint(blue,12):paper}
          stroke={hot?blue:line} rx={7} strokeWidth={hot?2.4:1.7}/>
        <Label x={cx-box*.29} y={y+6} text={caption} width={box*.34} size={15} tone={navy}/>
        <Keycap x={cx+box*.193} y={y} w={box*.55} h={30}
          value={contents} kind={hot?'gold':'tint'} tone={teal} size={18}/>
      </g>
    }
    const aim=state.shared?mix(slot+7,bot,release):bot
    const moved=assigned&&p.mode===2&&written
    return <g>
      <Label x={offset+width/2} y={titleY} width={width-14} text={code} size={18} tone={old?muted:navy} strong id={tag+'code'}/>
      {pointer?<>
        <Label x={source} y={top+6} width={width*.29} text={initialized?'&x':'—'} tone={teal} size={18} strong id={tag+'var0'}/>
        {initialized&&<Guide x={x0} y={top} u={target} v={slot-6} color={teal}/>}
      </>:<>
        <Keycap x={source} y={top} w={54} h={33} value="x" id={tag+'var0'} tone={teal}
          kind={initialized?'tint':'ghost'}/>
        {initialized&&<Pointer x={x0} y={top} u={target} v={slot-(state.shared?7:0)} tone={teal} head={7}/>}
      </>}
      <Keycap x={source} y={bot} w={54} h={33} value="y" id={tag+'var1'}
        kind={written?'solid':assigned?'tint':'ghost'}/>
      {moved&&<Pointer x={x0} y={bot-5} u={target} v={slot+9} tone={line} dash head={6} width={1.8}/>}
      {assigned&&<Pointer x={x0} y={bot} u={target} v={moving?slot+7:aim} tone={blue} head={8} width={written?3.7:2.5}/>}
      {moving&&<Pointer x={x0} y={bot+6} u={target} v={aim} tone={warm} head={7} dash/>}
      {initialized&&cell(0,state.x,slot)}
      {assigned&&!state.shared&&cell(1,state.y,bot)}
      {release>.3&&<g opacity={release}>{cell(1,p.after!,bot)}</g>}
      {assigned&&!old&&!done&&p.mode!==2&&t>2&&<circle cx={mix(x0,target,ramp(t-2))} cy={mix(bot,aim,ramp(t-2))} r={6} fill={blue}/>}
    </g>
  }
  const read=pointer?'*y':'y'
  const result=zh?'从 x 读到 '+q.x+'   ·   从 '+read+' 读到 '+q.y:'Via x   '+q.x+'   ·   via '+read+'   '+q.y
  return <g>
    <Label x={w/2} y={23} width={w-20} text={status} strong tone={navy} size={19} id="same"/>
    {done&&snapshot(second,true)}
    {done&&(!compact?<Guide x={w/2} y={47} u={w/2} v={211} color={line}/>:<Guide x={19} y={164} u={w-19} v={164} color={line}/>)}
    {snapshot(q,false)}
    {q.i>=2&&<Label x={w/2} y={h-73} width={w-22} text={(moving?(zh?'写前   ':'Before  '):'')+result} size={19} strong tone={blue} id="read"/>}
    <Options x={11} y={h-25} w={w-22} items={labels} control="mode" selected={p.mode!}/>
  </g>
}

export function Environments({p,t,zh,compact}:SceneProps) {
  const w=compact?400:640,h=compact?400:320,{now:a,i,f,next}=closureFilm.at(p,t)
  const history=closureSteps(p).slice(0,i+1),calls=history.filter(q=>q.read!==null)
  const linked=a.b>=0&&a.a===a.b,active=a.active
  const labels=zh?['再调用 make','b 直接用 a']:['Call make again','Alias b to a']
  const title=a.read===null?(a.owner?a.owner==='b'&&linked?'b = a':a.owner+' = make('+p.seed+')':zh?'调用 make 之前':'Before make'):
    a.owner+'()  →  '+a.read
  const gap=compact?69:54,first=compact?145:116,returnY=first+gap*2+7
  const callY=first-(compact?38:31)
  const lane=(id:number)=>first+(a.cells.length===1?.5:id)*gap
  const dx=(w-(compact?155:202))/3,X=(j:number)=>w-16-(2.5-j)*dx,left=compact?67:106
  const block=Math.min(dx-11,89)
  const summary=linked?(zh?'a、b 共用一个局部 x':'a and b share one local x'):
    a.b>=0?(zh?'两次 make，各有一个 x':'Two calls to make · two local x values'):
    a.a>=0?(zh?'make 已返回，a 仍能找到 x':'make returned · a still reaches x'):
      (zh?'外层 x 和局部 x 分开':'Outer x is separate')
  return <g>
    <Label x={w*.245} y={24} width={w*.46} text={title} size={19} tone={navy} strong id="code"/>
    <Label x={w*.745} y={24} width={w*.46} text={(zh?'外层 x = ':'Outer x = ')+p.outer} tone={muted} id="outer" size={17}/>
    <Guide x={14} y={37} u={w-14} v={37} color={line}/>
    <Label x={w/2} y={compact?67:58} text={summary} width={w-16} size={17} tone={navy} strong/>
    <Label x={left} y={callY} width={left*1.7} text={zh?'局部初值':'Local start'} tone={muted} size={16}/>
    {seq(3).map(j=>{
      const current=calls[j],x=X(j),most=current&&calls.length===j+1
      const word=current?.owner??(j===1?'b':'a')
      return <g key={j}>
        <Tag x={x} y={callY} color={most?blue:current?navy:muted} strong={!!current}>{word}()</Tag>
        {current&&<Guide x={x} y={callY+7} u={x} v={lane(current.active)-20} color={line} dash={false}/>}
        {current&&<Pointer x={x} y={lane(current.active)+20} u={x} v={returnY-18}
          tone={most?blue:line} head={6} width={2.2} dash/>}
        <Keycap x={x} y={returnY} w={block} h={31} value={current?.read??'·'} size={18}
          id={'result'+j} word={word+'() → '+(current?.read??'—')} kind={most?'gold':current?'tint':'ghost'}/>
      </g>
    })}
    {a.cells.length===0&&<Label x={w/2} y={first+gap/2} width={w-22} text={zh?'还没有创建计数器':'No counters yet'} tone={muted}/>}
    {a.cells.map((val,id)=>{
      const y=lane(id),tone=id===0?blue:teal,name=linked?'a, b':id===0?'a':'b'
      const touched=calls.flatMap((c,j)=>c.active===id?[j]:[])
      const header=name+'  ·  x = '+p.seed
      return <g key={id} {...spot('id'+id,name+' · x = '+val)}>
        <Label x={left} y={y+6} width={left*1.74} text={header} size={17} tone={tone} strong/>
        <Guide x={left*1.87} y={y} u={X(2)+block/2} v={y} color={tint(tone,39)} dash={false} width={2.5}/>
        {touched.map(j=>{
          const prev=touched.filter(k=>k<j).at(-1),x=X(j),on=j===calls.length-1
          return <g key={j}>
            <Pointer x={prev===undefined?left*1.87:X(prev)+block/2} y={y} u={x-block/2} v={y}
              tone={tone} width={2.6} head={6}/>
            <Keycap x={x} y={y} w={block} h={33} value={calls[j]!.read!} size={18}
              id={'update'+j} kind={on?'solid':'tint'} tone={tone}/>
          </g>
        })}
        {next.active===id&&next!==a&&f>0&&<circle cx={mix(touched.length?X(touched.at(-1)!):left*1.87,
          X(calls.length),ramp(f))} cy={y} fill={tone} r={5}/>}
      </g>
    })}
    <Label x={left} y={returnY+6} text={zh?'返回':'Return'} width={left*1.45} size={17} tone={navy} strong/>
    <Label x={w/2} y={h-54} text={(zh?'每次调用先更新 ':'Update first  ')+'x ← x '+(p.delta!<0?'− ':'+ ')+Math.abs(p.delta!)}
      width={w-18} size={16} tone={active<0?muted:blue}/>
    <Options x={12} y={h-19} w={w-24} items={labels} control="share" selected={p.share!}/>
  </g>
}
