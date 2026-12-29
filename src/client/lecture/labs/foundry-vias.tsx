import { potential,routeAt } from '../../../model/lecture/labs/foundry-process.js'
import { clamp,fmt } from '../../../model/lecture/labs/lab-kit.js'
import { blue,Guide,muted,paper,spot,Tag,teal,ink,warm,Drag,type SceneProps } from './paper.js'
import { Label, Tap, ramp } from './step-paper.js'
import { aqua,cu,edge,Engrave,oxide,print,sheet } from './foundry-paper.js'

type XY=[number,number]
const path=(a:XY[])=>'M'+a.join('L')+'Z'
/** 正视时同一交点完全重合。拉开层间距离，孔两端沿相同的投影轴移动。 */
function Stack(v:SceneProps){
  const {t,p,zh,trying,compact}=v
  const {id,word}=sheet(v)
  const a=routeAt(p),open=ramp(clamp(t/1.7)),drop=compact?62:76
  const ox=192,oy=compact?108:142
  const pt=(x:number,y:number,k:number):XY=>[ox+x-.49*open*y,oy+x*.10*open+y*(.97-.57*open)+open*drop*(2-k)]
  const split=open>.42
  const depth=4.8*open
  const slab=(x:number,y:number,X:number,Y:number,k:number,tone:string,lit:boolean)=>{
    const left=pt(x,y,k),right=pt(X,y,k),base=pt(x,Y,k),far=pt(X,Y,k)
    const lower=([a,b]:XY):XY=>[a,b+depth]
    const top=path([left,right,far,base])
    return <g strokeLinejoin="round">
      {!!depth&&<path d={path([base,far,right,lower(right),lower(far),lower(base)])} fill={edge} stroke={edge} strokeWidth={1}/>}
      <path d={top} fill={tone} stroke={edge} strokeWidth={2}/>
      <path d={top} fill={id('grain')}/>
      <path d={path([pt(x,Y-6,k),pt(X,Y-6,k),far,base])} fill={id('dots')}/>
      <path d={`M${pt(x+3,y+3,k)}L${pt(X-3,y+3,k)}`} stroke="#fff" strokeWidth={1.8} opacity=".83"/>
      {lit&&<path d={`M${pt(x+3,(y+Y)/2,k)}L${pt(X-3,(y+Y)/2,k)}`} stroke={edge} strokeDasharray="3 6" opacity=".68" strokeWidth={2}/>}
    </g>
  }
  const layer=(k:number)=>{
    const box=path([pt(-130,-88,k),pt(130,-88,k),pt(130,88,k),pt(-130,88,k)])
    return <g opacity={k===1?1:open}>
      <path d={box} stroke={print} strokeDasharray={k===1?undefined:'4 5'} strokeWidth={1.3} fill={oxide} fillOpacity={k===1?.41:.105}/>
      {k===1&&<path d={box} fill={id('mask')} opacity=".15"/>}
      {split&&<Tag x={362} y={pt(125,70,k)[1]+7} color={print} strong size={16}>{'M'+k}</Tag>}
    </g>
  }
  const ports=[
    {name:'A',v:-57,k:1,on:a.a},{name:'B',v:57,k:1,on:a.b},{name:'Z',v:0,k:2,on:a.z},
  ]
  const via=(i:number)=>{
    const {v:y,k,on,name}=ports[i]!,[x,b]=pt(0,y,k),u=pt(0,y,k+1)[1],ry=8-open*4
    const title=word(`过孔 ${name}${on?' 已接上':' 未接'}`,`Via ${name} ${on?'in':'out'}`)
    return <g {...spot('via-'+name,title)}>
      <ellipse cx={x} cy={b} rx={10} ry={ry} stroke={edge} strokeWidth={1.5} fill={on?cu:paper}/>
      {on?<g>
        <path d={`M${x-9} ${u}V${b}q9 ${2*ry} 18 0V${u}Z`} fill="#f7b573" stroke={edge} strokeWidth={1.8}/>
        <path d={`M${x+2} ${u}V${b+1}h6V${u}Z`} fill={id('dots')}/>
        <path d={`M${x-5} ${u}V${b}`} stroke="white" opacity=".72" strokeWidth={2.4}/>
      </g>:<path d={`M${x} ${u}V${b}`} stroke={muted} strokeDasharray="3 6" strokeWidth={2}/>}
    </g>
  }
  const pins:[string,number,number,number,string][]=[
    ['A',-145,-57,1,fmt(p.vdd!)+' V'],['B',-145,57,1,'0 V'],['Z',146,0,3,potential(a.out,zh)],['Y',0,-105,2,potential(a.y,zh)]]
  const [dx,dy]=pt(102,0,3)
  return <g>
    {layer(1)}
    <g {...spot('metal1',word('M1 上分开的 A 和 B','A and B are separate on M1'))}>
      {slab(-128,-70,86,-44,1,cu,a.a)}
      {slab(-128,44,86,70,1,cu,a.b)}
    </g>
    {via(0)}{via(1)}
    {layer(2)}
    <g {...spot('metal2','M2 · Y '+potential(a.y,zh))}>
      {slab(-14,-88,14,81,2,aqua,false)}
    </g>
    {via(2)}
    {layer(3)}
    <g {...spot('metal3','M3 · Z '+potential(a.out,zh))}>
      {slab(-14,-13,128,13,3,'#80a7fa',a.out!==null)}
    </g>
    {pins.map(([s,x,y,k,text])=><Tag key={s} x={pt(x,y,k)[0]} y={pt(x,y,k)[1]+6} color={ink} strong id={'pin-'+s} word={s+' · '+text}>{s}</Tag>)}
    {ports.map(({name,v:y,k,on})=>{
      const [x,h]=pt(0,y,k+1),b=pt(0,y,k)[1]
      return <g key={name}>
        <ellipse cx={x} cy={h} rx={9.2} ry={8-open*3} fill={on?cu:paper} stroke={edge} strokeWidth={1.8} strokeDasharray={on?undefined:'3 3'}/>
        {on&&<path d={`M${x-4} ${h}h8`} stroke="white" strokeWidth={2.1}/>}
        {trying&&<g>
          <circle cx={x} cy={(h+b)/2} r={11} fill={on?print:paper} stroke={on?paper:print} strokeWidth={1.8}/>
          <path d={`M${x-5} ${(h+b)/2}h10${on?'':'m-5-5v10'}`} stroke={on?paper:print} strokeWidth={2}/>
        </g>}
      </g>
    })}
    {ports.map(({name,k,v:y,on})=>{
      const [x,b]=pt(0,y,k),h=pt(0,y,k+1)[1]
      return <Tap key={name} control={'via'+name} value={Number(!on)} at="keep" x={x} y={(b+h)/2} h={open>.4?40:45} w={44}
        label={word((on?'拔下':'装上')+'过孔 '+name,(on?'Remove':'Insert')+' via '+name)}/>
    })}
    {trying&&<path d={`M${dx} ${dy-8}v16m-4-12 4-4 4 4m0 8-4 4-4-4`} stroke={edge} strokeWidth={1.7} fill="none"/>}
    <Drag cx={dx} cy={dy} control="time" fixed value={(_,y)=>clamp((oy+10-y)/(drop+10))*1.7}
      label={word('上下拖开金属层','Pull the metal layers apart')}/>
  </g>
}

