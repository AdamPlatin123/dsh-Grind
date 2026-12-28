import {balance,nuclides,populations,peakB} from '../../../model/lecture/labs/lattice-nucleus.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Tag,Guide,Pin,Drag,spot,poly,blue,warm,teal,ink,muted,faint,paper,PlaceOnAxis,useMark,waitingForMark,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Label,Options} from './step-paper.js'

export function Daughter({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),m=useMark(),hide=waitingForMark(m),a=populations(p,hide?0:t)
  const l=65,r=w-28,top=75,b=h-59,X=(u:number)=>l+(r-l)*u/8,Y=(v:number)=>b-v*(b-top)
  const peak=peakB(p),keyX=(v:number)=>l+(r-l)*v
  const my=m?.value,labels=['A','B','C'] as const
  return <g>
    {labels.map((key,j)=>{
      const v=a[key],color=[blue,warm,teal][j]!,word=key+' '+digits(v*100,6)+'%'
      return <g key={j} {...spot(key,hide?key:word)}>
        <Label x={w*(j+.5)/3} y={26} width={w/3-33} text={hide?key:word} tone={color} strong size={18}/>
        {j<2&&<Tag x={w*(j+1)/3} y={26} color={muted}>→</Tag>}
        {!hide&&<rect x={keyX([0,a.A,a.A+a.B][j]!)} y={49} width={v*(r-l)} height={13} fill={color}/>}
        {!hide&&j<2&&<Guide x={w*(j+1)/3-17} y={36} u={w*(j+1)/3+17} v={36}
          width={1+5*(j?a.loss:a.feed)/Math.max(a.loss,a.feed,1e-100)} dash={false} color={j?teal:blue}/>}
      </g>
    })}
    {[0,.25,.5,.75,1].map(v=><g key={v}>
      <Guide x={l} y={Y(v)} u={r} v={Y(v)} color={v?faint:muted} dash={false}/>
      <Tag x={l-8} y={Y(v)+6} anchor="end" size={16} color={muted}>{100*v+'%'}</Tag>
    </g>)}
    {[0,2,4,6,8].map(v=><Tag key={v} x={X(v)} y={b+22} color={m&&v===4?warm:muted} size={16}>{v/2+'TA'}</Tag>)}
    <Guide x={X(m?4:t)} y={top} u={X(m?4:t)} v={b} color={m?warm:muted}/>
    {!hide&&labels.map((key,i)=>{
      const color=[blue,warm,teal][i]!,word=key+' '+digits(100*a[key],5)+'%'
      return <g key={key} {...spot('curve'+i,word)}>
        <polyline points={poly(180,f=>[X(t*f*f),Y(populations(p,t*f*f)[key])])} stroke={color} strokeWidth={2.7} strokeDasharray={['','7 4','2 4'][i]} fill="none"/>
        <circle cx={X(t)} cy={Y(a[key])} r={i?5:7} stroke={paper} strokeWidth={1.6} fill={color}/>
      </g>
    })}
    {!hide&&peak<=t+1e-9&&<circle cx={X(peak)} cy={Y(populations(p,peak).B)} fill="none" stroke={warm} strokeWidth={2.2}
      r={10} {...spot('peak',zh?'B 生成与流失相等':'B production equals decay')}/>}
    {m&&(m.set||my!==undefined)&&<g data-mark=""><Pin x={X(4)} y={Y((my??50)/100)} r={12} outline color={warm} id="mine" word={m.describe(my??50)}/></g>}
    {m?.phase==='done'&&<circle data-answer="" cx={X(t)} cy={Y(a.A)} r={5} fill={blue}/>}
    <PlaceOnAxis x={l-8} y={top-12} width={r-l+20} height={b-top+24} zero={b} unit={-(b-top)/100} vertical/>
    {!m&&<Drag cx={X(t)} cy={Y(a.A)} control="time" value={x=>8*(x-l)/(r-l)}/>}
    <Label x={w/2} y={h-7} width={w-12} text={hide?(zh?'在 2TA 处标出 A 还剩多少。':'Mark the share of A at 2TA.'):
      'TA = '+digits(p.parent!,4)+' s　·　TB = '+digits(p.child!,4)+' s'} size={17}/>
  </g>
}

