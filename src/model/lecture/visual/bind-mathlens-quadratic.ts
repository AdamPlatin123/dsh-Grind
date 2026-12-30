import {Conditions,none,type Binding} from './bind-core.js'
import {decimal,oneSetup,readScalar,standalone} from './bind-mathlens-literal.js'

// Match only the two conventional orders of this particular quadratic.
// No evaluation, expansion or deletion of higher-order terms.
const definition=String.raw`(?<![a-z\d])(?:f(?: *\( *x *, *y *\))?|z) *= *`
const xy=String.raw`(2 *c|c|${decimal}) *[*·×]? *x *[*·×]? *y`
const form=new RegExp(String.raw`${definition}x *\^ *2 *\+ *(?:y *\^ *2 *\+ *${xy}|${xy} *\+ *y *\^ *2)`,'gi')

export function quadraticProblem(input:string):Binding{
  const c=new Conditions(input)
  let text=c.text.replace(/\bwalk one unit\b/gi,'walk 1 unit')
  if(!/二次型|二阶判别|鞍点|海森|Hessian|quadratic form|saddle|x *\^ *2|y *= *- *x/i.test(text))return none()
  oneSetup(c)
  c.reject(/弧长|曲面距离|沿曲面|时间|平移|绕原点|arc length|along the surface|surface distance|translation|translated/i,
    '请使用从原点出发的平面距离','Use a distance in the plane from the origin')
  c.reject(/\| *[xy] *\||四次项|fourth (?:power|order)/i,
    '只支持给定的二次型','Only the specified quadratic form is supported')
  let origin=/原点|\borigin\b/i.test(text)
  const point=new RegExp(String.raw`\( *(${decimal}) *, *(${decimal}) *\)`,'gi')
  for(const m of text.matchAll(point)){
    if(Number(m[1])||Number(m[2]))c.fail('只支持以原点为取样起点','The probe must start at the origin')
    else origin=true
  }
  if(!origin)c.incomplete('O(0,0)')

  // A distance is a separate input. Do not infer it from either coordinate.
  text=readScalar(c,text,'probe',/(?<![a-z\d])s *=|(?:平面|取样)?距离 *(?:取|为|是|=)?|[距离]原点|\bdistance *(?:of|=)?|走|\bwalk\b/)
  text=readScalar(c,text,'c',/(?<![a-z\d])c *=/)
  let diagonal=false
  text=text.replace(/(?<![a-z\d])y *= *- *x/gi,(match:string,index:number,source:string)=>{
    standalone(c,source,index,match)
    diagonal=true
    return ' '
  })
  if(!diagonal)c.incomplete('y = −x')
  text=text.replace(form,(match:string,last:string|undefined,middle:string|undefined,index:number,source:string)=>{
    standalone(c,source,index,match)
    const beta=(last??middle)!.replaceAll(' ','').toLowerCase()
    const given=c.value('c')
    if(beta==='2c'||beta==='c'){
      if(given===undefined)c.incomplete('c')
      else c.add('mixed',beta==='2c'?given:given/2)
    }else{
      const mixed=Number(beta)/2
      c.add('mixed',mixed)
      if(given!==undefined&&given!==mixed)c.fail('给定 c 与 xy 系数不一致','The coefficient of xy must equal 2c')
    }
    // Only a complete quadratic states that the fourth-order term is absent.
    c.add('fourth',0)
    return ' '
  })
  if(new RegExp(definition,'i').test(text)||/(?<![a-z])(?:[xycqs]|[a-z] *\( *x *, *y *\)) *[=<>≤≥≈]/i.test(text))
    c.fail('只支持原点处的指定二次型和 y = −x 截面','Use the stated quadratic at the origin and the y = −x section')
  return c.finish({mixed:[0,2],fourth:[-1,1,true],probe:[.1,1]})
}
