import {trussDomain} from '../labs/mechanisms-ranges.js'
import {Conditions,none,type Binding} from './bind-core.js'
import {bindCrank,bindShaft} from './bind-mechanisms-rotary.js'
import {bindPitot} from './bind-mechanisms-pitot.js'

// A stated span and height alone do not make a symmetric truss. AC is a
// diagonal length, never the horizontal offset of C. Require both supports.
const triangle=/三(?:杆|根杆|角形?)(?:平面|铰接|静定)?桁架|(?:three|3)[ -]bar(?: truss|s,? A pinned)|triangular (?:pin.jointed )?truss/i
const pin=/(?:^|[^a-z])A *(?:点|端|处)? *(?:为|是|用|设)? *(?:固定)?铰(?:接?支|座|(?= *[、,和B]))|\bpin(?:ned)?(?: support)? at A\b|\bA (?:is )?pinned\b/i
const roller=/(?:^|[^a-z])B *(?:点|端|处)? *(?:为|是|用|设)? *(?:水平面? *)?(?:滚(?:动|轴|轮)?(?:支|座|(?=[、,。; ]|$))|可动铰)|\broller(?: support)? at B\b|\bB (?:is )?on (?:a )?rollers?\b/i
const down=/向下|朝下|下压|↓|\bdown(?:wards?)?\b/i
const apex=/(?:顶点|上节点|(?<![a-z])C(?![a-z])|\bapex\b)/i
const mid=/(?:顶点|上节点|(?<![a-z])C) *(?:点|节点)? *(?:位于|位在|在|是)? *(?:底边|跨度|AB)? *(?:的)?(?:跨中|中点正上方)(?! *(?:偏|向|往|以|左|右|附|旁))|\bC (?:is )?(?:[\d.]+ (?:m|cm|mm) )?(?:over|above|at) mid[- ]?span\b/i
const otherPin=/(?:^|[^a-z])[ABD-Z] *(?:点|端|处|节点)? *(?:还|也|另|各)? *(?:承受|受|作用|施加|有|向下|下压)|\b(?:at|on) (?:joint )?[ABD-Z]\b(?! (?:height|level|horizontal))|(?:底杆|斜杆|(?:AB|BC|AC) *(?:杆|中点|跨中))|[AB] *(?:和|与|、) *[AB] *两点/i

export function bind(model:string,text:string):Binding {
  if(model==='pitothead')return bindPitot(text)
  if(model==='shafttwist')return bindShaft(text)
  if(model==='slidercrank')return bindCrank(text)
  if(model!=='jointtruss'||!text.trim())return none()
  const c=new Conditions(text),t=c.text
  if(!/桁架|\btruss\b|\bthree bars\b/i.test(t))return none()
  c.reject(/空间桁架|多跨|四杆|(?:不(?:是|计|用)|非)三杆桁架|不(?:在|位于)跨中|不等高|高差|固定端|超静定|悬臂|固支|刚接|斜面|(?:A *(?:点|端)? *(?:为|是)? *(?:可动铰|滚)|B *(?:点|端)? *(?:为|是)? *(?:固定)?铰支)|\b(?:space truss|four[ -]bar|indeterminate|cantilever|fixed end|inclined support|roller at A|pin at B|B (?:is )?pinned)\b/i,
    '只支持 A 铰支、B 在水平面滚支的三杆平面桁架','Requires three plane bars, A pinned, B on a level roller')
  c.reject(/均布|分布(?:荷载|载荷|力)|斜向|倾斜|水平(?:推力|力|荷载|载荷)|(?:向上|朝上)(?:推|拉|的?力|的?荷载|的?载荷| *\d)|两(?:处|个|点|股)(?:集中|力|载荷|荷载)|另(?:有|加|施加)|还受|还施加|不(?:是|计|受)(?:竖直)?向下|力偶|(?<!不)(?:计入|考虑|计及)自重|自重(?:不[可得能]|为)|\b(?:distributed|oblique|inclined load|horizontal (?:load|force)|two (?:point )?loads|additional load|upwards? (?:force|load)|(?:include|including|with) (?:the )?self.weight)\b/i,
    '只能在 C 施加一处竖直向下的集中力，不计自重','Only one downward point load at C, ignoring self-weight')
  if(!triangle.test(t))c.incomplete('three bars')
  if(!pin.test(t)||!roller.test(t))c.incomplete('A pin, B roller')
  let loads=0
  for(const q of c.facts){
    const s=q.label,r=q.right
    if(/(?:跨度|跨长|跨径|底边(?: *AB)?长|AB *长|\bspan(?: length)?)$/i.test(s)||q.symbol==='l'||/^(?:跨(?:度|长)|span\b)/i.test(r)){
      c.take('span','m',q)
    }else if(/(?:高度?|竖直距离|\b(?:height|rise))$/i.test(s)||q.symbol==='h'||/^above mid[- ]?span\b/i.test(r)){
      c.take('height','m',q)
    }else if(/(?:A *(?:点)? *(?:右侧|右方|以右|的?水平距离|水平)|水平距(?:离)? *A(?: *点)?|horizontal (?:offset|distance) from A)$/i.test(s)||
      /^(?:to the )?right of A\b/i.test(r)||q.symbol==='x'){
      c.take('apex','m',q)
    }else if(/(?:轴力|内力|反力|拉力|压力|\b(?:reaction|compression|tension|axial force)|\b(?:R[AB]|N(?:AB|BC|AC)))$/i.test(s)){
      continue
    }else if(q.dimension==='N'||q.symbol==='p'||/(?:载荷|荷载|集中力|向下|下压|加载|\bload)$/i.test(s)){
      if(++loads>1)c.fail('荷载不唯一','Multiple load values')
      // Attach direction and point to the load statement, not a later
      // explanation of the force on another joint.
      const before=s.split(/[;。!?\n]|\.(?=\s)/).at(-1)!,after=r.split(/[,;。!?.\n]/)[0]!
      const clause=before.split(',').at(-1)!.trimStart()
      const local=clause+' '+after
      // “C 在跨中，高 3 m，仅受……” keeps C as its subject. An isolated
      // “向下加载” after the geometry does not tell us which joint.
      const carried=/^(?:仅|只)?(?:承受|受)/.test(clause)&&apex.test(before)&&!otherPin.test(before)
      if(otherPin.test(local)||/向上|朝上|↑|\bupwards?\b/i.test(local))c.fail('受载点或方向不符','Wrong loading point or direction')
      if(!down.test(local))c.incomplete('direction')
      if(!apex.test(local)&&!carried)c.incomplete('load at C')
      c.take('load','kN',q)
    }else if(q.dimension==='N/m')c.fail('不支持线荷载','Line loads are unsupported')
    else if(q.dimension==='m')c.incomplete('geometry')
  }
  const L=c.value('span')
  if(L!==undefined&&mid.test(t))c.add('apex',L/2)
  if(/(?:顶点|(?<![a-z])C) *(?:点)? *(?:位于|在)? *A *(?:点)?正上方|\bC (?:is )?directly above A\b/i.test(t))c.add('apex',0)
  if(L!==undefined&&/(?:顶点|(?<![a-z])C) *(?:点)? *(?:位于|在)? *B *(?:点)?正上方|\bC (?:is )?directly above B\b/i.test(t))c.add('apex',L)
  if((c.value('apex')??0)>(L??Infinity))c.fail('C 的投影在跨度外','C lies outside the span')
  return c.finish(trussDomain)
}
