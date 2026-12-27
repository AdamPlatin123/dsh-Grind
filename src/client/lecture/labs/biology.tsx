import type { ComponentType } from 'react'
import type { SceneProps } from './paper.js'
import { blue,muted,warm,faint,teal,ink,paper,Tag,Drag,Pin,Guide,Skin,seq,poly,spot,useMark,waitingForMark,PlaceOnAxis,Arrow } from './paper.js'
import { digits } from '../../../model/lecture/physics/controls.js'
import { fmt } from '../../../model/lecture/labs/lab-kit.js'
import { growth,peas,water,stock,split } from '../../../model/lecture/labs/biology.js'

function Peas({p,t,compact,zh}:SceneProps){
  const a=peas(p,t),mid=compact?200:320,w=compact?136:163,h=compact?123:92
  const x=mid-w+25,y=compact?119:103,handle=mid+(p.a!-1)*100
  return <g>
    {['PP','Pp','pp'].map((v,i)=><Tag key={v} x={mid+(i-1)*100} y={27} strong={p.a===i} color={p.a===i?blue:muted}>{v}</Tag>)}
    <Guide x={mid-100} y={47} u={mid+100} v={47} color={faint} dash={false} width={3}/>
    <Pin x={handle} y={47} id="parent" word={(zh?'上方亲本 ':'Top parent ')+a.a} outline r={7}/>
    <Tag id="parent-b" word={(zh?'左侧亲本 ':'Left parent ')+a.b} x={x-22} y={y-19} size={17} color={teal} strong>{a.b}</Tag>
    {seq(2).map(i=><g key={i}>
      <Tag id={'top'+i} word={(zh?'上方亲本的配子 ':'Gamete from top parent ')+a.a[i]} x={x+(i+.5)*w} y={y-17} strong color={blue}>{a.a[i]}</Tag>
      <Tag id={'left'+i} word={(zh?'左侧亲本的配子 ':'Gamete from left parent ')+a.b[i]} x={x-24} y={y+(i+.5)*h+5} strong color={teal}>{a.b[i]}</Tag>
    </g>)}
    {a.grid.map((pair,i)=>{
      const l=x+i%2*w,top=y+Math.floor(i/2)*h,cx=l+w/2,cy=top+h*.38,fh=compact?82:56,fw=fh*130/188
      const word=pair==='pp'?(zh?'白花':'white'):(zh?'紫花':'purple')
      return <g key={i}>
        <rect x={l} y={top} width={w} height={h} fill={i===a.n-1?blue:'none'} fillOpacity={.07} stroke={faint}/>
        {i<a.n&&<g {...spot('cell'+i,`${a.a[i%2]} × ${a.b[Math.floor(i/2)]} → ${pair} · ${word}`)}>
          <Skin name={pair==='pp'?'biology/pea-white':'biology/pea-violet'} x={cx-fw/2} y={cy-fh/2} w={fw} h={fh}>
            <g transform={`translate(${cx} ${cy}) scale(${fh/64})`} stroke="var(--lab-print)" strokeWidth={1.5}>
              <path d="M-5 29Q1 13 -5 2M-3 20Q-18 21 -17 9Q-5 8 -3 20ZM-3 23Q3 11 14 13Q12 24 -3 23Z" fill="#bfe637"/>
              <path d="M-5 5Q-26 -4 -17 -16Q-19 -28 -5 -27Q8 -35 14 -21Q26 -11 12 -6Q1 -2 -5 5Z" fill={pair==='pp'?'#fff':'#a965ee'}/>
              <path d="M-16 0Q-8 -12 7 -7M-6 4Q-7 -4 -12 -10" fill="none"/>
            </g>
          </Skin>
          <Tag x={cx} y={top+h-12} size={17} strong>{pair} · {word}</Tag>
        </g>}
      </g>
    })}
    <Drag control="a" cx={handle} cy={47} r={35} value={x=>(x-mid)/100+1}/>
  </g>
}
function Population({p,t,zh,compact,focus,counterpart,pairHeight}:SceneProps){
  const v=growth(p,t),w=compact?400:640,h=pairHeight??(compact?400:320)
  const left=pairHeight?113:compact?76:78,U=w-left-(pairHeight?34:left)
  const both=counterpart?[p,counterpart]:[p]
  const max=Math.max(...both.flatMap(q=>[q.start!,q.limit!])),X=(n:number)=>left+n*U/12,base=pairHeight?85:h*.46
  const low=Math.min(0,...both.map(q=>growth(q,0).change))
  const peak=(q:typeof p)=>growth(q,Math.min(12,growth(q,0).middle)).change
  const high=Math.max(0,...both.map(peak)),bottom=pairHeight?h-36:h-48
  const Y=(n:number)=>base-n*(base-(pairHeight?13:49))/max
  const V=(n:number)=>bottom-(n-low)*(bottom-base-(pairHeight?23:65))/(high-low||1)
  return <g>
    {pairHeight?<g>
      <Tag x={8} y={23} size={17} anchor="start" strong color={blue}>{zh?'种群数量':'Population'}</Tag>
      <Tag x={8} y={49} size={17} anchor="start" color={blue}>{digits(v.total,6)}</Tag>
      <Tag x={8} y={76} size={16} anchor="start" color={muted}>K {digits(p.limit!,4)}</Tag>
      <Tag x={8} y={124} size={17} anchor="start" strong color={teal}>{zh?'年增长量':'Growth/yr'}</Tag>
      <Tag x={8} y={151} size={16} anchor="start" color={muted}>{zh?'虚线是 0':'Dash = 0'}</Tag>
    </g>:<>
    <Tag x={left} y={29} anchor="start" strong color={blue}>{zh?'种群数量':'Population'}</Tag>
    <Tag x={w-left} y={29} anchor="end" size={16} color={muted}>{zh?'容量':'Capacity'} {digits(p.limit!,5)}</Tag></>}
    <Guide x={left} y={Y(p.limit!)} u={X(12)} v={Y(p.limit!)} color={muted}/>
    <Guide x={left} y={base} u={X(12)} v={base} color={faint} dash={false}/>
    <Guide x={left} y={V(0)} u={X(12)} v={V(0)} color={muted}/>
    {!pairHeight&&<><Tag x={left-12} y={V(0)+5} color={muted} size={16}>0</Tag>
    <Tag x={left} y={base+39} strong anchor="start" color={teal}>{zh?'此刻年增长量':'Growth per year'}</Tag></>}
    <polyline points={poly(120,f=>[X(12*f),Y(growth(p,12*f).total)])} stroke={blue} fill="none" strokeWidth={3}/>
    <polyline points={poly(120,f=>[X(12*f),V(growth(p,12*f).change)])} stroke={teal} fill="none" strokeWidth={3}/>
    <Guide x={X(t)} y={Y(v.total)} u={X(t)} v={base+15} color={ink}/>
    <Guide x={X(t)} y={base+(pairHeight?21:48)} u={X(t)} v={V(v.change)} color={ink}/>
    {!pairHeight&&focus!=='total'&&Math.abs(v.total-p.limit!)>.001&&<g>
      <Guide x={left} y={Y(v.total)} u={X(t)} v={Y(v.total)} color={blue}/>
      <Tag x={left-9} y={Y(v.total)+5} anchor="end" size={15} color={blue}>{digits(v.total,6)}</Tag>
    </g>}
    <Pin id="size" word={(zh?'种群数量 ':'Population ')+fmt(v.total)} x={X(t)} y={Y(v.total)} r={7}/>
    <rect x={X(t)-6} y={V(v.change)-6} width={12} height={12} fill={teal} stroke={paper} {...spot('rate',(zh?'年增长量 ':'Growth per year ')+fmt(v.change))}/>
    {[0,6,12].map(n=><Tag key={n} x={X(n)} y={h-17} size={16} color={muted}>{n}{zh?' 年':' yr'}</Tag>)}
    <Drag control="time" cx={X(t)} cy={Y(v.total)} value={x=>12*(x-left)/U}/>
  </g>
}
function Osmosis({p,t,zh,compact}:SceneProps){
  const a=water(p,t),mark=useMark(),wait=waitingForMark(mark)
  const w=compact?400:640,h=compact?400:320,L=38,U=w-2*L,Y=compact?108:87,B=h-86
  const X=(v:number)=>L+v*U/100,cut=X(wait?p.left!:a.now),mine=X(mark?.value??50)
  const dir=a.dir
  return <g>
    <Tag x={w/2} y={30} size={17} strong>{wait?(zh?'膜只让水通过':'Only water crosses'):dir===0?(zh?'双向一样多，净流量为 0':'Equal exchange · no net flow'):
      dir>0?(zh?'水净流向左边':'Net water flow to the left'):(zh?'水净流向右边':'Net water flow to the right')}</Tag>
    {[p.blue!,p.gold!].map((q,i)=>{
      const left=i?cut:L,right=i?w-L:cut,clr=i?warm:blue,cols=Math.max(1,Math.floor((right-left)/28)),rows=Math.ceil(Math.ceil(q)/cols)
      return <g key={i} {...spot('solute'+i,(i?zh?'右边溶质 ':'Right solute ':zh?'左边溶质 ':'Left solute ')+q+' mmol')}>
        <Tag x={w*(i?.72:.28)} y={Y-20} color={clr} size={17}>{zh?(i?'右边':'左边'):i?'Right':'Left'} {fmt(q)} mmol</Tag>
        <rect x={left} y={Y} width={right-left} height={B-Y} fill={clr} opacity={.09}/>
        {seq(Math.ceil(q)).map(j=>{
          const x=left+(right-left)*((j%cols)+.5)/Math.min(Math.ceil(q),cols)
          const y=Y+15+(B-Y-30)*(Math.floor(j/cols)+.5)/rows
          const r=Math.min(5.4,(right-left)/(2.3*cols),(B-Y-30)/(2.3*rows))*Math.sqrt(Math.min(1,q-j))
          return <g key={j} transform={`translate(${x} ${y})`}>{i?<rect x={-r} y={-r} width={2*r} height={2*r} fill={clr}/>:<circle r={r} fill={clr}/>}</g>
        })}
      </g>
    })}
    <rect x={L} y={Y} width={U} height={B-Y} fill="none" stroke={muted} strokeWidth={2}/>
    <path d={`M${cut} ${Y}V${B}`} stroke={ink} strokeWidth={4} strokeDasharray="6 3" {...spot('membrane',zh?'可动半透膜':'Movable membrane','line')}/>
    {!wait&&<g>
      {[-1,1].map(j=>{
        const y=(Y+B+j*26)/2,dx=(29+j*dir*10)*Math.max(0,Math.min(1,(cut-L-2)/39,(w-L-cut-2)/39))
        return <g key={j} {...spot('water'+j,j===1?zh?'向左过膜的水':'Water moving left':zh?'向右过膜的水':'Water moving right','line')}>
          <Arrow x1={cut+j*dx} y1={y} x2={cut-j*dx} y2={y} color={ink} width={2.6}/>
        </g>
      })}
    </g>}
    <Pin x={cut} y={B} id="partition" word={(zh?'左侧体积 ':'Left ')+fmt(wait?p.left!:a.now)+' mL'} outline r={7}/>
    {mark?.phase==='done'&&<circle data-answer="" cx={cut} cy={B} r={4} fill={blue}/>}
    {mark&&(mark.set||mark.value!==undefined)&&<g data-mark="">
      <Guide x={mine} y={Y-3} u={mine} v={B+13} width={3} color={warm}/>
      <Pin x={mine} y={B} id="mark" word={mark.describe(mark.value??50)} outline r={7} color={warm}/>
    </g>}
    {[0,50,100].map(n=><Tag key={n} x={X(n)} y={B+30} size={16} color={muted}>{n} mL</Tag>)}
    <Tag x={w/2} y={h-19} size={16} color={muted}>{zh?'左侧体积 · 每个完整符号代表 1 mmol':'Left volume · each full symbol is 1 mmol'}</Tag>
    <PlaceOnAxis x={L-12} y={Y-6} width={U+24} height={B-Y+23} zero={L} unit={U/100}/>
    <Drag control="left" cx={cut} cy={B} value={x=>100*(x-L)/U} at="release"/>
  </g>
}
function Selection({p,t,zh,compact}:SceneProps){
  const a=stock(p,t),w=compact?400:640,h=compact?400:320,L=compact?55:74,U=w-L-38
  const X=(v:number)=>L+U*v/100,Y=(g:number)=>72+(h-145)*g/6
  return <g>
    <Tag x={w*.29} y={31} strong color={blue}>{zh?'● 甲':'● A'} × {fmt(p.factor!)}</Tag>
    <Tag x={w*.71} y={31} strong color={teal}>{zh?'■ 乙':'■ B'} × 1</Tag>
    {seq(7).map(i=>i<=a.generation?null:<g key={i} opacity={.55}>
      <Tag x={L-18} y={Y(i)+6} size={16} color={muted}>{i}</Tag>
      <Guide x={L} y={Y(i)} u={L+U} v={Y(i)} color={faint}/>
    </g>)}
    <Guide x={X(50)} y={Y(0)-15} u={X(50)} v={Y(6)+10} color={faint}/>
    {a.shares.map((s,i)=>{
      const y=Y(i),x=X(s),label=(zh?`第 ${i} 代，甲 ${fmt(s)}%`:`Gen ${i}, A ${fmt(s)}%`)
      return <g key={i} {...spot('generation'+i,label)}>
        <Tag x={L-18} y={y+6} size={16} color={muted}>{i}</Tag>
        <rect x={L} y={y-9} width={Math.max(0,x-L)} height={18} fill={blue} opacity={i===a.generation?.92:.55}/>
        <rect x={x} y={y-9} width={Math.max(0,L+U-x)} height={18} fill={teal} opacity={i===a.generation?.85:.54}/>
        {x>L+18&&<circle cx={L+10} cy={y} r={4} fill={paper}/>}
        {x<L+U-18&&<rect x={L+U-14} y={y-4} width={8} height={8} fill={paper}/>}
        {i>0&&<Guide x={X(a.shares[i-1]!)} y={Y(i-1)} u={x} v={y} color={ink}/>}
        <circle cx={x} cy={y} r={i===0?7:4} stroke={ink} strokeWidth={2} fill={paper}/>
      </g>
    })}
    {[0,50,100].map(v=><Tag key={v} x={X(v)} y={h-38} size={16} color={muted}>{v}%</Tag>)}
    <Tag x={w/2} y={h-11} size={16}>{zh?'行号是代数，左边是甲':'Rows are generations · A on the left'}</Tag>
    <Drag cx={X(p.share!)} cy={Y(0)} control="share" value={x=>100*(x-L)/U}/>
  </g>
}
function Division({p,t,zh,compact}:SceneProps){
  const w=compact?400:640,h=compact?400:320,a=split(p,t,true),cx=66+(w-132)*a.phase/3
  const stage=zh?['复制前','复制后','第一次分裂后','减数第二次分裂后']:['Before copying','After copying','After division I','After meiosis II']
  return <g>
    <Tag x={w/2} y={26} strong>{stage[a.phase]}</Tag>
    <Guide x={66} y={50} u={w-66} v={50} dash={false} width={3} color={faint}/>
    {seq(4).map(i=><circle key={i} cx={66+(w-132)*i/3} cy={50} r={4} fill={muted}/>)}
    <Pin x={cx} y={50} id="stage" word={stage[a.phase]!} outline r={7}/>
    {[false,true].map((mode,i)=>{
      const v=split(p,t,mode),top=84+i*(compact?153:117),y=top+(compact?64:53)
      const title=mode?(zh?'减数分裂':'Meiosis'):(zh?'有丝分裂':'Mitosis')
      return <g key={i}>
        <Tag x={w/2} y={top} strong size={17}>{title}{!mode&&v.phase===3?(zh?' · 已结束':' · complete'):''}</Tag>
        {seq(v.cells).map(j=>{
          const mid=w/2+(j-(v.cells-1)/2)*Math.min(w/v.cells,compact?155:180)
          const dx=v.count>=4?18:23,word=zh?`${title}，染色体 ${v.count} 条，DNA ${v.dna} 个`:`${title}: ${v.count} chromosomes, ${v.dna} DNA molecules`
          return <g key={j} {...spot('cell'+i+j,word)}>
            <ellipse cx={mid} cy={y} rx={v.count>=4?53:v.count===2?40:31} ry={compact?42:34} fill={faint} fillOpacity={.44} stroke={muted}/>
            {seq(v.count).map(k=>{
              const half=mode&&v.phase>=2,capped=half?j<v.cells/2:k%2===0,clr=capped?blue:teal
              const x=mid+dx*(k-(v.count-1)/2),r=(half?k:Math.floor(k/2))===0?21:14
              return <g key={k}>
                {(v.doubled?[-5,5]:[0]).map(s=><path key={s} d={`M${x+s} ${y-r}L${x-s} ${y+r}`} strokeLinecap="round" stroke={clr} strokeWidth={4}/>)}
                {capped&&<path d={`M${x-(v.doubled?7:3)} ${y-r}h${v.doubled?14:6}`} stroke={ink} strokeWidth={2} strokeDasharray={v.doubled?'5 4':undefined}/>}
                <circle cx={x} cy={y} r={3.4} fill={paper} stroke={ink} strokeWidth={1.6}/>
              </g>
            })}
          </g>
        })}
      </g>
    })}
    <Tag x={w/2} y={h-12} color={muted} size={16}>{zh?'数每个细胞里的空心圆':'Count the rings inside each cell'}</Tag>
    <Drag control="time" cx={cx} cy={50} value={x=>Math.round(3*(x-66)/(w-132))}/>
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={mendel:Peas,population:Population,osmosis:Osmosis,selection:Selection,division:Division}
