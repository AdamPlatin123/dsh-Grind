import type {ComponentType} from 'react'
import {symmetry,classes,token} from '../../../model/lecture/labs/algebra.js'
import {Tag,Guide,Arrow,seq,spot,ink,muted,teal,warm,blue,paper,faint,type SceneProps} from './paper.js'
import {Options,Label,Tap,ramp} from './step-paper.js'
import {space} from './plot-paper.js'
import {Uniform,Measure} from './algebra-limits.js'
import {Ring} from './m17-ring.js'

// 格号留在原位，字母随多边形走。路径和两步记录都从同一套置换取格号。
function Symmetry({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=symmetry(p,t),n=a.n
  const middle=symmetry(p,2),end=symmetry(p,4)
  const d=2*Math.PI/n,turn=a.r*d,r=compact?62:56,y=compact?147:118
  const f=ramp((t%2)/2),ongoing=t%2!==0
  const steps=zh?['先转，再翻','先翻，再转']:['Turn then flip','Flip then turn']
  const same=a.left.filter((v,j)=>v===a.right[j]).length
  const status=(ongoing?(zh?'上一步 · ':'Last step · '):'')+
    (a.equal?(zh?'全部同格':'All match'):(zh?'同格顶点':'Matching vertices'))+'  '+same+' / '+n
  return <g>
    {[a.left,a.right].map((slots,i)=>{
      const x=w*(2*i+1)/4,flip=a.stage===0?i===1:a.stage===1?i===0:false
      const board=(angle:number,rad=r)=>[x+rad*Math.sin(angle),y-rad*Math.cos(angle)] as const
      const points=slots.map(index=>{
        const q=d*index+(!flip&&a.stage<2?turn*f:0)
        return [x+r*Math.sin(q)*(flip?Math.cos(f*Math.PI):1),y-r*Math.cos(q)] as const
      })
      const route=i?[0,middle.right[0]!,end.right[0]!]:[0,middle.left[0]!,end.left[0]!]
      const start=board(0),arc=turn*(i?(a.stage===0?0:a.stage===1?f:1):a.stage===0?f:1)
      const [u,v]=board(arc),[fx,fy]=board(turn),az=Math.min(d,arc)*.5
      const reflect=i?0:a.stage===1?Math.cos(f*Math.PI):a.stage===2?-1:1
      const row=compact?281:230,jump=compact?57:72
      return <g key={i}>
        <Label x={x} y={compact?27:19} text={steps[i]!} width={w*.46} size={18} strong/>
        <Guide x={x} y={y-r-8} u={x} v={y+r+8} color={muted}/>
        <circle cx={x} cy={y} r={r} stroke={faint} strokeWidth={1.4} fill="none"/>
        {seq(n).map(j=>{
          const [l,b]=board(j*d,r+25)
          return <Tag key={j} x={l} y={b+5} size={15} color={muted}>{j}</Tag>
        })}
        <polygon points={points.map(a=>a.join(',')).join(' ')} fill={blue} fillOpacity={.075} stroke={blue} strokeWidth={2.4}/>
        {arc>0&&<path d={'M'+start.join(' ')+'A'+r+' '+r+' 0 '+(arc>Math.PI?1:0)+' 1 '+u+' '+v}
          fill="none" stroke={warm} strokeWidth={3.3}/>}
        {arc>.74&&<Arrow x1={board(az-.16)[0]} y1={board(az-.16)[1]}
          x2={board(az+.16)[0]} y2={board(az+.16)[1]} color={warm} width={2.4}/>}
        {!i&&reflect<1&&Math.abs(fx-x)>1&&<g>
          <Guide x={fx} y={fy} u={x+(fx-x)*reflect} v={fy} color={teal} width={2.8} dash={false}/>
          <Arrow x1={fx} y1={fy} x2={x+(fx-x)*(.30+.7*reflect)} y2={fy} color={teal} width={2.6}/>
        </g>}
        {points.map(([l,b],j)=>{
          if(points.slice(0,j).some(([U,V])=>Math.hypot(l-U,b-V)<26))return null
          const color=j?blue:warm,name=String.fromCharCode(65+j)
          return <g key={j} {...spot('vertex'+i+j,steps[i]+' · '+name+' → '+slots[j])}>
            <circle cx={l} cy={b} r={j?11.6:14} stroke={color} strokeWidth={j?1.5:3} fill={paper}/>
            <Tag x={l} y={b+5.5} size={17} color={color} strong={!j}>{name}</Tag>
          </g>
        })}
        <Tag x={x-jump-28} y={row+6} color={warm} strong size={17}>A</Tag>
        {route.map((slot,j)=>{
          const cx=x+(j-1)*jump,on=j===a.stage,done=j<=a.stage
          const verb=j?j===i+1?(zh?'转':'Turn'):(zh?'翻':'Flip'):''
          return <g key={j}>
            {j>0&&<g>
              <Arrow x1={cx-jump+17} y1={row} x2={cx-17} y2={row} color={done?teal:faint} width={1.8}/>
              <Label x={cx-jump/2} y={row-7} width={jump-8} text={verb} size={15} tone={done?teal:muted}/>
            </g>}
            {on&&<circle cx={cx} cy={row} r={13} stroke={warm} strokeWidth={2.3} fill={paper}/>}
            <Tag x={cx} y={row+6} color={on?warm:done?ink:muted} strong={on} size={17}>{done?slot:'?'}</Tag>
            <Tap x={cx} y={row} w={42} h={40} control="time" value={2*j}
              label={steps[i]+(zh?' · 第 '+j+' 步':' · step '+j)}/>
          </g>
        })}
      </g>
    })}
    <Label x={w/2} y={h-(compact?70:53)} width={w-18} text={status} id="same" tone={a.equal?teal:ink} size={18} strong/>
    <Options x={5} w={w-10} y={h-18} items={seq(n).map(i=>(zh?'转 ':'Turn ')+i)} control="turn" selected={a.r}/>
  </g>
}
const colors=[blue,teal,warm]
function SymbolOf({x,y,group,r=5}:{x:number;y:number;group:number;r?:number}){
  if(group===0)return <circle cx={x} cy={y} r={r} fill={blue}/>
  if(group===1)return <rect x={x-r} y={y-r} width={2*r} height={2*r} fill={teal}/>
  return <path d={'M'+x+' '+(y-r-1)+'l'+(r+1)+' '+(2*r+1)+'h'+(-2*r-2)+'Z'} fill={warm}/>
}

// 行和列都按左陪集排列。一个小格是一对具体代表，粗线围住一对陪集。
function Cosets({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=classes(p),m=a.H.length,all=a.groups.flat()
  const names=p.normal?['H','sH']:['H','rH','r²H']
  const side=compact?23:22,top=compact?93:65,first=compact?253:429
  const gap=compact?45:65,center=compact?124:177,spaceY=side*m
  const left=compact?80:112
  const chosen=[a.a,a.H[1-p.swap!]!],row=a.groups[a.ix(a.b)]!
  const outputs=new Set(a.products(a.H,row).map(a.ix))
  const label=t<4?(zh?'左边换代表，右边仍乘 ':'Change the left choice · keep × ')+token(a.b):
    a.wellDefined?(zh?'36 个乘积 · 每框同组，可作商群':'36 products · one coset per block'):
      (zh?'H · rH 的乘积落在 '+outputs.size+' 个组':'H · rH gives '+outputs.size+' cosets')
  return <g>
    <Options x={8} y={22} w={w-16} control="normal" selected={p.normal!}
      items={zh?['翻转生成 H','旋转生成 H']:['H generated by s','H generated by r']}/>
    <Label x={center-31} y={top-9} width={compact?182:266} text={zh?'左陪集 · 点首行换代表':'Cosets · pick in row 1'} size={15} tone={muted}/>
    {a.groups.map((members,i)=>{
      const y=top+(i+.5)*spaceY,shade=colors[i]!
      return <g key={i}>
        <SymbolOf x={compact?10:41} y={y} group={i}/>
        <Tag x={compact?36:73} y={y+6} size={16} color={shade} strong>{names[i]}</Tag>
        {members.map((v,j)=>{
          const x=left+(3-m)*gap/2+j*gap,on=v===a.a,mark=v===a.b&&t>=1
          return <g key={v} {...spot('item'+v,token(v)+' ∈ '+names[i])}>
            <rect x={x-gap*.435} y={y-18} width={gap*.87} height={36} rx={5}
              fill={shade} fillOpacity={on||mark ? .13 : .035} stroke={on||mark?shade:faint} strokeWidth={on?2.8:1.4}/>
            <Tag x={x} y={y+6} size={18} color={on||mark?shade:ink} strong={on||mark}>{token(v)}</Tag>
            {i===0&&j<2&&<Tap x={x} y={y} w={gap} h={42} control="swap" value={j} label={(zh?'左代表 ':'Left choice ')+token(v)}/>}
          </g>
        })}
      </g>
    })}
    {a.groups.map((_,i)=>{
      const v=(i+.5)*spaceY
      return <g key={i}>
        <Label x={first+v} y={top-9} width={spaceY-4} size={16} text={names[i]!} tone={colors[i]!} strong/>
        <Label x={first-22} y={top+v+5} width={41} size={16} text={names[i]!} tone={colors[i]!} strong/>
      </g>
    })}
    <Tag x={first-22} y={top-9} color={muted} size={16}>×</Tag>
    <rect x={first+a.ix(a.b)*spaceY} y={top} width={spaceY} height={spaceY} fill={teal} fillOpacity={.09}/>
    {all.map((l,i)=>all.map((r,j)=>{
      const [result]=a.products([l],[r]),group=a.ix(result!)
      const x=first+(j+.5)*side,y=top+(i+.5)*side
      const k=r===a.b?chosen.indexOf(l):-1,hot=k>=0&&t>=k+1
      const show=t>=4||(k>=0&&t>=k+2)
      const desc=token(l)+' · '+token(r)+(show?' = '+token(result!)+' ∈ '+names[group]:'')
      return <g key={6*i+j} {...spot('cell'+i+'-'+j,desc)}>
        {show?<SymbolOf x={x} y={y} group={group}/>:<circle cx={x} cy={y} r={2} fill={faint}/>}
        {hot&&<circle cx={x} cy={y} r={8.8} stroke={ink} strokeDasharray={k?'3 2':undefined} strokeWidth={1.7} fill="none"/>}
      </g>
    }))}
    {seq(a.groups.length+1).map(i=>{
      const d=spaceY*i
      return <g key={i}>
        <Guide x={first+d} y={top} u={first+d} v={top+side*6} dash={false} width={1.6}/>
        <Guide x={first} y={top+d} u={first+side*6} v={top+d} dash={false} width={1.6}/>
      </g>
    })}
    <Tap x={first+side*3} y={top+side*3} w={side*6} h={side*6} control="time" value={4}
      label={zh?'查看全部 36 个乘积':'Show all 36 products'}/>
    {[a.z,a.alt].map((z,i)=>{
      const x=compact?w/2:w*(.25+.5*i),y=compact?268+i*44:236
      const v=chosen[i]!,known=t>=i+2
      const leftText=token(v)+' · '+token(a.b)+'  =  '+(known?token(z):'?')
      const rightText=known?'∈  '+names[a.ix(z)]:''
      return <g key={i}>
        <circle cx={x-116} cy={y} r={9} stroke={ink} strokeDasharray={i?'3 2':undefined} fill="none" strokeWidth={1.8}/>
        {known&&<SymbolOf x={x-116} y={y} group={a.ix(z)}/>}
        <Label x={x-10} y={y+6} text={leftText} width={150} size={19} strong id={'prod'+i} tone={known?ink:muted}/>
        {known&&<Label x={x+92} y={y+6} text={rightText} width={78} tone={colors[a.ix(z)]!} size={18} strong/>}
        <Tap x={x} y={y} w={265} h={40} control="time" value={i+2} label={(i?(zh?'换代表':'Swap'):(zh?'先乘':'Multiply'))+' '+token(v)}/>
      </g>
    })}
    <Label x={w/2} y={h-(compact?36:31)} width={w-16} text={label} id="valid" size={18} strong
      tone={t<4?muted:a.wellDefined?teal:warm}/>
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  dihedral:Symmetry,cosets:Cosets,residues:Ring,uniform:Uniform,measure:Measure,
}
