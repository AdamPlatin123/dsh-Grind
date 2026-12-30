import {Conditions,none,type Binding} from './bind-core.js'
import {decimal,literal,oneSetup,standalone} from './bind-mathlens-literal.js'

const support=String.raw`-1 *(?:,|、) *0 *(?:, *(?:and )?|、|and ) *1`
const uniform=new RegExp(String.raw`\bx *(?:`+[
  `等(?:可能|概率)地?取 *${support}(?: *这?三个值)?`,
  `在 *${support} *上均匀分布`,
  `(?:be |is )?uniform(?:ly distributed)? (?:on|over) *${support}`,
  `takes ${support} with equal probability`,
].join('|')+')','gi')
const event=new RegExp(String.raw`\bp *\( *y *= *1 *\| *x *= *(${decimal}) *\)`,'gi')
const selected=new RegExp(String.raw`\bx *= *(${decimal})(?: *(?:这(?:一)?列|这一栏))?`,'gi')

// A column must be explicitly singled out. In particular, "0" in the
// support of X, in Cov(X,Y)=0 or in the label Y=0 is not a column choice.
function readColumn(c:Conditions,input:string){
  const text=input.replace(event,(match:string,value:string,index:number)=>{
    standalone(c,input,index,match)
    c.add('column',literal(value))
    return ' '
  })
  return text.replace(selected,(match:string,value:string,index:number)=>{
    const context=/(?:观察|给定|选中?列?|看|当|\b(?:given|when|watch|select(?:ed)?|column|for|condition on)) *$/i
    const explicit=/^ *时/.test(text.slice(index+match.length))||/列$|栏$/.test(match)
    if(!explicit&&!context.test(text.slice(0,index)))
      c.fail('请明确选中 X 的一列','Specify the selected X column')
    standalone(c,text,index,match)
    c.add('column',literal(value))
    return ' '
  })
}

// The unused branch is an independent Bernoulli(2/3) draw, not any
// variable with mean 2/3. State the switch's independence separately.
function baseline(c:Conditions,text:string){
  let independent=false,binary=false,random=false
  function fact(pattern:RegExp,record:()=>void){
    text=text.replace(pattern,(match:string,index:number,source:string)=>{
      standalone(c,source,index,match)
      record()
      return ' '
    })
  }
  fact(/(?:开关与 *x *[、,和] *b *独立|(?:the )?switch is independent of x and b\b)/gi,()=>{random=true})
  fact(/(?:x *[、,] *b *[、,和] *开关相互独立|x, *b and the switch are mutually independent)/gi,()=>{
    independent=random=true
  })
  fact(/\bb *(?:[与和] *x *独立|独立于 *x|(?:is |be )?independent of x\b)/gi,()=>{independent=true})
  fact(/\bb *(?:[~∼]|服从) *bernoulli *\( *2 *\/ *3 *\)/gi,()=>{binary=true})
  fact(/(?:另取独立的 *b *, *b *以 *2 *\/ *3 *的概率取 *1 *, *否则取 *0|an independent b is 1 with probability 2 *\/ *3 and 0 otherwise)/gi,()=>{
    binary=independent=true
  })
  return {text,independent,binary,random}
}

