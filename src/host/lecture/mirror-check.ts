import { checkGrow,rectOf,type ScenePart } from '../../model/lecture/scene.js'
import { normalise } from '../../model/lecture/visual/bind-quantity.js'
import { held,segment,tag } from '../../model/lecture/visual/sketch-common.js'
import type { Step } from '../../model/lecture/types.js'

type Result={steps:Step[],details:string[],issue?:{step:number,message:string}}
type Line=ScenePart&{is:'line',x:number,y:number,x2:number,y2:number}
const straight=(p:ScenePart):p is Line=>p.is==='line'&&p.x!==undefined&&p.y!==undefined&&p.x2!==undefined&&p.y2!==undefined
const near=(a:number,b:number)=>Math.abs(a-b)<1e-7
const top=(p:Line)=>Math.min(p.y,p.y2)
const bottom=(p:Line)=>Math.max(p.y,p.y2)
const vertical=(p:Line)=>near(p.x,p.x2)&&p.y!==p.y2

// Chinese spoken heights include forms such as “一米多” (not a datum) and
// “1 米 72”. Only take an explicit height belonging to a named body point.
function heights(s:string){
  const fields=normalise(s).matchAll(/(身高|头顶|眼睛|眼高|视线高度)(?:离地面?|距地面?|的?高度|高|有|为|是|[=: ]|约)*\s*(\d+(?:\.\d+)?)\s*(厘米|公分|米|cm|m)(?:\s*(\d{1,2})\s*(厘米|公分|cm)?)?(?![\d.a-z])/gu)
  const found=[...fields].map(([,what,v,u,cm,unit])=>{
    const metres=u==='m'||u==='米'
    const value=cm&&(!metres||v!.includes('.'))?NaN:Number(v)/(metres?1:100)+(cm?Number(cm)/(unit||cm.length===2?100:10):0)
    return {eye:/眼|视线/.test(what!),value}
  })
  if(found.length!==2||found[0]!.eye===found[1]!.eye)return
  const head=found.find(f=>!f.eye)!.value,eye=found.find(f=>f.eye)!.value
  if(head>eye&&eye>0&&Number.isFinite(head))return {head,eye}
}

function nameplate(p:ScenePart){
  if(p.is!=='text'||!p.text||p.note)return
  const label=/^(头顶|身高|眼睛|眼高)(?:离地面?)?\s*[:=]?\s*(\d+(?:\.\d+)?\s*(?:米|厘米|cm|m))$/.exec(normalise(p.text))
  if(!label)return
  return {...p,text:label[1]!,note:label[2]!.replace(/\s+/gu,'').replace('厘米','cm').replace('米','m')}
}

