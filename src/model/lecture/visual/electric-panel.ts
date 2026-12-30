/** A hand-laid axis can be made draggable when all of its sources are
 * independently recoverable. Keep ordinary scenes with other annotations,
 * measured line segments, or a new topology on the ordinary path. */
import { electricParts } from '../chalk/electric-input.js'
import { pureElectric } from '../chalk/electric-study.js'
import { probeAt } from '../chalk/motion-calc.js'
import { inspect,revise } from '../chalk/state.js'
import type { Chalk,Inquiry,Part,Revise } from '../chalk/types.js'
import type { Step } from '../types.js'

const plain=(t:string)=>t.normalize('NFKC').replace(/[–−]/g,'-').replace(/\$|\\(?:mathrm|text|,)|[{}]/g,'')
const charges=(t:string)=>[...plain(t).matchAll(/([+-]?\s*\d+(?:\.\d+)?)\s*(?:nC|纳库(?:仑)?)/gi)].map(m=>Number(m[1]!.replace(/\s/g,'')))
const same=(n:number,m:number)=>Math.abs(n-m)<1e-10*Math.max(1,Math.abs(n),Math.abs(m))

function contribution(board:Chalk,probe:Part,step:Step):Part|undefined{
  const candidates=board.parts.filter(p=>p.kind==='charge')
  const given=new Set(charges(step.say))
  const source=given.size?candidates.filter(c=>given.has(Number(c.q))):[]
  if(source.length===1&&given.size===1)return source[0]
  if(!given.size&&step.do?.type==='grow'&&board.focus?.length===1)
    return candidates.find(v=>v.id===board.focus?.[0]&&v.id!==probe.id)
  return
}

/** Only show directions while the learner is comparing the two sources.
 * Check both the caption and the spoken claims. In particular, the source
 * on the left need not be positive, nor point to the right at this probe. */
