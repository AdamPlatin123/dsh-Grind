import { Fragment } from 'react'
import { num } from '../../model/circuit/plan.js'
import type { Circuit } from '../../model/circuit/plan.js'
import { junction } from '../../model/circuit/solve.js'
import type { Solved } from '../../model/circuit/solve.js'
import { useLocale } from '../text.js'
import { Line } from '../ui/words.js'

/** 按屏幕上的方向读图。标 0 的线另写，不给它虚构一个电流方向。 */
export function Junction({d,s,at,close}:{d:Circuit;s:Solved;at:string;close?:()=>void}){
  const zh=useLocale()==='zh'
  const node=d.nodes?.find(n=>n.at===at)?.name??at
  const arms=junction(d,s,at)
  if(!arms.length)return null
  const names=zh?{left:'左',right:'右',up:'上',down:'下'}:{left:'left',right:'right',up:'top',down:'bottom'}
  const max=Math.max(...arms.map(a=>Math.abs(a.incoming)))
  const [factor,unit]=!max||max>=.1?[1,'A'] as const:max>=1e-4?[1e3,'mA'] as const:[1e6,'μA'] as const
  const label=(side:string,input:boolean)=>zh?(input?'从':'向')+side:(input?'from ':'to ')+side
  function side(input:boolean){
    const values=arms.filter(a=>input?a.incoming>0:a.incoming<0)
    const terms=values.map(a=>{
      const x=num(Math.abs(a.incoming)*factor,5)
      const text=label(names[a.side],input)
      const value=x.replace(/e([+-]?\d+)$/,String.raw`\times 10^{$1}`)
      return {x:Number(x),value,caption:text,text:text+' '+x+' '+unit}
    })
    const shown=terms.length?terms.map((t,i)=><Fragment key={t.caption}>
      {!!i&&<Line text="$+$"/>}
      <span className="dt2-dc-term"><Line text={'$'+t.value+'$'}/><small>{t.caption}</small></span>
    </Fragment>):<Line text="$0$"/>
    return {shown,sum:terms.reduce((s,t)=>s+t.x,0),words:terms.map(t=>t.text)}
  }
  const left=side(true),right=side(false)
  const equal=Math.abs(left.sum-right.sum)<=Math.max(left.sum,right.sum)*1e-12
  const zero=arms.filter(a=>!a.incoming).map(a=>names[a.side]).join(zh?'、':', ')
  const name=zh?`${node} 点 · 流入与流出（${unit}）`:`Node ${node} · in and out (${unit})`
  return <div className="dt2-dc-why" data-dc-kcl={at} aria-live="polite">
    <div className="dt2-dc-row">
      <strong>{name}</strong>
      {close&&<button className="dt2-dc-btn" onClick={close} type="button">{zh?'收起':'Hide'}</button>}
    </div>
    <div className="dt2-dc-eq" role="img" aria-label={[...left.words,...right.words].join(zh?'，':', ')||(zh?'没有电流':'No current')}>
      <div className="dt2-dc-sum">{left.shown}<Line text={equal?'$=$':'$\\approx$'}/>{right.shown}</div>
    </div>
    {zero&&<span className="dt2-dc-counter">{zh?`${zero}侧没有电流。`:`No current on the ${zero} side.`}</span>}
  </div>
}
