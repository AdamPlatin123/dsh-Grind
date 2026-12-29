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
  dijkstra: /无权|负权|负边|广度优先|\b(?:BFS|unweighted|negative weights?)\b/i,
  lifo: /循环队列|单调[队栈]|双端队列|调度队列|消息队列|阻塞队列|优先队列|\b(?:deque|circular queue|priority queue|call stack)\b/i,
  probing: /删除|链地址|拉链法|二次探测|双重散列|delet|quadratic probing|separate chaining/i,
  bst: /堆[化排]|平衡二叉|红黑树|\b(?:AVL|red.black tree)\b/i,
  vsepr: /氨|苯|氯|氟|甲醇|乙[烷烯醇]|二氧化硫|\b(?:NH3|BF3|HCl|SO2|ammonia|methanol|ethanol|benzene)\b/i,
  field: /[二两多234]个?.{0,7}电荷|正负电荷|[+-]\s*q.{0,10}[+-]\s*q|\b(?:two|three|several|multiple) .{0,15}charges\b/i,
  motion: /非匀变速|加速度(?:变化|随)|variable acceleration/i,
  projectile: /考虑空气阻力|计入空气阻力|有空气阻力|with (?:air resistance|drag)/i,
}

// 这里是“继续看什么”。没有这些局部线索就不从同类远题里借一个模型。
const shorthand = /受力图|受力分析|受力情况|力的方向|切线|前缀表|入度|时序图|波形图|落地|力的分量|上一拍|下一拍|时钟沿|求和区间|先广播|读入|free.body|force diagram|tangent|timing diagram/i

export function candidates(r:Subject, s:string, prior:readonly string[], near:string|undefined, refer:boolean):string[] {
  const allowed=r.models.split(' ')
  const local=near?s+' '+near:s
  const scope=[s,...prior].join(' ')
  const accepts=(name:string)=>allowed.includes(name)&&!incompatible[name]?.test(local)&&applicable(name,local,scope)
  const alias=names.find(([re])=>re.test(s))?.[1]
  const selected=selectModels([s,alias],prior).filter(accepts)
  if(!selected.length && near && (refer||shorthand.test(s))){
    selected.push(...selectModels([near],[s,...prior]).filter(accepts))
  }
  // KMP 建表与用表搜索、队列数据结构与拓扑排序不是可互换的展示。
  if(selected.includes('kmptable'))return ['kmptable']
  if(selected.includes('topoqueue'))return ['topoqueue']
  return selected.slice(0,1)
}
