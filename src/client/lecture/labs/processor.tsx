import type { ComponentType } from 'react'
import { machine,pipe } from '../../../model/lecture/labs/processor.js'
import { Guide,MathLine,spot,blue,teal,warm,muted,seq,paper,type SceneProps } from './paper.js'
import { Label,Tap,Options,mix,ramp } from './step-paper.js'
import { Pointer,Keycap,line,tint,navy } from './c01-ink.js'
import { CacheView } from './c01-cache.js'
import { ScheduleView } from './c01-dispatch.js'
import { Race,Deadlock } from './c01-locks.js'

function Cpu({p,t,compact,zh}:SceneProps) {
  const w=compact?400:640,h=compact?400:320,s=Math.min(t,9),a=machine(p,s)
  const bin=(v:number)=>v.toString(2).padStart(8,'0')
  const commands=['LD ['+a.addr+']','ADDI '+p.inc,'ST ['+a.addr+']']
  const stage=zh?['取指','译码','执行']:['Fetch','Decode','Execute']
  const y1=compact?59:50,dy=compact?47:37,cut=compact?184:148
  const x=w*.24,irX=w*.744,irTop=y1,irByte=a.ir!==undefined?bin(a.ir):'········'
  const codeWidth=w*.317,slot=w*.107
  const row=(r:number)=>cut+(compact?78:60)+r*(compact?66:48)
  const start=compact?91:140,dx=(w-start-5)/4,X=(i:number)=>start+(i+.5)*dx
  const history=seq(4).map(k=>machine(p,k*3)),done=Math.floor(s/3)
  const current=Math.floor(s),pending=Math.min(3,done+1)
  const sum=p.x!+p.inc!,wrapped=sum<0||sum>=256
  const equation=String(p.x)+(p.inc!<0?'-':'+')+Math.abs(p.inc!)+(wrapped?'\\equiv':'=')+a.reg+(wrapped?'\\pmod{256}':'')
  const tip=s<1?(zh?'先取第 0 条指令':'Fetch instruction 0'):
    s<3?(zh?'LD 要从内存读入 R1':'LD reads memory into R1'):
    s<6?(zh?'读入了副本，内存保留原值':'A copy in R1 · memory unchanged'):
    s<9?(zh?'只写到 R1':'Only R1 written'):(zh?'R1 写回内存':'R1 stored in memory')
  return <g>
    <Label x={x} y={21} width={w*.46} text={(zh?'下一条 ':'Next ')+'PC = '+a.pc} tone={navy} size={17} id="pc" strong/>
    <Label x={irX} y={21} width={w*.49} text={(zh?'指令寄存器 ':'')+'IR = '+(a.ir??'—')} tone={navy} size={17} strong/>
    {a.codes.map((word,j)=>{
      const y=y1+j*dy,on=!!a.pc&&a.now===j,bits=bin(word),name=commands[j]!
      return <g key={j}>
        <Label x={w*.04} y={y+6} width={w*.06} size={17} text={String(j)} tone={a.pc===j?blue:muted} strong={a.pc===j}/>
        <Keycap x={x} y={y} w={codeWidth} h={dy-9} value={bits} size={18} id={'inst'+j}
          word={j+' · '+bits+' · '+name} kind={on?'solid':s>=3*j+3?'tint':'plain'}/>
        <Tap x={x} y={y} w={codeWidth} h={dy} control="time" value={3*j+3} label={name}/>
        {on&&<Pointer x={x+codeWidth/2+2} y={y} u={irX-slot*2-4} v={irTop} head={7} width={2.3}/>}
      </g>
    })}
    <g {...spot('ir','IR = '+(a.ir??'—')+' · '+irByte)}>
      <Keycap x={irX-slot*1.5} y={irTop} w={slot-.5} h={dy-9}
        value={irByte.slice(0,2)} kind={a.ir?'solid':'ghost'} size={19}/>
      <Keycap x={irX+slot*.5+2} y={irTop} w={3*slot-4} h={dy-9}
        value={irByte.slice(2)} kind={a.ir?'tint':'ghost'} tone={teal} size={19}/>
      {a.pc>0&&a.stage>0&&<g>
        <Pointer x={irX-slot*1.5} y={y1+dy*.48} u={irX-slot*1.5} v={y1+dy*.64} head={5}/>
        <Pointer x={irX+slot*.5} y={y1+dy*.48} u={irX+slot*.5} v={y1+dy*.64} tone={teal} head={5}/>
        <Label x={irX-slot*1.5} y={y1+dy+6} width={slot+10} size={17} text={a.method} tone={blue} strong/>
        <Label x={irX+slot*.5+5} y={y1+dy+6} width={3*slot-6} size={17} tone={teal} strong
          text={(a.op===2?(zh?'加数 ':'Add '):(zh?'地址 ':'Addr '))+a.arg}/>
      </g>}
    </g>
    {stage.map((v,j)=>{
      const xx=w*.52+(j+.5)*w*.15,y=y1+dy*2,on=!!a.pc&&a.stage===j
      return <g key={j}>
        <Label x={xx} y={y+5} width={w*.145} text={v} tone={on?blue:muted} size={17} strong={on}/>
        {on&&<Guide x={xx-14} y={y+12} u={xx+14} v={y+12} color={blue} width={3} dash={false}/>}
        <Tap x={xx} y={y} w={w*.15} h={dy} control="time" value={a.now*3+j+1} label={v}/>
      </g>
    })}
    <Guide x={15} y={cut} u={w-15} v={cut} color={line}/>
    {[zh?'内存 ':'Mem ','R1'].map((word,j)=><Label key={j} x={start/2} y={row(j)+6}
      text={word+(j?'':'['+a.addr+']')} width={start-5} size={17} tone={j?blue:teal} strong/>)}
    {history.map((q,j)=>{
      const committed=j<=done,from=j===1?0:1,to=j===3?0:1
      const active=j===pending&&done<3&&s>j*3-1,f=ramp(s-(j*3-1))
      const op=['','LD','ADDI','ST'][j]!,step=(zh?'第 '+3*j+' 步':'Step '+3*j)
      const label=j?step+'  '+op:(zh?'初值':'Start'),split=!!j&&compact
      const px=X(j-1),py=row(from),xx=X(j),yy=row(to)
      const cap=Math.min(dx*.59,68)
      return <g key={j}>
        <Label x={xx} y={cut+(split?22:compact?32:24)} text={split?step:label} width={dx-4} size={16}
          strong={j===done} tone={j===done?navy:muted}/>
        {split&&<Label x={xx} y={cut+44} text={op} width={dx-4} size={16} tone={j===done?blue:muted} strong={j===done}/>}

        {j>0&&(committed||active)&&<g>
          <Guide x={px+cap/2} y={row(1-to)} u={xx-cap/2} v={row(1-to)} color={line}/>
          <Pointer x={px+cap/2} y={py} u={xx-cap/2} v={yy} head={6} tone={to?blue:teal} dash={!committed}/>
          {active&&<circle cx={mix(px+cap/2,xx-cap/2,f)} cy={mix(py,yy,f)} r={5} fill={to?blue:teal}/>}
        </g>}
        {[q.mem,q.reg].map((v,r)=>{
          const here=j===done,dest=j>0&&to===r
          return <Keycap key={r} x={xx} y={row(r)} w={cap} h={compact?37:32} value={committed?v:'·'} size={18}
            kind={!committed?'ghost':here&&dest?'gold':here||dest?'tint':'plain'} tone={r?blue:teal}
            id={here?(r?'reg':'mem'):'byte'+r+'-'+j} word={(r?'R1':'Mem')+' · '+(committed?v:'—')}/>
        })}
        <Tap x={xx} y={(row(0)+row(1))/2} h={row(1)-row(0)+40} w={dx} value={j*3} control="time" label={label}/>
      </g>
    })}
    {current>=6&&<MathLine x={w*.278} y={h-23} w={w*.53} h={35} math={equation} size={compact&&wrapped?13:17}/>}
    <Label x={w*(current>=6?.76:.5)} y={h-17} width={w*(current>=6?.46:.95)} text={tip} size={18} strong tone={navy} id="effect"/>
  </g>
}
function Pipeline({p,t,zh,compact}:SceneProps) {
  const a=pipe(p),w=compact?400:640,h=compact?400:320,c=Math.min(a.end,Math.floor(t))
  const short=compact&&!zh,l=compact?short?86:78:105,dx=(w-l-6)/11,X=(cycle:number)=>l+(cycle-.5)*dx
  const first=compact?104:85,dy=compact?61:50,Y=(i:number)=>first+i*dy,bh=compact?34:30
  const done=a.rows.filter(r=>r.end<=c).length,dep=p.dependency!,fwd=p.forward!
  const stalls=a.rows.reduce((n,r)=>n+r.states.slice(0,c).filter(v=>v==='!').length,0)
  const stages=[['IF','fetch'],['ID','decode'],['EX','execute'],['M','memory'],['W','writeback']] as const
  const head=zh?'IF 取指   ID 译码   EX 执行   M 访存   W 写回级':stages.map(row=>row.join(' ')).join('   ')
  const wait=a.rows.findIndex(r=>r.states[c-1]==='!')
  const next=wait>0?a.rows[wait]!.exec:0
  const ready=next-1
  const note=wait>0?(zh?(fwd?'载入值到第 '+ready+' 拍末才可用':'第 '+ready+' 拍写回 R1')+'，第 '+next+' 拍执行':
    (fwd?'Load ready after ':'R1 written in ')+ready+' · EX in cycle '+next):
    c>=a.end?(zh?'首条 5 拍 ＋ 另两条 2 拍 ＋ 停 '+a.stalls+' 拍 ＝ '+c+' 拍':
      '5 for first + 2 more + '+a.stalls+' stalls = '+c+' cycles'):
    c===a.rows[0]!.end?(zh?'首条走完了 5 级，后两条还在进行':'First out after 5 cycles · two still in flight'):
    !dep?(zh?'读不同的寄存器，不必等 R1':'Separate registers · no wait for R1'):
    (zh?'等数据时取指也暂停，同一列只算一拍':'! data wait · Ⅱ hold fetch · 1 cycle per column')
  const base=h-(compact?117:89)
  return <g>
    {short?stages.map(([code,meaning],i)=><g key={code}>
      <Label x={w*(i+.5)/5} y={16} width={w/5-3} text={code} tone={navy} size={16} strong/>
      <Label x={w*(i+.5)/5} y={36} width={w/5-3} text={meaning} tone={muted} size={16}/>
    </g>):<Label x={w/2} y={20} width={w-16} text={head} tone={muted} size={16}/>}
    <Label x={l/2} y={first-38} width={l-7} text={zh?'拍':'Cycle'} size={17} tone={muted}/>
    {seq(11).map(j=>{
      const x=X(j+1),on=j+1===c,waiting=j<c&&a.rows.some(r=>r.states[j]==='!')
      return <g key={j}>
        {(on||waiting)&&<rect x={x-.49*dx} width={dx*.98} y={first-55} height={2*dy+78} rx={6}
          fill={tint(waiting?warm:blue,on?17:8)} stroke={on?(waiting?warm:blue):'none'} strokeWidth={1.6}/>}
        <Label x={x} y={first-38} width={dx-2} size={16} text={String(j+1)} tone={waiting?warm:j<c?blue:muted} strong={on}/>
      </g>
    })}
    {a.rows.map((row,i)=>{
      const name=a.code[i]!,y=Y(i),prev=a.rows[i-1]
      const start=prev?(fwd?prev.exec+(i===1?1:0):prev.end):0
      const link=!!dep&&!!prev&&start<=c
      return <g key={i}>
        <Label x={l/2} y={y+6} width={l-6} text={name} size={17} tone={row.end<=c?teal:navy} strong/>
        {link&&<g {...spot('forward'+i,'R1 · '+start+' → '+row.exec)}>
          <Pointer x={X(start)} y={Y(i-1)+bh/2+1} u={X(row.exec)} v={y-bh/2-1}
            tone={teal} dash={c<row.exec} head={6} width={2.4}/>
        </g>}
        {row.states.map((v,j)=>{
          if(!v)return null
          const delay=v==='!'||v==='·',finish=v==='W',x=X(j+1),on=j+1===c
          const color=delay?warm:finish?teal:blue
          const label=delay?v==='!'?(zh?'等数据':'Wait'):(zh?'取指暂停':'Fetch held'):v
          if(j>=c)return link&&row.exec===j+1?<Label key={j} x={x} y={y+5} text="EX" width={dx*.86} size={15} tone={muted}/>:
            <circle key={j} cx={x} cy={y} r={2.2} fill={line}/>
          const glyph=delay?(v==='!'?(zh?'等':'!'):(zh?'停':'Ⅱ')):v
          return <g key={j} {...spot('pipe'+i+'-'+j,name+' · '+(j+1)+' · '+label)}>
            <rect x={x-dx*.44} y={y-bh/2} width={dx*.88} height={bh} rx={4}
              stroke={color} strokeDasharray={delay?'4 3':undefined} strokeWidth={on?2.2:1.4}
              fill={on&&!delay?color:tint(color,delay?15:7)}/>
            <Label x={x} y={y+5} text={glyph} width={dx*.86} size={compact?15:17}
              strong={delay||on} tone={on&&!delay?paper:color}/>
          </g>
        })}
      </g>
    })}
    {seq(a.end).map(j=><Tap key={j} control="time" value={j+1} x={X(j+1)} y={first+dy-15}
      w={dx} h={2*dy+82} label={(zh?'第 '+(j+1)+' 拍':'Cycle '+(j+1))}/>)}
    {[(zh?'第 '+c+' 拍':'Cycle '+c),(zh?'完成 '+done+' 条':'Done '+done+' / 3'),
      (zh?'已停 '+stalls+' 拍':'Stalls '+stalls)].map((word,i)=>
      <Label key={i} x={(i+.5)*w/3} y={base} width={w*.32} size={18} text={word}
        tone={i===2&&stalls?warm:i===1?teal:navy} strong id={['cycle','done','stalls'][i]!}/>)}
    <Label x={w/2} y={h-(compact?73:57)} width={w-15} size={17} text={note} tone={wait>0?warm:navy} strong id="timing"/>
    <Options x={10} y={h-18} w={w-20} items={zh?['等写回','数据旁路']:['Wait for WB','Forwarding']}
      control="forward" selected={p.forward!}/>
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  fetchcycle:Cpu,pipeline:Pipeline,cache:CacheView,scheduling:ScheduleView,interleave:Race,deadlock:Deadlock,
}
