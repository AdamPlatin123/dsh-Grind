/** 只读取题中明确的计量关系。代谢物名称和讲到的中间产物不能决定从哪一步开始算。 */
import { Conditions, none, type Binding } from './bind-core.js'

/** 同一条件下的两项自由能。把水解式和目标反应式相加是记账，绝不推断它们已经偶联。 */
export function coupled(text:string):Binding{
  if(!/ATP/i.test(text))return none()
  const c=new Conditions(text), s=c.text
  const split=/(?:各自|单独|分别|独立)(?:发生|进行)|不(?:发生|再)?偶联|未偶联|互不偶联|\b(?:uncoupled|separate reactions|not coupled|independently)\b/i
  const together=/(?:1\s*[:∶比]\s*1|一比一|one.to.one).{0,12}(?:偶联|耦联|coupl)|(?:偶联|耦联|coupl\w*).{0,10}(?:1\s*[:∶比]\s*1|一比一|one.to.one)/i
  if(split.test(s))c.add('linked',0)
  if(together.test(s))c.add('linked',1)
  const label=/(?:葡萄糖(?:的)?磷酸化|目标反应|底物磷酸化|磷酸化反应|ATP\s*(?:的)?水解|(?:glucose )?phosphorylation|target reaction|ATP hydrolysis)\s*(?:的|反应|is|为|是|取|:|=|ΔG[°'′0]*|\s){0,9}([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(kJ\s*\/\s*mol|kJ[· ]+mol\^?-1|千焦每摩尔|千焦\/摩尔)(?![\w/])/gi
  const matches=[...s.matchAll(label)]
  if(!matches.length)return none()
  for(const m of matches)c.add(/ATP/i.test(m[0])?'hydrolysis':'cost',Number(m[1]))
  c.reject(/不同条件|两分子\s*ATP|不同标准|非标准态|换[一用种]|改为|误差|[≈~<>]|[千毫]?卡路里|\bkcal|different conditions|two ATP|instead|uncertain|approximate/i,
    '这里只能把同一条件下明确给出的两项反应按 1∶1 比较','Supply the two values under the same conditions, with a 1:1 ratio')
  const leftover=s.replace(label,'').replace(together,'').replace(/(?:一|1)\s*(?:个|分子|个分子)?\s*(?:葡萄糖|ATP)/gi,'')
  if(/\d/.test(leftover))c.incomplete('stoichiometry')
  if(/葡萄糖|glucose/i.test(s)&&(c.value('cost')!==13.8||c.value('hydrolysis')!==-30.5))
    c.incomplete('glucose')
  return c.finish({cost:[0,80],hydrolysis:[-80,0],linked:[0,1,true]})
}

export function cycleStart(text:string):Binding {
  const c=new Conditions(text),s=c.text
  const step=/(?:从|起点(?:是|为)|取|用|starting (?:from|with)|start (?:from|with)|per)\s*(?:刚生成的)?(?:一|1|one|a)\s*(?:个分子|个|分子|molecule of)?\s*(丙酮酸|乙酰辅酶\s*A|pyruvate|acetyl[ -]CoA)/gi
  if(!/三羧酸循环|柠檬酸循环|克雷布斯循环|TCA|citric acid cycle|Krebs/i.test(s))return none()
  if(!/首圈|第一[轮圈]|第\s*1\s*[轮圈]|一圈|first (?:round|turn)|one turn/i.test(s))return none()
  for(const m of s.matchAll(step))c.add('entry',/丙酮酸|pyruvate/i.test(m[1]!)?1:0)
  if(c.value('entry')===undefined)return none()
  c.reject(/第[二三四234]圈|多圈|多轮|糖异生|不是|同位素交换|(?:not |second turn|multiple turns)/i,
    '这一模型只核对 1 个分子的第一圈','This model traces one molecule through the first turn only')
  return c.finish({entry:[0,1,true]})
}

/** 本图只追踪一对送到氧的电子。明确不要回流，或给定回流量时才补完整模型。 */
export function electronPair(text:string):Binding {
  const c=new Conditions(text),s=c.text
  if(!/线粒体|呼吸链|电子传递链|mitochondri|respiratory chain|electron transport chain/i.test(s))return none()
  if(!/(?:[1一]对|两个|2\s*个)\s*电子|one electron pair|two electrons|a pair of electrons/i.test(s))return none()
  if(/(?:基质.{0,8}NADH|matrix NADH)/i.test(s))c.add('donor',0)
  if(/琥珀酸|succinate/i.test(s))c.add('donor',1)
  if(c.value('donor')===undefined)return none()
  if(/(?:不计|忽略|没有|不考虑)(?:质子|H\+)?回流|no proton return|without (?:any )?proton return/i.test(s))c.add('back',0)
  for(const m of s.matchAll(/(?:回流|回到基质|返回基质|protons? returning)\s*(?:为|是|=)?\s*(?<![.\-])(\d+)\s*(?:个)?\s*(?:质子|H\+|protons?)/gi))
    c.add('back',Number(m[1]))
  for(const m of s.matchAll(/(?<![.\-\d])(\d+)\s*(?:个)?\s*(?:质子|H\+|protons?)\s*(?:经(?:过)?(?:ATP\s*)?合酶)?\s*(?:回流|回到基质|返回基质|return\b)/gi))
    c.add('back',Number(m[1]))
  c.reject(/叶绿体|类囊体|逆向|质子泄漏|漏回|胞质|穿梭|约有|大约|至少|至多|不超过|负数|[≈<>]|chloroplast|reverse flow|proton leak|cytosolic|shuttle|at least|about \d/i,
    '需按线粒体内膜的一对电子核算来源和回流量','Check the electron source and proton return for one pair at the inner mitochondrial membrane')
  return c.finish({donor:[0,1,true],back:[0,6,true]})
}

/** c 环大小来自题设，不能从“线粒体”三个字推定。只在合成方向按完整圈数结账。 */
export function rotor(text:string):Binding {
  const c=new Conditions(text),s=c.text
  if(!/ATP\s*合(?:成)?酶|ATP synthase/i.test(s))return none()
  const ring=/(?<![\w.])c\s*(\d+)(?![.\d])|(?<![.\-\d])(\d+)\s*(?:个)?\s*c\s*[- ]?(?:亚基|subunits?)|c\s*环(?:上)?(?:含有|包含|含|有|为|由)?\s*(\d+)\s*(?:个)?\s*(?:位点|亚基)/gi
  const turns=/(?:转动|旋转|转过|转了|转|完成|走完|转完)\s*([一二三两]|\d+)\s*整?圈|(?<![.\-\d])(\d+)\s*(?:full |complete |whole )?(?:turns?|revolutions?)\b/gi
  for(const m of s.matchAll(ring)){
    const n=Number(m[1]??m[2]??m[3])
    if(n!==8&&n!==10)c.fail('这里只能比较 c₈ 和 c₁₀。','This model compares c₈ and c₁₀ only.')
    else c.add('ring',n===10?1:0)
  }
  for(const m of s.matchAll(turns)){
    const v=m[1]??m[2]!
    c.add('turns',({一:1,二:2,两:2,三:3} as Record<string,number>)[v]??Number(v))
  }
  if(c.value('turns')===undefined&&c.value('ring')===undefined)return none()
  c.reject(/逆向|逆转|反转|反向|水解|反过来|解偶联|并非|不是|半圈|圈半|至少|至多|[≈~<>]|大约|[约负]\s*\d|换成|改为|reverse|backward|hydrolysis|uncoupl|instead|half|about|at least|\bnot\b/i,
    '只按合成方向和确定的整圈数核算。','Use a definite whole number of turns in the synthesis direction.')
  if(/\d/.test(s.replace(ring,'').replace(turns,'')))c.incomplete('rotation')
  return c.finish({ring:[0,1,true],turns:[1,3,true]})
}