// A fixed lottery chooses one of the two values. It is not a weighted
// average. A bare probability is in [0,1], whereas the control uses %.
const rate=String.raw`(${decimal}) *(%)?`
const choices=[
  new RegExp(String.raw`(独立地?)?以 *${rate} *的?概率 *(?:令|取)? *y *= *x *\^ *2 *,? *否则 *(?:令|取)? *y *= *b`,'gi'),
  new RegExp(String.raw`\b(independently )?(?:set|choose) y *= *x *\^ *2 with probability *${rate} *,? *and y *= *b otherwise`,'gi'),
  new RegExp(String.raw`起初 *y *= *b *, *(独立地?)?(?:逐渐)?把改用 *x *\^ *2 *的概率调到 *${rate}`,'gi'),
  new RegExp(String.raw`\bstart with y *= *b and (independently )?raise the chance of using x *\^ *2 to *${rate}`,'gi'),
]
function readChoice(c:Conditions,input:string){
  const base=baseline(c,input)
  let text=base.text
  for(const pattern of choices){
    text=text.replace(pattern,(match:string,random:string|undefined,n:string,percent:string|undefined,index:number,source:string)=>{
      standalone(c,source,index,match)
      const mix=literal(n,percent?0:2)
      if(!base.independent)c.incomplete('B ⟂ X')
      if(!base.binary)c.incomplete('B ~ Bernoulli(2/3)')
      // At either endpoint the switch is constant. Otherwise a stated
      // overall probability alone does not determine the three columns.
      if(!random&&!base.random&&mix>0&&mix<100)c.incomplete('S ⟂ (X, B)')
      c.add('mix',mix)
      return ' '
    })
  }
  return text
}

// The original lesson starts from an independent Bernoulli draw and
// explicitly ends at the deterministic square. The endpoint is 100% only
// when this limit or an unconditional Y=X² has actually been stated.
function readSquare(c:Conditions,text:string){
  const initial=/(?:起初 *y *独立地以 *2 *\/ *3 *的概率取 *1 *, *否则取 *0|at first y independently takes 1 with probability 2 *\/ *3, *else 0)/gi
  const final=/(?:逐步增加改用 *x *\^ *2 *的概率, *直到每次都用 *x *\^ *2|gradually switch to x *\^ *2 until y always equals x *\^ *2)/gi
  if(initial.test(text))text=text.replace(initial,' ').replace(final,'Y=X^2')
  return text.replace(/\by *(?:=|等于|equals?) *x *\^ *2/gi,(match:string,index:number,input:string)=>{
    standalone(c,input,index,match)
    const prefix=input.slice(0,index).split(/[。;!,?:\n]|\.(?!\d)/).at(-1)!.trim()
    if(!/^(?:设|取|令|let|set)?$/i.test(prefix))c.incomplete('Y = X²')
    else c.add('mix',100)
    return ' '
  })
}

export function covarianceProblem(input:string):Binding{
  const c=new Conditions(input.replace(/\\(?:d|t)?frac *\{2\} *\{3\}/g,'2/3'))
  let text=c.text.replace(/\\mid\b/g,'|').replace(/\\sim\b/g,'~')
  if(!/协方差|不相关|等(?:概率|可能)|均匀分布|covariance|uncorrelated|uniform|x *\^ *2/i.test(text))return none()
  c.reject(/(?:不|非)独立地|开关依赖|\bnot independently\b|switch depends on/i,
    '混合开关须与 X 和 B 独立','The switch must be independent of X and B')
  if(!uniform.test(text))c.incomplete('X ~ Uniform{−1, 0, 1}')
  text=text.replace(uniform,(match:string,index:number,source:string)=>{
    standalone(c,source,index,match)
    return ' '
  })
  text=readColumn(c,text)
  text=readChoice(c,text)
  text=readSquare(c,text)
  oneSetup(c,text)

  // The official question also spells out the event without P(…|…).
  text=text.replace(/y *= *1 *(?=的概率)|what percentage have y *= *1(?=[?.]|$)/gi,' ')
  const extra=/(?:\b(?:[xybsp]|mix|lambda)|λ) *(?:[=<>≤≥≈≠~∼∈]|is uniform|be uniform|等可能|等概率)/i
  const unresolved=/\bb\b|%|否则|改用|换成|概率调|概率 *(?:为|是|=|等于) *[+.\d-]|(?:with probability|otherwise|chance of|instead)\b/i
  if(extra.test(text)||unresolved.test(text))
    c.fail('请核对 X 的分布、独立选择的规则和观察列','Check the law of X, the independent choice and the selected column')
  return c.finish({mix:[0,100],column:[-1,1,true]})
}
