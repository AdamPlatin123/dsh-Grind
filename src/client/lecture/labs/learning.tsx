import {useMemo,type ComponentType} from 'react'
import {polynomial} from '../../../model/lecture/labs/learning-fit.js'
import {fmt} from '../../../model/lecture/labs/lab-kit.js'
import {niceTop} from '../../../model/lecture/physics/controls.js'
import {Tag,Guide,spot,seq,blue,muted,warm,ink,faint,paper,poly,type SceneProps} from './paper.js'
import {Label,Tap} from './step-paper.js'
import {space,plane,Axes} from './plot-paper.js'
import {Centers} from './m17-centers.js'
import {Decision} from './m17-classify.js'
import {Tokens} from './m17-tokens.js'
import {RealTime} from './m17-realtime.js'

type FitRow=ReturnType<typeof polynomial>
const diamond=(x:number,y:number,r:number)=>'M'+x+' '+(y-r)+'l'+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+'z'

// 一套条件把 0 至 6 次都算完。回拨时只挪次数标记，两个图的尺子不跟着当前次数变。
function fittingScale(noise:number,other?:number){
  const rows=seq(7).map(t=>polynomial({noise},t))
  const both=other===undefined||other===noise?rows:rows.concat(seq(7).map(t=>polynomial({noise:other},t)))
  let lo=0,hi=0,top=0
  for(const a of both){
    const values=[...a.training,...a.validation].map(v=>v.y).concat(seq(241).map(i=>a.predict(i/40-3)))
    lo=Math.min(lo,...values);hi=Math.max(hi,...values)
    top=Math.max(top,a.train,a.valid)
  }
  return {rows,lo:Math.floor(lo-.05*(hi-lo)),hi:Math.ceil(hi+.05*(hi-lo)),top:niceTop(top)}
}

function Profile({rows,deg,top,compact,zh}:{
  rows:FitRow[];deg:number;top:number;compact:SceneProps['compact'];zh:boolean
}){
  const {w,h}=space(compact),left=compact?54:417,right=w-25,y=compact?284:88,base=compact?350:250
  const step=(right-left)/6,X=(i:number)=>left+step*i,Y=(e:number)=>base-(base-y)*e/top
  const title=(zh?'均方误差 · 次数 ':'MSE by degree · ')+deg
  return <g>
    <Label x={compact?w/2:501} y={y-16} text={title} width={compact?w-12:252} size={17} strong id="degree"/>
    {[0,top].map(v=><g key={v}>
      <Guide x={left} y={Y(v)} u={right} v={Y(v)} color={v?faint:muted} dash={!!v}/>
      <Label x={left-29} y={Y(v)+5} text={String(v)} width={50} size={15} tone={muted}/>
    </g>)}
    <Guide x={X(deg)} y={y-3} u={X(deg)} v={base+11} color={ink}/>
    {(['train','valid'] as const).map((key,j)=>{
      const tone=j?warm:blue
      return <g key={key}>
        <polyline points={rows.map((row,i)=>X(i)+','+Y(row[key])).join(' ')}
          fill="none" stroke={tone} strokeDasharray={j?'6 4':undefined} strokeWidth={2.1}/>
        {rows.map((row,i)=>{
          const x=X(i),v=Y(row[key]),on=i===deg
          return <g key={i} {...spot(key+'Mse'+i,(j?(zh?'验证 ':'Check '):(zh?'训练 ':'Train '))+i+' · '+fmt(row[key],4))}>
            {j?<path d={diamond(x,v,on?8:6)} stroke={tone} fill="none" strokeWidth={on?2.7:1.9}/>:
              <circle cx={x} cy={v} r={on?4.6:3.5} stroke={paper} strokeWidth={1} fill={tone}/>}
          </g>
        })}
      </g>
    })}
    {rows.map((_,i)=><g key={i}>
      {i===deg&&<circle cx={X(i)} cy={base+27} r={14} fill={blue} fillOpacity={.11} stroke={blue} strokeWidth={2}/>}
      <Tag x={X(i)} y={base+33} size={17} color={i===deg?blue:ink} strong={i===deg}>{i}</Tag>
      <Tap x={X(i)} y={(y+base+42)/2} w={i===0?Math.min(32,step-1):step-1} h={base+42-y} control="time" value={i} label={(zh?'次数 ':'Degree ')+i}/>
    </g>)}
    {!compact&&<Label x={504} y={h-9} text={zh?'点一列换次数':'Tap a column to change degree'} tone={muted} width={260} size={15}/>}
  </g>
}

