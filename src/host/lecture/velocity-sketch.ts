/** Validate signed input arrows on a static sketch. A belt velocity is
 * relative to the ground. Do not use the stationary-floor friction model. */
import {ActionSchema} from '../../model/lecture/schema.js'
import type {Step} from '../../model/lecture/types.js'
import type {Chalk,Revise} from '../../model/lecture/chalk/types.js'
const topic=/传送(?:皮)?带|输送带|传输带|传动带|(?:匀速|运动|移动)(?:的)?水平(?:平?台|板|支承面)|\b(?:conveyor(?: belt)?|moving (?:belt|walkway|platform|surface)|belt (?:moves?|speed|runs?|travels?))\b/i
const other=/洋流|海洋|大洋|洋底|传送带[式型]|供应链|物流调度|货流|货运量|故障检测|metaphor|ocean|logistics|throughput/i
const surfaceTopic=(text:string)=>topic.test(text)&&!other.test(text)
const moving=/(?:传送|输送|皮|传动|传输)?带(?:子|速|面)?|台面|平台|支承面|conveyor|belt|walkway|platform|surface/gi
const cargo=/小?木[块箱盒]|物块|箱子?|小块|物体|货物|货箱|包裹|积木|滑块|方块|盒子|砖块|初速|v[_ ]?0|block|box|parcel|crate|package|cargo|object/gi
const unsupported=/倾斜|斜面|倾角|坡度|斜坡|加速带|(?:传送带|带面)(?:自身|本身|在|也|向[左右]|开始|一直|做|匀|突然|正在)*(?:加速|减速|变速|突然)|(?:长|长度|离.{0,4}端|距.{0,5}端)\s*(?:[是为=]?\s*)?\d|末端|滑离|离开带|滑出|带上.{0,8}(?:掉落|落下)|弹簧|碰撞|叠放|滚动|拉力|推力|(?:受到|施加|另有).{0,6}(?:外力|拉|推)|\d\s*N(?![a-z/])|incline|tilted|rolling|falls? off|end of the belt|accelerating (?:belt|conveyor)|applied force/i
const number='[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)'
const directions=/(?:向|往|朝)(?:正)?([右左东西])|([右左])(?:行|移|滑|跑|运动)|\b(right|left|east|west)(?:wards?)?\b/gi
type Key='surface'|'vx'|'m'|'mu'|'g'|'duration'
type Values=Partial<Record<Key,number>>
const text=(s:string)=>s.normalize('NFKC').replace(/[−–]/g,'-').replace(/[，、；。！？;!?]/g,',')
  .replace(/千克|公斤/g,'kg').replace(/克(?!服)/g,'g')
  .replace(new RegExp('每秒\\s*('+number+')\\s*(厘米|米)','g'),(_,v,d)=>v+(d==='米'?'m/s':'cm/s'))
  .replace(/千米每小时|公里每小时|千米\/小时|公里\/小时/g,'km/h')
  .replace(/厘米每秒|厘米\/秒/g,'cm/s').replace(/米每秒|米\/秒/g,'m/s')
  .replace(/(?:秒钟?|seconds?\b|secs?\b)/gi,'s').replace(/m\s*\/\s*s/gi,'m/s').replace(/N\s*\/\s*kg/gi,'N/kg')
  .replace(/\\mu\b/gi,'μ').replace(/\$/g,'').replace(/\.(?=\s+[A-Za-z])/g,', ')
