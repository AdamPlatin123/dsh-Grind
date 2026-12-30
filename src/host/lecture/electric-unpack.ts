/** Recover a scaled charge axis only when the learner's coordinates, spoken
 * coordinates and all named grid points independently agree. */
import { electricParts, electricText } from '../../model/lecture/chalk/electric-input.js'
import { n, probeAt } from '../../model/lecture/chalk/motion-calc.js'
import { engine } from '../../model/lecture/chalk/motion.js'
import type { Chalk, Part } from '../../model/lecture/chalk/types.js'
import type { PlaneAction, Step, TableAction } from '../../model/lecture/types.js'

const grid=/(\d+(?:\.\d+)?)\s*(?:格|grid units?|squares?)\s*(?:当作?|代表|相当于|等于|=|is)\s*([\d.]+)\s*(cm|厘米|m|米)/gi
const close=(a:number,b:number)=>Math.abs(a-b)<1e-10*Math.max(1,Math.abs(a),Math.abs(b))
const metres=(text:string,unit:string)=>Number(text)*(/cm|厘米/i.test(unit)?.01:1)
const plain=(s:string)=>electricText(s.replace(/\\(?:times|cdot)(?=\d)/g,'×')).replace(/([+-])\s+(?=\d)/g,'$1')
const charges=(s:string)=>[...plain(s).matchAll(/([+-]?[\d.]+)\s*nC\b/gi)].map(m=>Number(m[1]))
const positions=(s:string)=>[...plain(s).matchAll(/x\s*=\s*([+-]?[\d.]+)\s*(cm|厘米|m|米)/gi)].map(m=>metres(m[1]!,m[2]!))
const ratio=(a:number,b:number)=>Math.max(a,b)/Math.min(a,b)
const rounded=(v:string,want:number)=>{
  const half=.5*10**-(v.split('.')[1]?.length??0)
  return Math.abs(Number(v)-want)<=half+Math.abs(want)*1e-12
}
const points=(line:string)=>[...line.matchAll(grid)].map(m=>metres(m[2]!,m[3]!)/Number(m[1]))
function original(plane:PlaneAction,said:string,wrapper:string,question:string):Chalk|undefined {
  const spoken=plain(said),marks=points(spoken),ticks=points(plain(plane.label??''))
  const scale=marks[0]
  if(plane.square||!scale||!Number.isFinite(scale)||!ticks.length||[...marks,...ticks].some(k=>!close(k,scale)))return
  const given=electricParts(question),words=electricParts(spoken.replace(grid,''))
  if(!given||!words||given.length!==words.length||plane.vectors.length!==given.length)return
  const parts:Part[]=[]
  for(const v of plane.vectors){
    if(v.as!=='point'||v.x===undefined||v.y!==0||v.combo||v.from||parts.some(p=>p.id===v.name))return
    const x=v.x*scale,labels=charges(v.label??'')
    const matches=(p:Part)=>p.y===0&&close(n(p,'x'),x)&&(p.kind==='charge'?labels.length===1&&labels[0]===p.q:!labels.length)
    const hits=given.filter(matches)
    if(hits.length!==1||words.filter(matches).length!==1||parts.some(p=>p.x===hits[0]!.x))return
    const source=hits[0]!
    if(positions(v.label??'').some(a=>!close(a,x)))return
    parts.push({...source,id:v.name,...(source.kind==='probe'?{stage:0}:{})})
  }
  for(const m of spoken.matchAll(/\b([A-Za-z]\d*)\s*(?:在|位于|at)\s*([+-]?[\d.]+)(?:\s*(cm|m|厘米|米))?/g)){
    const v=plane.vectors.find(v=>v.name===m[1])
    if(v&&!close(v.x!*scale,m[3]?metres(m[2]!,m[3]):Number(m[2])*scale))return
  }
  const board:Chalk={type:'chalk',id:wrapper,domain:'motion',parts}
  return engine.check(board).length?undefined:board
}

