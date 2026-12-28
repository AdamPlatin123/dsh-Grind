import type {ComponentType} from 'react'
import {resolveDemo,joinRows} from '../../../model/lecture/labs/database.js'
import {Tag,Guide,Drag,Arrow,spot,blue,muted,teal,warm,ink,paper,faint,amber,useMark,waitingForMark,type SceneProps} from './paper.js'
import {Label,Scale,Tap,Options} from './step-paper.js'
import {space} from './plot-paper.js'
import {BPlus,Snapshot} from './c94-versions.js'

function DNS({p,t,compact,zh,counterpart}:SceneProps){
  const {w,h}=space(compact),a=resolveDemo(p,t),ttl=p.ttl!,change=p.change!,again=t>=5
  const span=(s:typeof p)=>Math.max(s.ttl!*1.22,s.change!+Math.max(s.wait!,120))
  const limit=Math.max(span(p),counterpart?span(counterpart):0),x0=compact?86:103,end=w-22
  const X=(n:number)=>x0+(end-x0)*n/limit,x=X(a.age)
  const Y=compact?170:133,C=Y+(compact?48:37),row=h-49
  const names=zh?['根','顶级域','权威']:['Root','TLD','Authority'],step=w*.32
  const cache=t<3?'—':t<5&&a.expired?(zh?'到期':'expired'):a.warm
  const next=again?(a.hit?(zh?'命中':'hit'):(zh?'重查':'refetch')):t>=3&&a.expired?(zh?'到期':'expired'):(zh?'缓存':'cache')
  const summary=(zh?'时刻 ':'Time ')+a.age+' s　'+(zh?'A 剩余 ':'A left ')+a.remain+' s'
  return <g>
    <Label x={w/2} y={22} text={'lab.example　·　TTL '+ttl+' s'} width={w-16} size={18} strong/>
    {names.map((v,i)=>{
      const u=w/2+(i-1)*step,on=t>=i+1,active=Math.floor(t)===i+1
      return <g key={v} {...spot('layer'+i,v)}>
        {i<2&&<Arrow x1={u+step*.29} y1={54} x2={u+step*.71} y2={54} color={on?blue:faint} width={2.2}/>}
        {active&&<rect x={u-step*.27} y={40} width={step*.54} height={28} rx={5} fill={amber}/>}
        <Label x={u} y={60} width={step*.58} text={v} size={17} tone={on?blue:muted} strong={active}/>
      </g>
    })}
    <Label x={w/2} y={compact?105:85} width={w-18} text={(zh?'权威记录  ':'Authoritative  ')+a.source} id="answer"
      tone={t>=4?teal:muted} size={17}/>
    {([[zh?'权威':'Source',Y],[zh?'A 初存':'A cache',C]] as const).map(([k,y])=><g key={k}>
      <Label x={x0/2} y={y+6} width={x0-8} size={16} tone={muted} text={String(k)}/>
      <Guide x={x0} y={y} u={end} v={y} color={faint} dash={false}/>
    </g>)}
    {t>=3&&<g {...spot('ttl','TTL '+ttl+' s')}>
      <Guide x={x0} y={Y} u={t>=4?X(change):end} v={Y} color={blue} dash={false} width={5}/>
      {t>=4&&<g>
        <Guide x={X(change)} y={Y} u={end} v={Y} color={teal} width={5} dash={false}/>
        <path d={'M'+X(change)+' '+(Y-8)+'l8 8-8 8-8-8Z'} fill={teal} stroke={paper} strokeWidth={1.4}/>
      </g>}
      <Guide x={x0} y={C} u={X(ttl)} v={C} color={blue} width={5} dash={false}/>
      <Guide x={X(ttl)} y={C-11} u={X(ttl)} v={C+11} color={blue} dash={false} width={2.4}/>
      {(t<4||X(change)>x0+55)&&<Tag x={x0} y={Y-10} color={muted} size={16}>0</Tag>}
      {t>=4&&<Tag x={X(change)} y={Y-13} color={teal} size={16}
        anchor={X(change)<x0+35?'start':X(change)>end-46?'end':'middle'}>{(zh?'改 ':'set ')+change+' s'}</Tag>}
      {again&&ttl>=change&&<Guide x={X(ttl)-8} u={X(ttl)+8} y={C+33} v={C+33} color={blue} width={2.2} dash={false}/>}
      <Tag x={X(ttl)} y={C+26} color={blue} anchor={X(ttl)<x0+40?'start':X(ttl)>end-49?'end':'middle'}
        size={16}>{(zh?'到期 ':'end ')+ttl+' s'}</Tag>
      <Guide x={x} y={Y-5} u={x} v={C+5} color={warm} width={2.2} dash={false}/>
      <circle cx={x} cy={Y} r={4} fill={warm} stroke={paper} strokeWidth={1.5}/>
      <circle cx={x} cy={C} r={8} fill={warm} stroke={paper} strokeWidth={2.2}/>
      {again&&ttl>=change&&<Tap x={Math.min(end-23,Math.max(x0+23,X(ttl)))} y={C+30} w={89} h={24} control="wait"
        value={ttl-change} label={zh?'恰好到期时重查':'Query at exact expiry'}/>}
      {again&&<Drag control="wait" cx={x} cy={C} fixed value={v=>Math.max(0,Math.round((v-x0)*limit/(end-x0)-change))} at="end"/>}
    </g>}
    <Label x={w/2} y={row-(compact?58:36)} width={w-18} text={summary} size={17} id="time"/>
    {[cache,a.cold].map((v,i)=>{
      const u=w*(i?.75:.25),tone=v==='—'||(i===0&&t<5&&a.expired)?muted:t>=4&&(i===1||again&&!a.hit)?teal:blue
      const text=i?'B　'+(zh?'冷查':'cold'):('A　'+next+(again?(zh?' · 外查 '+a.queries+' 次':' · '+a.queries+' queries'):''))
      return <g key={i}>
        <Label x={u} y={row} text={text} width={w*.46} size={16} tone={muted}/>
        <Label x={u} y={row+30} width={w*.48} text={v} tone={tone} size={19} strong id={'resolver'+i}/>
      </g>
    })}
  </g>
}