// Repair only a side view of a standing observer whose two construction
// lines are already anchored to their own eye and the corresponding image.
// Keep each measurement, coordinate, board target and prediction intact.
export function mirrorCheck(steps:readonly Step[],topic:string):Result|undefined{
  if(held.test(topic)||!/平面镜/.test(topic)||!/竖直|垂直地面/.test(topic)||/倾斜|斜放|两面|转动|旋转|透镜|弯腰|踮脚|另一个|改为|换成/.test(topic))return
  const given=heights(topic)
  const first=steps.findIndex(s=>s.do?.type==='scene')
  const scene=steps[first]?.do
  if(!given||scene?.type!=='scene'||steps.some((s,i)=>s.beside||s.accent||s.do&&'guess' in s.do&&s.do.guess||
      s.do?.type==='ask'&&i!==steps.length-1||s.do?.type==='scene'&&i!==first))return
  const fail=(i:number,message:string):Result=>({steps:steps.slice(),details:[],issue:{step:i+1,message}})
  const base=scene.parts,lines=base.filter(straight),upright=lines.filter(vertical)
  const dots=base.filter(p=>p.is==='shape'),eye=dots[0]
  const labels=base.map(nameplate).filter(p=>p!==undefined)
  if(lines.length!==3||upright.length!==2||dots.length!==1||!eye||eye.x===undefined||eye.y===undefined||
     !eye.r||eye.r>3||eye.sides||labels.length!==2||base.length!==lines.length+labels.length+1)return
  const body=upright.find(p=>near(p.x,eye.x!)),mirror=upright.find(p=>p!==body)
  if(!body||!mirror||near(body.x,mirror.x))return
  const x=body.x,m=mirror.x,z=2*m-x,head=top(body),foot=bottom(body),e=eye.y
  const dir=Math.sign(m-x),gap=Math.abs(m-x)
  if(!(head<e&&e<foot)||!lines.some(p=>near(p.y,foot)&&near(p.y2,foot)&&
      Math.min(p.x,p.x2)<=Math.min(x,m)&&Math.max(p.x,p.x2)>=Math.max(x,m)))return
  const tagged=heights(labels.map(p=>p.text+' '+p.note).join('，'))
  const spoken=heights(steps[first]!.say)
  if(!tagged)return
  if(spoken&&(!near(spoken.head,given.head)||!near(spoken.eye,given.eye))||
     !near(tagged.head,given.head)||!near(tagged.eye,given.eye)||!near((foot-e)*given.head,(foot-head)*given.eye))
    return fail(first,'Keep the labelled head and eye heights from the question. Both must use the same vertical scale measured from the floor.')
  const additions:{i:number,line:Line}[]=[]
  for(const [i,{do:a}] of steps.entries()){
    if(!a||!('target' in a)||a.target!==scene.id||a.type==='show')continue
    if(i<=first||a.type!=='grow'||a.change?.length||a.clear||a.spread||!a.add?.length||!a.add.every(straight))return
    for(const line of a.add)additions.push({i,line})
  }
  const image=additions.find(t=>vertical(t.line))
  if(!image||additions.length!==3||image!==additions[0]||additions.slice(1).some(t=>vertical(t.line))||
    !/像|镜[子面]?后|对称/.test(steps[image.i]!.say+' '+(image.line.note??'')))return
  const all=base.concat(additions.map(t=>t.line))
  if(all.some(p=>p.by||p.from||p.to||p.about||p.around||p.on||p.look==='gone'||p.is==='line'&&(p.arrow||p.text)))return
  if(!near(image.line.x,z)||!near(top(image.line),head)||!near(bottom(image.line),foot))
    return fail(image.i,'The image must be the reflection of this person across the vertical mirror. Check its distance, head and feet.')
  const names=new Set(all.map(p=>p.id))
  if(names.size!==all.length)return
  const fresh=(base:string)=>{
    let key=base
    for(let n=2;names.has(key);n++)key=base+n
    names.add(key)
    return key
  }
  const result=steps.slice()
  const anchor=dir===1?x/2:(100+x)/2
  // Leave text outside the ray fan, with separate lines for each measured value.
  const y=Math.max(9,head-3)
  const notes=labels.map(p=>({...p,x:anchor,y:/眼/.test(p.text)?Math.max(y+18,e):y}))
  for(const p of notes){
    const r=rectOf(p,p,2.4)
    if(r.x<0||r.x+r.w>100||r.y<0||r.y+r.h>=foot||r.w/2+2>Math.abs(anchor-x))return
  }
  const parts=base.map(p=>notes.find(tag=>tag.id===p.id)??p)
  // Mark the two vertical lines in the empty wedge behind the mirror.
  const mid=e+(foot-e)/4
  if(gap>=32&&foot-e>=40&&z>1&&z<99)
    parts.push(tag(fresh('surface'),m+dir*gap/4,mid,'镜面'))
  const label=scene.label?.replace(/[（(][^()（）]*格[^()（）]*[）)]/gu,'').trim()
  result[first]={...steps[first]!,do:{...scene,parts,label:label&&label.length<22&&!/格|比例/.test(label)?
    label+'（高度按比例，水平距离仅示意）':'竖直平面镜前的人（高度按比例，水平距离仅示意）'}}
  const stages=new Map<number,ScenePart[]>()
  const add=(i:number,...p:ScenePart[])=>stages.set(i,[...stages.get(i)??[],...p])
  add(image.i,{...image.line,look:'faint',thick:false})
  if(parts.length>base.length)add(image.i,tag(fresh('reflection'),z-dir*gap/4,mid,'像'))
  const seen=new Set<number>()
  for(const {i,line} of additions.slice(1)){
    const forward=near(line.x,x)&&near(line.y,e)&&near(line.x2,z)
    const reverse=near(line.x2,x)&&near(line.y2,e)&&near(line.x,z)
    if(!forward&&!reverse)return
    const end=forward?line.y2:line.y
    if(!near(end,head)&&!near(end,foot))return fail(i,'Connect the eye to the matching head or foot of the image.')
    const high=near(end,head),from=high?head:foot
    const subject=high?/头顶|头部/:/脚|足底/
    if(!subject.test(steps[i]!.say)||held.test(steps[i]!.say)||seen.has(from))return
    seen.add(from)
    const hit=e+(from-e)*(m-x)/(z-x)
    if(hit<top(mirror)||hit>bottom(mirror))return fail(i,'This sight line misses the mirror. Check the mirror extent before showing the reflection.')
    // The teacher may explain the bent path while introducing the image,
    // then connect the eye to that image on the following beat.
    const cue=steps[image.i]!.say
    const early=!held.test(cue)&&subject.test(cue)&&!(high?/脚|足底/:/头顶|头部/).test(cue)&&/光/.test(cue)&&/反射|返回|折回|拐进|照进/.test(cue)&&/眼/.test(cue)
    const real=early?image.i:i
    add(real,segment(fresh('incoming'),x,from,m,hit,{tone:'mine'}),
      segment(fresh('reflected'),m,hit,x,e,{tone:'mine'}))
    add(i,{...line,x:m,y:hit,x2:z,y2:from,thick:false,look:'ghost',tone:'mine'})
  }
  let shown=parts
  if(checkGrow([],{add:parts}).length)return
  for(const [i,add] of stages){
    const s=steps[i]!,a=s.do
    if(a?.type!=='grow'||checkGrow(shown,{add}).length)return
    const say=i===additions[1]!.i&&!/虚线/.test(s.say)?s.say+'镜前的橙色实线是光走过的路，镜后的虚线只表示往回延长的方向。':s.say
    if(say.length>400)return
    result[i]={...s,say,do:{...a,add}}
    shown=shown.concat(add)
  }
  return {steps:result,details:['Checked the labelled heights and image symmetry. Traced the reflected light to the eye and dashed only the extensions behind the mirror.']}
}
