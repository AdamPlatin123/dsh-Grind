/** 区域必须带边界，点必须落在题给的曲线上。只读完整的函数和区间，不从后面的图猜。 */
import { compileExpr } from '../expr.js'
import type { AreaAction, PlotAction, PointAction } from '../types.js'
import { clean } from './need-speech.js'
import { graph } from './sketch-function.js'
import type { Sketch } from './sketch-common.js'
import type { Sight } from './sight.js'

export type Ink = { plot:PlotAction; accent:AreaAction|PointAction }

const decimal=String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`
const eq=/(?:\by|f\s*\(\s*x\s*\))\s*(?:=|等于)\s*/gi
const bounds=new RegExp(String.raw`(?:\bx\s*(?:=|为|从|取|∈)\s*|从\s*(?:x\s*=\s*)?|from\s+(?:x\s*=\s*)?|between\s+|\[)\[?\s*(`+decimal+String.raw`)\s*(?:到|至|and|to|,)\s*(?:x\s*=\s*)?(`+decimal+String.raw`)(?![\d./]|\s*(?:π|pi|倍))`,'gi')
const dot=new RegExp(String.raw`(?:[点在]|point |mark )?\s*([A-Z]\d?)\s*(?:在|是|位于|的?坐标(?:为|是)|at)?\s*\(\s*(`+decimal+String.raw`)\s*,\s*(`+decimal+String.raw`)\s*\)`)
const numbers=(m:RegExpMatchArray)=>m.slice(1).map(Number)

function given(q:Sketch):string|undefined{
  const s=clean(q.line)
  const source=s.match(eq)?s:q.context.map(clean).find(t=>t.match(eq))
  if(!source)return
  const found=[...source.matchAll(eq)]
  if(found.length!==1)return
  const expr=source.slice(found[0]!.index!+found[0]![0].length)
    .split(/[。，,？！;；]|(?:的|在|与|和|下方|上方|曲线|上[的标选]|上有|上取|之间|从|当|\bon\b|\bfrom\b|\bbetween\b|\band\b)/i)[0]?.trim()
  if(!expr||/[\\<>≤≥~…]|(?:分段|极坐标|倒数|离散|垂直渐近线|piecewise|discrete|polar)/i.test(source))return
  return graph({...q,line:'画出 y = '+expr+' 的图像',context:[]})?.fn
}

const cleanFn=(s:string)=>s.replace(/\s/g,'').replace(/(\d|\))(?=x|pi|sin|cos|ln|exp|sqrt|abs|\()/g,'$1*').replaceAll('−','-').replaceAll('²','^2').replaceAll('³','^3')
export function sameFn(a:string,b:string){
  return cleanFn(a.replaceAll('**','^'))===cleanFn(b.replaceAll('**','^'))
}

export function spotOnCurve(q:Sketch,role:Sight,old?:PlotAction):Ink|undefined {
  if(role==='tail')return probability(q)
  const s=clean(q.line).replaceAll('−','-')
  const found=given(q)
  if(!found&&(!old||s.match(eq)||q.context.some(t=>clean(t).match(eq))))return
  const fn=found??old!.fn
  if(old&&!sameFn(fn,old.fn))return
  const plot:PlotAction=old??{type:'plot',id:q.id,fn,label:'y = '+fn.replaceAll('^2','²').replaceAll('^3','³'),xMin:-4,xMax:4}
  const target=plot.id
  if(role==='range') {
    if(/两(?:个|条)|之间的差|旋转|绕轴|切线|曲面|极限|\bx\s*[<>≤≥]|分别|两侧|above and below|two curves|volume|rotate/i.test(s) ||
       !/面积|涂|阴影|着色|[x横]轴|shade|area|x.axis/i.test(s))return
    const ranges=[...s.matchAll(bounds)]
    if(ranges.length!==1)return
    const [lo,hi]=numbers(ranges[0]!) as [number,number]
    if(!Number.isFinite(hi-lo)||hi-lo<1e-4||Math.max(Math.abs(lo),Math.abs(hi))>1e4||old&&(lo<plot.xMin||hi>plot.xMax))return
    // 不跨奇点涂色。此处只自动处理连续的初等式，不把离散采样通过当作连续性证明。
    if(!/^(?:[\d.x+*^()-]|sin|cos|abs|exp|pi)+$/i.test(fn)||/\^(?![1-9]\d?(?![\d.]))/.test(fn))return
    const width=hi-lo
    const window=old?plot:{...plot,xMin:lo-width*.12,xMax:hi+width*.12}
    return {plot:window,accent:{type:'area',target,from:lo,to:hi,label:'['+lo+', '+hi+']'}}
  }
  const matches=[...s.matchAll(new RegExp(dot,'g'))]
  const point=matches[0]
  if(!point||matches.length!==1||/平移|之外|曲线外|不在|移动到|改为|off (?:the )?curve/i.test(s))return
  const [,name,xSource,ySource]=point
  const x=Number(xSource),y=Number(ySource)
  try {
    const expected=compileExpr(fn)(x)
    if(!Number.isFinite(expected+x+y)||Math.abs(y-expected)>1e-10*Math.max(1,Math.abs(y))||
       Math.abs(x)>1e4||old&&(x<old.xMin||x>old.xMax))return
  } catch {return}
  const span=Math.max(2,Math.abs(x)*1.35)
  return {plot:old??{...plot,xMin:-span,xMax:span},accent:{type:'point',target,name,x,label:name}}
}

const mean=new RegExp(String.raw`(?:均值|期望|mean|μ)\s*(?:为|是|is|=|:)?\s*(`+decimal+String.raw`)(?![\d./])`,'gi')
const deviation=new RegExp(String.raw`(?:标准差|standard deviation|σ)\s*(?:为|是|is|=|:)?\s*(`+decimal+String.raw`)(?![\d./])`,'gi')
const tail=new RegExp(String.raw`(?:[xz]\s*)?(大于等于|小于等于|大于|小于|超过|高于|低于|>=|<=|>|<|≥|≤|above|below|(?:greater|less) than|to the (?:left|right) of)\s*(`+decimal+String.raw`)(?![\d./]|\s*[%°])`,'gi')
const side=new RegExp(String.raw`(`+decimal+String.raw`)\s*(?:的|以)?(左|右)(?:侧|边|方)?`,'g')
function probability(q:Sketch):Ink|undefined{
  const s=clean(q.line).replaceAll('−','-')
  const context=/正态|normal (?:distribution|curve)|gaussian/i
  const other=/非正态|对数正态|二维|多元|混合|双尾|双侧|两侧|区间|条件概率|拒绝域|显著性|检验|p 值|方差|lognormal|bivariate|two.tail|p.value|variance|significance/i
  const setup=context.test(s)?s:clean(q.context.find(t=>context.test(t))??'')+'\n'+s
  if(!context.test(setup)||other.test(setup))return
  const standard=/标准正态|standard normal/i.test(setup)
  const centers=[...setup.matchAll(mean)],widths=[...setup.matchAll(deviation)]
  if(centers.length>1||widths.length>1||!standard&&(!centers.length||!widths.length))return
  const mu=Number(centers[0]?.[1]??'0'),sd=Number(widths[0]?.[1]??'1')
  if(sd<1e-4||sd>1e4||Math.abs(mu)>1e4||standard&&(mu!==0||sd!==1))return
  const limits=[...s.matchAll(tail)].map(m=>({inclusive:/等于|=|≥|≤/.test(m[1]!),right:/大|超|高|>|≥|above|greater|right/i.test(m[1]!),x:Number(m[2])}))
  for(const m of s.matchAll(side))limits.push({inclusive:false,right:m[2]==='右',x:Number(m[1])})
  const limit=limits[0]
  if(!limit||limits.some(l=>l.x!==limit.x||l.right!==limit.right)||Math.abs(limit.x-mu)>2.5*sd)return
  if(/\d/.test(setup.replace(mean,'').replace(deviation,'').replace(tail,'').replace(side,'')))return
  const v=standard?'Z':'X', a=mu-4*sd,b=mu+4*sd
  const fn=standard?'exp(-x^2/2)/sqrt(2*pi)':'exp(-((x-('+mu+'))/'+sd+')^2/2)/('+sd+'*sqrt(2*pi))'
  const description=q.zh?'尾部继续向'+(limit.right?'右':'左')+'延伸':(limit.right?'Right':'Left')+' tail continues'
  return {plot:{type:'plot',id:q.id,fn,xMin:a,xMax:b,xLabel:v,yLabel:q.zh?'概率密度':'Density',label:description},
    accent:{type:'area',target:q.id,from:limit.right?limit.x:a,to:limit.right?b:limit.x,label:v+(limit.inclusive?(limit.right?' ≥ ':' ≤ '):(limit.right?' > ':' < '))+limit.x}}
}
