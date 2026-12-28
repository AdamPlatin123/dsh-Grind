import {emPair} from '../../../model/lecture/labs/continuum-waves.js'
import {Drag,Guide,Arrow,spot,poly,blue,teal,ink,warm,muted,faint,paper,type SceneProps} from './paper.js'
import {space,clean} from './plot-paper.js'
import {Txt,Trace,Dot,ochre} from './p18-ink.js'

export function Radiation({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=emPair(p,t),q=p.ellipticity!,norm=Math.max(p.amplitude!,counterpart?.amplitude??0)||1
  const X=(x:number)=>25+(w*.56-36)*x/2,probe=X(p.probe!),cx=w*.786,cy=compact?122:108
  const A=compact?50:37,y=compact?101:85,R=compact?59:60
  const base=compact?241:198,amp=compact?60:47,ratio=p.amplitude!/norm
  const F=(x:number)=>base-amp*(emPair(p,t,x).E/norm)**2
  const u=a.ey/norm,v=a.ez/norm,field=y-A*u,mag=Math.hypot(u,v)
  const up=(j:number)=>w*(.5+.37*j)
  const e='|E| = '+clean(a.E,6)+' V/m',b='|B| = '+clean(a.B*1e9,6)+' nT'
  const energy='Sx = '+clean(a.flux,6)+' W/m²'
  const read=(x:number)=>(x-X(0))/(X(1)-X(0))
  const pair=compact?296:245,trail=Math.min(t,1)
  return <g>
    <Txt x={w*.112} y={24} w={w*.195} text="━ Ey" c={blue} bold/>
    <Txt x={w*.30} y={24} w={w*.18} text="┄ cBz" c={teal} bold/>
    <Txt x={w*.475} y={24} w={w*.15} text="+x →" c={muted}/>
    <Txt x={cx} y={24} w={w*.4} text={zh?'迎着波看':'Facing source'} bold/>
    <Guide x={probe} y={y-A-7} u={probe} v={base+5} color={ink}/>
    <Guide x={X(0)} y={y} u={X(2)} v={y} color={muted} dash={false} width={1.2}/>
    {[-1,1].map(i=><Guide key={i} x={X(0)} y={y+A*i} u={X(2)} v={y+A*i} color={faint}/>)}
    <Txt x={12} y={y-A+5} w={18} text="+" c={muted} size={15}/>
    <Txt x={12} y={y+A+5} w={18} text="−" c={muted} size={15}/>
    <Trace points={poly(180,f=>[X(2*f),y-A*emPair(p,t,2*f).ey/norm])} width={4}
      id="em0" name={'Ey = '+clean(a.ey,6)+' V/m'}/>
    <Trace points={poly(180,f=>[X(2*f),y-A*emPair(p,t,2*f).bz*299792458/norm])}
      c={teal} width={3.4} dash="6 6" id="em1" name={'Bz = '+clean(a.bz*1e9,6)+' nT'}/>
    <Dot x={probe} y={field} r={8} open id="component0" name={'Ey = '+clean(a.ey,6)+' V/m'}/>
    <Dot x={probe} y={field} r={5} c={teal} id="component1" name={'cBz = '+clean(a.ey,6)+' V/m'}/>
    <Drag cx={probe} cy={field} value={read} control="probe" at="keep"/>
    <Guide x={X(0)} y={base} u={X(2)} v={base} color={muted} dash={false}/>
    <Guide x={X(0)} y={base-amp} u={X(2)} v={base-amp} color={faint}/>
    <path d={'M'+X(0)+' '+base+'L'+poly(192,f=>[X(f*2),F(f*2)])+'L'+X(2)+' '+base+'Z'}
      fill={ochre} fillOpacity={.115}/>
    <Trace points={poly(192,f=>[X(f*2),F(f*2)])} width={2.4} c={ochre}
      name={zh?'各处的瞬时能流密度':'Instantaneous flux along x'} id="fluxTrace"/>
    <Dot x={probe} y={F(p.probe!)} c={ochre} r={6} id="flux" name={energy}/>
    <Drag cx={probe} cy={F(p.probe!)} value={read} control="probe" at="keep"
      label={zh?'在能流图上拖探针':'Drag probe on flux curve'}/>
    {[0,1,2].map(n=><g key={n}>
      <Guide x={X(n)} y={base} u={X(n)} v={base+5} dash={false}/>
      <Txt x={X(n)} y={base+22} w={40} text={n+'λ'} c={muted} size={15}/>
    </g>)}
    <Txt x={w*.287} y={pair} w={w*.53} text={energy} c={ochre} bold size={17}/>
    <Guide x={cx-R} y={cy} u={cx+R} v={cy} color={muted} dash={false} width={1.2}/>
    <Guide x={cx} y={cy-R} u={cx} v={cy+R} color={muted} dash={false} width={1.2}/>
    <Txt x={cx+R+12} y={cy+5} w={16} text="y" c={muted} size={16}/>
    <Txt x={cx} y={cy-R-8} w={18} text="z" c={muted} size={16}/>
    {!!q&&ratio>0&&[0,1].map(i=><g key={i}>
      <ellipse cx={cx} cy={cy} rx={R*ratio*(i?Math.abs(q):1)} ry={R*ratio*(i?1:Math.abs(q))}
        stroke={i?teal:blue} strokeWidth={1.5} strokeDasharray={i?'3 6':'7 3'} fill="none" opacity={.55}/>
      <Trace points={poly(40,f=>{
        const z=emPair(p,t-(1-f)*trail)
        return [cx+R*(i?-z.ez:z.ey)/norm,cy-R*(i?z.ey:z.ez)/norm]
      })} c={i?teal:blue} opacity={.4} width={3}/>
    </g>)}
    <g {...spot('fieldE',e)}>
      <Arrow x1={cx} y1={cy} x2={cx+R*u} y2={cy-R*v} color={blue} width={3.5}/>
    </g>
    <g {...spot('fieldB',b)}>
      <Arrow x1={cx} y1={cy} x2={cx-R*v} y2={cy-R*u} color={teal} width={3.5} dashed/>
    </g>
    {R*mag>25&&<path d="M10 0V-10H0" fill="none" stroke={muted} strokeWidth={1.7}
      transform={`translate(${cx} ${cy}) rotate(${-Math.atan2(v,u)*180/Math.PI})`}/>}
    <circle cx={cx} cy={cy} r={3.4} fill={ink} stroke={paper}/>
    <Txt x={cx} y={pair-27} w={w*.407} text={e} c={blue} id="e" bold size={16}/>
    <Txt x={cx} y={pair} w={w*.407} text={b} c={teal} id="b" bold size={16}/>
    <Txt x={w*.28} y={h-48} w={w*.51} text={(zh?'拖探针 ':'Probe ')+clean(p.probe!,5)+' λ'} size={16}/>
    <Txt x={w*.758} y={h-48} w={w*.46} text={(zh?'第二分量 ':'Second axis ')+'q = '+clean(q,4)} size={16}/>
    <Guide x={up(-1)} y={h-19} u={up(1)} v={h-19} width={3} color={faint} dash={false}/>
    {[-1,0,1].map(j=><Guide key={j} x={up(j)} y={h-26} u={up(j)} v={h-12} dash={false}/>)}
    {[-1,1].map(j=><Txt key={j} x={up(j)+j*22} y={h-13} w={31} text={j<0?'−1':'+1'} c={muted} size={16}/>)}
    <Dot x={up(q)} y={h-19} id="axis" name={'q = '+q} c={warm} r={8}/>
    <Drag cx={up(q)} cy={h-19} value={x=>(x-w*.5)/(w*.37)} control="ellipticity" at="keep"/>
  </g>
}
