import { checkGrow,rectOf,type ScenePart } from '../scene.js'
import type { Step } from '../types.js'
import { normalise,quantities } from './bind-quantity.js'
import { held,tag } from './sketch-common.js'
import { wordsOnly } from './sight.js'

type Result={steps:Step[],details:string[],issue?:{step:number,message:string}}
const other=/不水平|非水平|不平整|斜面|斜[推向]|角度|倾斜|竖直|向上|向下|滑动摩擦|已经滑|正在滑|光滑|不静止|加速|传送带|另一个|两个箱|两个力|绳|弹簧|拉力|还[受有]|换成|改[成为]/
const maximum=/上限|最大|最多|至多|极限/
const assumed=/假设|假如|如果|要是|若|设成|设为/
const dir=(s:string)=>{
  const names=new Set([...s.matchAll(/[朝往向](?:正)?([左右])/gu)].map(m=>m[1]))
  return names.size===1?names.has('右')?1:-1:0
}
const read=(s:string)=>quantities(normalise(s))
const only=(s:string,unit:'N'|'kg',value:number)=>{
  const numbers=read(s),n=numbers[0]
  return numbers.length===1&&!!n&&!n.symmetric&&!n.ambiguous&&n.as(unit)===value
}

// Repeating the upper bound in a question is not a third horizontal load.
function givens(s:string){
  if(other.test(s)||!/(?:箱子?|木块|物块)/.test(s)||!/静止|不动/.test(s)||
    !/水平(?:的)?(?:地面|面|桌面)/.test(s)||!/摩擦/.test(s)||!maximum.test(s))return
  let mass=0,push=0,limit=0
  const trials:number[]=[]
  for(const n of read(s)){
    if(n.symmetric||n.ambiguous)return
    const before=n.left.split(/[,;。?!；\n]/u).at(-1)??''
    if(n.dimension==='kg'&&!mass){mass=n.as('kg')!;continue}
    const value=n.as('N')
    if(value===undefined||value<=0||!Number.isFinite(value))return
    if(maximum.test(before)&&/摩擦/.test(before+n.right.slice(0,6))&&!limit)limit=value
    else if(/推/.test(before)&&!push)push=value
    else if(/摩擦/.test(before)&&/问|猜|以为|反应|吗|[?？]|是不是/.test(before+n.right))trials.push(value)
    else return
  }
  const sign=dir(s)
  if(mass>0&&Number.isFinite(mass)&&sign&&push>0&&push<limit&&trials.every(v=>v===limit))return {mass,push,limit,sign}
}

/** Only re-layout an authored two-stage horizontal force diagram. The
 * first scene shows the applied force and a capacity, never the answer.
 * The dashed counterfactual is still added by the teacher's later grow. */
