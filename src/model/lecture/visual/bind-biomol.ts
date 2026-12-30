/** 只认题面中有归属的数值。教材固定常数要核对，不能拿它们填别的滑块。 */
import {aminoTypes} from '../labs/biomol-amino.js'
import {mbHalf} from '../labs/biomol-oxygen.js'
import {models} from '../labs/biomol.js'
import {Conditions,none,type Binding} from './bind-core.js'

type Dimension='scalar'|'concentration'|'rate'|'pressure'
type Model=keyof typeof models
type Store=(value:number,before:string,after:string)=>void
const literal=String.raw`[+-]? *(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?`
const equals=String.raw` *(?:(?:[=:]|等于|固定为|设为|取值为|取|为|是|均为|都是|改为|改成|变为|调到|调至|设定为|is fixed at|达到|到|of|is|are|equals?|to|at) *)?`
const concentration=/^([mμun]?)(?:M|mol(?: *\/ *[Ll]| *[· ] *[Ll]\^-1))(?![a-zA-Z\d])/
const perTime=/^(?:(?:\/ *|per +)(min|s)|(?:· *)?(min|s)\^-1)(?![a-zA-Z\d])/
const more=/^(?:[+*/%^=±×÷~～–—→-]|[.:,] *\d|[eE](?:[+\d-]|$)|[<>]|(?:和|与|和另一个|或|至|到|、|to|or|and|through|plus|minus|vs\.?|versus|, +)(?: +)?[+-]? *[.\d])/
const unit=/^(?:[a-zA-ZμΩ°]+(?:\b|(?=\d))|[毫微纳]?(?:摩尔|米|秒|帕)|托|摄氏|百分)/i
const scalarUnit=/^(?:[kmμnu]?(?:mol|M|Pa|Hz|g|V|s|m|L)|torr|mmHg|atm|bar|K|°|托|秒|分钟|[毫微纳]?摩尔)(?![a-zA-Z])/i
const conjunction=/^(?:and|or|at|to|is|as|with|for|from|in|of|under|when|then|on|using|was|the|while)\b/i

function changePrefix(c:Conditions,digits:string,shift:number){
  const [base,e='0']=digits.replace(/ /g,'').split(/e/i)
  const n=Number(base+'e'+(Number(e)+shift))
  if(n===0&&/[1-9]/.test(base!))c.fail('数值过小，不能读作零','The input is too small to represent')
  return n
}

function read(c:Conditions,text:string,key:string,label:RegExp,dim:Dimension='scalar',save?:Store){
  const rx=new RegExp(String.raw`(?<![a-z0-9_Δ])(?:${label.source})${equals}(${literal})`,'gi')
  for(const m of text.matchAll(rx)){
    const before=text.slice(0,m.index).trimEnd()
    let tail=text.slice(m.index+m[0].length).split('\n',1)[0]!.trimStart()
    if(/[Δδ]$/.test(before))continue
    if(/(?:默认(?:值|参数)?|任选|选项 *[A-D]|例如|举例|default|preset|option [a-d]|for example)[^,;。!?\n]{0,16}$/i.test(before)){
      c.fail('示例或备选数字不作题设','Examples and options cannot supply inputs')
      continue
    }
    const digits=m[1]!
    let value=changePrefix(c,digits,0),hasUnit=dim==='scalar'
    if(dim==='pressure'){
      const found=/^(?:Torr\b|托(?:尔)?)/i.exec(tail)
      if(found){hasUnit=true;tail=tail.slice(found[0].length).trimStart()}
    }
    if(dim==='concentration'||dim==='rate'){
      const found=concentration.exec(tail)
      if(found){
        const power=found[1]==='n'?-9:found[1]==='m'?-3:found[1]?-6:0
        value=changePrefix(c,digits,power+(dim==='rate'?6:3))
        tail=tail.slice(found[0].length).trimStart()
        hasUnit=true
        if(dim==='rate'){
          const time=perTime.exec(tail)
          if(!time){c.fail('极限初速要有每秒或每分钟','Vmax needs a time denominator');continue}
          if((time[1]??time[2])==='min')value/=60
          tail=tail.slice(time[0].length).trimStart()
        }
      }
    }
    if(key==='ratio'&&!save&&tail.startsWith(':')){
      const denominator=new RegExp(String.raw`^: *(${literal})`,'i').exec(tail)
      const d=denominator?changePrefix(c,denominator[1]!,0):0
      if(!(d>0)){c.fail('比值的分母应为正','A ratio needs a positive denominator');continue}
      value/=d
      tail=tail.slice(denominator![0].length).trimStart()
    }
    const nextLabel=/^(?:Km|Vmax|pKa|pH) *(?:[=:]|为|是|取|is |\d)/i.test(tail)
    if(more.test(tail)||(!nextLabel&&scalarUnit.test(tail))||/^(?:[·×]|per +(?:min|s)\b)/i.test(tail)){
      c.fail(key+' 数值不唯一或单位不符','Ambiguous value or incompatible unit for '+key)
      continue
    }
    if(!hasUnit){
      if(unit.test(tail)&&!conjunction.test(tail)){
        c.fail(key+' 的单位与模型不符','Incompatible unit for '+key)
        continue
      }
      if(value!==0){c.incomplete(key);continue}
    }
    if(save)save(value,before,tail)
    else c.add(key,value)
  }
}

