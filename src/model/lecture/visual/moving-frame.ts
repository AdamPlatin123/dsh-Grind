import type { Inquiry } from '../chalk/types.js'
import type { ScenePart } from '../scene.js'
import type { Step } from '../types.js'
import { normalise,quantities } from './bind-quantity.js'
import { pointer,scene,segment,tag,type Sketch } from './sketch-common.js'
import { wordsOnly } from './sight.js'

const relative=/相对(?:于)?(?:[我你他]们?|自己|乘客|[汽列火小]?(?:车|车厢))/
const up=/(?:竖直|铅直|垂直)(?:朝|往|向)?上|正上方/
const uniform=/匀速|恒速|速度恒定|速度不变/
const noAir=/(?:不计|忽略|不考虑|没有|无)(?:空气的?阻力|风阻|气阻)|(?:空气的?阻力|气阻|风阻)(?:可)?忽略(?:不计)?/
const other=/加速|减速|变速|刹车|制动|停车|转弯|转向|拐弯|反向|转动|坡道|非匀|不(?:再|是|做)?匀|曲线行驶|旋转|圆周|斜面|上坡|下坡|斜抛|斜向|平抛|向下抛|向下扔|向前抛|相对(?:于)?地面[^,。;\n]{0,20}(?:竖直|垂直|向上)|跑步|奔跑|行走|抛两|两个球|两辆|另一个|改[成为]|换成|(?:不(?:能|可|应该?|要|再|是)?|无法|没(?:有)?|未|别)(?:忽略|不计|不考虑)|并非|不是竖直/
type Measure={value:number,label:string}
type Setup={car?:Measure,ball?:Measure,g?:Measure,dir:number}
const same=(a:number,b:number)=>Math.abs(a-b)<1e-9*Math.max(a,b)
function read(raw:string):Setup|undefined {
  const s=normalise(raw).replace(/每秒\s*([+-]?\d+(?:\.\d+)?)\s*米(?!每秒)/gu,'$1 m/s')
    .replace(/每小时\s*([+-]?\d+(?:\.\d+)?)\s*(?:千米|公里)/gu,'$1 km/h')
  const bare=s.replace(/重力加速度/gu,'')
  if(other.test(bare)||/风|气阻|阻力|拖曳/.test(bare.replace(new RegExp(noAir,'gu'),'')))return
  const left=/[向朝往]左|从右到左/.test(s),right=/[向朝往]右|从左到右/.test(s)
  if(left&&right)return
  const setup:Setup={dir:left?-1:right?1:0}
  // Keep each speed with its own subject, even if the throw precedes
  // the vehicle in the sentence. A number with no owner stays unbound.
  for(const clause of s.split(/[。!?;,；\n]/u)){
    for(const n of quantities(clause)){
      if(n.symmetric||n.ambiguous)return
      const gravity=n.symbol==='g'||/重力加速度$/.test(n.label)
      const value=gravity&&!n.rawUnit?Number(n.digits):n.as(gravity?'m/s²':'m/s')
      if(value===undefined||!Number.isFinite(value)||value<=0||n.digits.length>9)return
      const vertical=relative.test(clause)||up.test(clause)||/球|抛|掷|扔/.test(clause)
      const car=uniform.test(clause)||/车速|车[身厢]?(?:以|的?速度|往|向|在|:)|行驶|开动/.test(clause.replace(relative,''))
      if(!gravity&&car===vertical)return
      const key=gravity?'g':vertical?'ball':'car'
      if(setup[key]&&!same(setup[key].value,value))return
      const unit=gravity?'m/s²':/km|千米|公里|kph/.test(n.rawUnit)?'km/h':'m/s'
      setup[key]={value,label:n.digits+' '+unit}
    }
  }
  return setup
}

// The arrows belong to different frames. Put the horizontal arrow on the
// vehicle and only the vertical one on the ball. Neither is a trajectory.
function initial(setup:Setup,q:Sketch) {
  // Same scale when both speeds are known. For extreme ratios the
  // arrowhead needs a minimum length, hence the explicit direction label.
  const scale=setup.car&&setup.ball?Math.min(39/setup.car.value,23/setup.ball.value):0
  const run=scale?Math.max(11,setup.car!.value*scale):32
  const rise=scale?Math.max(11,setup.ball!.value*scale):23
  const x=(v:number)=>setup.dir<0?100-v:v
  const wheel=(name:string,c:number):ScenePart[]=>[
    {id:name,is:'shape',x:x(c),y:52,r:4,look:'bright'},
    {id:name+'Hub',is:'shape',x:x(c),y:52,r:1.15},
  ]
  const outline=[[10,44],[38,44],[45,46],[45,50],[41,51]] as const
  const parts:ScenePart[]=[
    segment('ground',5,56,95,56,{look:'faint'}),
    ...wheel('rear',17),...wheel('front',37),
    segment('floor',x(21),51,x(33),51,{thick:true}),
    segment('tail',x(10),44,x(13),51),segment('screen',x(34),38,x(38),44),
    segment('seat',x(18),39,x(20),44),segment('door',x(23),47,x(27),47,{look:'faint'}),
    ...outline.slice(1).map(([a,b],i)=>segment('body'+i,x(outline[i]![0]),outline[i]![1],x(a),b)),
    pointer('carGround',x(50),48,x(50+run),48),
    {...tag('carLabel',x(Math.max(63,50+run/2)),36,'车相对地面'),note:setup.car?'匀速 '+setup.car.label:'匀速'},
    {id:'ball',is:'shape',x:x(26),y:35,r:3,look:'bright',tone:'mine'},
    pointer('ballCar',x(26),30,x(26),30-rise,{tone:'mine'}),
    {...tag('ballLabel',x(55),17,'球相对车'),note:setup.ball?'竖直向上 '+setup.ball.label:'竖直向上',tone:'mine'},
    pointer('gravity',x(11),16,x(11),33,{thick:false,look:'plain'}),
    tag('down',x(11),10,'重力'),
    tag('conditions',50,64,'无气阻'+(setup.g?' · g='+setup.g.label:'')),
  ]
  return scene(q,'离手时的方向示意 · 匀速行车与竖直上抛',parts)
}

/** Only initial givens can accompany an upcoming prediction. Never pull
 * the horizontal velocity, time or landing position out of a later step. */
export function movingFrame(q:Inquiry,step:Step,id:()=>string):Step|undefined {
  const a=step.do
  if(!q.zh||q.previous||step.beside||step.accent||a&&a.type!=='write'||q.text.length>1600)return
  const text=q.text,line=step.say+'\n'+(a?.text??'')
  if(!/车/.test(text)||!/球/.test(text)||!uniform.test(text)||!up.test(text)||!noAir.test(text)||
     !/抛|掷|扔/.test(text)||!relative.test(text)&&!/车(?:上|里|内|厢)/.test(text)||
     !/车/.test(line)||!/球|抛|扔|掷/.test(line)||wordsOnly(text)||wordsOnly(line))return
  const setup=read(text),spoken=read(line)
  if(!setup||!spoken||setup.dir&&spoken.dir&&setup.dir!==spoken.dir)return
  for(const key of ['car','ball','g'] as const){
    const given=setup[key],said=spoken[key]
    if(said&&(!given||!same(said.value,given.value)))return
  }
  const drawing=initial({...setup,dir:setup.dir||spoken.dir},{id:id(),line,context:[text],models:[],zh:q.zh})
  if(drawing)return a?{...step,beside:drawing}:{...step,do:drawing}
}