function directions(old:Chalk,probe:Part,step:Step,zh:boolean):Step|string|undefined {
  if(step.do?.type!=='write'&&step.do?.type!=='table'||!pureElectric(old,probe)||probe.stage===2)return
  const terms=old.parts.filter(p=>p.kind==='charge').sort((a,b)=>Number(a.x)-Number(b.x))
  if(terms.length!==2||terms.some(p=>p.y!==probe.y||p.x===probe.x)||terms[0]!.x===terms[1]!.x)return
  const table=step.do.type==='table'?step.do:undefined
  const line=plain(step.say+'\n'+(step.do.type==='write'?step.do.text:step.do.label??''))
  if(!/电场|电荷|场强|两股场|测点|探子|试探|field|probe/i.test(line)||
     /假如|如果|先猜|移动|换成|改成|若把|[\d.]\s*N\s*\/\s*C|what if|move the/i.test(line))return
  const f=probeAt(old,probe).fields
  const sides=new Set<number>()
  const bad=zh?'请对照原图，核对测点处每个源电荷产生的场的方向。':'Check the direction of each field at this probe.'
  if(table){
    const rows=table.rows.slice(1)
    if(rows.length!==terms.length)return
    for(const row of rows){
      const label=plain(row[0]??'').split(/[\s,:：(]/)[0]
      const i=terms.findIndex(p=>p.id===label)
      const claim=/(?:指向|朝|向)(左|右)/.exec(row.at(-1)??'')
      const field=f.find(v=>v.id===terms[i]?.id)
      if(!claim||!field||!field.x||field.y!==0)return
      if((field.x>0)!==(claim[1]==='右'))return bad
      sides.add(i)
    }
  }
  for(const match of line.matchAll(/(?<!它|在|于|站|的)(左|右)(?:边|侧|方)(?:的)?[^。，；、,\n?？]{0,20}?(?:往|向|朝|指向)(左|右)|\b(left|right)(?:-hand)?\s+(?:charge|source)[^,.;?\n]{0,42}?(?:to(?: the)? |point(?:s|ing)? )(left|right)/gi)){
    const i=/左|left/i.test(match[1]??match[3]!)?0:1
    const field=f.find(v=>v.id===terms[i]!.id)
    if(!field||!field.x||field.y!==0)return
    if((field.x>0)!==/右|right/i.test(match[2]??match[4]!))return bad
    const label=charges(match[0])
    if(label.some(n=>n!==terms[i]!.q))return bad
    sides.add(i)
  }
  if(sides.size!==2)return
  const cue:Revise={type:'revise',target:old.id,set:[{id:probe.id,stage:3}]}
  if(!revise(old,cue,zh).ok)return bad
  return {...step,beside:cue}
}

export function electricPanel(q:Inquiry,steps:readonly Step[],index:number):Step|string|undefined{
  const step=steps[index],a=step?.do
  if(!step||step.beside||step.accent||!a||!/(?:电荷|electric charges?|point charge)/i.test(q.text))return
  if(!index&&a.type==='scene'&&!q.previous){
    if(!steps.some(s=>s.do?.type==='grow'&&s.do.target===a.id)||
       !a.parts.every(p=>['box','text','line'].includes(p.is)&&!p.arrow))return
    const parts=electricParts(q.text)
    if(!parts||parts.some(p=>p.y!==0)||!a.parts.some(p=>p.text&&/\bP\b/.test(p.text)))return
    const sources=parts.filter(p=>p.kind==='charge'),values=charges(a.parts.map(p=>p.text).join(' '))
    if(sources.length!==values.length||new Set(values).size!==values.length||
       !sources.every(p=>values.includes(Number(p.q))))return
    // Charges alone do not identify a scene. Compare each coordinate and P
    // independently, without treating dimension lines as new point sources.
    const marked=electricParts(a.parts.filter(p=>p.text&&(/\bP\b/.test(p.text)||charges(p.text).length))
      .map(p=>[p.text,p.note].join(' ')).join('。'))
    if(!marked||marked.length!==parts.length)return
    if(!marked.every(m=>parts.some(p=>m.kind===p.kind&&m.q===p.q&&m.y===p.y&&same(Number(m.x),Number(p.x)))))
      return q.zh?'图里标的位置跟题设不一致，请原样标出每个电荷和测点的坐标。':'Label each charge and the probe at the coordinates in the question.'
    // Never absorb a second drawing, a change in a source, or a probe move.
    if(steps.slice(1).some(s=>{
      const m=s.do
      if(!m||!('target' in m)||m.target!==a.id)return false
      return m.type!=='grow'||m.clear||m.change?.length||m.spread||!m.add?.some(p=>p.arrow)||
        m.add.some(p=>p.is!=='line'&&p.is!=='text')
    }))return
    const scene:Chalk={type:'chalk',id:a.id,domain:'motion',focus:['P'],
      parts:parts.map(p=>p.kind==='probe'?{...p,stage:0}:p)}
    if(inspect(scene,q.zh).ok)return {...step,do:scene}
    return
  }
  const old=q.previous
  if(!old||old.domain!=='motion'||old.guess||old.vars?.length||index===0||
    !(a.type==='derive'||a.type==='write'||a.type==='table'||a.type==='grow'&&a.target===old.id))return
  const p=old.parts.find(c=>c.kind==='probe')
  if(!p||p.stage===undefined)return
  if(a.type==='write'||a.type==='table')return directions(old,p,step,q.zh)
  const source=contribution(old,p,step)
  const danger=q.zh?'请按原题电荷和位置，一次标清一支分场的大小与方向。':'Check the source, observation point and the direction of this contribution.'
  if(!source)return a.type==='grow'?danger:undefined
  const field=probeAt(old,p).fields.find(v=>v.id===source.id)
  if(!field||field.y!==0||!field.x)return
  if(a.type==='grow'){
    const arrows=a.add?.filter(part=>part.arrow)??[]
    const x=arrows[0]
    if(arrows.length!==1||!x||typeof x.x2!=='number'||typeof x.x!=='number'||
       x.y!==x.y2||Math.sign(x.x2-x.x)!==Math.sign(field.x))return danger
    if((field.x>0?/朝左|指向左|向左|leftward/i:/朝右|指向右|向右|rightward/i).test(step.say))return danger
    for(const label of a.add??[]){
      if(!label.text)continue
      const m=plain(label.text).match(/=\s*([+-]?[\d.]+)(?:\s*[×*]\s*10\^?(-?\d+))?\s*N\s*\/\s*C/)
      if(m&&!same(Math.abs(field.x),Math.abs(Number(m[1])*10**Number(m[2]??0))))return danger
    }
  }
  const cue:Revise={type:'revise',target:old.id,set:[{id:p.id,stage:1}],focus:[source.id]}
  if(!revise(old,cue,q.zh).ok)return danger
  return a.type==='grow'?{...step,do:cue}:{...step,beside:cue}
}