// 扫描从零开始，终点才是模型输入。任意两端的区间不能按同一约定处理。
function fromZero(text:string,label:RegExp){
  return text.replace(new RegExp(String.raw`(?:from +)?(${label.source}) *(?:从|(?:goes +)?from)? *0(?:\.0+)? *(?:扫到|变到|增加到|到|to|→) *(?=[+.\d-])`,'gi'),'$1=')
}
function verify(c:Conditions,key:string,actual:number,fixed:number){
  if(!Number.isFinite(fixed))c.fail('此分子没有所列的解离级数','That dissociation step does not exist')
  else if(actual!==fixed)c.fail('此图固定 '+key+' = '+fixed,'This model fixes '+key+' = '+fixed)
}

function amino(c:Conditions,s:string){
  if(!/氨基酸|甘氨酸|天冬氨酸|赖氨酸|\b(?:amino acids?|glycine|gly|lysine|lys|aspartic acid|aspartate|asp)\b/i.test(s))return false
  c.reject(/残基|多肽|二肽|三肽|蛋白质?[中里内]|酶的?活性(?:位点|中心)|(?:谷|组|丙|精|半胱|酪|丝|缬|亮|脯|色|苏|蛋|甲硫|苯丙)氨酸|酰胺|肽链|肽键|酯化|乙酰化|(?:poly|di|tri)?peptide|\bresidue|\bin (?:a |the )?protein|active site|glutam(?:ic|ate|ine)|asparagine|histidine|arginine|alanine|cysteine|tyrosine|serine|valine|leucine|proline|tryptophan|threonine|methionine/i,
    '仅支持游离的甘氨酸、天冬氨酸或赖氨酸','Requires free glycine, aspartic acid or lysine')
  const species=[/甘氨酸|\b(?:glycine|gly)\b/i,/天冬氨酸|\b(?:aspartic acid|aspartate|asp)\b/i,/赖氨酸|\b(?:lysine|lys)\b/i]
  species.forEach((pattern,i)=>{if(pattern.test(s))c.add('amino',i)})
  const target=fromZero(s,/pH/)
  if(/(?:pH *(?:从|from)|from +pH) *[+-]?[.\d]/i.test(target)){
    c.fail('曲线从 pH 0 开始，请指定唯一终点','Charge sweeps start at pH 0 and need one target')
  }
  read(c,target,'ph',/pH/)
  const acid=aminoTypes[c.value('amino')!]
  if(!acid)return true
  // 允许教材按序列全列或用下标单独给出 pKa。只核实，不将它读成目标 pH。
  const list=new RegExp(String.raw`\bpK(?:a?([123])(?= *(?:[=:]|为|是|取|等于|is\b)| +[+.\d-])|a(?![a-z\d]))(?: *(?:分别为|分别是|数值为|values? of|values? are))?${equals}(${literal}(?: *(?:or|and|和|与|及|、|,) *${literal})*)`,'gi')
  for(const m of s.matchAll(list)){
    const values=m[2]!.match(new RegExp(literal,'gi'))!.map(n=>Number(n.replace(/ /g,'')))
    if(m[1]&&values.length===1)verify(c,'pKa'+m[1],values[0]!,acid.pk[Number(m[1])-1]!)
    else if(values.length!==acid.pk.length||values.some((n,i)=>n!==acid.pk[i])){
      c.fail('题中 pKa 与本图逐级常数不符','The pKa list differs from the model')
    }
  }
  return true
}

