import {countCloud,orbitalShape,samples} from '../../../model/lecture/labs/quantized.js'
import {digits,niceTop} from '../../../model/lecture/physics/controls.js'
import {Drag,Guide,Pin,Tag,amber,blue,faint,ink,muted,paper,seq,spot,teal,warm,type SceneProps} from './paper.js'
import {Label,Options,Tap,extent} from './step-paper.js'

const print='var(--lab-print)'
const pale='color-mix(in srgb, var(--lab-blue) 54%, var(--lab-paper))'

// A/B 的两幅投影和两张曲线各自共用刻度。换样本或回拨都不重新取景。
function scale({p,counterpart:b,compact}:SceneProps){
  const outer=Math.max(p.radius!,b?.radius??0)
  const broad=p.state||b?.state
  const limit=broad&&outer<=12?12:Math.max(5,niceTop(outer))
  const high=(!p.state||b?.state===0) ? .6 : .22
  const cx=compact?94:143,cy=compact?166:146,half=compact?87:105
  const unit=half/Math.max(broad?10:3.6,1.05*outer)
  const left=compact?223:323,right=compact?378:610,top=compact?113:73,base=compact?236:213
  const X=(d:number)=>left+(right-left)*d/limit
  const Y=(v:number)=>base-(base-top)*v/high
  return {limit,high,cx,cy,half,unit,left,right,top,base,X,Y}
}
type Scale=ReturnType<typeof scale>

function Cloud({scene,g}:{scene:SceneProps;g:Scale}){
  const {p,t,zh,compact}=scene,q=p.state!,r=p.radius!
  const {cx,cy,half,unit}=g,rim=r*unit
  const dots=samples(p).slice(0,countCloud(t))
  let inside=0,extra=0
  const near:string[]=[],far:string[]=[],projectedOnly:string[]=[]
  for(const d of dots){
    // d.r 是抽样的三维半径。xz 距离只用来找“看似在圈内”的球外点，裁切也在计数之后。
    const within=d.r<=r,overlap=!within&&Math.hypot(d.x,d.z)<=r
    if(within)inside++
    if(overlap)extra++
    const x=d.x*unit,z=d.z*unit
    if(Math.abs(x)>cx-6||Math.abs(z)>half)continue
    const layer=within?near:overlap?projectedOnly:far
    layer.push(`M${(cx+x).toFixed(2)} ${(cy-z).toFixed(2)}h.01`)
  }
  const hollow=projectedOnly.join(' ')
  const title=zh?'球内样本':'Samples inside'
  const count=dots.length?`${inside} / ${dots.length}`:(zh?'还没测':'No samples')
  const word=title+' '+count
  const note=!dots.length?(zh?'每个点代表一次独立测量。':'Each dot is one measurement.'):
    !r?(zh?'半径为 0，球缩成了一个点。':'At r = 0 the sphere is a point.'):
    !extra?(zh?'蓝点按到原子核的三维距离筛选。':'Blue dots use 3D distance.'):
    zh?`圈内 ${inside+extra} 点，${extra} 个空心点在球外。`:`${inside+extra} in circle, ${extra} outside sphere.`
  const plane=zh?'节面 z = 0':'Nodal plane at z = 0'
  const node=zh?'径向节点球面 r = 2 a₀':'Nodal sphere at r = 2 a₀'
  const span=compact?83:119
  const noteX=compact?200:cx,noteY=compact?354:305
  const size=Math.min(compact?18:16,(compact?365:256)/extent(note))
  const start=noteX+(extra?10:0)-extent(note)*size/2
  return <g role="group" aria-label={word+' · '+note}>
    {compact&&<Tag x={cx} y={62} size={17} strong color={print}>{zh?'位置投影 · xz':'xz projection'}</Tag>}
    <Guide x={cx} y={cy-half} u={cx} v={cy+half} color={faint}/>
    {q!==2&&<Guide x={cx-span} y={cy} u={cx+span} v={cy} color={faint}/>}
    <g {...spot('cloud',word)}>
      <path d={far.join(' ')} stroke={pale} strokeWidth={compact?2.9:3.35} strokeLinecap="round"/>
      {r>0&&<circle cx={cx} cy={cy} r={rim} fill={blue} fillOpacity=".095"/>}
      <path d={near.join(' ')} stroke={blue} strokeWidth={compact?3.6:4.2} strokeLinecap="round"/>
      {extra>0&&<g strokeLinecap="round">
        <path d={hollow} stroke={warm} strokeWidth={compact?3.1:3.7}/>
        <path d={hollow} stroke={paper} strokeWidth={compact?1.65:2}/>
      </g>}
      {r>0&&<circle cx={cx} cy={cy} r={rim} fill="none" stroke={blue} strokeWidth={2.1} strokeDasharray="6 3.5"/>}
    </g>
    <Tag x={cx-10} y={cy-half+10} color={muted} size={16}>z</Tag>
    <Tag x={cx+span-1} y={cy-8} color={muted} size={16}>x</Tag>
    {q===1&&<circle cx={cx} cy={cy} r={2*unit} stroke={teal} fill="none" strokeWidth={2.5}
      strokeDasharray="2 4" {...spot('node',node,'line')}/>}
    {q===2&&<path d={`M${cx-span} ${cy}h${2*span}`} stroke={teal} strokeWidth={2.2}
      strokeDasharray="8 4" {...spot('node',plane,'line')}/>}
    <circle cx={cx} cy={cy} r={3.8} fill={warm} stroke={paper} strokeWidth={1.3} {...spot('nucleus',zh?'原子核':'Nucleus')}/>
    {compact?<g>
      <Tag x={cx} y={289} size={17} strong>{title}</Tag>
      <Tag x={cx} y={318} size={23} color={blue} strong id="sample" word={word}>{count}</Tag>
    </g>:<Label x={cx} y={273} width={277} text={word} id="sample" tone={blue} size={21} strong/>}
    <g {...spot('projection',note)}>
      {extra>0&&<circle cx={start-13} cy={noteY-size*.36} r={4.8} fill={paper} stroke={warm} strokeWidth={2.8}/>}
      <Tag x={start} y={noteY} anchor="start" size={size}>{note}</Tag>
    </g>
  </g>
}

