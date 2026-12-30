import {stepActions,type Step} from '../types.js'

/** A student can already have used the idea before its name turns up.
 * Need a previous, visible instance AND an explanation of that feature.
 * A heading, a later picture, or a hidden prediction is not such evidence. */
export function referred(step:Step,name:string) {
  const t=step.say
  for(const a of stepActions(step)) {
    if(a.type!=='chalk'||a.guess)continue
    const edges=a.parts.filter(p=>p.kind==='edge')
    if(a.domain==='graph'&&edges.length){
      const walk=a.parts.find(p=>p.kind==='walk')
      const directed=(e:typeof edges[number])=>(e.directed??walk?.directed)===true
      if(/^(有向图|有向边|directed graph)$/i.test(name)&&edges.every(directed)&&
        /只能.{0,10}(?:箭头|方向)|单行|单向|不能(?:反向|倒着)|one.way|only.{0,20}arrow/i.test(t))return true
      if(/^(无向图|无向边|undirected graph)$/i.test(name)&&edges.every(e=>!directed(e))&&
        /来回|都能走|双向|互相|彼此|both ways|two.way/i.test(t))return true
      if(/^(带权图|边权|权重|weighted graph)$/i.test(name)&&edges.every(e=>typeof e.weight==='number')&&
        /多久|花费|时间|分钟|长短|多远|数字|cost|minutes|distance/i.test(t))return true
    }
    if(a.domain==='motion'&&a.parts.some(p=>p.kind==='body')&&a.parts.some(p=>p.kind==='clock')){
      if(/^(速度|速率|velocity|speed)$/i.test(name)&&/静止|停着|开动|快慢|多快|每秒|from rest|at rest|how fast/i.test(t))return true
      if(/^(位移|displacement)$/i.test(name)&&/位置.{0,8}(变|差)|相对起点|离起点|change in position/i.test(t))return true
    }
  }
  return false
}
