import {Conditions,none,type Binding} from './bind-core.js'
import {normalise} from './bind-quantity.js'

const domain={width:[.5,4],span:[.5,2],beta:[0,1.5],probe:[.1,8]} as const
const value=String.raw`([+-]?(?:\d+(?:\.\d+)?|\.\d+))`
const seconds=String.raw`(?:s\b|seconds?\b|秒)(?![\^/])`
const interval=String.raw`\[\s*${value}\s*,\s*${value}\s*\)\s*${seconds}`
const level=String.raw`${value}\s*(V\b|伏特?|(?:s|秒)\s*\^\s*-1|per second\b)`
const name=String.raw`(?<![a-zA-Z+\-*/])([xh])\s*(?:\(\s*t\s*\)\s*)?`
const end=String.raw`(?=\s*(?:$|[;,.。!?\n]))`
const zh=String.raw`在\s*${interval}\s*(?:为|是|=)\s*${level}`
const en=String.raw`${level}\s+(?:on|for)\s*${interval}`
const definitions=[
  new RegExp(String.raw`${name}${zh}(?:\s*[,、]\s*${zh})?${end}`,'g'),
  new RegExp(String.raw`${name}(?:is|=)\s*${en}(?:\s*,?\s+(?:and|then)\s+${en})?${end}`,'g'),
]
const outside=/(?:^|[;,.。!?\n])\s*(?:(?:(?:两者|二者)在?)?(?:其余|其他)(?:时刻|区间)?(?:都|均)?为\s*(?:0|零)|both (?:are zero|vanish) elsewhere)(?=\s*(?:[;,.。!?\n]|$))/gi
const ask=String.raw`\b(?:[Ff]ind|[Ee]valuate|[Cc]ompute|[Ww]hat is) (?:the )?(?:(?:linear |continuous )?convolution|output(?: voltage)?|y)\s+at`
const query=String.raw`(?:求|计算|观察时刻(?:为|是|=)|${ask})\s*(?:probe\s*=\s*)?`
const probe=new RegExp(String.raw`${query}${value}\s*${seconds}`,'g')

function segment(m:RegExpExecArray,i:number,chinese:boolean){
  const k=chinese?i:i+2,v=chinese?i+2:i
  return {start:Number(m[k]),end:Number(m[k+1]),height:Number(m[v]),voltage:/^(?:V|伏)/.test(m[v+1]!)}
}

function signal(c:Conditions,m:RegExpExecArray,chinese:boolean){
  const x=m[1]==='x',first=segment(m,2,chinese)
  if(first.start!==0||first.height!==1||first.voltage!==x){
    c.fail('x 与 h 都从零开始，首段分别为 1 V 和 1 s⁻¹','Both must start at zero with heights 1 V for x and 1 s⁻¹ for h')
    return
  }
  c.add(x?'width':'span',first.end)
  if(m[6]===undefined)return
  const tail=segment(m,6,chinese)
  if(x||tail.voltage||tail.start!==first.end||tail.end!==2*first.end){
    c.fail('只有 h 可有第二段，且两段须首尾相接、等宽','Only h can have a second lobe. Its two lobes must be adjacent and equally wide')
    return
  }
  c.add('beta',-tail.height)
}

export function bindPulse(input:string):Binding{
  if(!/卷积|\bconvol(?:ve|ution)\b/i.test(input))return none()
  // 通用清洗会把 t=... s 当成读数。先保留 t 标签，但仍须有“求”或 find 等明确提问。
  const raw=normalise(input).replace(/\bt\s*=/g,'probe=').replace(/([+-])\s+(?=[.\d])/g,'$1')
    .replace(/\\tau\b/g,'τ')
  // h(−τ) 右移 t 就是 h(t−τ)，不是把原始冲激响应延时。
  const align=/h\(\s*-\s*τ\s*\)\s*(?:右移|向右平移)\s*t\b|\bshift h\(\s*-\s*τ\s*\) (?:right )?by t\b/gi
  const c=new Conditions(raw.replace(align,'h(t−τ)'))
  c.reject(/循环|周期|离散|卷积和|相关(?:函数|运算)|互相关|自相关|平移|[左右]移|延时|circular|cyclic|periodic|discrete|correlation|shift|delay/i,
    '只接受从零起的连续线性卷积','Requires unshifted continuous linear convolution')
  c.reject(/(?:改|调|变|换)(?:为|成|到|至)|加倍|减半|默认|选项|或者|\b(?:default|option|change|switch|instead|or)\b/i,
    '请明确一组输入和一个观察时刻','Specify one input pair and one probe time')

  let rest=c.text
  const seen=new Set<string>()
  for(const re of definitions){
    for(const m of rest.matchAll(re)){
      if(seen.has(m[1]!))c.fail('信号有重复定义','A signal was defined more than once')
      seen.add(m[1]!)
      signal(c,m,re===definitions[0])
    }
    rest=rest.replace(re,' ')
  }
  for(const m of rest.matchAll(/\b([xh])\s*\(\s*t\s*\)\s*(?:=|is\b|为|是)/g)){
    if(seen.has(m[1]!))c.fail('信号另有未确认的定义','There is another definition for the same signal')
  }
  for(const m of rest.matchAll(probe))c.add('probe',Number(m[1]))
  rest=rest.replace(probe,' ')
  if(!rest.match(outside))c.incomplete('x, h → 0')
  rest=rest.replace(outside,' ')
  // 留下的数值或区间可能是另一段、不同单位或另一个求值时刻，不能猜测。
  const extra=rest.replace(/h\(\s*t\s*-\s*τ\s*\)/g,'')
  if(/[\d\[]|probe\s*=|[xh]\s*\(\s*(?:-t|t\s*[+-])|([xh])\s*\*\s*\1/i.test(extra))c.incomplete('x(t), h(t), t')
  if(!seen.size)c.incomplete('x(t), h(t)')
  // 仅在 x 和 h 都完整、且已明说其余为零时，单正瓣才等价于 β=0。
  if(seen.has('h')&&c.value('beta')===undefined)c.convention('beta',0)
  return c.finish(domain)
}
