import type {Conditions} from './bind-core.js'

// These models use dimensionless coordinates. Keep the original
// decimal. A prefix of an expression or a measurement is not a coordinate.
export const decimal=String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?`

// A positive target must never become exact zero by underflow. The
// exponent shift converts probabilities to percentages in base ten.
export function literal(raw:string,shift=0){
  const [digits,exp]=raw.toLowerCase().split('e')
  const value=Number(digits+'e'+(Number(exp??0)+shift))
  return value===0&&/[1-9]/.test(digits!)?NaN:value
}

// "The probability changes to 24%" describes a readout. "Raise the cutoff
// to 0.5" changes an input. The latter invalidates the original setup.
const multiple=/另(?:取|一组)|分别取|改[为成到用]|换[为成到用]|调[到至为]|\b(?:instead|rather than|switch(?:ed)?|replace)\b/i
const adjust=/(?:改变|调整) *(?:[acqsxy]\b|门槛|阈值|给定值|系数|距离)|(?:\b[acqsxy]\b|门槛|阈值|给定值|系数|距离) *(?:变[为成到]|(?:拖|提高|升|降|缩|增|减)[到至为]|加倍|翻倍)/i
const tune=/\b(?:(?:change[ds]?|vary|adjust|raise|lower|shorten|increase|decrease) (?:the )?|(?:set|move) (?:the )?(?=[a-z]+ (?:to|by)\b))(?:[acqsxy]|cutoff|threshold|slice|coefficient|distance)\b/i
export function oneSetup(c:Conditions,text=c.text){
  // Asking why the origin is *not* a minimum is a question about the result.
  c.reject(/默认|任选|随便取|选项|不要|不取|不是 *(?:沿|从|均匀|[acqsfxy]\b)|\b(?:default|preset|option|not (?:use|take|from|along|uniform\w*|[cqsfxy]\b))\b/i,
    '请明确给出一组固定题设','Give a single, fixed set of conditions')
  if(multiple.test(text)||adjust.test(text)||tune.test(text))
    c.fail('条件发生变化，请重新给定一组数值','The conditions changed. Specify a single set of values.')
}

// Accept a sentence boundary, a condition separator or a prose transition.
// A bare operator, another number or a unit such as cm must not follow.
const end=/^(?:$|[\n。,:;!?、|)\]”」]|\.(?![.\d]))/
const prose=/^(?:的(?!平方|立方)|[上内里中在从处时沿向且与并离]|之间|均匀|竖带|截面|取|移向|收|缩|趋|逐渐|慢慢|个?单位|(?:and|with|where|in|along|on|at|to|from|towards?|as|for|units?|shrinks?|narrows?)\b)/i
const alternative=/^(?:,|、|或|和|到|至|移向|向|and\b|or\b|to\b|towards?\b) *[+-]?(?:\d|\.\d)/i

// Check both boundaries. For example, do not read 2 X=0.6 or Y≤0.3/2
// as assignments to X and the cutoff.
export function standalone(c:Conditions,text:string,index:number,match:string){
  const before=text.slice(0,index).replace(/ +$/,'')
  const after=text.slice(index+match.length).replace(/^ +/,'')
  if(/[\d+*/^=<>≤≥×÷·±-]$/.test(before)||alternative.test(after)||(!end.test(after)&&!prose.test(after)))
    c.fail('只支持单独给定的无量纲数值和完整的式子','Use standalone dimensionless numbers and complete expressions')
}

/** Remove only the labelled matches so each caller can check for incompatible
 * equations left in the question. All groups in label are non-capturing. */
export function readScalar(c:Conditions,text:string,key:string,label:RegExp){
  const pattern=new RegExp(`(?:${label.source}) *(${decimal})`,'gi')
  return text.replace(pattern,(match:string,value:string,index:number,input:string)=>{
    standalone(c,input,index,match)
    c.add(key,literal(value))
    return ' '
  })
}

// 十进制相减，避免内外半径之差和试点相对高度在边界偏移。
export function difference(a:number,b:number){
  const parts=[a,b].map(v=>{
    const [m,e]=v.toExponential().split('e')
    return {n:BigInt(m!.replace('.','')),exp:Number(e)-(m!.split('.')[1]?.length??0)}
  })
  const shift=Math.min(...parts.map(p=>p.exp))
  const exact=parts.map(p=>p.n*10n**BigInt(p.exp-shift))
  return Number(String(exact[0]!-exact[1]!)+'e'+shift)
}