// A scalar *magnitude* uses |Q|. Do not change a signed component or a
// potential, and never edit the learner's choices or answer text.
function strength(s:string){
  if(/分量|电势|矢量|signed|component|potential/i.test(s))return s
  return s.replace(/(\bE\s*=\s*(?:\\[dt]?frac\s*\{\s*)?k\s*)([qQ])(?=\s*(?:\/\s*|}\s*\{\s*)r(?:²|\s*\^\s*\{?2\}?))/g,'$1|$2|')
}
type Contribution={id:string;q:number;x:number;r:number;e:number}
const sign=(s:string)=>{
  const right=/朝右|向右|往右|→|right/i.test(s),left=/朝左|向左|往左|←|left/i.test(s),zero=/零|抵消|^0$|zero/i.test(s)
  if(Number(right)+Number(left)+Number(zero)!==1)return
  return right?1:left?-1:0
}
function checkedTable(a:TableAction,fields:Contribution[]):TableAction|undefined{
  const [head,...rows]=a.rows
  if(!head||rows.length!==fields.length)return
  const distance=head.findIndex(h=>/距离|distance|^r\b/i.test(h))
  const field=head.findIndex(h=>/\bE\b|场强|大小|magnitude/i.test(h))
  const dir=head.findIndex(h=>/方向|direction/i.test(h))
  if(distance<1||field<1||dir<1||new Set([distance,field,dir]).size!==3)return
  const seen=new Set<string>()
  for(const row of rows){
    if(row.length!==head.length)return
    const name=plain(row[0]!).match(/^([A-Za-z][A-Za-z0-9_-]*)/)?.[1]
    const v=fields.find(t=>t.id===name)
    if(!v||seen.has(v.id)||positions(row[0]!).some(x=>!close(x,v.x))||charges(row[0]!).some(q=>q!==v.q))return
    seen.add(v.id)
    const d=plain(row[distance]!).trim().match(/^([\d.]+)\s*(cm|m|厘米|米)$/i)
    if(!d||!close(metres(d[1]!,d[2]!),v.r)||sign(row[dir]!)!==Math.sign(v.e))return
    const value=plain(row[field]!).trim().replace(/\s*N\s*\/\s*C$/i,'')
    if(!/^[. …?＿_\-]*$/.test(value)&&(!/^\d+(?:\.\d+)?$/.test(value)||!rounded(value,Math.abs(v.e))))return
  }
  return {...a,rows:[head.map((h,i)=>i===field?strength(h):h),...rows]}
}

export function unpackField(steps:Step[],index:number,wrapper:string,question?:string):Step[]|undefined{
  const setup=steps[index]!,plane=setup.do
  if(plane?.type!=='plane'||!/(?:电荷|电场|nC\b|electric field|point charge)/i.test(setup.say+' '+plane.vectors.map(v=>v.label).join(' ')))return steps
  if(!question||steps.some(s=>s.do&&('target'in s.do&&s.do.target===plane.id||'id'in s.do&&s.do.id===wrapper&&s!==setup)))return
  const scene=original(plane,setup.say,wrapper,question)
  if(!scene)return
  const probe=scene.parts.find(p=>p.kind==='probe')!
  const constants=steps.flatMap(step=>[...plain(step.say).matchAll(/\bk\s*(?:=|取|≈)\s*([\d.]+(?:e[+-]?\d+)?)/gi)].map(m=>Number(m[1])))
  if(constants.some(k=>!Number.isFinite(k)||k<=0||k!==(probe.k??constants[0])))return
  // The teacher may explicitly use a rounded k in the arithmetic. A later
  // line must not retroactively supply an unstated parameter on the setup.
  const f=probeAt(scene,{...probe,k:probe.k??constants[0]})
  const fields:Contribution[]=f.fields.map(v=>{
    const p=scene.parts.find(a=>a.id===v.id)!
    return {id:v.id,q:n(p,'q'),x:n(p,'x'),r:Math.abs(f.position.x-n(p,'x')),e:v.x}
  })
  const scales=fields.length===2?[ratio(fields[0]!.r,fields[1]!.r),ratio(Math.abs(fields[0]!.e),Math.abs(fields[1]!.e))]:[]
  const out:Step[]=[]
  for(const step of steps){
    const a=step.do
    if(step===setup){
      // The recovered axis is labelled in physical units. A trailing
      // instruction to count grid cells no longer describes this board.
      const say=step.say.replace(/(?<=。)\s*(?:图上|图中|这里|取)?\s*\d+(?:\.\d+)?\s*格[^。]*。?\s*$/,'')
      out.push({...step,say,do:scene})
      continue
    }
    const line=plain(step.say)
    for(const m of line.matchAll(/(距离|强度|场强)(?:就|相|相差|差|是|为|约|大|\s)*([\d.]+)\s*倍/g)){
      const value=scales[m[1]==='距离'?0:1]
      if(value===undefined||!close(value,Number(m[2])))return
    }
    for(const m of line.matchAll(/\b([A-Za-z]\d*)\s*在(?:它|测点|[A-Za-z])?(左|右)(?:边|侧)\s*([\d.]+)\s*(cm|m|厘米|米)/g)){
      const v=fields.find(t=>t.id===m[1])
      if(!v||!close(metres(m[3]!,m[4]!),v.r)||(m[2]==='右')!==(v.x>f.position.x))return
    }
    for(const m of line.matchAll(/\b([A-Za-z]\d*)\s*(?:在\s*(?:那里|此处|[A-Za-z]\s*(?:点|处)?))?\s*(?:产生)?的?(?:电场|场强)(?:方向)?(?:朝|向|指向)(左|右)/g)){
      const v=fields.find(t=>t.id===m[1])
      if(v&&Math.sign(v.e)!==(m[2]==='右'?1:-1))return
    }
    let say=/强度|场强|大小|magnitude/i.test(line)?strength(step.say):step.say
    if(a?.type==='write'&&/负电荷.{0,12}(?:都|总是|一定).{0,3}(?:左|右)/.test(question)&&
      /负电荷.{0,8}(?:指向|朝向)/.test(a.text))
      say=say.replace(/^你[^。！？]{0,22}(?:没有错|没错|说得对)[^。！？]*。/,'方向要看测点在电荷的哪一边。')
    if(a?.type==='table'){
      const table=checkedTable(a,fields)
      if(!table)return
      out.push({say,do:table})
    }else if(a?.type==='term'&&/场强|electric field/i.test(a.word+' '+a.en)){
      out.push({say,do:{...a,def:strength(a.def),...(a.tex?{tex:strength(a.tex)}:{})}})
    }else if(a?.type==='ask'){
      if(a.answer&&/朝哪|往哪|方向|which (?:way|direction)/i.test(a.question)&&sign(a.answer)!==Math.sign(f.E.x))return
      for(const reply of a.replies??[]){
        for(const m of plain(reply).matchAll(/([\d.]+)\s*([+-])\s*([\d.]+)\s*=\s*([\d.]+)\s*N\s*\/\s*C/g)){
          if(!rounded(m[4]!,Number(m[1])+(m[2]==='+'?1:-1)*Number(m[3]))||!rounded(m[4]!,Math.abs(f.E.x)))return
        }
        for(const m of plain(reply).matchAll(/([\d.]+)\s*N\s*\/\s*C/g)){
          if(![...fields.map(t=>t.e),f.E.x].some(v=>rounded(m[1]!,Math.abs(v))))return
        }
      }
      out.push(step)
    }else out.push({...step,say})
  }
  return out
}