function buffer(c:Conditions,s:string){
  if(!models.bufferpair.cue.test(s)&&!/(?:缓冲(?:液|对|溶液|体系)|一元弱酸|pKa|Henderson|\[A-?\])/i.test(s))return false
  c.reject(/二元酸|多元酸|变容|改变体积|稀释|多级解离|polyprotic|diprotic|volume change|dilut|\[HA\] *\/ *\[A-?\]/i,
    '仅支持恒容一元酸和起始 [A⁻]/[HA]','Requires one monoprotic pair at constant volume and initial [A⁻]/[HA]')
  for(const m of s.matchAll(/([+-]?\d+(?:\.\d+)?) *°C\b/gi))verify(c,'T (°C)',Number(m[1]),25)
  for(const m of s.matchAll(/([+-]?\d+(?:\.\d+)?) *K\b/g))verify(c,'T (K)',Number(m[1]),298.15)
  for(const m of s.matchAll(new RegExp(String.raw`\bKw${equals}(${literal})`,'gi')))verify(c,'Kw',changePrefix(c,m[1]!,0),1e-14)
  c.reject(/(?:净酸当量|net acid (?:load|equivalents?)) *q\b/i,'q 是净碱当量，请明确酸扰动的符号','q is a net base load. Clarify the sign of the acid load.')
  read(c,s,'total',/(?:共轭对)?总浓度(?: *C)?|total(?: pair)?(?: concentration)?(?: C)?|(?<!°)C/,'concentration')
  read(c,s,'pka',/pKa/)
  read(c,s,'ratio',/\[A\^?-?\] *\/ *\[HA\](?: *ratio)?|初始(?:平衡)?(?:比值|比|比例)|initial ratio/)
  if(/(?:HA *[与和、] *A-?|A-? *[与和、] *HA) *(?:初始|起始)?(?:等浓度|等量|等摩尔)|\bequimolar (?:HA and A|buffer)/i.test(s))c.add('ratio',1)
  read(c,fromZero(s,/q|净碱当量|net base load/),'load',/q|净碱当量|净碱负荷|net base (?:load|equivalents?)/,'concentration')
  read(c,s,'load',/净酸当量|净酸负荷|net acid (?:load|equivalents?)/,'concentration',n=>{
    if(n<0)c.fail('净酸当量的符号不明确','Unclear sign of the acid load')
    else c.add('load',-n)
  })
  const component=(base:boolean):Store=>n=>{
    const r=c.value('ratio'),total=c.value('total')
    if(r===undefined||total===undefined)return
    const expected=total*(base?r:1)/(1+r)
    if(Math.abs(expected-n)>1e-12*total)c.fail('初始组分与总浓度或比值矛盾','Initial components disagree with the total or ratio')
  }
  read(c,s,'total',/(?:起始|初始|initial|starting) *\[HA\]/,'concentration',component(false))
  read(c,s,'total',/(?:起始|初始|initial|starting) *\[A\^?-\]/,'concentration',component(true))
  read(c,s,'ratio',/(?:起始|初始|initial|starting) *pH/,'scalar',ph=>{
    const pk=c.value('pka'),r=c.value('ratio')
    if(pk!==undefined&&r!==undefined&&Math.abs(pk+Math.log10(r)-ph)>1e-10){
      c.fail('初始 pH 和题给浓度比不一致','Initial pH conflicts with the given ratio')
    }
  })
  return true
}

