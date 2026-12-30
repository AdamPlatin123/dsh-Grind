import {Conditions,none,type Binding} from './bind-core.js'
import {bindIQ} from './bind-dynamicsys-iq.js'
import {bindPID} from './bind-dynamicsys-pid.js'
import {bindPulse} from './bind-dynamicsys-pulse.js'

// 三个无量纲的实样本。保留花括号里的列表，以免通用的公式清理把它当成散数。
const vector=/(?<![a-z0-9])([xh])\s*(?:\[\s*[nk]\s*\])?\s*(?:=|:|为|是|取|equals?)\s*\[([^\]\n]{1,100})\]/gi
const sampleSite=/(?<![a-z0-9])[xh]\s*(?:\[[^\]\n]{1,15}\]|\d)?\s*(?:=|:|为|是|取|equals?)/i
const domain={
  x0:[-4,4,true],x1:[-4,4,true],x2:[-4,4,true],
  h0:[-4,4,true],h1:[-4,4,true],h2:[-4,4,true],n:[0,4,true],
} as const

// h[−k] 右移 n 格就是本题的对齐动作。原始序列先移位则属于另一组题设。
function checkShift(c:Conditions){
  const reflected=/(?:h\s*\[\s*-\s*k\s*\]|h(?:\s*\[\s*k\s*\])?\s*(?:反折|翻折|翻转)(?:后|之后)?)\s*,?\s*(?:再|向)?\s*(?:右移|right by)\s*(\d+(?:\.\d+)?|[零一二两三四])(?:\s*(?:格|项|位))?/gi
  const rest=c.text.replace(reflected,(_whole,raw:string)=>{
    const steps=raw==='两'?2:/^\d/.test(raw)?Number(raw):'零一二三四'.indexOf(raw)
    if(c.value('n')!==undefined&&steps!==c.value('n'))
      c.fail('反折后的移位和所求下标不一致','The shift of the reversed row differs from the requested index')
    return ''
  })
  if(/(?:x|h)\s*\[\s*(?:n|k)\s*[+\-]\s*\d+\s*\]|移位后(?:再|做)卷积|(?:右移|左移)\s*[\d零一二两三四]+\s*(?:格|位|项)|(?:shift|delay)(?:ing)?\s+(?:x|h)\s+by/i.test(rest))
    c.fail('请先确定移位后的原序列','Resolve shifted inputs before choosing the samples')
}

export function bind(model:string,text:string):Binding{
  if(!text.trim())return none()
  if(model==='iqdecision')return bindIQ(text)
  if(model==='pidclamp')return bindPID(text)
  if(model==='pulseconv')return bindPulse(text)
  if(model!=='foldsum')return none()
  const raw=text.normalize('NFKC').replace(/\\?\{([+\-−\d.,\s、]{1,100})\\?\}/g,'[$1]')
    .replaceAll('、',',')
  const c=new Conditions(raw),s=c.text
  if(!sampleSite.test(s)&&!/(?:离散|线性|序列)卷积|卷积和|discrete convolution|convolution sum/i.test(s))return none()
  c.reject(/循环|圆周|周期(?:延拓|序列|卷积)|互相关|自相关|二维|图像|连续(?:时间)?卷积|circular|cyclic|periodic|correlation|image|continuous[- ]time/i,
    '这里只做一维离散线性卷积','Only one-dimensional discrete linear convolution is supported')
  c.reject(/(?:默认|示例值|选项|任选|(?:改|换|调|变)(?:为|成)|\bor\b|或者|或\s*\[|\b(?:default|preset|choose|option|instead|change to)\b)/i,
    '请给出唯一的一组原始序列','Specify a single pair of input sequences')
  c.reject(/\d\s*\]\s*(?:[mkμ]?(?:V|A|Hz|W)\b|伏|安培|赫兹|瓦特|[×*\/]|[+\-]\s*[.\d])/,
    '请给出无量纲样本本身','Supply the dimensionless samples without units or scaling')
  const sets=[...s.matchAll(vector)]
  for(const match of sets){
    const key=match[1]!.toLowerCase(),members=match[2]!.trim().split(/\s*,\s*|\s+/)
    if(members.length!==3||members.some(v=>!/^[+\-]?\d+(?:\.0+)?$/.test(v))){
      c.fail('每列需要三个整数样本','Each input must contain exactly three integer samples')
      continue
    }
    members.forEach((v,i)=>c.add(key+i,Number(v)))
  }
  if(sampleSite.test(s.replace(vector,''))){
    c.fail('请核对额外的样本定义或移位','Check for extra sample definitions or shifted inputs')
  }
  // 单独出现的 n=0 也可能是所求下标，不能据此认定两行从零起。
  const starts=[...s.matchAll(/(?:从|自|(?:starts?|begins?|starting|beginning|indexed)\s+(?:at|from))\s*(?:(?:下标|索引|index)\s*)?(?:[kn]\s*=\s*)?([+\-]?\d+(?:\.\d+)?|零|一|zero\b|one\b|minus one\b)(?!\d)/gi)]
  if(starts.some(m=>!['0','零','zero'].includes(m[1]!.toLowerCase()))||/(?:起点|起始下标|首项下标|first index)\s*(?:为|是|=|is)?\s*(?:-|[1-9])|[−-]\d+\s*[≤<]\s*[nk]/i.test(s))
    c.fail('两列的首项都必须在下标 0','Both sequences must start at index zero')
  const joint=/(?:都|均|一起|两(?:个)?(?:列|序列)|^|[，。,.!;]\s*)\s*(?:从|自)\s*(?:(?:下标|索引)\s*)?(?:[kn]\s*=\s*)?(?:0|零)\s*(?:开始|起)|(?:both|sequences|inputs|each)\s+(?:starts?|begins?|indexed)\s+(?:at|from)\s+(?:index\s*)?(?:n\s*=\s*)?(?:zero|0)\b|(?:均|都|both\s+)(?:为)?(?:零基|zero[- ]indexed)|\b[nk]\s*=\s*0\s*(?:,\s*1\s*,|\.{2,3})\s*2\b/i
  if(!joint.test(s)&&starts.length!==2)c.incomplete('x[0], h[0]')
  for(const query of s.matchAll(/(?<![a-z\d])y\s*\[\s*([+\-]?\d+(?:\.\d+)?)\s*\]/gi))
    c.add('n',Number(query[1]))
  for(const query of s.matchAll(/(?:求|计算|在|当|取|\bat\b|\bfor\b)\s*(?:下标|index)?\s*n\s*=\s*([+\-]?\d+(?:\.\d+)?)(?![\d.]|\s*[,，]\s*\d|\s*(?:起|开始))/gi))
    c.add('n',Number(query[1]))
  if(c.value('n')===undefined&&/完整(?:的)?(?:线性|离散)?卷积|全部(?:的)?输出|全部样本|full (?:linear )?convolution|all (?:output )?samples/i.test(s))
    c.convention('n',4) // 两行各长 3，完整输出必然算到 3+3−2。
  checkShift(c)
  if(!sets.length)c.incomplete('x, h')
  return c.finish(domain)
}