const last=(s:string,pattern:RegExp)=>[...s.matchAll(pattern)].at(-1)?.index??-1
const who=(s:string):'surface'|'vx'|undefined=>{
  const belt=last(s,moving),body=last(s,cargo)
  return belt<0&&body<0?undefined:belt>body?'surface':'vx'
}
const signs=(phrase:string):number[]=>[...phrase.matchAll(directions)].map(m=>/左|西|left|west/i.test(m[1]??m[2]??m[3]!)?-1:1)
const near=(a:number,b:number)=>Math.abs(a-b)<=16*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b))
function read(source:string) {
  const s=text(source)
  const data:Values={}
  let uncertain=unsupported.test(s)||/向左为正|left (?:as )?positive|比.{0,5}(?:慢|快)\s*\d/i.test(s)
  const set=(k:Key,v:number)=>{
    if(!Number.isFinite(v)||data[k]!==undefined&&!near(v,data[k]!))uncertain=true
    else data[k]=v
  }
  const take=(key:Key,re:RegExp,factor=1)=>{
    for(const match of s.matchAll(re))set(key,Number(match[1])*factor)
  }
  take('m',new RegExp('('+number+')\\s*(?:kg\\b|kilograms?\\b)','gi'))
  take('m',new RegExp('('+number+')\\s*g\\b(?!\\s*(?:[=:取为]|is))','gi'),.001)
  take('g',new RegExp('(?:重力加速度|(?<![a-zA-Z])g\\b|gravity)\\s*(?:取值|取|为|是|=|:|is|of|改成|改为|换成|变为|to)*\\s*('+number+')','gi'))
  take('mu',new RegExp('(?:(?<!静)(?:动|滑动)?摩擦(?:因数|系数)|μ_?k?|\\\\?mu_?k?\\b|(?:kinetic )?friction coefficient|coefficient of (?:kinetic )?friction)\\s*(?:取|为|是|=|:|is|of|改成|改为|换成|变为|to)*\\s*('+number+')','gi'))
  if(/光滑|无摩擦|没有摩擦|忽略摩擦|不计摩擦|frictionless|no friction/i.test(s))set('mu',0)
  take('duration',new RegExp('('+number+')\\s*s(?![a-z0-9²^/])','gi'))
  const speed=new RegExp('('+number+')\\s*(cm/s|km/h|m/s|met(?:re|er)s? per s)(?![a-z0-9²^/])','gi')
  const matches=[...s.matchAll(speed)]
  for(const [i,v] of matches.entries()){
    const pos=v.index!,start=i?matches[i-1]!.index!+matches[i-1]![0].length:0
    const prefix=s.slice(start,pos),suffix=s.slice(pos+v[0].length,matches[i+1]?.index)
    const before=prefix.split(/,|以及|但是|而|while\b|\band\b/i)
    const left=before.at(-1)!
    const right=suffix.split(/,|以及|但是|而|while\b|\band\b/i)[0]!
    const role=who(left)??who(prefix)??who(right)
    if(!role||/(?:相对(?:于)?|对着)(?:传送带|皮带|带面|带子|物块|木块)|relative to (?:the )?(?:belt|block)/i.test(left+right)){
      uncertain=true
      continue
    }
    const raw=Number(v[1]),vel=raw*(v[2]!.toLowerCase()==='km/h'?1/3.6:v[2]!.toLowerCase()==='cm/s'?.01:1)
    const local=/放上|放在|滑上|置于/.test(left)&&!who(left)&&who(right)?right:left+' '+right
    const continuation=before.at(-2)??''
    const dir=signs(local)
    // A short direction after a pause still describes this speed. Stop
    // before a new subject or another quantity.
    const after=suffix.split(',')[1]?.trim()
    if(!dir.length&&after&&/^(?:也|还是|同样)?(?:向|往|朝)[左右东西](?:走|跑|运动|滑动)?$/.test(after))dir.push(...signs(after))
    if(!dir.length&&who(continuation)===role)dir.push(...signs(continuation))
    if(!dir.length&&role==='vx'&&data.surface&&/同向|方向相同|相反方向|反向|方向相反|same direction|opposite direction/i.test(local)){
      dir.push(Math.sign(data.surface)*(/同向|方向相同|same direction/i.test(local)?1:-1))
    }
    if(vel!==0&&(new Set(dir).size>1||dir.length&&/^[+-]/.test(v[1]!)&&Math.sign(vel)!==dir[0]))uncertain=true
    else if(!vel||dir.length||/^[+-]/.test(v[1]!))set(role,dir.length?Math.abs(vel)*dir[0]!:vel)
    else uncertain=true
  }
  for(const match of s.matchAll(/(?:由|从|初始|原来|开始时|刚放上时|初始时|改成|改为)?静止|初速(?:度)?[是为=:]*零|at rest|from rest|stationary/gi)){
    const prefix=s.slice(0,match.index).split(/,|而|while\b|\band\b/i).at(-1)!
    const after=s.slice(match.index!+match[0].length).split(/,|而|while\b|\band\b/i)[0]!
    if(/最终|会不会|相对|能否|会|最后|何时|什么时候|when |does |relative/i.test(prefix))continue
    const role=who(prefix)??who(after)??(/(?:从|由|初始)静止|from rest/i.test(match[0])?'vx':undefined)
    if(role)set(role,0)
  }
  if(data.surface!==undefined&&/刚放上.{0,6}同速|初(?:始|速度).{0,8}同速|initially (?:moves? )?with the belt/i.test(s))set('vx',data.surface)
  return {data,uncertain}
}

