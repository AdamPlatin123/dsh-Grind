import type {Action} from '../types.js'
import {approachingPole,radialField,springPhase} from './bjtguide-field-scenes.js'

const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
const visual=/看|画|绘|图|标出|观察|箭头|曲线|示意|示出|展示|沿着|\b(draw|sketch|show|plot|graph|trace|diagram|look|arrows?|illustrate|visualize|observe)\b/
const declined=/(?:不必|不用|不要|无需|不需要|先不|暂不|别|禁止|没法|无需再).{0,6}(?:画|看|绘|图|标|展示)|下(?:次|一[步节讲])|翻译|拼写|这个词|术语|定义|怎么读|叫什么|不正确|错误|画错|\b(?:no need|do not|don't|without|skip|avoid|translate|spelling|definition|next time|incorrect|wrong)\b/

// 标题可提供对象或正负号，但不能把邻句中的作图任务挪到当前句。
// 这些示意图没有题给数值的刻度。保留位置零点与四分之一周等无量纲表述。
function specified(s:string){
  const rest=s.replace(/第\s*\d+\s*[课节章题讲]|(?:chapter|lesson|section|exercise)\s*\d+|x\s*=\s*0(?![\d.])|(?:t|π|pi)\s*\/\s*[24]\b/gi,'')
  return /\d|[一二三四五六七八九十百千万两半]+\s*(?:千克|公斤|克|牛顿|厘米|毫米|米|秒|赫兹|库仑|微库|纳库|特斯拉|匝|度|根|条|圈)|[=≈]|初相|初始|初速|静止释放|由静止|从.{0,8}(?:端点|最左|最右|平衡位置).{0,3}开始|\binitial(?:ly)?\b|released from rest|starts? (?:from|at)/.test(rest)
}

function harmonic(s:string,line:string,models:readonly string[]){
  if(!models.includes('spring')&&!/弹簧|\bspring\b/.test(s))return false
  if(!/位移|\bdisplacement\b|x\s*\(\s*t\s*\)/.test(line)||!/速度|\bvelocity\b|v\s*\(\s*t\s*\)/.test(line))return false
  if(!/曲线|图|相位|随时间|过.{0,3}平衡|\b(?:plot|graph|curves?|phase|against time|over time|equilibrium)\b/.test(line))return false
  const conditions=s.replace(/(?:无|没有|忽略|不计)(?:空气)?(?:阻尼|阻力|摩擦力?)|\b(?:undamped|frictionless|no damping|without damping)\b/g,'')
  if(/阻尼|摩擦|阻力|衰减|受迫|驱动|共振|非线性|非简谐|耦合|摆|碰撞|弹簧秤|测力计|damp|friction|drag|decay|forced|driven|non[- ]?linear|coupled|pendulum/.test(conditions))return false
  if(/加速度|相图|相平面|相轨迹|速度.{0,2}随位移|速度.{0,2}滞后|位移.{0,2}超前|同相|反相|acceleration|phase (?:portrait|plane|space)|velocity (?:vs\.?|versus|lags) displacement|in phase|opposite phase/.test(s))return false
  return !/平衡(?:位置|点)?.{0,6}速[率度](?:为零|最小)|端点.{0,5}速[率度]最大|speed (?:is )?(?:zero|minimal) at equilibrium/.test(s)
}

function pointCharge(s:string,line:string){
  if(!/电场线|场线|电场(?:强度)?的?方向|电场.{0,5}箭头|field (?:lines?|direction|arrows?)|direction of (?:the )?(?:electric )?field/.test(line))return
  if(!/点电荷|\bpoint charge\b/.test(s))return
  if(/偶极|电荷对|[二两双多各几三四五六七八九十](?:个|颗|粒|枚|[正负]?点?电荷)|一对|正负|异号|同号|另一个|试探|导体|平板|电势|叠加|匀强|磁场|dipole|\b(?:pair|two|multiple|charges|another|test charge|conductor|uniform|potential|magnetic)\b|superpos/.test(s))return
  if((s.match(/点电荷|\bpoint charge\b/g)?.length??0)>1&&/以及|分别|并排|之间|[与和]一|between|\band a\b/.test(s))return
  const plus=/正(?:的|电的)?点电荷|点电荷(?:带|为|是)正|[+]\s*q\b|positive(?:ly charged)? point charge/.test(s)
  const minus=/负(?:的|电的)?点电荷|点电荷(?:带|为|是)负|[-−]\s*q\b|negative(?:ly charged)? point charge/.test(s)
  if(plus===minus)return
  if(plus?/向内|向心|指向(?:中心|电荷|正电荷)|汇聚|不向外|inward|toward|converge/.test(s):/向外|背离|远离|发散|不向内|outward|away from|diverge/.test(s))return
  return plus
}

const pole=/n\s*极|北极|\b(?:north|n)[ -]pole\b/
const loop=/线圈|导线环|圆环|\b(?:loop|coil)\b/
const closer=/靠近|接近|移近|逼近|approach|mov\w* toward|bring\w* .{0,26}closer/
const direction=/磁场|磁感线|磁通|感应电流|方向|流向|顺时针|逆时针|\b(?:field|flux|current|direction)\b/
const unsupported=/s\s*极|南极|离开|移开|远离|退回|抽出|静止|不动|不靠近|穿过线圈|旋转|倾斜|偏轴|横向|平行于线圈|反向绕制|直导线|螺线管|通电导线|开路|断开|断路|不闭合|不导电|超导|俯视|侧视|从[上下前后]|(?:south|s)[ -]pole|reced|away|withdraw|stationary|tilt|rotat|sideways|open|broken|solenoid|wire carrying|insulat|superconduct|from (?:above|below)|side view/

// 默认沿轴从磁铁一侧看，图上始终明示。若题面指定左右，必须同时能定位 N 极。
function observation(s:string){
  const back=/从(?:线圈的?)?背面看|从远离磁铁的?一侧看|from (?:the )?(?:back|far side)/.test(s)
  const face=/从(?:磁铁|n\s*极|北极).{0,6}(?:看|观察)|from (?:the )?(?:magnet|north pole|n[ -]pole)/.test(s)
  if(back&&face)return
  const positions=s.replace(/左右手|[左右]手(?:定则|螺旋)?|(?:left|right)[ -]hand(?:ed)?(?: rule)?/g,'')
  if(!/左|右|\b(?:left|right)\b/.test(positions)){
    if(!back&&!face&&/从.{0,8}(?:看|观察)|看向|面向|观察者|view(?:ing|ed)? from|looking (?:at|from)|observer/.test(s))return
    return {opposite:back,stated:face||back}
  }
  const left=/从左(?:边|面|侧)?(?:向右)?(?:看|观察)|(?:view\w*|look\w*) from (?:the )?left/.test(s)
  const right=/从右(?:边|面|侧)?(?:向左)?(?:看|观察)|(?:view\w*|look\w*) from (?:the )?right/.test(s)
  const located=s.replace(/从[左右](?:边|面|侧)?(?:向[左右])?(?:看|观察)|(?:view\w*|look\w*) from (?:the )?(?:left|right)/g,'')
  const poleLeft=/(?:磁铁|n\s*极|北极)(?:位于|在|从|自)(?:线圈)?左|(?:magnet|pole) (?:is )?(?:on|from) (?:the )?left/.test(located)
  const poleRight=/(?:磁铁|n\s*极|北极)(?:位于|在|从|自)(?:线圈)?右|(?:magnet|pole) (?:is )?(?:on|from) (?:the )?right/.test(located)
  if(poleLeft===poleRight||left&&right||back||face)return
  const side:'left'|'right'=left||(!right&&poleLeft)?'left':'right'
  return {opposite:(side==='left')!==poleLeft,stated:left||right,side}
}

function induction(s:string,line:string,id:string,zh:boolean){
  if(!direction.test(line)||!pole.test(s)||!loop.test(s)||!closer.test(s))return
  if(!/磁场|磁感线|感应电流|感应磁场|场的?方向|磁通.{0,4}方向|\b(?:field|current|flux direction)\b/.test(line))return
  if(/大小|数值|定量|强度值|求.{0,4}磁通|magnitude|calculate/.test(line))return
  if(unsupported.test(s.replace(/从远离磁铁的?一侧看/g,'')))return
  const view=observation(s)
  if(!view)return
  // 不能把未注明观察面的电流判断强行解释成从磁铁看。
  const ccw=/逆时针|反时针|counter[ -]?clockwise|anticlockwise|\bccw\b/.test(s)
  const cw=/顺时针|\bclockwise\b|\bcw\b/.test(s.replace(/counter[ -]?clockwise/g,''))
  if((cw||ccw)&&(!view.stated||cw===ccw||cw!==view.opposite))return
  if(/入纸|出纸|向里|向外|向内|into the page|out of the page/.test(s))return
  return approachingPole(id,zh,view.opposite,view.side)
}

export function fieldDrawing(kind:string,models:readonly string[],line:string,context:readonly string[],id:string,zh:boolean):Action|undefined{
  const now=normalize(line)
  if(!visual.test(now)||declined.test(now))return
  const subject=[now,...context.map(normalize)].join('\n')
  if(specified(subject))return
  if(['force','function','wave','timing'].includes(kind)&&harmonic(subject,now,models))return springPhase(id,zh)
  if(kind!=='field'&&kind!=='force')return
  const positive=pointCharge(subject,now)
  if(positive!==undefined)return radialField(id,zh,positive)
  return induction(subject,now,id,zh)
}
