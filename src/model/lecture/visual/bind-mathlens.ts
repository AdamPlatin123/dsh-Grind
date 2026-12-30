import {Conditions,none,type Binding} from './bind-core.js'
import {sliceProblem} from './bind-mathlens-slice.js'
import {quadraticProblem} from './bind-mathlens-quadratic.js'

// 按题面十进制相减，0.35−0.3 正好在 0.05 的下界。
function difference(a:number,b:number){
  const parts=[a,b].map(v=>{
    const [m,e]=v.toExponential().split('e')
    return {n:BigInt(m!.replace('.','')),exp:Number(e)-(m!.split('.')[1]?.length??0)}
  })
  const shift=Math.min(...parts.map(p=>p.exp))
  const exact=parts.map(p=>p.n*10n**BigInt(p.exp-shift))
  return Number(String(exact[0]!-exact[1]!)+'e'+shift)
}

// 只认题面给出的两条径向长度、一个角宽。不从面积答案、坐标点、网格数反算条件。
function polarProblem(text:string):Binding{
  const input=text.replace(/\\(?:d|t)?frac\s*\{\s*(\d*)\s*(?:\\pi|π)\s*}\s*\{\s*(\d+)\s*}/g,'$1π/$2')
    .replace(/\\pi(?![a-zA-Z])/g,'π')
    .replace(/(?<![\d.])(?:(\d+(?:\.\d+)?)\s*)?π\s*\/\s*(\d+(?:\.\d+)?)(?:\s*(?:弧度|rad(?:ians?)?\b))?/gi,
      (_,n?:string,d?:string)=>Number(d)>0?`${180*Number(n??1)/Number(d)}°`:'NaN°')
    .replace(/(?<=\d)\s*弧度/g,' rad')
    .replace(/(角宽|内半径|外半径|径向宽度|Δ\s*[rθ]|r)\s*变(?:为|成)/g,'$1改为')
    // 接受 r=1 Δr=0.2 Δθ=30°，仍保留 2r=… 的系数。
    .replace(/((?:Δ\s*[rθ]|r)\s*=\s*[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*(?:mm|cm|m|°))?)\s+(?=(?:Δ\s*[rθ]|r)\s*=)/g,'$1, ')
  const c=new Conditions(input)
  if(!/极坐标|环扇形|扇环|内半径|径向宽度|Δ\s*[rθ]|polar|annular sector|inner radius|radial width/i.test(c.text))return none()
  c.reject(/球坐标|椭圆|螺线|双纽线|负半径|圆锥|NaN°|spherical|elliptic|spiral|ellipses?|negative radius/i,
    '只支持同心圆和两条射线围出的平面区域','Use a planar sector bounded by concentric arcs and two rays')
  const units=new Set<string>()
  let outer:number|undefined
  for(const q of c.facts){
    const label=q.label.split(/[,;。!?\n]/).at(-1)!.trim()
    const key=/(?:径向(?:宽度?|厚度|步长)|环厚|半径增量|radial (?:width|thickness|increment)|Δ\s*r|delta r)$/i.test(label)?'width':
      /(?:外半径|outer radius)(?: *R)?$/i.test(label)?'outer':
      /(?:内半径|起始半径|inner radius)(?: *r)?$/i.test(label)||/(?:^|[^A-Za-zΔ])r$/.test(label)?'radius':
      /(?:角宽|圆心角|张角|角度增量|angular (?:width|increment|span)|central angle|sector angle|(?:^|\band )angle|Δ\s*θ|delta theta)$/i.test(label)?'angle':undefined
    if(!key)continue
    // 拦住 2r、r+Δr、2Δθ 与 1π 等复合量。只接收独立给出的数值。
    if(/(?:[\d+*/=÷×·^-]|[rθπ])\s*(?:Δ\s*[rθ]|r)$/.test(label)
      ||/^(?:[πθΔ√°²³]|[+\-]\s*[πθΔ√]|弧度|千米|公里|分米|微米|纳米|英寸|英尺|像素)/.test(q.right)){
      c.fail('请单独给出径向长度与角宽','Give the radial lengths and angle as separate quantities')
      continue
    }
    if(key==='angle'){
      c.take(key,'°',q)
      continue
    }
    // 图中一格表示题目的一单位长度。两长度必须同单位，不能把厘米和米的裸数字相加。
    if(q.dimension==='m'){
      if(c.number(key,'m',q)===undefined)continue
      units.add(q.rawUnit.replace(/^厘米|^centimet(?:er|re)s?$/,'cm').replace(/^毫米|^millimet(?:er|re)s?$/,'mm').replace(/^米|^met(?:er|re)s?$/,'m'))
    }else{
      if(c.number(key,'',q)===undefined)continue
      if(/^[a-zA-Z\d]/.test(q.right)&&!/^(?:and|with|for|in polar)\b/i.test(q.right)){
        c.incomplete(key)
        continue
      }
      if(Number(q.digits)!==0)units.add('')
    }
    const n=Number(q.digits)
    if(!Number.isFinite(n)){
      c.fail('径向长度必须是有限数','Use a finite length')
      continue
    }
    if(key==='outer'){
      if(outer!==undefined&&outer!==n)c.fail('外半径有两个不同的值','Conflicting outer radii')
      outer=n
    }else c.add(key,n)
  }
  if(units.size>1)c.fail('两条径向长度须给同一单位','Both radii or widths must use the same length unit')
  if(outer!==undefined){
    const r=c.value('radius')
    if(r===undefined)c.incomplete('radius')
    else c.add('width',difference(outer,r))
  }
  return c.finish({radius:[0,4],width:[.05,2],angle:[5,120]})
}

export function bind(model:string,text:string):Binding{
  if(!text.trim())return none()
  if(model==='jointslice')return sliceProblem(text)
  if(model==='hessiancut')return quadraticProblem(text)
  return model==='polarcell'?polarProblem(text):none()
}
