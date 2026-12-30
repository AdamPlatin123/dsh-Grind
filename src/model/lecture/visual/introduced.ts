import {inverseOf} from '../chalk/circuit-amplifier.js'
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
      if(/^(加速度|acceleration)$/i.test(name)&&/(?:速度|速率).{0,6}每秒.{0,9}(?:增|减|变|多|少)|每秒.{0,4}(?:速度|速率).{0,7}(?:增|减|变|多|少)|speed.{0,12}per second/i.test(t))return true
      if(/^(速度|速率|velocity|speed)$/i.test(name)&&/静止|停着|开动|快慢|多快|每秒|from rest|at rest|how fast/i.test(t))return true
      if(/^(位移|displacement)$/i.test(name)&&/位置.{0,8}(变|差)|相对起点|离起点|change in position/i.test(t))return true
    }
  }
  return false
}

/** The learner has a concrete instance in view. Only count an explanation
 * spoken before the name, never the definition about to go on the card. */
export function usedBefore(steps:readonly Step[],name:string,at:number):boolean {
  if(at<2)return false
  const current=steps[at-1]!
  const point=current.say.toLowerCase().indexOf(name.toLowerCase())
  const said=point<0?current.say:current.say.slice(0,point)
  const prior=steps.slice(0,at-1)
  const drawings=prior.flatMap(s=>stepActions(s)).filter(a=>a.type==='chalk')
  const seen=drawings.at(-1)
  if(!seen||seen.guess&&seen.domain!=='rig')return false
  const words=prior.map(s=>s.say+(s.do?.type==='write'?'\n'+s.do.text:'')).concat(said).join('\n')
  if(seen.domain==='motion'&&/^(电场强度|electric field strength)$/i.test(name)&&
     seen.parts.some(p=>p.kind==='charge')&&seen.parts.some(p=>p.kind==='probe')&&
     /测点|探子|试探电荷|探针|在那一点|放(?:上|一)[^，。]{0,8}正电荷|test charge|probe/i.test(words)&&
     /电场|场强|electric field/i.test(words))return true
  if(seen.domain==='circuit'&&/^(直流稳态|稳态|DC steady state|steady state)$/i.test(name)&&
     seen.parts.some(p=>p.kind==='capacitor')&&seen.parts.some(p=>p.kind==='resistor')&&
     prior.some(s=>stepActions(s).some(a=>a.type==='revise'&&a.target===seen.id&&typeof a.at==='number'&&a.at>(seen.at??0)))&&
     /几乎.{0,12}电流|电流.{0,8}(?:接近|几乎|趋于|慢慢消失)|current.{0,16}(?:toward|near|approach|almost)/i.test(words)&&
     /停下来|不再变|稳定下来|stay constant|stop changing/i.test(said))return true
  if(seen.domain==='circuit'&&/^(反相放大器|反相比例放大器|负反馈|inverting amplifier|negative feedback)$/i.test(name)&&inverseOf(seen)&&
    /输入.{0,22}反相端|input.{0,30}inverting/i.test(words)&&/输出.{0,25}(?:反馈|接回|送回|反相端)|output.{0,30}(?:feedback|back to|inverting)/i.test(words))return true
  if(seen.domain==='motion'&&seen.parts.some(p=>p.kind==='body'&&p.slope===0&&typeof p.mu==='number'&&p.mu>0&&typeof p.speed==='number'&&p.speed!==0)&&
    /水平(?:地面|面|桌面)|horizontal/i.test(words)&&/滑|slide|slid|moving/i.test(words)){
    if(/^(?:合力|净力|net force)$/i.test(name)&&/按方向.{0,7}(?:合|加)|取.{0,3}[左右].{0,2}为正|vector sum|add the forces/i.test(said)&&
       current.beside?.type==='revise'&&current.beside.target===seen.id)return true
    if(/^(?:滑动摩擦力|动摩擦力|kinetic friction)$/i.test(name)&&/摩擦因数|摩擦系数|coefficient of friction/i.test(words))return true
    if(/^(?:正压力|支持力|normal force)$/i.test(name)&&/摩擦力|摩擦因数|摩擦系数|friction/i.test(words)&&
       /(?:N\s*=\s*mg|法向|垂直|normal force)/i.test(JSON.stringify(current.do)))return true
  }
  if(seen.domain==='motion'&&seen.parts.some(p=>p.kind==='body')&&seen.parts.some(p=>p.kind==='clock')){
    if(/^(加速度|acceleration)$/i.test(name))return /速度.{0,6}每秒.{0,7}(?:增|减|变|多|少)|每秒.{0,4}速度.{0,5}(?:增|减|变|多|少)|speed.{0,16}per second/i.test(words)
  }
  if(seen.domain==='rig'&&/^(力臂|moment arm|lever arm)$/i.test(name)&&seen.parts.some(p=>p.kind==='beam')&&seen.parts.some(p=>p.kind==='force'||p.kind==='load')&&
     /(?:转动点|矩心|支点|轴).{0,25}(?:作用线|力的方向).{0,9}(?:垂直距离|垂距)|perpendicular distance.{0,36}line of action/i.test(said))return true
  if(seen.domain==='signal'&&seen.parts.some(p=>p.kind==='conv')&&/^(脉冲响应|impulse response)$/i.test(name))
    return /(?:送进|输入|放进|给它).{0,5}(?:一个\s*1|单位脉冲|单个\s*1).{1,16}(?:得到|出来|输出|回应).{1,25}(?:下一|随后|以后|接着)/.test(said)
  return false
}
