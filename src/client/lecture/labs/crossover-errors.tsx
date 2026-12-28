import {useMemo} from 'react'
import {measuring,lengthFloor,linearRange} from '../../../model/lecture/labs/crossover-errors.js'
import {niceTop} from '../../../model/lecture/physics/controls.js'
import {seq,spot,Guide,Drag,blue,teal,warm,faint,muted,ink,type SceneProps} from './paper.js'
import {plane,space,clean} from './plot-paper.js'
import {Options,Threshold} from './step-paper.js'
import {Txt,Trace,Dot,ochre} from './p18-ink.js'
import {Counter} from './p18-longrun.js'
export {Runs} from './p18-longrun.js'

type Reading=ReturnType<typeof measuring>
const samples=(n:number)=>n<=325?seq(n).map(i=>i+1):
  seq(25).map(i=>i+1).concat(seq(300).map(i=>25+Math.round((n-25)*(i+1)/300)))
const value=(v?:number)=>v===undefined?'—':clean(v,6)
const plotRange=(a:Reading)=>{
  let error=Math.max(Math.abs(a.limit),Math.abs(a.now?.error??0)),u=0,sum=0,short=0
  for(const i of samples(a.total).concat(a.k?[a.k]:[])){
    const r=a.at(i)!
    error=Math.max(error,Math.abs(r.error))
    sum=Math.max(sum,(r.A+r.B)*a.cal)
    short=Math.max(short,r.B*a.cal)
    u=Math.max(u,Math.hypot(r.random,(r.A+r.B)*a.cal))
  }
  return {error,u,sum,short}
}

function Uncertainty({a,zh,compact,independent,bounds}:{
  a:Reading;zh:boolean;compact:boolean;independent:boolean;bounds:ReturnType<typeof plotRange>[]
}){
  const n=a.now,c=compact?79:425,y=compact?265:147
  const x0=compact?168:510,x1=compact?389:629
  const dx=compact?130:124,dy=compact?56:68
  // 两段分别是两条边带来的面积标准不确定度。同一把尺时叠到同一直线上。
  // 左侧的合成线段与右侧三行读数共用同一长度单位，校准方式切换时也不换尺。
  const unit=1/(Math.max(...bounds.map(r=>Math.max(r.sum/dx,r.short/dy,r.u/(x1-x0))))||1)
  const ab=(n?.A??0)*a.cal,ba=(n?.B??0)*a.cal
  const u=c-(ab+(independent?0:ba))*unit/2,v=y+(independent?ba*unit*.5:0)
  const end=u+(ab+(independent?0:ba))*unit,ey=v-(independent?ba*unit:0)
  const name=independent?zh?'平方和开方':'Root sum square':zh?'同向相加':'Add in line'
  const quantity=[n?.random,n?.shared,n?.u]
  return <g>
    {[zh?'长':'A',zh?'宽':'B'].map((s,i)=><Txt key={s} x={c+(i-.5)*(dx*.54)} y={compact?224:89}
      w={dx*.52} c={i?ochre:blue} size={15} text={s+'×'+clean(a.cal,3)}
      id={'scale'+i} word={s+' × '+clean(a.cal,7)+' mm = '+value(n?i?ba:ab:undefined)+' mm²'}/>)}
    {n&&n.shared>0?<g {...spot('geometry',name+' · '+value(ab)+' / '+value(ba)+' mm²')}>
      <Guide x={u} y={v} u={u+ab*unit} v={v} color={blue} dash={false} width={5}/>
      <Guide x={u+ab*unit} y={v} u={end} v={ey} color={ochre} dash={false} width={5}/>
      <Dot x={u+ab*unit} y={v} c={ink} r={3.4}/>
      {independent?<Guide x={u} y={v} u={end} v={ey} color={teal} dash={false} width={2.7}/>:
        <path d={`M${u} ${v+8}v6H${end}v-6`} stroke={teal} strokeWidth={2.3} fill="none"/>}
      <Dot x={u} y={v} c={blue} r={4}/>
      <Dot x={end} y={ey} c={ochre} r={4}/>
    </g>:<Txt x={c} y={y+6} w={dx} text={n?'0':'—'} c={muted}/>}
    <Txt x={c} y={compact?312:217} w={dx+8} size={15} c={teal} text={name}/>
    {quantity.map((amount,j)=>{
      const h=compact?230+j*35:99+j*51
      const label=(zh?['随机','校准','合成']:['Random','Cal.','Total'])[j]!
      const c=j===0?blue:j===1?teal:ink
      return <g key={j} {...spot('u'+j,label+' '+value(amount)+' mm²')}>
        <Txt x={x0} y={h} w={(x1-x0)*.41} align="start" size={16} text={label} c={c}/>
        <Txt x={x1} y={h} w={(x1-x0)*.6} align="end" size={16} text={value(amount)} c={c} bold={j===2}/>
        <Guide x={x0} u={x1} y={h+8} v={h+8} color={faint} width={3} dash={false}/>
        {!!amount&&<Guide x={x0} u={x0+amount*unit} y={h+8} v={h+8} color={c} width={4} dash={false}/>}
      </g>
    })}
  </g>
}

