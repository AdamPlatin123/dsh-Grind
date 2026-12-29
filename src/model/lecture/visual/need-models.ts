import { applicable, selectModels } from '../physics/choose.js'
import type { Topic } from './need-objects.js'

// 正式选课器中若干短课题要求精确命中。只在动作已经判明后，把等义的说法交回原入口。
// 这里不加任何原题没有的参数，遇到不同条件仍须通过原入口的 applicable。
const names: readonly [RegExp,string][] = [
  [/\b(?:block on|down|up|on|along) (?:the |an? )?incline\b/i,'斜面'],
  [/\bcross.section of (?:the |a )?cube\b|\bplane (?:slices?|cuts?) (?:the |a )?cube\b/i,'立方体截面'],
  [/\b(?:push\w*|pop\w*)\b.{0,30}\bstack\b|\bstack\b.{0,30}\b(?:push\w*|pop\w*)\b/i,'入栈'],
  [/(?:小球|物块|石块).{0,15}(?:米|\bm\b)\s*高(?:处)?.{0,8}(?:由静止|从静止)释放|水平抛出|(?:小球|物块).{0,8}自由下落|\b(?:ball|projectile) (?:is |was )?(?:launched|thrown) horizontally\b/i,'抛体运动'],
  [/(?:水分子|二氧化碳|甲烷|\b(?:H2O|CO2|CH4)\b).{0,12}(?:空间结构|立体构型|分子构型|折角)|(?:spatial structure|molecular shape) of (?:water|methane|carbon dioxide|H2O|CO2|CH4)\b/i,'分子形状'],
  [/D\s*型?触发器|\bd[ -]?flip[ -]?flop\b/i,'D 触发器'],
  [/速度(?:与|和|-)?时间图|\bv\s*-\s*t\s*图|velocity.time graph/i,'速度时间图'],
  [/(?:沿|从|正).{0,5}(?:左|上|前)(?:边|面|方)?看.{0,8}(?:底孔|投影|虚线)/,'三视图'],
]

// 同一视觉对象仍可能有多个不兼容的例子。没有被验证过的候选时留空。
const incompatible: Readonly<Record<string,RegExp>> = {
  // junction 能显示空穴移动和即时的 I、V 读数，未画伏安曲线。
  junction: /伏安(?:曲线|特性)|\bi[ -]?v (?:curve|characteristic)/i,
  firstangle: /齿轮|齿圈|\b(?:gears?|pinion)\b/i,
  traversal: /从\s*[A-G]\s*(?:到|至)\s*[A-F]\b|from [a-g] to [a-f]\b|有向图|有向边|weighted graph/i,
  linked: /合并|反向|环形|尾插法|逆序|\b(?:merge|reverse|cycle|circular|backwards?)\b/i,
  dijkstra: /无权|负权|负边|广度优先|\b(?:BFS|unweighted|negative weights?)\b/i,
  lifo: /循环队列|单调[队栈]|双端队列|调度队列|消息队列|阻塞队列|优先队列|\b(?:deque|circular queue|priority queue|call stack)\b/i,
  probing: /删除|链地址|拉链法|二次探测|双重散列|delet|quadratic probing|separate chaining/i,
  bst: /堆[化排]|平衡二叉|红黑树|遍历|traversal|\b(?:AVL|red.black tree)\b/i,
  attention: /(?:[2-9]|\d\d+|[两二三四五六七八九])\s*维|(?:四|五|六|[4-9])\s*个键|\b(?:two|three|[2-9]|\d\d+)[ -]dimensional\b/i,
  cubeplane: /圆[柱锥球]|棱[柱锥]|长方体|四面体|球[体面]|非立方体|\b(?:sphere|cylinder|cone|tetrahedron|cuboid|prism)\b/i,
  voyage: /精确|实际|真实距离|全[部程]距离|逐[日段]|每一站|\b(?:exact|precise|actual|distance|daily)\b/i,
  pastContinuous: /过去完成时|past perfect/i,
  vsepr: /双氧水|过氧化氢|H2O2|氨|苯|氯|氟|甲醇|乙[烷烯醇]|二氧化[硫氮]|硫化氢|臭氧|\b(?:NH3|BF3|HCl|SO2|NO2|O3|H2S|ammonia|methanol|ethanol|benzene|sulfur|nitrogen|ozone)\b/i,
  gaussball: /[三四五六3-9]\s*个?.{0,6}点电荷|(?:three|four|several) point charges/i,
  secant: /一次函数|圆心|半径|导函数图|抛物线外|cubic|circle|linear function/i,
  riemann: /不等宽|不均匀|非均匀|非等距|unequal|non.uniform/i,
  spring: /竖直|(?<!没)有摩擦|粗糙|悬挂|向下拉|(?<!无)阻尼|受迫|vertical|hanging|\bdamped\b|external drive/i,
  field: /[二两多234]个?.{0,7}电荷|正负电荷|[+-]\s*q.{0,10}[+-]\s*q|\b(?:two|three|several|multiple) .{0,15}charges\b/i,
  sine: /(?:正弦|单位圆).{0,16}(?:任意相位|振幅|平移|伸缩)|余弦|cosine/i,
  motion: /非匀变速|加速度(?:变化|随)|variable acceleration/i,
  projectile: /受力图|自由体|free.body|(?<!不)考虑空气阻力|(?<!不)计入空气阻力|(?<!没)有空气阻力|碰地后|反弹|with (?:air resistance|drag)/i,
}

