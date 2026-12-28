import type {ComponentType} from 'react'
import {feed,readers,pairLanguage,totals} from '../../../model/lecture/labs/assessments.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Tag,Guide,Arrow,spot,seq,ink,muted,blue,teal,warm,faint,paper,amber,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {space} from './plot-paper.js'
import {NMS,Windowed} from './assessments-signal.js'
import {Space,Challenge} from './assessments-proof.js'

// 只改变第一轮。两条轨道共用种子，各自点过的内容决定后续排序。
function Recommender({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=feed(p,t),other=feed({...p,offer:1-p.offer!},t)
  const x=(i:number)=>w*(.095+.059*i),y=(j:number)=>(compact?102:82)+(compact?35:27)*j
  const cols=Math.min(8,p.turns!),tone=[muted,blue,teal],last=a.rows.at(-1)
  const from=compact?95:166,dx=(w-from-10)/cols,tracks=compact?241:192
  const u=w*.524,v=w-18,s=(score:number)=>u+(v-u)*score
  const word=(v:number)=>digits(v,5)
  const high=a.b>=a.c?1:2
  const label=a.n?zh?'本轮前 → 下轮':'Before → next':zh?'首轮分数':'Initial scores'
  return <g>
    <Options x={9} w={w-18} y={23} control="offer" selected={p.offer!}
      items={zh?['首轮按排名','首轮先展示 C']:['Rank from start','Show C first']}/>
    <Label x={w*.226} y={compact?67:57} width={w*.44} text={zh?'6 人点击记录':'6 readers'} size={17} strong/>
    <Label x={w*.744} y={compact?67:57} width={w*.475} text={label} size={17} strong/>
    {readers[0].map((cell,i)=>cell&&<g key={i}>
      {[1,2].map(j=>readers[j]![i]?
        <rect key={j} x={x(i)-10} y={y(0)-11} width={20} height={y(j)-y(0)+22} rx={10}
          fill={tone[j]} fillOpacity={.1} stroke={tone[j]} strokeDasharray="3 3"/>:null)}
    </g>)}
    {readers.map((row,j)=><g key={j} {...spot('history'+j,'ABC'[j]+' · '+row.join(' '))}>
      <Tag x={w*.033} y={y(j)+6} color={tone[j]!} strong>{'ABC'[j]}</Tag>
      {row.map((bit,i)=><circle key={i} cx={x(i)} cy={y(j)} r={6.5} fill={bit?tone[j]:paper}
        stroke={bit?tone[j]:faint} strokeWidth={1.5}/>)}
    </g>)}
    {[a.b,a.c].map((score,j)=>{
      const cy=(compact?96:80)+(compact?56:46)*j,prior=j?last?.c:last?.b,color=tone[j+1]!
      const line='BC'[j]+'  '+(prior===undefined?'':word(prior)+' → ')+word(score)
      return <g key={j}>
        <Label x={(u+v)/2} y={cy} width={w*.46} text={line} size={17} tone={color} strong={high===j+1} id={'score'+j}/>
        <Guide x={u} y={cy+17} u={v} v={cy+17} dash={false} color={faint} width={3}/>
        <Guide x={u} y={cy+17} u={s(score)} v={cy+17} dash={false} color={color} width={4}/>
        {prior!==undefined&&Math.abs(prior-score)>.0001&&
          <circle cx={s(prior)} cy={cy+17} r={5.3} stroke={color} fill={paper} strokeWidth={2}/>}
        <circle cx={s(score)} cy={cy+17} r={5} fill={color}/>
        {high===j+1&&<path d={'M'+(v+7)+' '+(cy+17)+'l8 -6v12Z'} fill={color}/>}
      </g>
    })}
    <Label x={w/2} y={tracks-24} width={w-12} size={16} tone={muted}
      text={(a.n>8?(zh?'最近 8 轮':'Last 8'):(zh?'同一批抽样':'Same draws'))+(zh?'　✓ 点开　– 没点':'   ✓ click   – skip')}/>
    {[p.offer?other:a,p.offer?a:other].map((story,j)=>{
      const on=p.offer===j,cy=tracks+j*(compact?46:40),skip=Math.max(0,story.n-cols)
      return <g key={j}>
        <Label x={from/2} y={cy+6} width={from-5} text={(zh?['按排名','先给 C']:['Rank','C first'])[j]!}
          tone={on?blue:muted} size={17} strong={on}/>
        {on&&<path d={'M'+(from-8)+' '+cy+'l-6 -5v10Z'} fill={blue}/>}
        <Tap x={from/2} y={cy} w={from} h={39} control="offer" value={j}
          at="keep" label={j?(zh?'先给 C':'C first'):(zh?'按排名':'Rank')}/>
        {seq(cols).map(i=>{
          const k=i+skip+1,x=from+dx*(i+.5),r=story.rows[k-1],tone=r?.chosen===1?blue:teal
          const word=r?'BC'[r.chosen-1]+(r.hit?'✓':'–'):''
          return <g key={i}>
            {i===0&&!skip&&<rect x={x-dx*.48} y={cy-16} width={dx*.96} height={32} rx={5} fill={amber}/>}
            {r?<g {...spot((on?'step':'alternate')+k,k+' · '+word)}>
              <Label x={x} y={cy+6} width={dx-3} size={18} text={word} tone={tone} strong={r.hit}/>
              {r.hit&&<Guide x={x-9} y={cy+13} u={x+9} v={cy+13} dash={false} color={tone} width={2}/>}
            </g>:<Tag x={x} y={cy+6} size={16} color={muted}>{k}</Tag>}
            <Tap x={x} y={cy} w={dx} h={38} control="time" value={8*k/p.turns!} label={(zh?'第 '+k+' 轮':'Round '+k)+(word?' · '+word:'')}/>
          </g>
        })}
      </g>
    })}
    <Label x={w/2} y={h-(compact?53:41)} width={w-12} id="exposure" tone={teal} strong
      text={zh?'C 展示 '+a.shown+' 次　点击 '+a.clicked:'C shown '+a.shown+'  ·  Clicks '+a.clicked}/>
    <Label x={w/2} y={h-10} width={w-12} size={17} tone={!a.shown?warm:muted}
      text={!a.shown?(zh?'还没见过 C，无从判断偏好。':'C unseen. Preference unknown.'):
        (zh?'点过才会计入下轮排名。':'Only clicks enter the next ranking.')}/>
  </g>
}

function Words({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=pairLanguage(p,t),add=p.alpha!,all=a.sum+3*add
  const prior=zh?['读','借','折']:['read','borrow','fold'],next=zh?['书','报','地图']:['book','paper','map']
  const dx=compact?51:82,dy=compact?42:34,X=(i:number)=>(compact?86:128)+i*dx
  const Y=(i:number)=>(compact?108:90)+i*dy
  const u=compact?252:391,v=w-9,L=(n:number)=>(v-u)*n/all
  const prob=prior[a.r]+' → '+next[a.c]+'　'+digits(a.count+add,6)+' / '+digits(all,6)+' = '+digits(100*a.conditional,6)+'%'
  const dotX=(j:number)=>w*(.35+.242*j)
  return <g>
    <Options x={w*.08} y={22} w={w*.84} control="alpha" selected={add===0?0:add===1?1:-1}
      items={zh?['按次数估','每格加 1']:['Raw counts','Add one']} at="keep"/>
    {next.map((v,j)=><Label key={v} x={X(j)} y={Y(0)-dy*.76} width={dx-2} text={v}
      tone={a.c===j?teal:muted} strong={a.c===j} size={17}/>)}
    {totals.map((row,i)=><g key={i}>
      <Label x={compact?29:41} y={Y(i)+6} width={compact?55:77} text={prior[i]!} tone={a.r===i?blue:muted} size={17}/>
      {row.map((v,j)=>{
        const word=prior[i]+' '+next[j]+' × '+v,hot=i===a.r&&j===a.c,tone=i===a.r?blue:j===a.c?teal:faint
        return <g key={j}>
          <rect x={X(j)-dx/2+1} y={Y(i)-dy/2+1} width={dx-2} height={dy-2} rx={4} stroke={hot?blue:faint}
            strokeWidth={hot?2.3:1} fill={hot?amber:tone} fillOpacity={hot?1:tone===faint?.035:.085}/>
          {j===a.c&&i<a.size&&<Guide x={X(j)-13} y={Y(i)+12} u={X(j)+13} v={Y(i)+12} dash={false} color={teal} width={2.3}/>}
          <Tag x={X(j)} y={Y(i)+6} color={hot?blue:ink} strong={hot} id={i+'x'+j} word={word}>{v}</Tag>
          <Tap x={X(j)} y={Y(i)} w={dx} h={dy} label={word} control="prev" value={i} second={{key:'next',value:j}} at="keep"/>
        </g>
      })}
    </g>)}
    {/* 一行生成三个候选，箭头指向整组，防止把所选词错接到第一根条上。 */}
    <Arrow x1={X(2)+dx/2+1} y1={Y(a.r)} x2={u-10} y2={Y(a.r)} color={blue} width={2}/>
    <path d={'M'+(u-3)+' '+(Y(0)-14)+'h-6V'+(Y(2)+15)+'h6'} fill="none" stroke={blue} strokeWidth={1.5}/>
    <Label x={(u+v)/2} y={Y(0)-dy*.76} width={v-u} size={16} strong tone={blue}
      text={prior[a.r]+' → '+(zh?'三项各 +':'each +')+digits(add,5)}/>
    {a.row.map((count,i)=>{
      const y=Y(i)-5
      return <g key={i}>
        <Label x={(u+v)/2} y={y+1} width={v-u} text={next[i]+'  '+count+' + '+digits(add,4)} size={16}
          tone={i===a.c?blue:muted} strong={i===a.c}/>
        <rect x={u} y={y+8} width={v-u} height={7} fill={faint}/>
        <rect x={u} y={y+8} width={L(count)} height={7} fill={blue}/>
        <rect x={u+L(count)} y={y+8} width={L(add)} height={7} fill={warm}/>
      </g>
    })}
    <Label x={w*.5} y={Y(2)+dy+4} width={w-14} text={prob} strong tone={blue} id="prob"/>
    <Guide x={14} y={h-141+(compact?0:36)} u={w-14} v={h-141+(compact?0:36)} color={faint} dash={false}/>
    <Label x={w/2} y={h-(compact?113:83)} width={w-10} size={17}
      text={(zh?'只看原次数　':'Raw counts   ')+next[0]+' ('+a.a.join(',')+')  ·  '+next[a.c]+' ('+a.b.join(',')+')'} tone={teal}/>
    <Label x={w*.111} y={h-(compact?65:49)} width={w*.21} size={17} text={zh?'逐项乘':'Products'} tone={muted}/>
    {a.b.map((v,j)=>{
      const x=dotX(j),y=h-(compact?71:55),on=j<a.size
      return <g key={j}>
        {on&&<rect x={x-w*.101} y={y-14} width={w*.202} height={29} rx={4} fill={a.parts[j]?amber:teal} fillOpacity={a.parts[j]?1:.1}/>}
        <Label x={x} y={y+6} width={w*.21} text={a.a[j]+' × '+v+(on?'='+a.parts[j]:'')} size={17} tone={on?teal:muted} strong={on}/>
      </g>
    })}
    <Label x={w/2} y={h-12} width={w-16} size={18} strong tone={teal} id="dot"
      text={(zh?'当前点积 ':'Dot so far ')+a.partial+(a.size===3?'　·　cos = '+digits(a.sim,5):'')}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={
  randspace:Space,challenge:Challenge,nms:NMS,windowed:Windowed,recommender:Recommender,wordpairs:Words,
}