export function staticPush(topic:string,steps:readonly Step[]):Result|undefined {
  const [first,next,hyp,compare]=steps
  const board=next?.do,edit=hyp?.do
  if(first?.do?.type!=='write'||!next||!hyp||board?.type!=='scene'||edit?.type!=='grow'||edit.target!==board.id||
    edit.clear||edit.spread||edit.change?.length||edit.add?.length!==2||board.parts.length!==4||
    wordsOnly(topic)||held.test(topic)||steps.some(s=>s.beside||s.accent||s.do&&'guess' in s.do&&s.do.guess)||
    steps.slice(3).some(s=>s.do?.type==='grow'&&s.do.target===board.id))return
  const q=givens(topic),said=givens(first.say),written=givens(first.do.text)
  if(!q||!said||!written)return
  const {mass,push,limit,sign}=q
  const fail=(step:number,message:string):Result=>({steps:steps.slice(),details:[],issue:{step,message}})
  if([said,written].some(p=>p.mass!==mass||p.limit!==limit||p.push!==push||p.sign!==sign))
    return fail(1,'Keep the mass, maximum static friction and horizontal push from the question. The maximum is a bound, not the current friction.')
  const floor=board.parts.find(p=>p.is==='line'&&!p.arrow)
  const crate=board.parts.find(p=>p.is==='box')
  const applied=board.parts.find(p=>p.is==='line'&&p.arrow)
  const label=board.parts.find(p=>p.is==='text')
  const guess=edit.add.find(p=>p.is==='line'&&p.arrow)
  const note=edit.add.find(p=>p.is==='text')
  const all=board.parts.concat(edit.add),ids=new Set(all.map(p=>p.id))
  if(!floor||!crate?.text||!applied||!label?.text||!guess||!note?.text||ids.size!==all.length||
     all.some(p=>p.by||p.on||p.from||p.to||p.about||p.around||p.look==='gone'||p.is==='line'&&p.text)||
     floor.y===undefined||floor.y!==floor.y2||floor.x===undefined||floor.x2===undefined||
     applied.y===undefined||applied.y!==applied.y2||guess.y===undefined||guess.y!==guess.y2||
     !/静止|没动|不动/.test(next.say)||!/推/.test(next.say+label.text)||
     !assumed.test(hyp.say)||!/摩擦/.test(hyp.say)||!assumed.test(note.text)&&!/[?？]/.test(note.text))return
  if(!only(crate.text,'kg',mass)||!only(next.say,'N',push)||!only(label.text,'N',push)||dir(next.say)!==sign||dir(label.text)!==sign)
    return fail(2,'Use only the given horizontal push here. Its value, direction and the mass on the box must agree with the question.')
  const trial=hyp.say.split(/[。！？；]|因为|由于/u)[0]!
  if(!only(hyp.say,'N',limit)||!only(note.text,'N',limit)||dir(note.text)!==-sign||dir(trial)!==-sign)
    return fail(3,'Show the assumed maximum opposite the specified push, explicitly as a hypothesis.')
  const fresh=(name:string)=>{
    let id=name
    for(let n=2;ids.has(id);n++)id=name+n
    ids.add(id)
    return id
  }
  // The original box card has a fixed pixel height. A square in the scene's
  // own units stays on the floor at every width and leaves room for the origin.
  const cx=(floor.x+floor.x2)/2,ground=floor.y,y=ground-7
  const span=Math.abs(floor.x2-floor.x)/2-2,scale=span/limit
  if(span<35||scale*push<18||ground<40||ground>54)return
  const side=sign*31
  const parts:ScenePart[]=[
    floor,
    {id:crate.id,is:'shape',x:cx,y:ground-14,r:14*Math.SQRT2,sides:4,turn:45},
    {...tag(fresh('load'),cx,ground-19,crate.text),note:'静止'},
    {id:fresh('origin'),is:'shape',x:cx,y,r:1.2,look:'bright'},
    {id:applied.id,is:'line',x:cx,y,x2:cx+sign*push*scale,y2:y,arrow:true,look:'plain'},
    {...tag(label.id,cx+side,ground-20,'推力'),note:push+' N 向'+(sign>0?'右':'左')},
    tag(fresh('capacity'),cx,ground+10,'地面最多可提供 '+limit+' N 摩擦力'),
  ]
  const add:ScenePart[]=[
    {id:guess.id,is:'line',x:cx,y,x2:cx-sign*span,y2:y,arrow:true,look:'ghost',tone:'mine'},
    {...tag(note.id,cx-side,ground-20,'假设摩擦'),note:limit+' N 向'+(sign>0?'左':'右'),tone:'mine'},
  ]
  for(const p of parts.concat(add))if(p.is==='text'){
    const box=rectOf(p,{x:p.x!,y:p.y!},2.4)
    if(box.x<0||box.x+box.w>100||box.y<0||box.y+box.h>70||p.x!==cx&&box.w/2+15>Math.abs(side))return
  }
  if(checkGrow([],{add:parts}).length||checkGrow(parts,{add}).length)return
  const out=steps.slice()
  out[0]={...first,beside:{...board,label:'静止的箱子 · 水平推力和地面摩擦力的上限',parts}}
  out[1]={...next,do:{type:'show',target:board.id}}
  const say=hyp.say.replace(/因为(?:地面|摩擦力?).{0,6}总(?:是|会).{0,10}[朝往向]([左右])(?:走|移|动|滑)/u,
    '因为物体有相对地面向'+(sign>0?'右':'左')+'滑动的趋势')
  out[2]={...hyp,say:/虚线/.test(say)?say:'虚线只表示一种假设。'+say,do:{...edit,add}}
  if(out[2].say.length>400)return
  const bars=compare?.do
  if(compare&&bars?.type==='bars'&&bars.items.some(p=>/摩擦/.test(p.label))){
    const pair=bars.items.find(p=>/摩擦/.test(p.label)),force=bars.items.find(p=>/推/.test(p.label))
    if(!pair||!force||bars.items.length!==2||!/^(?:N|牛顿?)$/.test(bars.unit??'')||!assumed.test(pair.label))return
    if(pair.value!==limit||force.value!==push||dir(pair.label)!==-sign||dir(force.label)!==sign||
      read(pair.label).length&&!only(pair.label,'N',limit)||read(force.label).length&&!only(force.label,'N',push))
      return fail(4,'The bars must compare the stated push against the hypothetical maximum on the other side, in newtons.')
    out[3]={...compare,do:{...bars,label:'假设摩擦力达到上限时的水平受力比较'}}
  }
  return {steps:out,details:['Moved the same box to the initial conditions. Both horizontal arrows share an origin and scale. The dashed maximum is hypothetical and appears only with its grow.']}
}