const globin=/血红蛋白|肌红蛋白|\b(?:ha?emoglobin|myoglobin|Hb|Mb)\b/gi
const myoglobin=/肌红蛋白|\b(?:myoglobin|Mb)\b/i
function oxygen(c:Conditions,s:string){
  const names=s.match(globin)
  if(!names||(!models.oxybind.cue.test(s)&&!/(?:氧分压|P *50|Hill|pO2|\bn *=)/i.test(s)))return false
  c.reject(/(?:血红蛋白|\bHb\b) *(?:是|有|仅有|只含|含有)? *(?:单链|[一1]条链|[一1]个(?:氧结合)?位点)|(?:肌红蛋白|\bMb\b) *(?:是|有|仅有|只含|含有)? *(?:四聚体|[四4]条链|[四4]个(?:氧结合)?位点)|\b(?:Hb|ha?emoglobin) (?:is|has) (?:one|a single) (?:chain|site)|\b(?:Mb|myoglobin) (?:is a tetramer|has four (?:chains|sites))/i,
    '此图中 Hb 有四个位点，Mb 有一个位点','The model has four sites for Hb and one for Mb')
  c.reject(/胎儿|碳氧血红蛋白|高铁血红蛋白|Bohr|波尔效应|酸碱效应|fetal|carboxyha?emoglobin|metha?emoglobin/i,
    '图中只比较固定环境下的 Hb 和 Mb 氧占有率','Requires a fixed-environment Hb and Mb comparison')
  // 2.8 Torr 常属 Mb，n=2.8 常属 Hb，不能按数字是否相同推断归属。
  const both=names.some(n=>myoglobin.test(n))&&names.some(n=>!myoglobin.test(n))
  const assign=(key:'p50'|'hill'):Store=>(value,before,after)=>{
    const context=before.split(/[,;。!?\n]|\.(?!\d)/).at(-1)!
    const here=context.match(globin)
    if((here?.some(n=>myoglobin.test(n))&&here.some(n=>!myoglobin.test(n)))||
        /^(?:of|for) (?:Hb|Mb|ha?emoglobin|myoglobin)\b/i.test(after)){
      c.fail('请分别标出 Hb 和 Mb 的条件','Distinguish the Hb and Mb parameters')
      return
    }
    const owner=before.match(globin)?.at(-1)
    if(!owner&&both)c.incomplete(key)
    else if(myoglobin.test(owner??names[0]!))verify(c,key==='p50'?'Mb P₅₀ (Torr)':'Mb n',value,key==='p50'?mbHalf:1)
    else c.add(key,value)
  }
  read(c,s,'p50',/P *50|半饱和(?:氧)?分压|half[- ]saturation pressure/,'pressure',assign('p50'))
  read(c,s,'hill',/Hill *(?:系数|指数|coefficient|exponent)|希尔(?:系数|指数)|nH?/,'scalar',assign('hill'))
  const pressure=/(?<!半饱和)氧(?:气)?分压|pO2|(?:partial )?pressure of oxygen|oxygen (?:partial )?pressure|(?:occupancy|saturation)(?: on the vertical line)? at/
  read(c,fromZero(s,pressure),'pressure',pressure,'pressure')
  return true
}

