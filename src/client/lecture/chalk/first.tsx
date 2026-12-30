/** A local scratch sheet can be useful while the teacher is preparing the
 * first part, including when the provider stops without sending one. Its
 * edits, guesses and timing never enter the lesson, chat or shared copy. */
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Draft } from '../../../model/lecture/chalk/types.js'
import { planQuestion } from '../../../model/lecture/chalk/prepare.js'
import type { Guess } from '../../../model/lecture/types.js'
import { wordsOnly } from '../../../model/lecture/chalk/preference.js'
import { Line } from '../../ui/words.js'
import { useLocale } from '../text.js'
import { LecturePlayer } from '../player.js'
import { ChalkCard } from './board.js'

export function firstDrawing(text:string,zh:boolean):Draft[] {
  if(!text.trim()||text.length>400||wordsOnly(text)||/怎么念|怎么读音|发音|读音|拼写|读.{1,12}还是|只要定义|只讲定义|只要答案|pronunciation|how to pronounce|definition only/i.test(text))return []
  try{
    const {steps}=planQuestion({text,context:'',id:'scratch',zh})
    return steps[0]?.do.type==='chalk'&&steps.slice(1).every(s=>s.do.type==='revise')?steps:[]
  }catch{return []}
}

export function FirstDrawing({steps,topic,ready,leave,offer}:{
  steps:Draft[];topic:string;ready:boolean;offer:boolean;leave:()=>void
}):ReactNode {
  const zh=useLocale()==='zh'
  const [player]=useState(()=>new LecturePlayer())
  const [pos,setPos]=useState(0)
  const [guess,decide]=useState<Guess>()
  const box=useRef<HTMLDivElement>(null)
  const [width,resize]=useState(340)
  const action=steps[0]!.do
  useLayoutEffect(()=>{
    const el=box.current
    if(!el||typeof ResizeObserver==='undefined')return
    const observer=new ResizeObserver(([e])=>{if(e?.contentRect.width)resize(Math.max(1,Math.floor(e.contentRect.width)))})
    observer.observe(el)
    return ()=>observer.disconnect()
  },[])
  useLayoutEffect(()=>()=>player.dispose(),[player])
  if(action.type!=='chalk')return null
  const moves=steps.slice(1,pos+1).flatMap(({do:next},i)=>next.type==='revise'?[{action:next,beat:i+1}]:[])
  const waiting=offer&&!!action.guess&&!pos&&guess===undefined
  const tag=action.example?(zh?'本机举例':'Local example'):(zh?'按题设推演':'Your conditions')
  const back=ready?(zh?'导师备好了，去听课':'Lesson ready · Go to class'):(zh?'回到课堂':'Back to class')
  return <section className="dt2-first" data-dt2-local-drawing="" data-dt2-wb-phase="empty">
    <header><span>{tag}</span><button type="button" onClick={leave} data-dt2-wb-act="first-close">{back}</button></header>
    <div className="dt2-first-sheet" ref={box}>
      <h2><Line text={topic}/></h2>
      <p className="dt2-first-sub">{zh?'这张草稿只留在这里，不会改动导师的讲稿。':'This scratch sheet stays separate from the lesson.'}</p>
      <p className="dt2-first-line" aria-live="polite"><Line text={steps[pos]!.say}/></p>
      <ChalkCard item={{kind:'chalk',at:'scratch',beat:0,action,moves}} width={width} player={player}
        frozen={false} turn={{waiting,live:true,guess,now:true,decide}}/>
      {steps.length>1&&<div className="dt2-first-step">
        <button type="button" onClick={()=>setPos(pos-1)} disabled={!pos}>{zh?'上一步':'Back'}</button>
        <span>{pos+1} / {steps.length}</span>
        <button type="button" disabled={waiting} onClick={()=>{
          if(pos+1===steps.length){setPos(0);decide(undefined)}
          else setPos(pos+1)
        }}>{pos+1===steps.length?(zh?'从头看':'Restart'):(zh?'下一步':'Next')}</button>
      </div>}
    </div>
  </section>
}
