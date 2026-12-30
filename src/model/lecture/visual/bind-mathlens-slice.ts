import {Conditions,none,type Binding} from './bind-core.js'
import {decimal,oneSetup,readScalar,standalone} from './bind-mathlens-literal.js'

const start=String.raw`(?<![\d.a-z])`
const triangle=new RegExp(`${start}(?:d *[:=] *)?(${decimal}) *≤ *([xy]) *≤ *([xy]) *≤ *(${decimal})`,'gi')
const bands=[
  new RegExp(`${start}(${decimal}) *≤ *x *≤ *(${decimal})`,'gi'),
  new RegExp(`${start}x *在 *(${decimal}) *(?:到|至) *(${decimal}) *(?:之间)?`,'gi'),
  new RegExp(String.raw`${start}x *∈ *\[ *(${decimal}) *, *(${decimal}) *\]`,'gi'),
]

// Uniformity has to refer to the triangle. A statement that Y is uniform
// given X does not determine the joint law.
const leftLaw=/(?:均匀(?:分布|取点|选点)(?:在|于) *|uniform(?:ly)? (?:distributed )?(?:on|over|in|inside) (?:the |a )?)(?:三角形|区域|triangle)? *$/i
const rightLaw=/^ *(?:的?三角形|区域)? *[上内里中]? *,? *均匀(?:随机)?(?:取点|分布|抽样|采样|选点|选取|抽取)/
function readLaw(c:Conditions,input:string){
  let support=false,uniform=false
  let text=input.replace(triangle,(match:string,lo:string,a:string,b:string,hi:string,index:number)=>{
    standalone(c,input,index,match)
    if(Number(lo)!==0||Number(hi)!==1||a.toLowerCase()!=='y'||b.toLowerCase()!=='x')
      c.fail('只支持三角形 0 ≤ y ≤ x ≤ 1','The support must be 0 ≤ y ≤ x ≤ 1')
    support=true
    if(leftLaw.test(input.slice(0,index))||rightLaw.test(input.slice(index+match.length)))uniform=true
    return ' '
  })
  // The area is 1/2. An explicit density of 2 on this same triangle
  // specifies the uniform law without the word "uniform".
  text=readScalar(c,text,'density',/(?<![a-z\d])f(?:xy)? *\( *x *, *y *\) *=|联合(?:概率)?密度 *(?:为|=)/)
  const density=c.value('density')
  if(density!==undefined&&density!==2)c.fail('三角形内的联合密度应为 2','The joint density must be 2 on the triangle')
  if(!support)c.incomplete('0 ≤ y ≤ x ≤ 1')
  if(!uniform&&density!==2)c.incomplete('uniform')
  return text
}

export function sliceProblem(input:string):Binding{
  const c=new Conditions(input)
  let text=c.text.replace(/\\leq?(?![a-z])|<=/gi,'≤').replace(/\\in(?![a-z])/gi,'∈').replace(/\\mid\b/g,'|')
  if(!/联合密度|条件密度|三角形|竖带|≤ *y *≤ *x|joint (?:density|pdf)|conditional (?:density|pdf)|triangle|\bband\b/i.test(text))return none()
  oneSetup(c)
  c.reject(/(?:非|不)均匀|正态|独立|横带|水平带|扩大|放宽|non[- ]?uniform|normal distribution|independent|horizontal (?:band|strip)|expand|widen/i,
    '只支持在指定三角形上均匀取点并收窄 X 竖带','Use a uniform joint law on the triangle and a narrowing X band')
  c.reject(/(?<![a-z])y *(?:大于|超过|高于|不低于|不小于|exceeds?\b|above\b|greater than|at least)/i,
    '此图标出的是 Y ≤ c 的部分','The shaded event must be Y ≤ c')
  text=readLaw(c,text)

  // Read the fixed edge independently. An interval alone says nothing
  // about which end moves. A single X value gives no initial band width.
  text=readScalar(c,text,'edge',/(?:另一边从|(?:move )?the other (?:edge )?from) *(?:x *=)?/)
  text=readScalar(c,text,'anchor',/(?<![a-z\d])x *=|x *(?:的竖带)?一边固定在|hold one x edge at/)
  if(!/固定|给定|收[窄到缩敛至]|缩[小到至]|趋[于向]|→|\b(?:hold|fix\w*|given|shrink\w*|narrow\w*)\b/i.test(c.text))
    c.incomplete('fixed X')
  const symbolic=/(?<![a-z\d])y *≤ *c(?![a-z\d])/gi
  if(symbolic.test(text)){
    text=text.replace(symbolic,(match:string,index:number,source:string)=>{
      standalone(c,source,index,match)
      return ' '
    })
    text=readScalar(c,text,'cut',/(?<![a-z\d])c *=/)
    if(c.value('cut')===undefined)c.incomplete('c')
  }
  text=readScalar(c,text,'cut',/(?<![a-z\d])y *≤|(?:门槛|阈值|cutoff) *(?:c *)?(?:=|取|为|of)/)
  for(const pattern of bands){
    text=text.replace(pattern,(match:string,from:string,to:string,index:number,source:string)=>{
      standalone(c,source,index,match)
      const l=Number(from),r=Number(to),a=c.value('anchor')
      if(l>r||l<0||r>1)c.fail('X 区间须在 [0, 1] 内且从小到大','Use ordered endpoints in [0, 1]')
      if(a===l)c.add('edge',r)
      else if(a===r)c.add('edge',l)
      else if(a!==undefined)c.fail('收窄时固定的 X 必须是原竖带的一条边','Fix one endpoint of the original X band')
      return ' '
    })
  }
  const a=c.value('anchor'),b=c.value('edge')
  if(a!==undefined&&b!==undefined){
    const left=/(?:向|往)左|\bleftward|move\w* left\b/i.test(c.text)
    const right=/(?:向|往)右|\brightward|move\w* right\b/i.test(c.text)
    if((left&&b<=a)||(right&&b>=a))c.fail('移动边须向固定边靠拢','Move the free edge toward the fixed one')
  }
  // Unsupported comparisons include upper-tail events and an alternative
  // interval or threshold not consumed by the literal patterns above.
  if(/(?<![a-z])(?:[xyc]|f(?:xy)?(?: *\( *x *, *y *\))?) *(?:[=<>≤≥≈∈]|\\[gl])|[<>≤≥] *[xy](?![a-z])/i.test(text))
    c.fail('请核对竖带和 Y ≤ c 的方向与数值','Check the X band and the direction and value of Y ≤ c')
  return c.finish({anchor:[.05,1],edge:[0,1],cut:[0,1]})
}