function enzyme(c:Conditions,s:string){
  if(!/酶|底物浓度|米氏|抑制|\b(?:enzyme|inhibition|substrate|Michaelis)\b|\[S\]/i.test(s)&&!/\b(?:Km|Vmax)\b/.test(s))return false
  c.reject(/不可逆抑制|多底物|双底物|协同酶|变构酶|底物抑制|产物抑制|irreversible inhibition|allosteric enzyme|substrate inhibition|bisubstrate|product inhibition/i,
    '需要单底物可逆抑制的初速模型','Requires single-substrate initial rates with reversible inhibition')
  const normal=(key:string):Store=>(value,before)=>{
    if(/(?:表观(?:的)?|抑制后(?:的)?|apparent|\binhibited) *$/i.test(before)){
      c.fail('请标明无抑制时的 Km 和 Vmax','Specify uninhibited Km and Vmax')
    }else c.add(key,value)
  }
  read(c,s,'km',/Km|原?米氏常数|Michaelis constant/,'concentration',normal('km'))
  read(c,s,'vmax',/Vmax|原?极限初速|最大(?:初速|速率)|maximum (?:initial )?(?:rate|velocity)/,'rate',normal('vmax'))
  read(c,s,'s',/\[S\]|底物浓度|substrate concentration/,'concentration')
  if(/(?:\[S\] *(?:=|等于) *Km|Km *(?:=|等于) *\[S\]|\[S\] *[与和] *Km *(?:均为|都是))/i.test(s)){
    const km=c.value('km'),substrate=c.value('s')
    if(km!==undefined)c.add('s',km)
    if(substrate!==undefined)c.add('km',substrate)
  }
  read(c,s,'alpha',/α|alpha/)
  read(c,s,'prime',/(?:α|alpha) *['′’]|alpha prime|prime/)
  const free=/无抑制(?:剂)?|未加抑制剂|不加抑制剂|\b(?:without (?:an? )?inhibitor|no inhibition|uninhibited enzyme)\b/i
    .test(s.replace(/无抑制(?:时)?(?:的)? *(?=Km|Vmax|米氏常数|极限初速)/gi,''))
  const competitive=/(?<![非反])竞争性?抑制|(?<!non[- ])\bcompetitive inhibition/i.test(s)
  const uncompetitive=/反竞争性?抑制|\buncompetitive inhibition/i.test(s)
  const pure=/纯非竞争|\bpure non[- ]?competitive inhibition/i.test(s)
  const noncompetitive=/非竞争性?抑制|\bnon[- ]?competitive inhibition/i.test(s)||pure
  const mixed=/混合型?抑制|\bmixed inhibition/i.test(s)
  if([free,competitive,uncompetitive,noncompetitive,mixed].filter(Boolean).length>1){
    c.fail('请一次只给一种抑制条件','Give one inhibition regime at a time')
  }
  // 只按题中明说的抑制定义补必然等式。未提抑制不等于声明无抑制。
  if(free||competitive)c.add('prime',1)
  if(free||uncompetitive)c.add('alpha',1)
  const a=c.value('alpha'),b=c.value('prime')
  if(pure){
    if(a!==undefined)c.add('prime',a)
    if(b!==undefined)c.add('alpha',b)
  }
  // [I]、Ki 不是本图的输入。若题目同时给了它们和有效因子，只检验一致性。
  if(/\[I\]|\bKi\b/i.test(s)){
    const extra=new Conditions(s)
    read(extra,s,'i',/\[I\]/,'concentration')
    read(extra,s,'ki',/Ki/,'concentration')
    read(extra,s,'kp',/Ki *['′’]/,'concentration')
    const i=extra.value('i')
    const result=extra.finish({i:[0,Number.MAX_VALUE],ki:[Number.MIN_VALUE,Number.MAX_VALUE],kp:[Number.MIN_VALUE,Number.MAX_VALUE]})
    if(result.status==='conflict')c.fail('抑制剂条件互相矛盾','Conflicting inhibitor conditions')
    for(const [key,factor] of [['ki',a],['kp',b]] as const){
      const k=extra.value(key)
      if(i!==undefined&&k!==undefined&&factor!==undefined&&Math.abs(factor-1-i/k)>1e-12*factor){
        c.fail('有效因子与题给的抑制条件不符','Inhibitor condition disagrees with the stated factor')
      }
    }
  }
  if(((competitive||noncompetitive||mixed)&&a===1)||((uncompetitive||noncompetitive||mixed)&&b===1)||
      (mixed&&a!==undefined&&a===b))c.fail('抑制类型与因子矛盾','Inhibition type conflicts with the factors')
  return true
}

const parse={aminocharge:amino,bufferpair:buffer,oxybind:oxygen,enzrate:enzyme}
export function bind(model:string,text:string):Binding{
  if(!Object.hasOwn(parse,model)||!text.trim())return none()
  const key=model as Model
  const c=new Conditions(text)
  const s=c.text.replace(/\\alpha\b/g,'α').replace(/\^?\\prime\b/g,'′').replace(/V\\max\b/g,'Vmax')
    .replace(/([毫微纳]?)摩尔 *(?:\/|每) *升/g,(_,prefix:string)=>
      (prefix==='毫'?'m':prefix==='微'?'μ':prefix==='纳'?'n':'')+'M')
    .replace(/M *(?:\/|每) *秒/g,'M/s').replace(/M *(?:\/|每) *分钟/g,'M/min')
  if(!parse[key](c,s))return none()
  c.reject(/(?:[,;。] *(?:再|随后|然后|接着|接下来)? *(?:改为|改成|变为|换成|调到|扫到|调至|升到|降到|then (?:set|change) to)|(?:并非|不是|不等于|≠|is not|instead of)) *[+.-]?\d/i,
    '请明确给出唯一条件','Specify one unambiguous condition set')
  const domain:Parameters<Conditions['finish']>[0]={}
  for(const control of models[key].spec.controls){
    domain[control.key]=[control.min,control.max,!!control.count]
    if(c.value(control.key)===undefined)c.incomplete(control.key)
  }
  return c.finish(domain)
}
