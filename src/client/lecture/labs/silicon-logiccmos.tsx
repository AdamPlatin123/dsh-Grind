import {gateName,gateState,gray,logicAt,logicSweep} from '../../../model/lecture/labs/silicon-logiccmos.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {Guide,Pin,PlaceOnAxis,Tag,blue,faint,muted,paper,spot,teal,useMark,waitingForMark,warm,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {Ground,Junction,Wire,layout,navy} from './devices-paper.js'

type Row=ReturnType<typeof logicSweep>
type Network=Row['upper']
type Switch=Network['devices'][number]
type Drawing={a:Row;zh:boolean;hide:boolean;trying:boolean;tight:boolean}
const railColor=(up:boolean)=>up?teal:blue

function Fet({d,a,up,x,y,zh,hide,trying,tight}:{d:Switch;up:boolean;x:number;y:number}&Drawing){
  const s=d.key==='a'?-1:1,bit=d.input,hot=!hide&&d.through,on=!hide&&d.on
  const input=d.key.toUpperCase(),other=d.key==='a'?{key:'b',value:a.b}:{key:'a',value:a.a}
  const gate=x+s*11,circle=x+s*16.5,labelX=x+s*(tight?55:68)
  const color=hot?railColor(up):navy,name=d.id+(hide?'':' · '+gateState(d,zh))
  return <g {...spot(d.id,name)} data-on={hide?undefined:+on} data-path={hide?undefined:+hot}>
    <Wire d={`M${gate} ${y-12}v24M${x+s*(up?21:11)} ${y}H${labelX-s*21}`} width={2.25}/>
    {up&&<circle cx={circle} cy={y} r={4.4} fill={paper} stroke={navy} strokeWidth={2}/>}
    {hide?<Guide x={x} y={y-16} u={x} v={y+16} color={muted} width={2.3}/>:
      on?<Wire d={`M${x} ${y-16}v32`} width={hot?5.2:2.7} tone={color}/>:<>
        <Wire d={`M${x} ${y-16}v8m0 16v8`} width={2.1}/>
        {[-8,8].map(offset=><circle key={offset} cx={x} cy={y+offset} r={3.2} fill={paper} stroke={muted} strokeWidth={1.8}/>)}
      </>}
    <Tag x={x-s*(tight?19:24)} y={y+5} color={color} strong={hot} size={16}>{d.id}</Tag>
    <Label x={labelX} y={y+6} width={43} size={18} strong text={input+'='+bit} tone={bit?blue:navy} id={d.id+'Input'}/>
    {trying&&<>
      <Guide x={labelX-15} y={y+12} u={labelX+15} v={y+12} dash={false} color={blue} width={1.7}/>
      <Tap x={labelX} y={y} h={42} w={46} label={`${d.id} · ${input} = ${1-bit}`} control={d.key}
        value={1-bit} at="end" second={other}/>
    </>}
  </g>
}

function Net({net,l,r,cx,...draw}:{net:Network;l:number;r:number;cx:number}&Drawing){
  const {tight,hide}=draw,{up,series,devices}=net
  const hue=railColor(up),gap=tight?37:55
  return <g>
    {devices.map((d,j)=>{
      const x=series?cx:cx+(j?gap:-gap)
      const y=l+(r-l)*(series?(j?.75:.25):.5)
      const from=series&&j?(l+r)/2:l,to=series&&!j?(l+r)/2:r,hot=!hide&&d.through
      return <g key={d.id}>
        <Wire d={`M${cx} ${from}H${x}V${y-16}M${x} ${y+16}V${to}H${cx}`}
          width={hot?4:2} tone={hot?hue:navy}/>
        <Fet d={d} x={x} y={y} up={up} {...draw}/>
      </g>
    })}
    {!series&&[l,r].map(y=><Junction key={y} x={cx} y={y} tone={!hide&&net.connected?hue:navy}/>)}
  </g>
}

function Schematic({w,...draw}:{w:number}&Drawing){
  const {tight,hide,a}=draw,cx=w/2,top=tight?43:35,mid=tight?180:141,end=2*mid-top
  const color=hide?navy:railColor(!!a.y)
  return <g>
    <Label x={cx} y={19} size={17} strong width={w-4} text={`VDD ${fmt(a.vdd)} V`} tone={navy} id="supply"/>
    <Wire d={`M${cx-18} 26h36M${cx} 26V${top}M${cx} ${mid-13}V${mid}`}
      tone={!hide&&a.y?teal:navy} width={!hide&&a.y?3.6:2.3}/>
    <Wire d={`M${cx} ${mid}v13M${cx} ${end}v4`}
      tone={!hide&&!a.y?blue:navy} width={!hide&&!a.y?3.6:2.3}/>
    <Net cx={cx} l={top} r={mid-13} net={a.upper} {...draw}/>
    <Net cx={cx} l={mid+13} r={end} net={a.lower} {...draw}/>
    <Ground x={cx} y={end+4}/>
    <Wire d={`M${cx} ${mid}H${w-42}`} tone={color} width={hide?2.4:4}/>
    <Junction x={cx} y={mid} tone={color}/>
    <circle cx={w-42} cy={mid} r={5.2} fill={paper} stroke={color} strokeWidth={2.5}/>
    <Tag x={w-20} y={mid+6} size={18} color={color} strong>Y</Tag>
  </g>
}