// 仅把省略的特定动作接回相符的上文。提到“这条边”不能从上节的同类课题借图。
const follow: Readonly<Record<string,RegExp>> = {
  attention:/查询|权重|点积|\b(?:query|weights?|dot product)\b/i,
  linked:/沿.{0,8}指针|next pointer|follow.{0,20}next/i,
  incline:/受力|自由体|重力|支持力|斜坡|力的分解|力的方向|free.body|force diagram|normal force/i,
  force:/受力|推力|摩擦力|free.body|friction/i,
  projectile:/小球|抛出|最高点|落地|水平速度|launch angle|highest point|apex/i,
  spring:/弹簧|伸长|回复力|拉长|振子|restoring force|stretch/i,
  buoyancy:/水里|水中|浮起|上浮|浸入|排开|漂浮|浮沉|浸没|submerged|float\w*|displaced water/i,
  motion:/速度.{0,5}时间|刹车|直线运动|小车|减速|加速|v\s*[-/]\s*t|velocity.time|constant speed/i,
  secant:/切线|割线|斜率|\btangent\b|\bsecant\b/i,
  kmptable:/前缀表|回跳|失配|prefix table|fallback/i,
  topoqueue:/入度|出队|入队|有向边|有向图|indegree|enqueue/i,
  bubble:/数组.{0,20}交换|swap.*neighbo[u]?rs/i,
  latchclock:/上升沿|时钟沿|时序图|rising edge|timing diagram/i,
  shiftchain:/第.{1,2}级|移位|时钟沿|时序图|next stage|shift|timing diagram/i,
  surrender:/1945|先广播|投降|终战|surrender/i,
}

// secant 和 riemann 使用固定的 y=x²。只认明确相同的式子，不试图化简等价变形。
// 没给公式仍可作为教学主题候选，不能因本句只说“导数”就跳过上文的不同函数。
function squareExample(name: string, text: string): boolean {
  if(name!=='secant' && name!=='riemann')return true
  const math=text.replace(/\s*=\s*/g,'=').replace(/\s*\^\s*/g,'^').replace(/\^\{2\}/g,'^2')
  if(/(?:[fg]\(\s*x\s*\)|\by)=(?!x\^2(?![\da-z_]))/i.test(math))return false
  if(/square root|absolute value|linear function/i.test(text))return false
  if(/(?:[\d一二三四五六七八九两]|[+−*×/-])\s*x\^2|x\^2\s*(?:[+−*×÷/-]|加|减|乘|除|plus\b|minus\b|times\b)/i.test(math))return false
  if(/\|x\||一次函数|线性函数|绝对值|立方根/i.test(math))return false
  if(name==='riemann'){
    const interval=math.replace(/\s+/g,'').match(/[\[(]([^\[\](),]+),[^\[\](),]+[\])]/)
    if(interval&&!/^[+-]?0(?:\.0*)?$/.test(interval[1]!))return false
  }
  return true
}

// 原模型中的例子有具体前提。题面另给树种、递归关系或英语原句时，宁可留给原生板书。
function fitsExample(name: string, text: string): boolean {
  switch(name){
    case 'linked': {
      // 原实验固定 A → B → C，只允许在两处间隙之一接入 X。
      const gap=text.match(/([a-z0-9]+)\s*[、,与和]\s*([a-z0-9]+)\s*(?:之间|中间)|\bbetween\s+([a-z0-9]+)\s+and\s+([a-z0-9]+)\b/i)
      const node=text.match(/(?:新[节结]点|插入[节结]点|\bnew node|\b(?:insert|splice|put|place|link) node)\s*([a-z]\d*|\d+)\b/i)
        ??text.match(/(?:[把将](?:[节结]点)?|\b(?:insert|splice|put|place|link) )\s*([a-z]\d*|\d+)\s*(?:[接插放][在到进]|between)/i)
      if(node&&node[1]!.toUpperCase()!=='X')return false
      if(!gap)return true
      return /^(?:ab|bc)$/i.test((gap[1]??gap[3]!)+(gap[2]??gap[4]!))
    }
    case 'bst': return /二叉(?:查找|排序|搜索)树|\b(?:binary search tree|bst)\b/i.test(text)
    case 'recursion': return !/\w+\s*\(\s*\d+\s*\)/i.test(text)||/阶乘|\bfactorial\b/i.test(text)
    case 'attachment': return !/\b(?:saw|see|watch\w*|with)\s+(?:a |the |an )?[a-z]+\b/i.test(text) ||
      /\bi saw a guide with binoculars\b/i.test(text)
    default: return squareExample(name,text)
  }
}

export function candidates(r:Topic, s:string, prior:readonly string[], near:string|undefined, inherited:boolean):string[] {
  if(!r.models)return []
  const allowed=r.models.split(' ')
  const local=near?s+' '+near:s
  const scope=[s,...prior].join(' ')
  const accepts=(name:string)=>allowed.includes(name)&&!incompatible[name]?.test(local)&&
    fitsExample(name,local)&&applicable(name,local,scope,r.named)
  if(r.named)return accepts(r.models)?[r.models]:[]
  const from=(line:string,context:readonly string[])=>{
    const alias=r.cue??names.find(([re])=>re.test(line))?.[1]
    return selectModels([line,alias],context).filter(accepts)
  }
  const selected=from(s,prior)
  if(!selected.length && near){
    selected.push(...from(near,[s,...prior]).filter(name=>inherited||follow[name]?.test(s)))
  }
  // KMP 建表与用表搜索、队列数据结构与拓扑排序不是可互换的展示。
  if(selected.includes('kmptable'))return ['kmptable']
  if(selected.includes('topoqueue'))return ['topoqueue']
  return selected.slice(0,1)
}
