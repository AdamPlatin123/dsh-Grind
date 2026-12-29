import {doped} from '../../../model/lecture/labs/silicon-doping.js'
import {density} from '../../../model/lecture/labs/silicon-material.js'
import {clamp,fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Drag,Guide,Pin,Tag,blue,faint,muted,paper,seq,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {axes,layout,navy,Prediction,Wire} from './devices-paper.js'
import {DotCharge,Grain,Wafer} from './silicon-paper.js'

type Sample=ReturnType<typeof doped>
function Crystal({a,uid,w,zh,hide,trying}:{a:Sample;uid:string;w:number;zh:boolean;hide:boolean;trying:boolean}){
  const l=17,right=w-22,dx=(right-l)/10,xi=(i:number)=>l+(i+.5)*dx
  const match=zh?'点按等量':'Match doses'
  return <g>
    <Wafer x={8} y={32} w={w-21} h={94} uid={uid} depth={6}>
      {seq(10).map(j=><g key={j}>
        <path d={`M${xi(j)} 35V123M${xi(j)} 56l${dx/2} 23 ${-dx/2} 23l${-dx/2} -23Z`} fill="none" stroke={navy} strokeOpacity={.23} strokeWidth={1.3}/>
        <circle cx={xi(j)} cy={79} r={2.3} fill={navy} opacity={.6}/>
        <circle cx={xi(j)-dx/2} cy={79} r={2.2} fill={navy} opacity={.4}/>
      </g>)}
      {[true,false].map(d=>{
        const tone=d?blue:warm,y=d?56:102,q=d?a.donor:a.acceptor,name=d?'donor':'acceptor',x=l+dx*q
        const label=(d?(zh?'施主 ND':'Donors ND'):(zh?'受主 NA':w>300?'Acceptors NA':fmt(q,5).length>5?'NA':'Acceptors'))+' '+fmt(q,5)
        return <g key={name}>
          <Label x={w*(d?.238:.728)} y={19} size={17} strong width={w*.466} text={label} id={name} tone={tone}/>
          <Guide x={l} y={y} u={right} v={y} color={faint} dash={false} width={2}/>
          {seq(10).map(j=><g key={j}>
            <circle cx={xi(j)} cy={y} r={8.5} fill={paper} stroke={muted} strokeOpacity={.55} strokeWidth={1.15}/>
            {q>j&&<g opacity={clamp(q-j)}><DotCharge x={xi(j)} y={y} r={8.2} tone={tone} positive={d}/></g>}
          </g>)}
          <Wire d={`M${l} ${y+15}H${x}m0 -3.5v7`} tone={tone} width={2.1}/>
          {trying&&<>
            <circle cx={x} cy={y+15} r={6.3} stroke={paper} strokeWidth={2} fill={tone}/>
            <Drag cx={x} cy={y+12} r={20} control={name} fixed at="end" value={px=>(px-l)/dx}/>
          </>}
        </g>
      })}
    </Wafer>
    <Label x={w*(trying?.265:.5)} y={157} width={w*(trying?.509:.98)} size={16} tone={muted} text={trying&&w<300?'×10¹³ cm⁻³':'ND, NA  ×10¹³ cm⁻³'}/>
    {trying&&<>
      <Label x={w*.773} y={157} text="ND = NA" size={17} width={w*.39} tone={blue}/>
      <Wire d={`M${w*.7} 162h${w*.146}`} width={1.8} tone={blue}/>
      <Tap x={w*.773} y={152} w={w*.365} h={31} label={match} control="acceptor" value={a.donor}/>
    </>}
    {!hide&&<Label x={w/2} y={185} width={w-8} size={17} text={'ND − NA = '+density(a.delta)+' cm⁻³'} tone={navy} id="net"/>}
  </g>
}

function Energy({props,a,hide}:{props:SceneProps;a:Sample;hide:boolean}){
  const {compact,uid,zh}=props
  const l=compact?64:343,r=compact?185:438,u=compact?221:81,b=compact?339:241
  const axis=axes({...layout(props),left:l,right:r,top:u,bottom:b},0,1,-.56,.56)
  const mark=uid+'-band',y=axis.Y(a.ef),ef=(a.ef>0?'+':'')+fmt(a.ef,4).replace('-','−')+' eV'
  return <g>
    <Grain id={mark} pitch={5}/>
    {[true,false].map(high=>{
      const edge=high?u:b,top=high?u-20:b,tag=high?'Ec':'Ev'
      return <g key={tag} {...spot(tag,high?(zh?'导带底':'Conduction edge'):(zh?'价带顶':'Valence edge'))}>
        <rect x={l} y={top} width={r-l} height={20} fill={high?blue:warm} opacity={.18}/>
        <rect x={l} y={top} width={r-l} height={20} fill={`url(#${mark})`}/>
        <Guide x={l} y={edge} u={r} v={edge} width={2} color={navy} dash={false}/>
        <Tag x={l-8} y={edge+5} anchor="end" size={16} color={navy}>{high?'+0.56':'−0.56'}</Tag>
        <Tag x={l+7} y={top+15.5} anchor="start" size={16} color={navy} strong>{tag}</Tag>
      </g>
    })}
    <Guide x={l} y={u} u={l} v={b} width={1.6} color={muted} dash={false}/>
    <Guide x={l} y={axis.Y(0)} u={r} v={axis.Y(0)} width={1.7} color={muted}/>
    <Tag x={l-8} y={axis.Y(0)+5} anchor="end" color={muted} size={16}>Ei = 0</Tag>
    {!hide&&<>
      <Wire d={`M${l} ${y}H${r}`} tone={teal} width={3.4}/>
      <Pin id="operating" x={r-13} y={y} color={teal} word={'EF − Ei = '+ef} r={6.3}/>
    </>}
    <Prediction axis={axis} x={r-13} value={a.ef}/>
    <Label x={compact?97:359} y={compact?389:295} text={hide?'EF − Ei = ? eV':'EF − Ei = '+ef} width={compact?189:185}
      tone={hide?blue:teal} strong size={17} id="output"/>
  </g>
}

function Population({a,compact,zh,hide}:{a:Sample;compact:boolean;zh:boolean;hide:boolean}){
  const l=compact?242:488,r=compact?390:634,u=compact?224:87,b=compact?331:235
  const Y=(v:number)=>b-(Math.log10(v)-6)*(b-u)/8
  const type=!a.delta?(!a.donor?(zh?'本征硅':'Intrinsic Si'):(zh?'等量补偿':'Balanced')):a.delta>0?(zh?'n 型硅':'n-type Si'):(zh?'p 型硅':'p-type Si')
  return <g>
    <Tag x={l-6} y={u-17} size={16} anchor="end" color={muted}>cm⁻³</Tag>
    {[1e6,1e10,1e14].map(v=><g key={v}>
      <Guide x={l} u={r} y={Y(v)} v={Y(v)} color={v===1e10?muted:faint}/>
      <Tag x={l-6} y={Y(v)+5} size={16} anchor="end" color={muted}>{density(v)}</Tag>
    </g>)}
    {[true,false].map(n=>{
      const key=n?'n':'p',x=n?l+22:r-38,tone=n?blue:warm,q=n?a.n:a.h
      return <g key={key}>
        <Label x={x} y={u-17} text={n?(zh?'电子 n':'e⁻ · n'):(zh?'空穴 p':'h⁺ · p')} width={79} size={17} strong tone={tone}/>
        <Guide x={x} u={x} y={u} v={b} color={faint} dash={false} width={3}/>
        {!hide&&<g {...spot(key+'Level',key+' = '+density(q)+' cm⁻³')}>
          <Guide x={x} u={x} y={Y(1e10)} v={Y(q)} color={tone} width={3.5} dash={false}/>
          <DotCharge x={x} y={Y(q)} r={8.5} tone={tone} positive={!n} open={!n}/>
        </g>}
        <Label x={x} y={b+28} text={hide?'?':density(q)} width={83} size={16} id={key} tone={tone} strong/>
      </g>
    })}
    <Label x={(l+r)/2-12} y={compact?389:295} width={174} size={17} strong tone={navy} id="type"
      text={hide?(zh?'导电类型 ?':'Type ?'):type}/>
  </g>
}

export function Doping(props:SceneProps){
  const {p,t,compact,zh,uid}=props,hide=waitingForMark(useMark()),a=doped(p,hide?6:t)
  return <g>
    <g transform={`translate(0 ${compact?0:66})`}><Crystal a={a} w={compact?400:274} uid={uid} hide={hide} zh={zh} trying={!!props.trying}/></g>
    <Energy props={props} a={a} hide={hide}/>
    <Population a={a} compact={!!compact} zh={zh} hide={hide}/>
  </g>
}