function Equivalent(v:SceneProps){
  const {zh,p,compact:c,t}=v
  const {word}=sheet(v),a=routeAt(p),w=c?376:236
  const Y=c?65:118,gap=c?40:62,x=c?194:146
  const rail=a.clash?warm:a.y===null?muted:teal
  const branch=(s:string,on:boolean,top:boolean)=>{
    const y=Y+(top?-gap:gap),z=x-54,r=c?59:39,u=z-r-10
    return <g {...spot('branch-'+s,s+' · '+(top?p.ra:p.rb)+' Ω')}>
      <Tag x={0} y={y+6} anchor="start" size={16} strong>{s}</Tag>
      <path d={`M15 ${y}H${x}V${Y}`} stroke={muted} strokeWidth={2} fill="none"/>
      <path d={`M${z} ${y}h36`} stroke={paper} strokeWidth={6}/>
      <rect x={u} y={y-6} width={r} height={12} fill={paper} stroke={print} strokeWidth={1.8}/>
      <Label x={u+r/2} y={y+(top?-12:24)} text={fmt(top?p.ra!:p.rb!)+' Ω'} width={c?98:78} size={16} tone={muted}/>
      <Guide x={z} u={z+36} y={y} v={on?y:y-16} width={3} color={on?rail:muted} dash={false}/>
      {[z,z+36].map(pt=><circle key={pt} cx={pt} cy={y} r={3.4} fill={paper} stroke={on?rail:muted} strokeWidth={2}/>)}
      <Tap control={top?'viaA':'viaB'} value={Number(!on)} at="keep" x={z+18} y={y-5} w={45} h={33} label={word('切换通路 ','Switch ')+s}/>
      {on&&a.clash&&<path d={`M${z+(top?15:21)} ${y-4}l${top?6:-6} 4 ${top?-6:6} 4`} fill="none" stroke={warm} strokeWidth={2}/>}
    </g>
  }
  const output=a.z?rail:muted
  const level=a.logic==='Z'?'':a.logic==='X'?word('电平不确定','Logic unknown'):word('逻辑 ','Logic ')+a.logic
  return <g transform={c?'translate(12,246)':'translate(397,21)'}>
    {branch('A',a.a,true)}{branch('B',a.b,false)}
    <Tag x={x} y={Y-16} size={16} strong color={rail}>Y</Tag>
    <path d={`M${x} ${Y}h19l31 ${a.z?0:-17}`} stroke={output} strokeWidth={2.6} fill="none"/>
    <circle cx={x} cy={Y} r={4} fill={rail}/>
    {[x+19,x+50].map(z=><circle key={z} cx={z} cy={Y} r={3.8} fill={paper} stroke={output} strokeWidth={2}/>)}
    <Guide x={x+55} u={w-18} y={Y} v={Y} color={output} dash={false} width={2}/>
    <Tag x={w-7} y={Y+6} color={output} size={17} strong>Z</Tag>
    <Label x={x/2-10} y={Y+5} width={x-10} text={'A '+fmt(p.vdd!)+' V · B 0 V'} size={16} tone={muted}/>
    {level&&<Label x={c?w-67:w/2} y={c?Y+63:249} width={c?136:w-8} text={level} size={c?15:16} tone={output} id="logic"/>}
    <Label x={c?w-67:w/2} y={c?Y+40:227} width={c?134:w-10} text={'Z · '+potential(a.out,zh)}
      size={c?19:22} tone={output} id="receiver" strong/>
    <Label x={c?w-67:w/2} y={c?Y-36:273} width={c?134:w-8} text={a.clash?'I = '+fmt(a.current,4)+' mA':word('无直流通路','No DC path')}
      size={c?17:18} tone={a.clash?warm:muted} id="contention" strong={a.clash}/>
    {!c&&<Label x={w/2} y={15} width={w-10} text={word('对照等效电路','Equivalent circuit')} size={17} tone={muted}/>}
    <Tap control="viaZ" value={Number(!a.z)} at="keep" x={x+34} y={Y} w={44} h={35} label={word('切换通路 Z','Switch Z')}/>
    {t>1.7&&a.clash&&<path d={`M${x+4} ${Y+11}l-4 6-4-6`} fill="none" stroke={warm} strokeWidth={2.1}/>}
  </g>
}
export function Vias(v:SceneProps){
  const {word}=sheet(v),{compact,t}=v
  return <g data-foundry="chipvia">
    <Engrave uid={v.uid}/>
    <Stack {...v}/>
    <Label x={192} y={compact?234:301} width={376} size={compact?16:18} text={v.trying?
      word('点孔位 ＋ 接上，− 拔下','Tap + to insert a via, − to remove one'):
      t<.2?word('俯视 · 哪几处真的连上了？','Plan · Which crossings connect?'):
      word('实心是过孔，虚线处断开','Filled vias connect. Dotted gaps are open.')} tone={muted}/>
    <Equivalent {...v}/>
  </g>
}
