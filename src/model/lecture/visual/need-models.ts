import { applicable, selectModels } from '../physics/choose.js'
import type { Subject } from './need-objects.js'

// 正式选课器中若干短课题要求精确命中。只在动作已经判明后，把等义的说法交回原入口。
// 这里不加任何原题没有的参数，遇到不同条件仍须通过原入口的 applicable。
const names: readonly [RegExp,string][] = [
  [/\b(?:block on|down|up|on|along) (?:the |an? )?incline\b/i,'斜面'],
  [/\bcross.section of (?:the |a )?cube\b|\bplane (?:slices?|cuts?) (?:the |a )?cube\b/i,'立方体截面'],
  [/\b(?:push\w*|pop\w*)\b.{0,30}\bstack\b|\bstack\b.{0,30}\b(?:push\w*|pop\w*)\b/i,'入栈'],
  [/D\s*型?触发器|\bd[ -]?flip[ -]?flop\b/i,'D 触发器'],
  [/速度(?:与|和|-)?时间图|\bv\s*-\s*t\s*图|velocity.time graph/i,'速度时间图'],
  [/(?:沿|从|正).{0,5}(?:左|上|前)(?:边|面|方)?看.{0,8}(?:底孔|投影|虚线)/,'三视图'],
]

// 同一视觉对象仍可能有多个不兼容的例子。没有被验证过的候选时留空。
const incompatible: Readonly<Record<string,RegExp>> = {
  traversal: /从\s*[A-G]\s*(?:到|至)\s*[A-F]\b|from [a-g] to [a-f]\b|有向图|有向边|weighted graph/i,
  linked: /合并|反向|环形|尾插法|逆序|\b(?:merge|reverse|cycle|circular|backwards?)\b/i,
  dijkstra: /无权|负权|负边|广度优先|\b(?:BFS|unweighted|negative weights?)\b/i,
  lifo: /循环队列|单调[队栈]|双端队列|调度队列|消息队列|阻塞队列|优先队列|\b(?:deque|circular queue|priority queue|call stack)\b/i,
  probing: /删除|链地址|拉链法|二次探测|双重散列|delet|quadratic probing|separate chaining/i,
  bst: /堆[化排]|平衡二叉|红黑树|\b(?:AVL|red.black tree)\b/i,
  vsepr: /氨|苯|氯|氟|甲醇|乙[烷烯醇]|二氧化[硫氮]|硫化氢|臭氧|\b(?:NH3|BF3|HCl|SO2|NO2|O3|H2S|ammonia|methanol|ethanol|benzene|sulfur|nitrogen|ozone)\b/i,
  gaussball: /[三四五六3-9]\s*个?.{0,6}点电荷|(?:three|four|several) point charges/i,
  secant: /一次函数|圆心|半径|导函数图|抛物线外|cubic|circle|linear function/i,
  spring: /竖直|(?<!没)有摩擦|粗糙|悬挂|向下拉|(?<!无)阻尼|受迫|vertical|hanging|\bdamped\b|external drive/i,
  field: /[二两多234]个?.{0,7}电荷|正负电荷|[+-]\s*q.{0,10}[+-]\s*q|\b(?:two|three|several|multiple) .{0,15}charges\b/i,
  sine: /(?:正弦|单位圆).{0,16}(?:任意相位|振幅|平移|伸缩)|余弦|cosine/i,
  motion: /非匀变速|加速度(?:变化|随)|variable acceleration/i,
  projectile: /(?<!不)考虑空气阻力|(?<!不)计入空气阻力|(?<!没)有空气阻力|碰地后|反弹|with (?:air resistance|drag)/i,
}

// 仅把省略的特定动作接回相符的上文。提到“这条边”不能从上节的同类课题借图。
const follow: Readonly<Record<string,RegExp>> = {
  incline:/受力|自由体|重力|支持力|斜坡|力的分解|力的方向|free.body|force diagram|normal force/i,
  force:/受力|推力|摩擦力|free.body|friction/i,
  projectile:/小球|抛出|最高点|落地|水平速度|launch angle|highest point|apex/i,
  spring:/弹簧|伸长|回复力|拉长|振子|restoring force|stretch/i,
  buoyancy:/浸入|排开|漂浮|浮起|浮沉|浸没|submerged|float\w*|displaced water/i,
  motion:/速度.{0,5}时间|刹车|直线运动|小车|减速|加速|v\s*[-/]\s*t|velocity.time|constant speed/i,
  secant:/切线|割线|斜率|\btangent\b|\bsecant\b/i,
  kmptable:/前缀表|回跳|失配|prefix table|fallback/i,
  topoqueue:/入度|出队|入队|有向边|有向图|indegree|enqueue/i,
  bubble:/数组.{0,20}交换|swap.*neighbo[u]?rs/i,
  latchclock:/上升沿|时钟沿|时序图|rising edge|timing diagram/i,
  shiftchain:/第.{1,2}级|移位|时钟沿|时序图|next stage|shift|timing diagram/i,
  surrender:/1945|先广播|投降|终战|surrender/i,
}

export function candidates(r:Subject, s:string, prior:readonly string[], near:string|undefined, inherited:boolean):string[] {
  const allowed=r.models.split(' ')
  const local=near?s+' '+near:s
  const scope=[s,...prior].join(' ')
  const accepts=(name:string)=>allowed.includes(name)&&!incompatible[name]?.test(local)&&applicable(name,local,scope)
  const alias=names.find(([re])=>re.test(s))?.[1]
  const selected=selectModels([s,alias],prior).filter(accepts)
  if(!selected.length && near){
    selected.push(...selectModels([near],[s,...prior]).filter(name=>
      (inherited||follow[name]?.test(s))&&accepts(name)))
  }
  // KMP 建表与用表搜索、队列数据结构与拓扑排序不是可互换的展示。
  if(selected.includes('kmptable'))return ['kmptable']
  if(selected.includes('topoqueue'))return ['topoqueue']
  return selected.slice(0,1)
}
