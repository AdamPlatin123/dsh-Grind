import {armState} from '../../../model/lecture/labs/bridges-arm.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Guide,Tag,Pin,spot,poly,ink,muted,blue,teal,warm,paper,faint,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {FreePoint,plane,space} from './plot-paper.js'

type State=ReturnType<typeof armState>
const number=(x:number)=>digits(x,5)

// Split the chord at its intersections with the actual workspace boundaries.
// A constant-radius arc has no interior crossing, even at tangency.
function segments({g}:State){
  const cuts=[0,1],square=(g.r-g.min)*(g.r+g.min)
  for(const r of [g.inner,g.outer]){
    if(r<=g.min||r>=g.r||square<=0)continue
    const offset=.5*Math.sqrt((r-g.min)*(r+g.min)/square)
    cuts.push(.5-offset,.5+offset)
  }
  cuts.sort((a,b)=>a-b)
  return cuts.slice(1).map((end,i)=>{
    const start=cuts[i]!,mid=g.point((end+start)/2),d=Math.hypot(mid.x,mid.y)
    const safe=d>=g.inner-g.eps&&d<=g.outer+g.eps
    const line=(map:(x:number,y:number,f:number)=>[number,number])=>poly(64,u=>{
      const f=start+(end-start)*u,p=g.point(f)
      return map(p.x,p.y,f)
    })
    return {safe,line}
  })
}

function Distance({a,runs,span,zh,compact=false}:{
  a:State;runs:ReturnType<typeof segments>;span:number;zh:boolean;compact?:boolean
}){
  const {w}=space(compact),z=a.g,l=compact?36:w*.571,r=w-16,top=compact?285:166,bottom=compact?337:226
  const X=(f:number)=>l+(r-l)*f,Y=(d:number)=>bottom-(bottom-top)*d/span
  const word=(zh?'可达半径 ':'Reach ')+number(z.inner)+'–'+number(z.outer)+' m'
  return <g>
    <Label x={(l+r)/2} y={top-13} width={r-l+18} text={word} tone={teal} size={compact?17:16} id="range"/>
    <rect x={l} y={top} width={r-l} height={bottom-top} fill={warm} fillOpacity={.11}/>
    <rect x={l} y={Y(z.outer)} width={r-l} height={Y(z.inner)-Y(z.outer)} fill={paper}/>
    <rect x={l} y={Y(z.outer)} width={r-l} height={Y(z.inner)-Y(z.outer)} fill={teal} fillOpacity={.105}/>
    {[z.inner,z.outer].map((v,j)=><g key={j}>
      <Guide x={l} y={Y(v)} u={r} v={Y(v)} color={teal} width={1.3} dash={false}/>
      {Y(z.inner)-Y(z.outer)>19&&String(v).length<=4&&<Label x={l-17} y={Y(v)+5} width={31} tone={muted} text={number(v)} size={compact?17:15}/>}
    </g>)}
    {runs.map(({safe,line},i)=><polyline key={i} points={line((x,y,f)=>[X(f),Y(Math.hypot(x,y))])}
      stroke={safe?teal:warm} fill="none" strokeWidth={3}/>)}
    <Guide x={X(a.f)} y={top-5} u={X(a.f)} v={bottom+6} color={ink}/>
    <Pin x={X(a.f)} y={Y(a.d)} r={5} color={a.valid?blue:warm} id="radius" word={number(a.d)+' m'}/>
    {[zh?'起点':'Start',zh?'中点':'Middle',zh?'终点':'End'].map((label,i)=>{
      const cx=l+(i+.5)*(r-l)/3
      return <g key={i}>
        <Tag x={X(i/2)} y={bottom+23} color={muted} size={compact?17:16} anchor={i===0?'start':i===1?'middle':'end'}>{label}</Tag>
        <Tap x={cx} y={(bottom+top+22)/2} w={(r-l)/3} h={bottom-top+29} label={label} control="time" value={i*3}/>
      </g>
    })}
  </g>
}