function Truth({x,w,...draw}:{x:number;w:number}&Drawing){
  const {a,hide,zh,trying,tight}=draw,h=tight?41:32,first=tight?91:76
  const next=gateName(1-a.gate,zh),cols=[x+w/6,x+w/2,x+w*5/6]
  return <g>
    <Label x={x+w/2} y={22} width={w} size={20} strong text={gateName(a.gate,zh)} tone={navy} id="gate"/>
    {trying&&<>
      <Guide x={x+w/2-31} y={28} u={x+w/2+31} v={28} dash={false} color={blue} width={2}/>
      <Tap x={x+w/2} y={18} w={w} h={36} label={next} control="gate" value={1-a.gate} at="keep"/>
    </>}
    {cols.map((left,i)=><Tag key={left} x={left} y={first-h+6} size={17} strong color={navy}>{'ABY'[i]}</Tag>)}
    <Guide x={x} u={x+w} y={first-h/2} v={first-h/2} color={muted} dash={false}/>
    {gray.map((code,i)=>{
      const row=logicAt(a.gate,code),y=first+i*h,live=code===a.code
      const label=`A ${row.a} · B ${row.b}`,tone=hide?navy:railColor(!!row.y)
      return <g key={code} {...spot('row'+code,label+(hide?'':` · Y ${row.y}`))} data-active={live?1:0}>
        {live&&<>
          <rect x={x} y={y-h/2} width={w} height={h} rx={2} fill={tone} opacity={.13}/>
          <rect x={x} y={y-h/2+2} width={4} height={h-4} rx={2} fill={tone}/>
        </>}
        {[row.a,row.b,hide?'?':row.y].map((n,k)=><Tag key={k} x={cols[k]!} y={y+6} size={18} strong={live}
          color={k===2?tone:navy}>{n}</Tag>)}
        <Guide x={x} y={y+h/2} u={x+w} v={y+h/2} color={faint} dash={false}/>
        {trying&&<Tap x={x+w/2} y={y} w={w} h={h} control="a" value={row.a} second={{key:'b',value:row.b}} label={label}/>}
      </g>
    })}
  </g>
}

function Levels({a,hide,tight,x}:{a:Row;hide:boolean;tight:boolean;x:number}){
  const m=useMark(),zero=tight?317:245,dy=tight?51:38,Y=(v:number)=>zero-dy*v
  return <g>
    <Guide x={x} u={x} y={Y(1)} v={zero} width={2.1} color={muted} dash={false}/>
    {[0,1].map(n=><g key={n}>
      <circle cx={x} cy={Y(n)} r={6.5} fill={paper} stroke={muted} strokeWidth={2}/>
      <Tag x={x+23} y={Y(n)+6} size={17} color={navy}>{n}</Tag>
    </g>)}
    <Tag x={x-27} y={Y(.5)+5} size={18} color={navy} strong>Y</Tag>
    {!hide&&<Pin x={x} y={Y(a.y)} r={8} color={railColor(!!a.y)} id="operating" word={`Y = ${a.y} · ${fmt(a.voltage)} V`}/>}
    {m?.value!==undefined&&<circle cx={x} cy={Y(m.value)} r={13} fill="none" stroke={warm} strokeDasharray="5 3"
      strokeWidth={2.8} data-mark="" {...spot('guess',m.describe(m.value))}/>}
    {m?.phase==='done'&&<circle cx={x} cy={Y(a.y)} r={7} fill={railColor(!!a.y)} data-answer=""/>}
    <PlaceOnAxis x={x-43} y={Y(1)-14} width={86} height={dy+28} zero={zero} unit={-dy} vertical/>
  </g>
}

function reason(a:Row,zh:boolean){
  const blocked=a.y?a.lower:a.upper,on=blocked.devices.find(d=>d.on)
  if(on){
    const off=blocked.devices.find(d=>!d.on)!
    return zh?`${on.id} 导通，${off.id} 关断，串联支路不通`:`${on.id} is on. ${off.id} breaks the series path.`
  }
  const [a0,b0]=blocked.devices
  return zh?`${a0!.id}、${b0!.id} 都关断，电源和地之间不通`:
    `${a0!.id} and ${b0!.id} are off. No path joins the rails.`
}
export function LogicCmos(props:SceneProps){
  const {w,h}=layout(props),{p,t,zh}=props,tight=w===400,sw=tight?232:341,x=sw+9,tw=w-x-12
  const hide=waitingForMark(useMark()),a=logicSweep(p,hide?6:t),draw={a,zh,hide,trying:!!props.trying,tight}
  const path=a.y?`VDD — ${a.path} — Y`:`Y — ${a.path} — GND`
  return <g>
    <Schematic {...draw} w={sw}/>
    <Truth x={x} w={tw} {...draw}/>
    <Levels x={x+tw/2} a={a} hide={hide} tight={tight}/>
    <Label x={sw/2} y={h-40} size={17} strong width={sw-4} tone={hide?navy:railColor(!!a.y)} id="path"
      text={hide?'0 = GND · 1 = VDD':path}/>
    <Label x={x+tw/2} y={h-40} size={18} strong width={tw+7} tone={navy} id="output"
      text={hide?'Y = ?':`Y = ${a.y} · ${fmt(a.voltage)} V`}/>
    <Label x={w/2} y={h-11} size={17} width={w-14} tone={navy} id="why"
      text={hide?(zh?'pMOS 在输入 0 时导通，nMOS 在输入 1 时导通':'A pMOS turns on at 0. An nMOS turns on at 1.'):reason(a,zh)}/>
  </g>
}
