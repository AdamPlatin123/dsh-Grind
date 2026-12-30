import { inviteOf } from '../guess.js'
import { circularAt } from '../physics/mechanics.js'
import { checkModel } from '../physics/registry.js'
import { ActionSchema } from '../schema.js'
import type { ScenePart } from '../scene.js'
import type { AskAction, PlaneVector, Step } from '../types.js'
import { normalise, quantities } from './bind-quantity.js'
import { dot, held, pointer, scene, segment, tag } from './sketch-common.js'
import { wordsOnly } from './sight.js'

type Orbit={radius:number,speed:number,mass:number}
type Axis={x:number,y:number,name:string}
type Position={r:Axis,v?:Axis}
const same=(a:number,b:number)=>Math.abs(a-b)<1e-9
const direction=(a:Axis)=>a.x>0?'右':a.x<0?'左':a.y>0?'上':'下'
const different=/非匀速|不(?:是|再|做)?匀速|变速|加速转|减速|不水平|非水平|竖直(?:平?面|圆)|斜面|倾斜|椭圆|直径|圆锥|松弛|改[成为]|换成|另一个|两个球|两[个只]小球/
const values=(s:string)=>quantities(normalise(s).replace(/每秒\s*([+-]?\d+(?:\.\d+)?)\s*米(?!每秒)/gu,'$1 m/s'))

// Never use the circular simulator's default parameters or display its force readout.
function read(s:string,p:Partial<Orbit>={}):Orbit|undefined {
  const data={...p}
  if(different.test(s))return
  for(const n of values(s)){
    const u=n.dimension
    if(n.symmetric||n.ambiguous||u!=='kg'&&u!=='m'&&u!=='m/s')return
    const key=u==='kg'?'mass':u==='m'?'radius':'speed',v=n.as(u)
    if(v===undefined||!(v>0)||!Number.isFinite(v)||data[key]!==undefined&&!same(data[key],v))return
    if((n.symbol==='r'||/半径$|绳长$/.test(n.label))&&key!=='radius'||
      (n.symbol==='v'||/速度$|速率$/.test(n.label))&&key!=='speed'||(n.symbol==='m'||/质量$/.test(n.label))&&key!=='mass')return
    if(!p.radius&&key==='radius'&&!/半径|绳长|绳.{0,3}长|\br$/i.test(n.label)&&!/^(?:长的?|的)?(?:细|轻)?绳/.test(n.right))return
    data[key]=v
  }
  const {mass,radius,speed}=data
  if(mass&&speed&&radius)return {mass,speed,radius}
}

function axis(a:PlaneVector,p:Orbit):Axis|undefined {
  const {x,y,name}=a
  if(x===undefined||y===undefined||a.combo||a.as==='point'||(x===0)===(y===0))return
  const value=a.from?p.speed:p.radius,unit=a.from?'m/s':'m'
  if(!same(Math.hypot(x,y),value))return
  if(!a.label||(a.from?/半径|绳长|\br\d*\s*=/iu:/速率|速度|\bv\d*\s*=/iu).test(a.label))return
  const numbers=values(a.label)
  if(numbers.length!==1||numbers[0]!.ambiguous||numbers[0]!.symmetric||!same(numbers[0]!.as(unit)??NaN,value))return
  return {x:Math.sign(x),y:Math.sign(y),name}
}

function page(s:string){
  return s.replace(/竖直[朝向往]([上下])方?|水平[朝向往]([左右])方?/gu,(_,v,h)=>'朝纸面'+(v??h)+'方')
    .replace(/(?:变成|变为)朝纸面/gu,'转向纸面')
}

function introduce(s:string,at:Position,dir:string){
  const plain='此时速度和半径垂直，指向纸面'+dir+'方。'
  const term=/速度(?:的?方向)?沿着?(?:这条|圆弧的?|圆的?)?切线[，,]\s*朝纸面[上下左右]方[，,]\s*(?=大小)/
  if(term.test(s)&&!s.slice(0,s.search(term)).includes('切线'))
    return '俯视桌面。'+s.replace(term,plain+'过这一点，沿这个方向的直线叫切线。速度')
  const place=direction(at.r)
  return '俯视桌面，球在圆周最'+place+'端。'+plain+s
}

// Do not translate a gravity question into a direction on the page. The selected
// option must already point from the last ball position back to the centre.
function forceQuestion(a:AskAction,last:Position){
  if(!a.options||!a.answer||a.of||different.test(a.question)||!a.question.includes('绳')||!/拉力|拉.{0,4}力/.test(a.question)||
    !/指向圆心|朝向圆心/.test(a.answer)||/重力|支持力|离开桌面/.test(JSON.stringify(a)))return
  const index=a.options.indexOf(a.answer),out=direction(last.r),inside=direction({...last.r,x:-last.r.x,y:-last.r.y})
  if(index<0||!new RegExp('(?:最|正)'+out).test(a.question)||!new RegExp('[向往朝]'+inside).test(a.answer))return
  const options=a.options.map(page)
  if(new Set(options).size!==options.length||options.every((s,i)=>s===a.options![i]))return
  const changed={...a,question:page(a.question),options,answer:options[index],replies:a.replies?.map(page)}
  if(ActionSchema.safeParse(changed).success)return changed
}

