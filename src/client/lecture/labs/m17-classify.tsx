import {useMemo} from 'react'
import {classify} from '../../../model/lecture/labs/learning-fit.js'
import {Tag,Guide,Arrow,spot,seq,ink,muted,blue,teal,warm,paper,faint,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {space} from './plot-paper.js'

const gold='var(--lab-ochre)'
type Fitted=ReturnType<typeof classify>

// 与原课堂相同的 60 × 48 采样。每一小格宽高都为 1/12。错分直接取模型逐点的判断。
function regions(a:Fitted){
  const grid=seq(48).map(j=>seq(60).map(i=>a.read((i+.5)/12-2.5,2-(j+.5)/12)))
  let region='',line=''
  grid.forEach((row,j)=>row.forEach((v,i)=>{
    if(v&&(i===0||!row[i-1])){
      let z=i+1
      while(z<row.length&&row[z])z++
      const length=z-i
      region+='M'+i+' '+j+'h'+length+'v1h'+(-length)+'z'
    }
    if(i&&v!==row[i-1])line+='M'+i+' '+j+'v1'
    if(j&&v!==grid[j-1]![i])line+='M'+i+' '+j+'h1'
  }))
  return {region,line}
}
const cross=(x:number,y:number)=>'M'+(x-4)+' '+(y-4)+'l8 8m0 -8l-8 8'

export function Decision({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),method=p.method!,swap=p.swap!,neighbors=p.neighbors!,depth=p.depth!
  const {a,region,line}=useMemo(()=>{
    const a=classify({method,swap,neighbors,depth})
    return {a,...regions(a)}
  },[method,swap,neighbors,depth])
  const trained=t>=2,check=t>=3
  const unit=compact?51:53,top=compact?75:45,left=compact?78:57
  const X=(x:number)=>left+(x+2.5)*unit,Y=(y:number)=>top+(2-y)*unit
  const count=(j:number)=>a.miss.filter(v=>v.x===a.validation[8*j]!.x).length
  const cols=seq(10).map(count)
  const toggle=zh?['原样','对调标签']:['Clean','Swap labels']
  const lineKey=(x:number,y:number,width:number,dash:boolean,title:string)=><g>
    <Guide x={x-width*.44} y={y-5} u={x-width*.22} v={y-5} color={dash?ink:blue} width={2.3} dash={dash}/>
    <Label x={x+width*.135} y={y} width={width*.66} size={16} text={title}/>
  </g>
  const legendY=compact?348:224
  const groupX=compact?0:339,groupW=w-groupX
  return <g>
    <Options x={3} w={w*.49-4} y={22} control="swap" at="keep" items={toggle} selected={swap}/>
    <Guide x={w*.49} u={w*.49} y={6} v={30} color={faint} dash={false}/>
    {method===0?<Label x={w*.744} y={22} width={w*.49} text={zh?'直线分类':'Linear boundary'} tone={blue} size={16}/>:
      method===1?<Options x={w*.49+3} w={w*.51-6} y={22} control="neighbors" at="keep" selected={neighbors}
        items={['k=1','k=3','k=5']}/>:
        <g>
          <Label x={w*.57} y={22} text={zh?'深度':'Depth'} size={16} width={w*.15}/>
          {seq(4).map(j=>{
            const x=w*(.65+.087*(j+.5)),on=depth===j+1
            return <g key={j}>
              <Tag x={x} y={22} size={17} color={on?blue:ink} strong={on}>{j+1}</Tag>
              {on&&<Guide x={x-9} u={x+9} y={29} v={29} color={blue} width={2.5} dash={false}/>}
              <Tap x={x} y={17} w={w*.086} h={34} label={(zh?'深度 ':'Depth ')+(j+1)} control="depth" value={j+1} at="keep"/>
            </g>
          })}
        </g>}
    {trained&&<g transform={'translate('+left+' '+top+') scale('+unit/12+')'}>
      <rect width={60} height={48} fill={teal} fillOpacity={.075}/>
      <path d={region} fill={blue} opacity={.16}/>
      <path d={line} fill="none" stroke={blue} strokeWidth={3/(unit/12)} strokeLinecap="round"
        {...spot('boundary',zh?'分类边界':'Fitted boundary','line')}/>
    </g>}
    <Guide x={X(0)} y={top} u={X(0)} v={Y(-2)} color={ink} width={1.9}/>
    {check&&a.validation.map((v,i)=>{
      const x=X(v.x),y=Y(v.y)
      return a.miss.includes(v)?<g key={i} {...spot('miss'+i,'('+v.x+', '+v.y+') · '+v.label+' → '+a.read(v.x,v.y))}>
        <path d={cross(x,y)} stroke={paper} strokeWidth={5} strokeLinecap="round"/>
        <path d={cross(x,y)} stroke={warm} strokeWidth={2.8} strokeLinecap="round"/>
      </g>:<circle key={i} cx={x} cy={y} r={1.9} fill={muted}/>
    })}
    {a.training.map((v,i)=>{
      const x=X(v.x),y=Y(v.y),toggleHere=v.y===0&&Math.abs(v.x)===2
      const failed=trained&&a.bad.includes(v)
      const word='('+v.x+', '+v.y+') · '+v.label+(trained?' → '+a.read(v.x,v.y):'')
      return <g key={i} {...spot('train'+i,word)}>
        {toggleHere&&!!swap&&<rect x={x-10} y={y-10} width={20} height={20} fill={gold} opacity={.19} rx={4}/>}
        {v.label?<path d={'M'+x+' '+(y-8.5)+'l8 14h-16z'} fill={blue} stroke={paper} strokeWidth={1.3}/>:
          <circle cx={x} cy={y} r={6.6} fill={teal} stroke={paper} strokeWidth={1.3}/>}
        {failed&&<circle cx={x} cy={y} r={10} stroke={warm} strokeWidth={2.3} fill="none"
          {...spot('error'+i,word)}/>}
        {toggleHere&&<Tap x={x} y={y} w={38} h={38} label={toggle[1-swap]+' · x = '+v.x}
          control="swap" value={1-swap} at="keep"/>}
      </g>
    })}
    {!trained&&!!swap&&[-1,1].map(i=>
      <Arrow key={i} x1={X(-i*1.85)} y1={Y(i*.36)} x2={X(i*1.85)} y2={Y(i*.36)} color={gold} width={2.4}/>)}
    {check?<g>
      <Label x={left/2} y={Y(-2)+21} text={zh?'每列错':'Misses'} width={left-5} size={15} tone={muted}/>
      {cols.map((n,i)=><Tag key={i} x={X(a.validation[i*8]!.x)} y={Y(-2)+21} size={16}
        color={n?warm:muted} strong={!!n} id={'column'+i} word={n+' / 8'}>{n}</Tag>)}
    </g>:<Label x={X(0)} y={Y(-2)+21} width={unit*5.9} size={16} tone={muted}
      text={zh?'点左端或右端的中点，交换标签':'Tap either middle point at the ends'}/>}
    <Label x={compact?w*.25:groupX+groupW/2} y={compact?56:73} width={compact?w*.49:groupW-8}
      text={(zh?'训练错分  ':'Train errors  ')+(trained?a.bad.length:'—')+' / '+a.training.length}
      tone={trained&&a.bad.length?warm:ink} size={18} id="train" strong/>
    <Label x={compact?w*.75:groupX+groupW/2} y={compact?56:111} width={compact?w*.49:groupW-8}
      text={(zh?'验证错分  ':'Check errors  ')+(check?a.miss.length:'—')+' / '+a.validation.length}
      tone={check&&a.miss.length?warm:ink} size={18} id="wrong" strong/>
    {lineKey(compact?w*.25:482,compact?325:150,compact?188:220,true,zh?'原规则 x=0':'Rule x=0')}
    {lineKey(compact?w*.75:482,compact?325:181,compact?188:220,false,zh?'分类边界':'Boundary')}
    <g>
      <circle cx={groupX+groupW*.096} cy={legendY-5} r={8} stroke={warm} fill="none" strokeWidth={2.3}/>
      <Label x={groupX+groupW*.303} y={legendY} width={groupW*.35} text={zh?'训练判错':'Train miss'} size={15}/>
      <path d={cross(groupX+groupW*.57,legendY-5)} stroke={warm} strokeWidth={2.6}/>
      <Label x={groupX+groupW*.784} y={legendY} width={groupW*.36} text={zh?'验证判错':'Check miss'} size={15}/>
    </g>
    {!compact&&<Label x={groupX+groupW/2} y={268} width={groupW-10} id="check" size={16} tone={muted}
      text={zh?'新点从未参与拟合':'Checks were left out of training'}/>}
    <Options x={6} y={h-16} w={w-12} control="method" selected={method}
      items={zh?['逻辑回归','kNN · '+a.k,'决策树']:['Logistic','kNN · '+a.k,'Tree']}/>
  </g>
}