/** A complete ordinary scene occasionally arrives in the motion envelope.
 * Translate only the original named primitives; don't invent a force vector,
 * infer a hidden answer, or convert a real physics object to a sketch. */
function signedArrows(a:Chalk,topic:string,said:string){
  if(!surfaceTopic(topic)||!/(?:水平|horizontal)/i.test(topic)||!/(?:一直|匀速|恒速|恒定|constant|steady)/i.test(topic))return false
  const given=read(topic),now=read(said)
  if(given.uncertain||now.uncertain)return false
  const v=given.data
  if(!v.m||v.m<0||!v.g||v.g<0||v.mu===undefined||v.mu<0||!v.vx||!v.surface)return false
  if(!Object.entries(v).every(([k,x])=>near(x,now.data[k as Key]??NaN)))return false
  const arrows=a.parts.filter(p=>p.arrow===true)
  if(arrows.length!==2||near(v.surface,v.vx))return false
  const expect=new Set([v.surface,v.vx])
  const byId=new Map<string,number>()
  for(const p of arrows){
    if(p.kind!=='line'||p.y===undefined||p.y2!==p.y||typeof p.x!=='number'||typeof p.x2!=='number'||typeof p.text!=='string')return false
    const t=text(p.text),sign=Math.sign(p.x2-p.x)
    const m=t.match(/(?<![.\d])([+-]?\d+(?:\.\d+)?)\s*m\/s(?!\w)/i)
    if(!m||!sign||signs(t).some(s=>s!==sign)||sign<0&&t.includes('→')||sign>0&&t.includes('←'))return false
    const speed=Math.abs(Number(m[1]))*sign
    const role=who(t)
    byId.set(p.id,speed)
    if(!expect.delete(speed)||role&&!near(speed,v[role]!)||/^[+-]/.test(m[1]!)&&Number(m[1])!==speed)return false
  }
  const labels=a.parts.filter(p=>!p.arrow).flatMap(p=>[p.text,p.note]).filter(Boolean).join('，')
  const marked=read(labels)
  if(marked.uncertain||!Object.entries(marked.data).every(([k,x])=>near(x,v[k as Key]??NaN)))return false
  return {byId,belt:v.surface,box:v.vx,data:v}
}

const primitive=({kind,...p}:Chalk['parts'][number])=>({...p,is:kind==='block'?'box':kind})

/** A scene block is a connector with free hands. Use a four-sided shape
 * with its own label so the base sits on the belt at every display scale.
 * Both arrows share one origin and the same metres-per-second scale. */