// Distances and speeds have different units. The two radii share one scale,
// the two velocities another. The original numeric plane remains editable.
function companion(p:Orbit,points:Position[]){
  const cx=34,cy=35,r=23,len=19
  const parts:ScenePart[]=[
    {id:'orbit',is:'shape',x:cx,y:cy,r},
    dot('centre',cx,cy),
    tag('origin',cx+(points.some(t=>t.r.x<0)?9:-9),cy+(points.some(t=>t.r.y<0)?-8:8),'圆心 O'),
    tag('view',81,9,'桌面俯视'),
    {...tag('mass',81,24,'小球质量'),note:p.mass+' kg'},
    {...tag('radius',81,41,'半径 r'),note:p.radius+' m'},
    {...tag('speed',81,58,'速率 v'),note:p.speed+' m/s',tone:'mine'},
  ]
  points.forEach(({r:a,v},i)=>{
    const x=cx+r*a.x,y=cy-r*a.y,echo=i<points.length-1
    parts.push(segment('radius'+i,cx,cy,x,y,{thick:true,look:echo?'ghost':'bright'}),
      {id:'ball'+i,is:'shape',x,y,r:2.2,look:echo?'ghost':'bright',tone:'mine'})
    if(!v)return
    const u=x-4*a.x,w=y+4*a.y,b=u+4*v.x,c=w-4*v.y
    parts.push(segment('corner'+i,u,w,b,c),segment('angle'+i,b,c,x+4*v.x,y-4*v.y),
      pointer('velocity'+i,x,y,x+len*v.x,y-len*v.y,{tone:'mine',look:echo?'plain':'bright'}))
  })
  return scene({id:'preview',line:'',context:[],models:['circular'],zh:true},
    '桌面俯视 · 半径和速度分别按各自的单位标示',parts)
}

/** Recover the circle only from a verified horizontal orbit and the teacher's
 * own labelled, axis-aligned vector pairs. No future arrow enters a prior step. */
export function circularViews(source:string,steps:readonly Step[],id:()=>string):Map<number,Step>|undefined {
  const start=steps[0]?.do?.type==='write'?1:0,plane=steps[start]?.do
  if(plane?.type!=='plane'||plane.square||plane.vectors.length!==2||
    !/水平.{0,3}桌面|桌面.{0,3}水平/.test(source)||!/匀速/.test(source)||!/圆周|绕圈|转圈|绕圆/.test(source)||
    !/球/.test(source)||held.test(source)||wordsOnly(source)||
    steps.some(s=>s.beside||s.accent||inviteOf(s.do)!==undefined||held.test(s.say)))return
  const p=read(source)
  if(!p||checkModel({type:'physics',model:'circular',id:plane.id,params:Object.entries(p).map(([key,value])=>({key,value}))}).length)return
  const views=new Map<number,Step>(),points:Position[]=[],names=new Set<string>()
  const first=steps[0]!
  const setup=[source,plane.label,start?first.say:'',first.do?.type==='write'?first.do.text:''].join('\n')
  const stated=[setup,...steps.map(s=>s.say)].join('\n')
  let spin=0
  const put=(i:number,say:string,shown:Position[])=>{
    const beside=companion(p,shown)
    if(beside&&say.length<=400)views.set(i,{...steps[i]!,say,beside})
  }
  for(let i=start;i<steps.length;i++){
    const s=steps[i]!,a=s.do
    if(a?.type==='derive'&&!different.test(s.say))continue
    if(a?.type==='ask'&&i===steps.length-1&&points.at(-1)?.v){
      if(/(?:速度|速率|切线).{0,8}(?:方向|指向|朝|哪)|半径.{0,8}垂直/.test(a.question))return
      const question=forceQuestion(a,points.at(-1)!)
      if(question)views.set(i,{...s,say:page(s.say),do:question})
      break
    }
    if(!read(s.say,p))return
    const arrows=i===start?plane.vectors:a?.type==='vector'&&a.target===plane.id?[a]:undefined
    if(!arrows)return
    for(const arrow of arrows){
      const unit=axis(arrow,p)
      if(!unit||names.has(unit.name))return
      names.add(unit.name)
      const last=points.at(-1)
      if(!arrow.from){
        if(points.length>=2||last&&(!last.v||direction(last.v)!==direction(unit)))return
        points.push({r:unit})
      }else{
        if(!last||last.v||last.r.name!==arrow.from)return
        const handed=last.r.x*unit.y-last.r.y*unit.x
        if(!handed||spin&&handed!==spin||handed>0&&/(?<!逆)顺时针/.test(stated)||handed<0&&/逆时针/.test(stated))return
        const sample=circularAt(p,Math.atan2(last.r.y,last.r.x)*p.radius/p.speed)
        if(!same(handed*sample.vx,unit.x*p.speed)||!same(handed*sample.vy,unit.y*p.speed))return
        spin=handed
        last.v=unit
      }
    }
    const point=points.at(-1)!
    if(i===start&&!point.v)return
    const line=i===start?setup+'\n'+s.say:s.say
    const positions=[...line.matchAll(/(?:最|正)([上下左右])(?:边|方|端|侧)/gu)]
    if((i===start?positions:positions.slice(-1)).some(m=>m[1]!==direction(point.r)))return
    let say=page(s.say)
    if(point.v){
      const dir=direction(point.v)
      if([...line.matchAll(/[朝向往](?:纸面)?([上下左右])/gu)].some(m=>m[1]!==dir))return
      if(i===start)say=introduce(say,point,dir)
    }
    put(i,say,points)
    if(!views.has(i))return
  }
  if(start){
    if(first.do?.type!=='write'||!/圆周|绕圈|转圈|绕圆/.test(first.say)||!read(first.say+'\n'+first.do.text,p))return
    put(0,first.say,[{r:points[0]!.r}])
    if(!views.has(0))return
  }
  const ordered=new Map([...views].sort(([a],[b])=>a-b))
  for(const s of ordered.values())if(s.beside?.type==='scene')s.beside.id=id()
  return ordered
}