// 质量数用左上标。遇到相同产物时只在乘号前使用普通计数。
function isotope(name:string){
  const parts=name.split(' + ')
  const label=name.replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)
  return parts.length===2&&parts[0]===parts[1]?'2 × '+label.split(' + ')[0]:label
}

export function Binding({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=balance(p),X=(n:number)=>24+(Math.sqrt(n)-2)*(w-75)/12.5
  const peer=counterpart&&balance(counterpart)
  const max=Math.max(a.a.B,a.b.B,peer?.a.B??0,peer?.b.B??0)
  const length=(v:number)=>v/max*w*.405
  const b=h*.49,Y=(x:number)=>b-(x-5100)*(b-89)/4000,other=(n:number)=>a.one[0]===n||a.two[0]===n
  return <g>
    <Options x={4} y={22} w={w-8} control="channel" selected={p.channel!} items={['8Be','12C','16O','208Pb'].map(isotope)}/>
    <Label x={w*.245} y={61} width={w*.47} size={16} tone={muted} text={zh?'平均结合能 / MeV':'Binding / A (MeV)'}/>
    <Options x={w*.495} y={61} w={w*.5} control="reverse" selected={p.reverse!} items={zh?['拆开','合并']:['Split','Combine']}/>
    {[6,8].map(z=><g key={z}>
      <Guide x={21} y={Y(z*1000)} u={w-40} v={Y(z*1000)} color={faint}/>
      <Tag x={w-11} y={Y(z*1000)+5} anchor="end" size={16} color={muted}>{z}</Tag>
    </g>)}
    <polyline points={nuclides.map(([n,,,k])=>[X(n),Y(k)].join(',')).join(' ')} stroke={muted} fill="none" strokeWidth={1.5}/>
    {nuclides.map(([n,,s,k])=>{
      const first=p.reverse?other(n):n===a.source[0],second=t>=3&&(p.reverse?n===a.source[0]:other(n))
      const x=X(n),y=Y(k),word=isotope(n+s)+' · '+digits(k/1000,6)+' MeV'
      return <g key={n} {...spot('n'+n,word)}>
        {first?<circle cx={x} cy={y} r={7} fill={blue} stroke={paper} strokeWidth={1.6}/>:
          second?<rect x={x-5} y={y-5} width={10} height={10} stroke={warm} fill={paper} strokeWidth={2.3}/>:
            <circle cx={x} cy={y} r={2.9} fill={muted}/>}
      </g>
    })}
    <Guide x={19} y={b} u={w-17} v={b} dash={false} color={muted}/>
    {[4,16,56,104,208].map((n,i)=><Tag key={n} x={X(n)} y={b+21} size={16} color={muted}>{(i===0?'A=':'')+n}</Tag>)}
    {[a.a,a.b].map((side,i)=>{
      if(i&&t<3)return null
      const y=h*(i?.75:.64),x=w*.32,c=i?warm:blue
      const two=i!==p.reverse,cut=length(a.one[0]*a.one[3]/1000)
      return <g key={i} {...spot('total'+i,isotope(side.names)+' · ΣB '+digits(side.B,6)+' MeV')}>
        <Label x={w*.155} y={y+5} width={w*.3} text={isotope(side.names)} size={18} tone={c} strong/>
        <rect x={x} y={y-7} width={length(side.B)} height={14} fill={c}/>
        {two&&<path d={`M${x+cut} ${y-8}v16`} stroke={paper} strokeWidth={2}/>}
        <Label x={w*.865} y={y+5} width={w*.25} text={digits(side.B,6)} size={16} tone={c}/>
      </g>
    })}
    {t>=3&&<Guide x={w*.32+length(a.a.B)} y={h*.64+7} u={w*.32+length(a.a.B)} v={h*.75+9} color={ink}/>}
    <Label x={w*.5} y={h*.86} width={w-8} size={17} tone={muted} text={'ΣB / MeV　·　A = '+a.a.A+'　·　Z = '+a.a.Z} id="reaction"/>
    <Label x={w*.5} y={h-11} width={w-12} tone={t>=6?warm:blue} size={18} text={t<6?
      isotope(a.a.names)+' → '+(t>=3?isotope(a.b.names):'?'):
      (a.q>0?(zh?'放能 ':'Release '):(zh?'吸能 ':'Absorb '))+' Q = '+(a.q>0?'+':'')+digits(a.q,6)+' MeV'} id="energy"/>
  </g>
}