function Series({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=measuring(p,t),n=a.now
  // 保持另一组条件的身份，重用模型中完全相同的种子与样本前缀。
  const other=useMemo(()=>({...p,correct:1-p.correct!}),[p])
  const show=linearRange(other)&&!!p.bias
  const alt=show?measuring(other,t):a
  const b=counterpart&&linearRange(counterpart)?measuring(counterpart,t):a
  const otherB=useMemo(()=>counterpart?{...counterpart,correct:1-counterpart.correct!}:null,[counterpart])
  const side=otherB&&linearRange(otherB)&&counterpart?.bias?measuring(otherB,t):b
  const ranges=[...new Set([a,alt,b,side])].map(plotRange),extent=Math.max(a.total,b.total)
  const mx=niceTop(Math.max(...ranges.map(x=>x.error))||1)
  const g=plane(w,h,0,extent,-mx,mx,{left:compact?48:57,right:compact?38:327,
    top:compact?72:83,bottom:compact?248:117})
  const {X,Y}=g,err=(zh?'面积偏差 ':'Area error ')+value(n?.error)+' mm²'
  const held=zh?'保留偏差':'With bias',fixed=zh?'扣除偏差':'Corrected'
  const title=(zh?'无噪声 ':'No noise ')+value(a.limit)+' mm²'
  const ghost=(zh?'灰线 · ':'Grey · ')+(p.correct?held:fixed)
  const marks=samples(a.total).filter(i=>i<a.k).concat(a.k?[a.k]:[])
  const curve=(z:Reading)=>marks.map(i=>X(i)+','+Y(z.at(i)!.error)).join(' ')
  const noise=(zh?'均值随机标准差 ':'SD of mean ')+value(n?.noise)+' mm'
  return <g>
    <Txt x={9} y={24} align="start" w={compact?203:285} text={err} bold size={18} c={blue} id="error"/>
    <Counter x={compact?305:473} y={24} width={compact?182:235} k={a.k} n={a.total} zh={zh}/>
    <Txt x={compact?100:92} y={compact?52:57} w={compact?186:171} text={title} size={15} c={warm} id="limit"/>
    {show&&<Txt x={compact?301:261} y={compact?52:57} w={compact?189:158} text={ghost} size={15} c={muted}/>}
    {[-mx,0,mx].map(v=><g key={v}>
      <Guide x={g.l} u={g.r} y={Y(v)} v={Y(v)} color={v?faint:muted} dash={!!v}/>
      <Txt x={g.l-7} y={Y(v)+5} w={g.l-11} c={muted} size={15} align="end" text={clean(v,3)}/>
    </g>)}
    <Guide x={g.l} y={Y(a.limit)} u={g.r} v={Y(a.limit)} color={warm} width={3.8}/>
    {alt.now&&show&&<g>
      <Trace points={curve(alt)} c={muted} width={1.8} id="alternate" name={ghost+' '+value(alt.now.error)+' mm²'}/>
      <Guide x={X(a.k)} u={X(a.k)} y={Y(alt.now.error)} v={Y(n!.error)} color={muted}/>
      <Dot x={X(a.k)} y={Y(alt.now.error)} c={muted} open r={6}/>
    </g>}
    {n&&<g>
      <Trace points={curve(a)} id="observed" name={err}/>
      <Dot x={X(a.k)} y={Y(n.error)} id="now" name={err} r={5.7}/>
    </g>}
    <Drag cx={X(a.k)} cy={Y(n?.error??0)} control="time" value={x=>6*Math.round(g.u(x))/a.total}
      label={zh?'测量次数':'Repeats'}/>
    <Txt x={g.l} y={g.b+22} w={38} text="0" size={15} c={muted}/>
    <Txt x={(g.l+g.r)/2} y={g.b+22} w={168} text={zh?'重复次数 n':'Repeats n'} c={muted} size={15}/>
    <Txt x={g.r} y={g.b+22} w={68} text={String(extent)} size={15} c={muted}/>
    <Txt x={compact?105:167} y={compact?200:258} w={compact?199:301} text={noise} size={16} c={blue} id="noise"/>
    <Txt x={compact?304:494} y={compact?200:57} w={compact?184:280}
      text={zh?'标准不确定度 / mm²':'Uncertainty / mm²'} size={16}/>
    <Uncertainty a={a} zh={zh} compact={!!compact} independent={!!p.independent} bounds={ranges}/>
    <Options x={compact?6:351} y={compact?343:264} w={compact?w-12:283} at="keep" control="independent"
      selected={p.independent!} items={zh?['同一把尺','独立校准']:['Shared','Independent']}/>
  </g>
}

export function ErrorBars(props:SceneProps){
  const {p,zh,compact}=props,{w,h}=space(compact)
  const short=Math.min(p.length!,p.width!),bound=lengthFloor(p)
  return <g>
    {linearRange(p)?<Series {...props}/>:<Threshold w={w} h={h} value={short} bound={bound} goal="above"
      label={zh?'一阶误差近似超出范围':'Linear approximation out of range'}
      now={(zh?'短边 ':'Shorter side ')+clean(short,6)+' mm'}
      rule={(zh?'短边需要大于 ':'Must be greater than ')+clean(bound,7)+' mm'}
      adjust={zh?'改变尺寸或减小测量误差':'Adjust the size or reduce measurement error'}/>}
    <Options x={6} w={w-12} y={h-16} selected={p.correct!} control="correct"
      items={(zh?['保留偏差','扣除偏差']:['Keep bias','Subtract bias']).map(s=>s+' '+clean(p.bias!,4)+' mm')}/>
  </g>
}