function Fit({p,t,compact,zh,counterpart}:SceneProps){
  const {w,h}=space(compact),noise=p.noise!,other=counterpart?.noise
  const {rows,lo,hi,top}=useMemo(()=>fittingScale(noise,other),[noise,other])
  const a=rows[Math.floor(t)]!,first=a.validation[0]!
  const g=plane(w,h,-3,3,lo,hi,{left:43,right:compact?18:289,top:49,bottom:compact?213:69})
  const {X,Y}=g
  const predicted=a.predict(first.x),delta=a.valid===0?0:predicted-first.y
  const probe='x = '+first.x+' · '+(zh?'实测 ':'Actual ')+first.y+' · '+(zh?'拟合 ':'Fit ')+fmt(predicted,4)
  const gap=(zh?'相差 ':'Gap ')+fmt(Math.abs(delta),4)
  return <g>
    <Label x={w*.24} y={23} width={w*.47} size={17} strong tone={blue} id="train"
      text={(zh?'● 训练误差  ':'● Train MSE  ')+fmt(a.train,4)}/>
    <Label x={w*.742} y={23} width={w*.5} size={17} strong tone={warm} id="valid"
      text={(zh?'◇ 验证误差  ':'◇ Check MSE  ')+fmt(a.valid,4)}/>
    <Axes g={g} xs={a.training.map(v=>v.x)} ys={[lo,0,hi]} x="" y=""/>
    <rect x={X(first.x)-11} y={g.t-6} width={22} height={g.b-g.t+12} fill={warm} fillOpacity={.09} rx={5}/>
    <polyline fill="none" strokeWidth={2.5} stroke={ink} points={poly(240,u=>[X(6*u-3),Y(a.predict(6*u-3))])}/>
    {a.training.map(({x,y},i)=><g key={i}>
      <Guide x={X(x)} y={Y(y)} u={X(x)} v={Y(a.predict(x))} color={blue} width={2.3} dash={false}/>
      <circle cx={X(x)} cy={Y(y)} fill={blue} r={5.7} stroke={paper} strokeWidth={1.3}
        {...spot('train'+i,(zh?'训练点 ':'Train ')+'('+x+', '+fmt(y)+')')}/>
    </g>)}
    {a.validation.map(({x,y},i)=>{
      const fit=a.predict(x),name=(zh?'验证点 ':'Check ')+'('+x+', '+y+') · '+fmt(fit,4)
      return <g key={i} {...spot('check'+i,name)}>
        <Guide x={X(x)} y={Y(y)} u={X(x)} v={Y(fit)} color={warm} width={i?2.2:3}/>
        <Guide x={X(x)-5} u={X(x)+5} y={Y(fit)} v={Y(fit)} color={warm} width={2.5} dash={false}/>
        <path d={diamond(X(x),Y(y),6.3)} fill={paper} strokeWidth={2.1} stroke={warm}/>
      </g>
    })}
    <Label x={compact?143:133} y={g.b+(compact?49:53)} width={compact?280:260} size={16} text={probe} id="probe" tone={ink}/>
    <Label x={compact?340:321} y={g.b+(compact?49:53)} width={compact?115:106} size={16} text={gap} id="gap" tone={warm} strong/>
    <Profile rows={rows} deg={a.deg} top={top} compact={compact} zh={zh}/>
  </g>
}

export const views:Record<string,ComponentType<SceneProps>>={
  fitting:Fit,kmeans:Centers,decision:Decision,tokenizer:Tokens,realtime:RealTime,
}
