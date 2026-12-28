import type {ComponentType} from 'react'
import {spinVector,chsh} from '../../../model/lecture/labs/quantized-qubit.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Tag,Guide,Pin,Drag,Arrow,spot,poly,blue,warm,teal,ink,muted,faint,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'
import {Label,Options} from './step-paper.js'

function Bloch({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=spinVector(p,t),b=spinVector(p,0),r=Math.min(w*.165,h*.21),cy=h*.32
  const tone=a.result>0?blue:teal
  const trail=Math.min(t,32/Math.max(1,Math.abs(p.turns!)))
  const projected=(dx:number,dy:number,axis:string)=><g {...spot('project',axis)}>
    <Guide x={0} y={0} u={dx} v={dy} color={teal} width={5} dash={false}/>
    <circle cx={dx} cy={dy} r={4} fill={teal}/>
  </g>
  return <g>
    {[w*.249,w*.747].map((cx,i)=>{
      const value=i?a.y:a.z,u=i?Math.cos(b.φ):Math.sin(b.θ),v=i?Math.sin(b.φ):b.z
      const x=cx+r*a.x,y=cy-r*value,K=i?'phase':'tilt'
      const label=zh?i?'初始方位角':'初始极角':i?'Initial azimuth':'Initial polar angle'
      return <g key={i}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={faint} strokeWidth={2.5}/>
        <Guide x={cx-r} y={cy} u={cx+r} v={cy}/>
        <Guide x={cx} y={cy-r} u={cx} v={cy+r}/>
        <Tag x={cx+r+19} y={cy+6} size={16} color={muted}>x</Tag>
        <Tag x={cx} y={cy-r-15} size={16}>{i?'y':'z'}</Tag>
        <Guide x={cx} y={cy} u={cx+r*u} v={cy-r*v} color={warm} width={2}/>
        <polyline stroke={blue} opacity=".46" strokeWidth={2.2} fill="none" points={poly(168,f=>{
          const q=spinVector(p,t-trail*(1-f))
          return [cx+r*q.x,cy-r*(i?q.y:q.z)]
        })} {...spot('trail'+i,zh?'最近的投影轨迹':'Recent projected path')}/>
        {(i===0&&p.axis===0||i===1&&p.axis===2)&&<g transform={`translate(${cx} ${cy})`}>
          <Guide x={x-cx} y={y-cy} u={0} v={y-cy} color={teal}/>
          {projected(0,-r*value,i?'y':'z')}
        </g>}
        {p.axis===1&&<g transform={`translate(${cx} ${cy})`}>
          <Guide x={x-cx} y={y-cy} u={x-cx} v={0} color={teal}/>
          {projected(r*a.x,0,'x')}
        </g>}
        <Arrow x1={cx} y1={cy} x2={x} y2={y} color={blue} width={4}/>
        <Pin x={x} y={y} id={'axis'+i} word={`x = ${digits(a.x,4)} · ${i?'y':'z'} = ${digits(value,4)}`} r={4}/>
        <Pin x={cx+r*u} y={cy-r*v} color={warm} outline r={8} id={K} word={label+' '+p[K]+'°'}/>
        <Drag cx={cx+r*u} cy={cy-r*v} control={K} label={label} at="keep"
          value={(s,k)=>180/Math.PI*(i?Math.atan2(cy-k,s-cx):Math.atan2(Math.abs(s-cx),cy-k))}/>
        <Label x={cx} y={h*.60} width={w*.47} size={17}
          text={i?(zh?'横向 ':'Transverse ')+digits(Math.hypot(a.x,a.y),4):(zh?'纵向 ':'Vertical ')+digits(a.z,4)}
          tone={blue}/>
        <Label x={cx} y={h*.68} width={w*.45} size={16} text={label+' '+digits(p[K]!,4)+'°'} tone={warm}/>
      </g>
    })}
    <Label x={w*.25} y={h*.777} width={w*.47} size={17} tone={teal}
      text={['z','x','y'][p.axis!]+' = '+digits(2*a.chance-1,4)}/>
    <Options x={w*.50} y={h*.777} w={w*.47} control="axis" selected={p.axis!} items={['z','x','y']} at="keep"/>
    <rect x={w*.06} y={h*.82} width={w*.88} height={11} rx={4} fill={teal}/>
    <rect x={w*.06} y={h*.82} width={w*.88*a.chance} height={11} rx={4} fill={blue}/>
    <Guide x={w/2} y={h*.82-4} u={w/2} v={h*.82+15} color={ink} dash={false}/>
    <path d={`M${w*(.06+.88*a.chance)} ${h*.82+12}l-5 7h10Z`} fill={ink}/>
    <Label x={w*.258} y={h-12} width={w*.48} text={'P(+) '+digits(100*a.chance,6)+'%'} tone={blue} id="chance"/>
    <Label x={w*.748} y={h-12} width={w*.46} text={(zh?'这一次 ':'One shot ')+(a.result>0?'+1':'−1')} tone={tone} id="shot"/>
  </g>
}

function Bell({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=chsh(p,t),j=a.selected,r=Math.min(w*.151,h*.186),x=w*.218,y=h*.377
  const step=w*.197,dx=w*.57,dy=h*.27,H=h*.165,rows=[j.pp,j.pn,j.np,j.nn]
  const point=(deg:number)=>({x:x+r*Math.cos(deg*Math.PI/180),y:y-r*Math.sin(deg*Math.PI/180)})
  const marker=point(j.b)
  return <g>
    <Options x={7} y={21} w={w-14} control="setting" selected={p.setting!} items={['AB','AB′','A′B','A′B′']} at="keep"/>
    <circle cx={x} cy={y} r={r} stroke={faint} strokeWidth={2} fill="none"/>
    <Guide x={x-r} y={y} u={x+r} v={y} color={faint}/>
    <Guide x={x} y={y-r} u={x} v={y+r} color={faint}/>
    {[j.a,j.b].map((k,i)=>{
      const z=point(k)
      return <g key={i} {...spot('axis'+i,(zh?i?'右端 ':'左端 ':i?'Right ':'Left ')+digits(k,5)+'°')}>
        <Arrow x1={x} y1={y} x2={z.x} y2={z.y} color={i?warm:blue} dashed={!!i} width={3.6}/>
      </g>
    })}
    <Pin x={marker.x} y={marker.y} id="B" r={9} color={warm} outline word={'θ = '+digits(a.u,5)+'°'}/>
    <Drag cx={marker.x} cy={marker.y} value={(u,v)=>Math.atan2(Math.abs(v-y),u-x)*180/Math.PI} control="angle" at="end"/>
    <Label x={x} y={h*.659} width={w*.415} size={17} text={'θ = '+digits(a.u,4)+'°'} tone={warm}/>
    {['+','−'].map((sign,i)=><g key={i}>
      <Tag x={dx+step*(i+.5)} y={dy-15} size={17} color={i?teal:blue}>{(zh?'右 ':'R ')+sign}</Tag>
      <Tag x={dx-8} y={dy+i*H+6} size={16} anchor="end">{(zh?'左 ':'L ')+sign}</Tag>
      <rect x={dx} y={dy+i*H-5} width={step*2} height={12} rx={2} fill={teal}/>
      <rect x={dx} y={dy+i*H-5} width={step*4*rows[i*2]!} height={12} fill={blue}/>
      <path d={`M${dx+step*4*rows[i*2]!} ${dy+i*H-9}v20`} stroke={ink} strokeWidth={2.5}/>
    </g>)}
    {rows.map((v,i)=><Label key={i} x={dx+step*(i%2+.5)} y={dy+H*Math.floor(i/2)+29} width={step-2}
      text={digits(100*v,4)+'%'} size={16} id={'joint'+i} tone={i%2?teal:blue}/>)}
    <path d={`M${dx} ${dy+H+37}v6h${2*step}v-6`} stroke={ink} fill="none" strokeWidth={1.6}/>
    <Label x={dx+step} y={h*.642} width={w*.45} size={18} strong
      text={(zh?'每行合计 ':'Each row ')+digits(100*(j.pp+j.pn),5)+'%'} tone={blue} id="local"/>
    {a.pairs.map((v,i)=><g key={i}>
      <Label x={w*(.158+.24*i)} y={h*.766} width={w*.196} size={17} tone={i===p.setting?blue:muted}
        strong={i===p.setting} text={'('+digits(v.corr,3)+')'}/>
      <Tag x={w*(.035+.24*i)} y={h*.766} size={16} color={muted}>{['S=','+','+','−'][i]}</Tag>
    </g>)}
    <Guide x={w*.09} y={h*.836} u={w*.91} v={h*.836} color={faint} dash={false} width={5}/>
    <Guide x={w*.09} y={h*.836} u={w*(.09+.82*Math.abs(a.S)/3)} v={h*.836} color={teal} width={5} dash={false}/>
    <path d={`M${w*(.09+.82*2/3)} ${h*.836-9}v18`} stroke={ink} strokeWidth={2.5}/>
    <Label x={w/2} y={h-12} width={w-18} text={'|S| = '+digits(Math.abs(a.S),6)+'　·　'+(zh?'局域上限 2':'Local bound 2')} tone={teal} id="chsh"/>
  </g>
}
export const qubitViews:Record<string,ComponentType<SceneProps>>={bloch:Bloch,bellpair:Bell}
