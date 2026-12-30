/** 只自动绑定题面明确给出的游离葡萄糖分子数。糖酵解产物、剂量和选项不能当投入量。 */
import { Conditions, none } from './bind-core.js'
import type { Binding } from './bind-core.js'

const counts: Record<string,number> = { 一:1,两:2,二:2,三:3,四:4,五:5,one:1,two:2,three:3,four:4,five:5,a:1 }
const input = /(?<![a-z0-9_.^/一二三四五六七八九十百千])([+-]?\d+(?:\.\d+)?|[一二两三四五]|one|two|three|four|five|a) *(?:(?:个|分子|个分子)? *(?:游离的?)? *葡萄糖(?:分子)?|(?:molecules? of )?(?:free )?glucose\b(?: molecules?)?)/gi

export function bind(model:string,text:string): Binding {
  if (model!=='glycolysis') return none()
  const c=new Conditions(text)
  if (!/葡萄糖|糖酵解|\b(?:glucose|glycolysis)\b/i.test(c.text)) return none()
  c.reject(/葡萄糖 *(?:-? *[16] *[- ]? *磷酸|酸|苷)|[16] *-? *磷酸葡萄糖|glucose[- ]*[16][- ]*phosphate|\b(?:G6P|glycogen)\b|糖原/i,
    '请确认以游离葡萄糖为起点', 'Check that the starting molecule is free glucose')
  c.reject(/(?:葡萄糖|glucose) *(?:溶液|浓度|solution|concentration)|(?:\d|[一二两三四五]) *(?:毫?摩尔|毫?克|(?:[µμmun]?mol|[µμmk]?g)\b) *(?:of )?(?:游离|free )? *(?:葡萄糖|glucose)/i,
    '这里只能按分子个数演示', 'This scene takes a count of molecules')
  for(const m of c.text.matchAll(input)){
    const left=c.text.slice(0,m.index),right=c.text.slice(m.index+m[0].length)
    const option=/(?:\b[a-d] *[.):、]|(?:默认|选项|任意填|\b(?:default|preset|option)\b)[^,;。\n]{0,16}) *$/i
    const alternative=/^ *(?:或(?:者)?|至|到|[~–—]|or\b|to\b) *(?:[一二两三四五\d]|one\b|two\b|three\b|four\b|five\b)/i
    // “一个葡萄糖到两个丙酮酸”给的是反应两端，不是两个输入选项。
    const product=/^ *(?:至|到|to\b) *(?:[一二两三四五六]|\d+|one|two|three|four|five|six) *(?:个|分子|个分子|molecules? of)? *(?:丙酮酸|pyruvates?\b)/i
    if(option.test(left)||(alternative.test(right)&&!product.test(right))){
      c.fail('选项、默认值或范围不能代替题设', 'An option, preset or range cannot establish the glucose count')
      continue
    }
    if(/(?:或|至|到|约|超过|不足|至少|至多|不是|默认|选项 *[a-d]?|±|[~–—≈<>≤≥/]|(?:\d|[一二两三]) *[-+×、,]|点|\b(?:or|to|about|over|under|at least|at most|not|default|option [a-d])) *$/i.test(left)){
      c.fail('葡萄糖数须是单一明确的题设', 'Give one unambiguous glucose count')
      continue
    }
    if(/(?:产(?:生|出)?|形成|得到|生成|\b(?:produce[sd]?|yields?|forms?|gives?|makes?)) *$/i.test(left)) continue
    const n=m[1]!.toLowerCase()
    c.add('glucose',counts[n]??Number(n))
  }
  if(c.value('glucose')===undefined)c.incomplete('glucose')
  return c.finish({glucose:[1,3,true]})
}
