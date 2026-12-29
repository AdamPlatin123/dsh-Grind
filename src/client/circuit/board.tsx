/** 一张板书只折叠导师的改线记录。学生的改动留在 Workpad，翻步或回板书即丢弃。 */
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { nodeOf, rewired } from '../../model/circuit/lesson.js'
import { num, units } from '../../model/circuit/plan.js'
import { solveDC } from '../../model/circuit/solve.js'
import type { Item } from '../lecture/fold.js'
import type { LecturePlayer } from '../lecture/player.js'
import { TurnBar, TurnNote, useTrying } from '../lecture/views/guess.js'
import type { Turn } from '../lecture/views/guess.js'
import { useLocale } from '../text.js'
import { Line } from '../ui/words.js'
import { Junction } from './junction.js'
import { Drawing } from './drawing.js'
import { Workpad, edgeValue } from './workpad.js'

type Sheet = Extract<Item,{kind:'schematic'}>
export function SchematicCard({item,player,turn}:{item:Sheet;player:LecturePlayer;turn:Turn}):ReactNode{
  const zh=useLocale()==='zh'
  const action=item.moves.reduce((d,m)=>rewired(d,m.action),item.action)
  const {trace,circuit:d}=action
  const [trying,start]=useTrying(turn)
  const [mine,guess]=useState('')
  const [explore,enter]=useState<{resume:boolean;first?:string|undefined;junction?:string|undefined}>()
  const {phase,active}=player.getView()
  const ready=!!mine.trim()&&Number.isFinite(Number(mine))
  const s=solveDC(d)
  const p=d.parts.find(q=>q.id===trace)
  const notes=(d.nodes??[]).filter(q=>trace==='nodes'||trace===q.name)
  const now=turn.waiting
  const reveal=()=>{if(ready)turn.decide([Number(mine)])}
  const junction=nodeOf(d,trace)
  const begin=(first?:string,at=junction)=>{
    const resume=phase==='playing'
    if(resume)player.pause()
    enter({first,resume,junction:at})
  }
  useEffect(()=>{enter(undefined)},[active,item.moves.length])
  useEffect(()=>{if(phase==='playing')enter(undefined)},[phase])
  useEffect(()=>{if(!now)guess('')},[now])
  if(!s.ok)return <p role="alert">{s.issue[zh?0:1]}</p>
  if(explore&&!now)return <Workpad original={d} focus={p?.id} first={explore.first} junction={explore.junction}
    back={zh?'回到板书':'Back to the board'} close={()=>{
      enter(undefined)
      if(explore.resume&&player.getView().phase==='paused')player.play()
    }}/>
  const unit=d.find?units[d.find.quantity]:''
  const label=d.find?.id??''
  const guessLabel=zh?`你填了 ${turn.guess?.[0]} ${unit}。`:`You marked ${turn.guess?.[0]} ${unit}. `
  const caption=notes.length?notes.map(n=>n.name+' · '+num(s.volts[n.at]!)+' V').join('　'):
    p?p.id+' · '+edgeValue(p,s,zh):(zh?'总电流 ':'Supply ')+num(s.total)+' A'
  const question=d.find&&{current:zh?'电流':'current',voltage:zh?'电压':'voltage',power:zh?'功率':'power'}[d.find.quantity]
  return <div className="dt2-dc" data-dc-mode={now?'predict':'board'}>
    {action.label&&<strong><Line text={action.label}/></strong>}
    <Drawing circuit={d} result={now?undefined:s} emphasis={!now&&p?[p.id]:[]}
      pins={now?[]:notes.map(q=>q.at)} paths={!now} running={phase==='playing'} {...(now?{}:{select:begin,inspect:(at:string)=>begin(undefined,at),watch:junction})}/>
    {now?<TurnBar invite={action.guess} turn={turn} trying={trying} ready={ready} touched={!!mine}
        onStart={start} onReset={()=>guess('')} onReveal={reveal}>
      <label className="dt2-dc-guess">{label} · {question}
        <input type="number" step="any" value={mine} onChange={e=>guess(e.currentTarget.value)}
          onKeyDown={e=>{if(e.key==='Enter'){e.stopPropagation();e.preventDefault();reveal()}}}/>
        {unit}
      </label>
    </TurnBar>:<>
      {junction&&<Junction d={d} s={s} at={junction}/>}
      <div className="dt2-dc-row dt2-dc-foot">
        {!junction&&(!turn.guess||!!item.moves.length)&&<strong className="dt2-dc-value" data-dc-trace={trace??'path'}>{caption}</strong>}
        <button type="button" className="dt2-dc-btn" style={{marginInlineStart:'auto'}} onClick={()=>begin()}>{zh?'自己试试':'Experiment'}</button>
      </div>
      {!!turn.guess&&!item.moves.length&&<TurnNote action={action} turn={turn} label={guessLabel}/>}
    </>}
  </div>
}