function layout(a:Chalk,v:Exclude<ReturnType<typeof signedArrows>,false>){
  const boxes=a.parts.filter(p=>p.kind==='box'||p.kind==='block')
  const floors=a.parts.filter(p=>p.kind==='line'&&!p.arrow)
  const box=boxes[0],floor=floors[0]
  if(!box||boxes.length!==1||!floor||floors.length!==1||floor.y!==floor.y2||
    a.parts.some(p=>p.on||p.from||p.to||p.by||p.hands||p.around||p.kind==='shape')||
    typeof box.text!=='string'||a.parts.filter(p=>p.kind==='text').length>1)return
  const top=41,half=10,centre={x:20,y:top-half}
  const bothPositive=v.belt>0&&v.box>0,bothNegative=v.belt<0&&v.box<0
  const x=bothPositive?40:bothNegative?90:65
  const scale=(bothPositive||bothNegative?50:25)/Math.max(Math.abs(v.belt),Math.abs(v.box))
  const shell=Array.from({length:a.parts.length+1},(_,i)=>'outline'+i).find(id=>!a.parts.some(p=>p.id===id))
  const parts=a.parts.map(p=>{
    const speed=v.byId.get(p.id)
    if(speed!==undefined){
      const y=speed===v.belt?50:28
      return {...primitive(p),x,x2:x+speed*scale,y,y2:y}
    }
    if(p===box)return {...primitive(p),is:'text',...centre}
    if(p===floor)return {...primitive(p),x:5,x2:95,y:top,y2:top}
    // Drop a duplicated velocity caption only if the annotated quantities
    // are already next to their arrows and the crate shows its own mass.
    if(typeof p.text==='string'&&typeof p.note==='string'&&typeof box.note==='string'){
      const given=read(p.text).data,extra=read(p.note).data
      if(given.vx===v.box&&given.surface===v.belt&&Object.keys(given).length===2&&
        v.data.m===read(box.note).data.m&&extra.m===v.data.m&&extra.mu===v.data.mu&&extra.g===v.data.g&&
        Object.keys(extra).length===3&&/m\s*=.*kg/.test(p.note)){
        const label=p.note.replace(/m\s*=\s*[\d.]+\s*kg\s*[,，;；·]?\s*/,'').trim()
        if(label)return {...primitive(p),text:label,note:undefined,x:50,y:10}
      }
    }
    return {...primitive(p),x:50,y:10}
  })
  return [{id:shell,is:'shape',...centre,sides:4,turn:45,r:half*Math.SQRT2},...parts]
}
export function recoverSketch(steps:Step[],topic:string):Step[] {
  const first=steps[0],a=first?.do
  if(!first||a?.type!=='chalk'||a.domain!=='motion'||a.at!==undefined||a.guess||a.example||a.vars||a.track||a.focus||
     !a.parts.every(p=>['line','block','box','text'].includes(p.kind)))return steps
  const arrows=signedArrows(a,topic,first.say)
  const parts=arrows&&layout(a,arrows)
  if(!parts)return steps
  const canvas=ActionSchema.safeParse({type:'scene',id:a.id,label:a.title,parts})
  if(!canvas.success)return steps
  const known=new Set(a.parts.map(p=>p.id))
  let annotated=false
  const out:Step[]=[{...first,do:canvas.data}]
  for(const step of steps.slice(1)){
    const p=step.do
    if(!p||!('target' in p)||p.target!==a.id){out.push(step);continue}
    if(p.type!=='revise'||!annotation(p,known)||annotated||p.add?.length!==1||p.add[0]?.id===parts[0]?.id)return steps
    annotated=true
    const add=p.add.map(part=>({...primitive(part),x:50,y:62,...(p.focus?.includes(part.id)?{look:'bright'}:{})}))
    const change=p.focus?.filter(id=>known.has(id)).map(id=>({id,look:'bright'}))
    const grown=ActionSchema.safeParse({type:'grow',target:a.id,add,change})
    if(!grown.success)return steps
    for(const part of add??[])known.add(part.id)
    out.push({...step,do:grown.data})
  }
  return out
}

function annotation(p:Revise,known:Set<string>){
  return !p.set&&!p.drop&&p.at===undefined&&!p.compare&&!p.vars&&!p.track&&!p.title&&
    !!p.add?.length&&p.add.every(k=>k.kind==='text'&&!known.has(k.id))&&
    !p.focus?.some(id=>!known.has(id)&&!p.add?.some(k=>k.id===id))
}