function Join({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),mark=useMark(),hidden=waitingForMark(mark),now=hidden?0:Math.floor(t)
  const a=joinRows(p,now),dx=w*.147,left=w*.128,X=(j:number)=>w*.25+dx*(j+.5),right=w*.86
  const top=compact?106:87,step=compact?58:46,Y=(i:number)=>top+i*step
  const outStep=compact?32:26,outY=compact?68:57,caption=compact?282:229
  const legend=zh?'✓ 配对　  × 不同　  ? 未知':'✓ match　 × unequal　 ? unknown'
  return <g>
    <Label x={left} y={27} width={w*.22} text={zh?'左表':'Left'} size={17} strong tone={blue}/>
    <Label x={X(1)} y={27} width={3*dx} text={zh?'右表':'Right'} size={17} strong tone={teal}/>
    <Label x={right} y={27} width={w*.262} text={hidden?(zh?'输出':'Output'):(zh?'输出 ':'Rows ')+a.out.length}
      id="count" size={17} tone={hidden?muted:ink} strong/>
    <Guide x={w*.722} y={12} u={w*.722} v={caption-16} color={faint} dash={false}/>
    {a.right.map((v,j)=><Label key={j} x={X(j)} y={top-step*.62} text={'XYZ'[j]+' '+(v??'NULL')}
      width={dx-4} size={17} tone={a.last?.j===j?blue:teal} strong={a.last?.j===j} id={'key1'+j}/>)}
    {a.left.map((v,i)=>{
      const current=a.last?.i===i,word='ABC'[i]+'　'+(v??'NULL')
      return <g key={i}>
        {current&&<rect x={5} width={w*.685} y={Y(i)-step*.42} height={step*.84} rx={4} fill={blue} fillOpacity={.076}/>}
        <Label x={left} y={Y(i)+6} width={w*.233} text={word} size={17} strong={current} tone={current?blue:ink} id={'key0'+i}/>
        <Tap x={left} y={Y(i)} w={w*.24} h={step*.91} control="time" value={(i+1)*4} label={word}/>
        {a.right.map((_,j)=>{
          const k=4*i+j,r=a.log[k]!,seen=k<now,on=now===k+1
          const symbol=!seen?'·':r.equal===null?'?':r.equal?'✓':'×'
          const tone=!seen?faint:r.equal===null?warm:r.equal?teal:muted
          return <g key={j} {...spot('check'+k,'ABC'[i]+' × '+'XYZ'[j]+'　'+symbol)}>
            {seen&&r.equal&&<circle cx={X(j)} cy={Y(i)} r={16} fill={teal} opacity={.14}/>}
            {on&&<circle cx={X(j)} cy={Y(i)} r={17} fill="none" stroke={blue} strokeWidth={2}/>}
            <Tag x={X(j)} y={Y(i)+7} size={21} color={tone} strong={seen}>{symbol}</Tag>
          </g>
        })}
      </g>
    })}
    {a.out.map(({a:i,b:j},k)=>{
      const u=outY+k*outStep,matched=j!==null,active=a.last?.i===i
      const text='ABC'[i]+' · '+(matched?'XYZ'[j]:'NULL')
      return <g key={k}>
        {active&&<path d={'M'+(w*.74)+' '+(u-14)+'v'+outStep} stroke={blue} strokeWidth={3}/>}
        <Label x={right} y={u+3} width={w*.235} text={text} id={'pair'+k} size={17} tone={matched?teal:warm} strong={active}/>
      </g>
    })}
    <Label x={w/2} y={caption+9} width={w-12} size={16} tone={muted}
      text={hidden?(zh?'只有键相等才配对。':'Compare keys for equality.') :legend}/>
    {mark?<Scale w={w} y={h-48} n={8} start={0} answer={!hidden&&t>=12?a.out.length:-1}/>:
      <Options x={12} w={w-24} y={h-23} items={['INNER JOIN','LEFT JOIN']} control="outer" selected={p.outer!}/>}
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  dnscache:DNS,rowjoin:Join,bplus:BPlus,snapshot:Snapshot,
}