function Radial({scene,g}:{scene:SceneProps;g:Scale}){
  const {p,zh,compact,uid}=scene,q=p.state!,r=p.radius!,a=orbitalShape(q,r)
  const {X,Y,left,right,top,base,limit,high}=g
  const xr=X(r),yr=Y(a.radial),mid=(left+right)/2,level=high===.6 ? .5 : .2
  const feature=q===0?1:q===1?2:4,fx=X(feature),fy=Y(orbitalShape(q,feature).radial)
  const name=(q===1?(zh?'节点在 ':'Node at '):(zh?'峰值在 ':'Peak at '))+feature+' a₀'
  const density=zh?'径向概率密度':'Radial density'
  const radius='r = '+digits(r,5)+' a₀'
  const probability=a.inside>.9999?'>99.99%':digits(a.inside*100,4)+'%'
  const numberSize=Math.min(24,176/probability.length)
  const theory=zh?'理论概率 = 阴影面积':'Theoretical P = area'
  const area=zh?'阴影面积':'Shaded area'
  const word=(zh?'理论球内概率 ':'Theoretical probability inside ')+probability
  const reason=q===1?(zh?'离核 2 a₀ 的整个球面都是节点。':'The whole sphere at 2 a₀ is a node.'):
    q===2?(zh?'穿过核的 z = 0 平面是节面。':'The z = 0 plane is a node.'):
    (zh?'离核越远，等厚球壳的体积越大。':'Shells of equal thickness grow in volume.')
  // 高度与面积共用同一条折线；在选中半径、峰值或节点处精确取值。
  const end=Math.min(limit,64)
  const grid=seq(241).map(i=>i*end/240)
  const points=[...grid,feature,r,limit].sort((u,v)=>u-v)
  const curve=points.map(u=>X(u)+','+Y(orbitalShape(q,u).radial))
  const fill=curve.slice(0,points.lastIndexOf(r)+1).join(' ')+` ${xr},${base}`
  const n=limit>=100?2:limit%5===0?5:limit%6===0?6:limit%4===0?4:3
  const markX=Math.max(fx,left+45),markY=compact?90:52
  const ty=compact?318:273,tx=compact?297:545
  return <g role="group" aria-label={density+' · '+name+' · '+radius+' · '+word}>
    <Tag x={compact?mid:left-14} anchor={compact?'middle':'start'} y={compact?62:26} size={compact?16:18} strong color={print}>
      {density+' / a₀⁻¹'}
    </Tag>
    <Tag x={compact?389:626} anchor="end" y={26} size={19} strong color={blue} id="radius" word={radius}>{radius}</Tag>
    <Guide x={left} y={Y(level)} u={right} v={Y(level)} color={faint}/>
    <Tag x={left-7} y={Y(level)+5} size={15} color={muted} anchor="end">{level}</Tag>
    {r>0&&<g {...spot('area',area+' · '+word)}>
      <defs>
        <pattern id={uid+'-p48'} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
          <rect width="5" height="5" fill={blue} opacity=".18"/>
          <circle cx="2.5" cy="2.5" r=".95" fill={blue} opacity=".46"/>
        </pattern>
      </defs>
      <polygon points={fill} fill={`url(#${uid}-p48)`}/>
    </g>}
    <Guide x={left} y={top} u={left} v={base} dash={false}/>
    <Guide x={left} y={base} u={right} v={base} color={print} dash={false} width={1.8}/>
    {seq(n+1).map(i=>{
      const v=i*limit/n,x=X(v)
      return <g key={i}>
        <Guide x={x} y={base} u={x} v={base+4} color={print} dash={false}/>
        <Tag x={x} y={base+22} color={muted} size={16}
          anchor={i===n&&limit>=1000?'end':'middle'}>{digits(v,3)}</Tag>
      </g>
    })}
    <Tag x={right+14} y={base-25} anchor="end" color={muted} size={16}>r / a₀</Tag>
    <polyline points={curve.join(' ')} stroke={blue} fill="none" strokeWidth={3.1}
      {...spot('shell',density+' '+digits(a.radial,6)+' / a₀','line')}/>
    <g {...spot('feature',name)}>
      <Tag x={markX} y={markY} size={16} color={teal} strong>{name}</Tag>
      <Guide x={fx} y={markY+7} u={fx} v={fy-7} color={teal} dash={q===1} width={1.6}/>
      <circle cx={fx} cy={fy} r={5} fill={paper} stroke={teal} strokeWidth={2.4}/>
    </g>
    <Tap x={markX} y={markY-6} w={105} h={32} control="radius" value={feature} at="keep"
      label={(zh?'选择半径，':'Set radius, ')+name}/>
    <Guide x={xr} y={yr} u={xr} v={base} color={warm} width={2.2}/>
    <Pin x={xr} y={yr} id="r" word={radius} color={warm} r={7.4}/>
    <Drag cx={xr} cy={yr} r={24} control="radius" fixed at="keep" value={x=>(x-left)*limit/(right-left)}/>
    <g {...spot('theory',word)}>
      {compact?<Label x={tx} y={289} width={196} size={17} text={theory} strong/>:
        <Label x={390} y={ty} width={177} size={18} text={theory} strong/>}
      <path d={`M${tx-56} ${ty+3}l4-10 108-2-4 11z`} fill={amber}/>
      <text x={tx} y={ty} textAnchor="middle" fontSize={numberSize} fontWeight={680} className="dt2-lab-bare" fill="color-mix(in srgb, var(--lab-print) 55%, var(--lab-ink))">{probability}</text>
    </g>
    <Label x={compact?200:461} y={compact?385:305} width={compact?390:336} text={reason} size={compact?18:16} tone={ink} id="explain"/>
  </g>
}

export function Hydrogen(scene:SceneProps){
  const {compact,p}=scene,g=scale(scene)
  return <g>
    <Options x={8} y={26} w={compact?214:270} control="state" selected={p.state!} items={['1s','2s','2p z']}/>
    <Cloud scene={scene} g={g}/>
    <Radial scene={scene} g={g}/>
  </g>
}
