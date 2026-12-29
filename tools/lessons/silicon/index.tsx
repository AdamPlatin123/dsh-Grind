/** 两条路径只编排已登记的真实课堂。下文是换题时的提示，不改导师的课程和实验数据。 */
import {useLayoutEffect,useRef} from 'react'
import {lesson,topics as registered,type Pair} from '../labs/cases.js'
import {carriers} from './carriers.js'

type Unit={title:Pair;rows:[key:string,zh:string,en:string][]}
type Track={id:'motors'|'chips';name:Pair;units:Unit[]}
export const tracks:Track[]=[
  {id:'motors',name:['电机','Motors'],units:[
    {title:['线圈怎样转起来','Coils and fields'],rows:[
      ['commutator','直流机换向','Brush commutation'],
      ['threephase','三相电压与相序','Phase order'],
      ['rotatingfield','旋转磁场','Rotating field'],
    ]},
    {title:['磁场和转子谁更快','Field vs rotor'],rows:[
      ['slipmotor','异步机的转差','Motor slip'],
      ['inductionrun','带载启动与失速','Starting under load'],
      ['syncrotor','同步机与负载角','Synchronous torque'],
    ]},
    {title:['电流怎样控制转矩','Controlling torque'],rows:[
      ['stepdrive','步进电机','Stepper motor'],
      ['sixstep','BLDC 六步换相','BLDC commutation'],
      ['vectorfoc','磁场定向控制 FOC','Field orientation'],
    ]},
  ]},
  {id:'chips',name:['半导体','Chips'],units:[
    {title:['电流从哪里来','Charge carriers'],rows:[
      ['bandflow','能带与导电','Energy bands'],
      ['doping','掺杂与费米能级','Doping'],
      ['pnfield','PN 结耗尽区','Depletion region'],
      ['junction','空穴与结电流','Junction current'],
      ['diodeload','二极管的工作点','Diode load line'],
    ]},
    {title:['怎样做开关和逻辑','Transistors and logic'],rows:[
      ['mostube','沟道与夹断','Channel pinch-off'],
      ['bjtload','BJT 的工作区','BJT operating regions'],
      ['cmosgate','CMOS 反相器','CMOS inverter'],
      ['logiccmos','与非门和或非门','NAND and NOR'],
    ]},
    {title:['怎样做出一条连接','Making a connection'],rows:[
      ['lithography','光刻与刻蚀','Lithography'],
      ['chipvia','芯片金属层与过孔','Metal layers and vias'],
      ['wirelag','互连延迟','Wire delay'],
    ]},
    {title:['数据能否准时到达','Meeting timing'],rows:[
      ['latchclock','D 触发器','D flip-flop'],
      ['clockslack','建立与保持裕量','Timing margins'],
    ]},
  ]},
]
const rows=(t:Track)=>t.units.flatMap(g=>g.rows).filter(([k])=>Object.hasOwn(registered,k))
export function progress(key:string){
  const track=tracks.find(t=>rows(t).some(([k])=>k===key))??tracks[0]!
  const list=rows(track),i=list.findIndex(([k])=>k===key)
  return {track,list,i,next:list[i+1]}
}
export function destination(raw:string){
  const track=tracks.find(t=>t.id===raw)
  if(track)return rows(track)[0]?.[0]
  return undefined
}

export function pathways(){
  const groups=tracks.map(t=>({title:t.name,keys:rows(t).map(([k])=>k)}))
  const topics:Record<string,Pair>={}
  for(const track of tracks)for(const [k,zh,en] of rows(track))topics[k]=[zh,en]
  return {groups,topics,subject:['Grind','Grind'] as Pair,questions:new Map<string,{missing?:boolean}>(),
    question(_id:string,_zh:boolean):string|undefined{return undefined},
    lesson:(id:string,zh:boolean)=>{
      const intro=Object.hasOwn(carriers,id)?carriers[id]:undefined
      const segment=lesson(id,zh,intro?carriers:undefined)
      if(intro)segment.title=intro.title[zh?0:1]
      const a=segment.steps[0]?.do
      if(a?.type==='write')a.text=(zh?'原题 · ':'Original · ')+a.text
      return segment
    }}
}

export function Tracks({name,zh}:{name:string;zh:boolean}){
  const {track}=progress(name)
  return <nav className="dt2-path-tabs" aria-label={zh?'选一条路线':'Choose a track'}>
    {tracks.map(t=><a key={t.id} href={'#'+t.id} aria-current={t===track?'page':undefined}>{t.name[zh?0:1]}</a>)}
  </nav>
}

export function Index({name,zh}:{name:string;zh:boolean}){
  const {track,list}=progress(name)
  const current=useRef<HTMLAnchorElement>(null)
  useLayoutEffect(()=>{
    const a=current.current
    if(a&&a.getBoundingClientRect().height>0)a.scrollIntoView({block:'nearest'})
  },[name])
  return <nav className="dt2-path-index" aria-label={zh?'本路线的课':'Lesson index'}>
    {track.units.map(({title,rows})=><section key={title[1]}>
      <h3>{title[zh?0:1]}</h3>
      {rows.map(([key,cn,en])=>{
        const i=list.findIndex(([k])=>k===key)
        if(i<0)return null
        const active=key===name
        return <a key={key} href={'#'+key} ref={active?current:null} aria-current={active?'step':undefined}>
          <span>{String(i+1).padStart(2,'0')}</span>{zh?cn:en}
        </a>
      })}
    </section>)}
  </nav>
}

/** 讲完最后一句再显示下一课。学生仍可以回看前面任一步。 */
export function Continue({name,zh}:{name:string;zh:boolean}){
  const {next}=progress(name)
  if(!next)return null
  return <a className="dt2-path-forward dt2-bound" href={'#'+next[0]}>
    {zh?'下一课':'Next lesson'}<span> · {next[zh?1:2]}</span>
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden><path d="m8 5 5 5-5 5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </a>
}