export function Arm({p,t,zh,uid,compact=false,counterpart:q}:SceneProps){
  const {w,h}=space(compact),a=armState(p,t),z=a.g,runs=segments(a)
  const span=Math.max(z.outer,z.r,q?Math.max(q.upper!+q.lower!,Math.hypot(q.x!,q.y!)):0)
  const R=span*1.147
  const g=plane(w,h,-R,R,-R,R,{left:7,right:w*(compact?.362:.51),top:44,bottom:compact?143:43,equal:true})
  const {X,Y}=g,cx=X(0),cy=Y(0),side=w*(compact?.811:.744),hand=X(a.x),at=Y(a.y)
  const current=(zh?'手 ':'Hand ')+number(a.x)+', '+number(a.y)+' m'
  const target=(zh?'拖终点 ':'Drag to ')+number(p.x!)+', '+number(p.y!)+' m'
  const count=a.center?'∞':String(a.count)
  const closest=(zh?'最近 ':'Min ')+number(z.min)+' m'
  const route=z.clear?(zh?'全程可达':'In reach'):(zh?'路径有断点':'Path blocked')
  return <g>
    <Options x={4} y={23} w={w*.55} items={zh?['直线','圆弧']:['Straight','Arc']} control="arc" selected={p.arc!} at="keep"/>
    <Options x={w*.59} y={23} w={w*.4} items={zh?['姿势 1','姿势 2']:['Pose 1','Pose 2']} control="branch" selected={p.branch!} at="keep"/>
    <circle cx={cx} cy={cy} r={g.sx*z.outer} stroke={teal} strokeWidth={1.6} fill={teal} fillOpacity={.07}
      {...spot('outer',(zh?'最远 ':'Maximum ')+number(z.outer)+' m')}/>
    {z.inner>0&&<g {...spot('inner',(zh?'最小半径 ':'Inner radius ')+number(z.inner)+' m')}>
      <circle cx={cx} cy={cy} r={g.sx*z.inner} fill={paper}/>
      <circle cx={cx} cy={cy} r={g.sx*z.inner} fill={warm} fillOpacity={.16} stroke={warm} strokeWidth={1.5}/>
    </g>}
    <Guide x={g.l} y={cy} u={g.r} v={cy} color={faint} dash={false}/>
    <Guide x={cx} y={g.b} u={cx} v={g.t} color={faint} dash={false}/>
    <Tag x={g.r+5} y={cy-7} color={muted} size={compact?17:15}>x</Tag>
    <Tag x={cx-15} y={g.t+8} color={muted} size={compact?17:15}>y</Tag>
    {a.pose&&<g>
      {/* Stable across a trip through a point with no pose. Each comparison gets its own scene ID. */}
      <defs><clipPath id={uid+'-elbow'}>
        <rect x={g.l} y={g.t} width={g.r-g.l} height={g.b-g.t}/>
      </clipPath></defs>
      <g clipPath={'url(#'+uid+'-elbow)'} stroke={blue} strokeOpacity={.31} strokeWidth={1.4} fill="none">
        <circle cx={cx} cy={cy} r={z.a*g.sx}/>
        <circle cx={hand} cy={at} r={z.b*g.sx}/>
      </g>
    </g>}
    {runs.map(({safe,line},i)=><polyline key={i} points={line((x,y)=>[X(x),Y(y)])} fill="none"
      stroke={safe?teal:warm} strokeWidth={safe?2.6:3.3} strokeDasharray={safe?'3 4':'6 3'}/>)}
    <Pin x={X(z.point(0).x)} y={Y(z.point(0).y)} id="start" word={zh?'起点':'Start'} color={teal} r={4} outline/>
    {[a.other,a.pose].map((v,i)=>{
      if(!v)return null
      const ex=X(v.ex),ey=Y(v.ey),color=i?blue:muted
      const points=cx+','+cy+' '+ex+','+ey+' '+hand+','+at
      return <g key={i} {...spot('bend'+i,(zh?'肩角 ':'Shoulder ')+number(v.q1)+'°　'+(zh?'肘角 ':'elbow ')+number(v.q2)+'°')}>
        {i===1&&<polyline points={points} stroke={color} strokeWidth={11} strokeLinejoin="round" fill="none" opacity={.14}/>}
        <polyline points={points} stroke={color} strokeWidth={i?3.8:2.4} strokeDasharray={i?undefined:'6 5'} fill="none"/>
        <circle cx={ex} cy={ey} r={i?7:5.5} stroke={color} strokeWidth={2.4} fill={paper}/>
        <circle cx={ex} cy={ey} r={i?3:1.7} fill={color}/>
      </g>
    })}
    <Pin x={cx} y={cy} id="base" word={zh?'固定基座':'Pivot'} color={ink} r={5.8}/>
    <Pin x={hand} y={at} id="hand" word={current} color={a.valid?blue:warm} r={7}/>
    <FreePoint g={g} x={p.x!} y={p.y!} label={target} tone={z.target?teal:warm} r={10.5} at="end"/>
    <g pointerEvents="none">
      {!a.valid?<path d={'M'+(hand-8)+' '+(at-8)+'l16 16m-16 0l16 -16'} stroke={warm} strokeWidth={2.6} fill="none"/>:
        <circle cx={hand} cy={at} r={4.4} fill={blue}/>}
    </g>
    <Label x={side} y={compact?63:59} text={zh?count+' 种摆法':a.count===1?'1 pose':count+' poses'} id="count" size={18} width={w*.347} tone={a.valid?blue:warm} strong/>
    {[zh?'肩角':'Shoulder',zh?'肘角':'Elbow'].map((text,i)=>{
      const x=compact?side:side+(i?1:-1)*w*.119,y=compact?92+51*i:86,width=w*(compact?.345:.224)
      return <g key={i}>
        <Label x={x} y={y} text={text} tone={muted} size={compact?17:16} width={width}/>
        <Label x={x} y={y+22} text={a.pose?number(i?a.pose.q2:a.pose.q1)+'°':'—'} width={width} id={'angle'+i} size={17}/>
      </g>
    })}
    <Label x={side} y={compact?195:131} width={w*(compact?.345:.466)} size={17} tone={a.valid?blue:warm}
      text={'r = '+number(a.d)+' m'} id="distance"/>
    <Distance a={a} runs={runs} span={span} zh={zh} compact={compact}/>
    <Label x={side} y={compact?223:275} width={w*.354} text={route} tone={z.clear?teal:warm} size={17} id="route" strong/>
    <Label x={w*.255} y={h-12} text={target} tone={z.target?teal:warm} size={compact?17:16} width={w*.492}/>
    <Label x={w*.753} y={h-12} text={closest} id="closest" tone={z.clear?teal:warm} size={compact?17:16} width={w*.474}/>
  </g>
}
