/** A region between functions can lie wholly below the axis while its
 * signed height is positive. Only correct an unqualified sign rule about
 * this region. A plot of the difference, a quotation or a question stays
 * untouched. The submitted text stays in the tutor call, the correction
 * is returned in the tool feedback. */
import type { Chalk } from '../chalk/types.js'
import { inspect } from '../chalk/state.js'
import { curvesFor } from '../chalk/math-curves.js'

const signCN=/(^|[。！：:；;，,]\s*)(?:在)?(?:[xX]\s*轴|横轴)(?:的)?(?:上方|上面|以上)(?:的)?(?:面积|部分|那一块)?(?:算|为|取|是|记作?|计作?)正(?:值|数)?[，,、]\s*(?:(?:[xX]\s*轴|横轴)(?:的)?)?(?:下方|下面|以下)(?:的)?(?:面积|部分|那一块)?(?:算|为|取|是|记作?|计作?)负(?:值|数)?(?=[。；;！]|$)/
const signEN=/(^|[.!:;]\s+)(?:the )?area above the x[- ]axis (?:is|counts as) positive,? (?:and )?(?:the )?(?:area )?below (?:it |the x[- ]axis )?(?:is |counts as )?negative(?=[.;!]|$)/i
const other=/差(?:值)?(?:曲线|函数|的图)|函数差|差的正负|单条曲线|一条曲线和|被积函数|曲线与横轴|错[在误]|误以为|以为|难道|有人说|并非|错误|反例|不能说|并不是|不对|不成立|对吗|成立吗|["“「][^”」"]{0,3}(?:x\s*轴|横轴)|[?？]|\b(?:mistake|wrong|diff(?:erence)? (?:function|curve)|integrand|suppose|people say|not true)\b/i

export function signReference(scene:Chalk,say:string):string|undefined {
  if(scene.domain!=='math'||scene.guess||!/面积|交点|两条曲线|area|intersections?|curves/i.test(say)||other.test(say))return
  const zh=signCN.test(say)
  if(!zh&&!signEN.test(say))return
  const state=inspect(scene)
  if(!state.ok)return
  if(!state.resolved.parts.some(p=>p.kind==='curve'))return
  const {plots,marks}=curvesFor(state.resolved,zh)
  if(plots.length!==2||!marks.some(m=>m.g&&(m.part.kind==='cross'||m.part.kind==='integral')))return
  if(marks.some(m=>m.part.kind==='integral'&&!m.g))return
  const [f,g]=[plots[0]!,plots[1]!]
  const lo=Math.max(f.lo,g.lo),hi=Math.min(f.hi,g.hi)
  if(!(lo<hi)||![f,g].every(c=>c.coefficients?.n.some(x=>x!==0n)))return
  // Demand a visible nonzero strip on one side of the axis. Do not infer
  // the sign or the value of the integral from a sample.
  let strip=false
  for(let i=1;i<32;i++){
    const x=lo+(hi-lo)*i/32,u=f.fn(x),v=g.fn(x)
    if(u*v>0&&Math.abs(u-v)>1e-8*Math.max(1,Math.abs(u),Math.abs(v))){strip=true;break}
  }
  if(!strip)return
  return zh?say.replace(signCN,'$1在同一个横坐标上，先看两条曲线谁高。用上面的高度减下面的，差为正，减的顺序反过来就为负'):
    say.replace(signEN,'$1For these two curves, the difference is positive where the first curve lies above the second and negative where it lies below')
}
