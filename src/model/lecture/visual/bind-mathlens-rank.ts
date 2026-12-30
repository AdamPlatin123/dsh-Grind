import {Conditions,none,type Binding} from './bind-core.js'
import {decimal,difference,literal,oneSetup,readScalar,standalone} from './bind-mathlens-literal.js'

const mapping=/(?<![a-z\d])a *(?:把|maps|:)? *\( *([^()\n]{1,36}) *\) *(?:=|送到|to|↦|→|\\mapsto) *\( *([^()\n]{1,40}) *\)/gi
const target=new RegExp(String.raw`(?:\bb *=|目标(?:向量)? *(?:是|为|=)|\b(?:aim for|target (?:is|=))) *\( *(${decimal}) *, *(${decimal}) *\)`,'gi')

// Exactly two outputs in the original input order. A generic system of
// equations, a different column or a translated map cannot establish A.
function readMap(c:Conditions,text:string){
  let specified=false
  const rest=text.replace(mapping,(match:string,from:string,to:string,index:number)=>{
    standalone(c,text,index,match)
    const input=from.replaceAll(' ','').toLowerCase()
    const output=to.replaceAll(' ','').toLowerCase()
    const row=input==='x1,x2,x3'?/^x1\+x2,(?:0|(?:(k|-?1|0)[*·×]?|(-))?x3)$/:
      input==='x,y,z'?/^x\+y,(?:0|(?:(k|-?1|0)[*·×]?|(-))?z)$/:undefined
    const m=row?.exec(output)
    if(!m)c.fail('只支持前两项相加、第三项乘 k 的映射','Use the map (x₁+x₂, kx₃) in the given coordinate order')
    else{
      specified=true
      if(output.endsWith(',0'))c.add('k',0)
      else if(m[2])c.add('k',-1)
      else if(m[1]!=='k')c.add('k',Number(m[1]??1))
    }
    return ' '
  })
  if(!specified)c.incomplete('A(x₁,x₂,x₃)')
  return {rest,specified}
}

export function rankProblem(input:string):Binding{
  const c=new Conditions(input)
  if(!/秩|零空间|解集|试点|乘 *k|\b(?:rank|nullity|probe|multiply the third|a *(?:\(|maps|把))|kx3/i.test(c.text))return none()
  oneSetup(c)
  c.reject(/(?:试点|目标|系数|[bk]) *(?:的?第[一二]项|也)? *(?:抬高|拖到|降低|上移|下移|放回|恢复|变[成为])|(?:raise|lower|drag|restore) (?:the )?(?:(?:first|second) )?(?:probe|target|k)\b|set (?:k|(?:the )?(?:first |second )?target coordinate) to\b/i,
    '试点或映射发生变化，请给定一组固定条件','Use one fixed map, target and probe')
  const {rest,specified}=readMap(c,c.text)
  let text=rest.replace(/\ba +x *= *b\b/gi,'Ax=b')
  text=readScalar(c,text,'k',/(?<![a-z\d])k *=/)
  text=text.replace(target,(match:string,x:string,y:string,index:number,source:string)=>{
    standalone(c,source,index,match)
    c.add('first',literal(x))
    c.add('second',literal(y))
    return ' '
  })

  text=readScalar(c,text,'first',/(?<![a-z\d])b1 *=/)
  text=readScalar(c,text,'second',/(?<![a-z\d])b2 *=/)

  // The control is a signed shift, not z. The reference is b₂/k where
  // defined, and the zero plane even for an inconsistent system at k=0.
  text=readScalar(c,text,'lift',/(?:试点的?竖直偏移|vertical shift of (?:the )?probe|probe(?:'s)? vertical shift) *(?:为|是|取|=|is|of|to)/)
  text=readScalar(c,text,'height',/(?:试点的?高度|probe(?:'s)? height) *(?:x3|z)? *(?:为|是|取|=|is|of|to)/)
  const k=c.value('k'),second=c.value('second'),height=c.value('height')
  if(specified&&height!==undefined&&second!==undefined&&(k===-1||k===0||k===1)){
    const base=k===0?0:second/k,delta=difference(height,base)
    if(!Number.isFinite(delta)||difference(base,-delta)!==height)
      c.fail('竖直偏移无法保留给定高度的精度','The shift cannot preserve the stated probe height')
    else c.add('lift',delta)
  }
  const otherMap=/(?<![a-z])(?:a *\(|[a-z] *\([^()\n]{1,36}\) *(?:=|↦|→))/i
  if(otherMap.test(text)||/(?<![a-z])(?:[abk]|b[12]|x[123]?|[yz]) *[=≈≤≥<>]/i.test(text))
    c.fail('请核对映射、目标和试点条件','Check the map, target and probe conditions')
  return c.finish({k:[-1,1,true],first:[-1,1],second:[-1,1],lift:[-1,1]})
}
