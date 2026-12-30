/** 只核对明确说出口的结果。条件、估算、待求量和别的时刻不能当成当前读数。 */
import { bioReading } from './sight-life.js'
import type { PhysicsAction, Step } from '../types.js'
import { checkModel, modelOf, settings, stopTime } from '../physics/registry.js'

type Result = [name:string, spoken:RegExp]
const voltage:Result=['输出电压', /(?:输出(?:端)?电压|V_?(?:o|out)|output voltage)$/i]
const gain:Result=['电压增益', /(?:电压增益|A_?v|voltage gain)$/i]
const byModel:Record<string,Result[]>={
  lens:[['像距 v',/(?:像距(?:\s*v)?|image distance)$/i],['放大率 m',/(?:横向放大率|有符号放大率|signed magnification)$/i]],
  invamp:[voltage,['线性电压增益',/(?:线性电压增益|闭环电压增益|电压增益|A_?v|linear gain)$/i]],
  opamp:[voltage],
  acphasor:[['电源有效值',/(?:电源电压(?:的)?有效值|电源有效值|总电压(?:的)?有效值|source rms(?: voltage)?)$/i],
    ['电源峰值',/(?:电源(?:电压)?(?:的)?峰值|source peak(?: voltage)?)$/i]],
  simplebeam:[['A 支反力',/(?:A (?:support )?reaction|R_?A|(?:左(?:端)?|A\s*点?)支(?:座)?(?:的)?反力)$/i],
    ['B 支反力',/(?:B (?:support )?reaction|R_?B|(?:右(?:端)?|B\s*点?)支(?:座)?(?:的)?反力)$/i]],
  ceequiv:[gain],emfollower:[gain],
  halfrect:[['输出峰值',/(?:输出(?:电压)?(?:的)?峰值|负载(?:电压)?(?:的)?峰值|peak output(?: voltage)?)$/i]],
  bjtload:[['管压降 VCE',/(?:管压降|[VU]_?CE)$/i],['集电极电流 IC',/(?:集电极电流|I_?C)$/i]],
}
const factor:Record<string,number>={'':1,'V/V':1,N:1,kN:1e3,V:1,mV:1e-3,'μV':1e-6,cm:1,mm:0.1,m:100,厘米:1,毫米:0.1,米:100,A:1,mA:1e-3,'μA':1e-6}
const verdict=/(?:=|为|是|读到|读出|等于|\bis\b)\s*([+\-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(V\/V|[mμ]?[VA]|k?N|[cm]?m|[厘毫]?米|倍)?(?=[，。！；,;!]|$|\.(?!\d)|\s*(?:所以|说明|这里|也就是|处于|正好|时为))/gi

export function wrongReading(a:PhysicsAction,step:Step):string|undefined {
  const warning=bioReading(a,step.say)
  if(warning)return warning
  const rules=byModel[a.model]
  const spec=modelOf(a.model)
  if(!Array.isArray(rules)||!spec||a.guess||checkModel(a).length)return
  const p=settings(spec,a)
  const t=stopTime(a,p,spec)
  if(!['halfrect','acphasor','simplebeam'].includes(a.model) && Math.abs(t-spec.duration(p))>1e-8)return
  const clean=step.say.normalize('NFKC').replace(/−/g,'-').replace(/µ/g,'μ').replace(/\\(?:mathrm|text)|[{}$]/g,'')
  for(const hit of clean.matchAll(verdict)) {
    const prev=clean.slice(0,hit.index).split(/[。；?!，,;]/).at(-1)!.trim()
    if(/如果|假设|假如|若|想成|错|不是|不会|误以为|有人说|估算|本来|理想情况|线性外推|假想|是不是|可能|would|estimate|\bif\b/i.test(prev))continue
    const rule=rules.find(([,matches])=>matches.test(prev))
    if(!rule)continue
    const metric=spec.sample(p,t,true).metrics.find(m=>m.label===rule[0])
    if (!metric||typeof metric.value!=='number') continue
    const unit=hit[2]==='倍'?'':hit[2]??''
    if ((metric.unit==='V/V'||!metric.unit) ? unit!=='' && unit!=='V/V' :
      metric.unit==='cm' ? !/^(?:[cm]?m|[厘毫]?米)$/.test(unit) :
      !unit || !Object.hasOwn(factor,unit) || !Object.hasOwn(factor,metric.unit) || unit.at(-1)!==metric.unit.at(-1) || unit==='V/V')continue
    const expected=metric.value*factor[metric.unit]!/factor[unit]!
    const n=Number(hit[1]), places=hit[1]!.split('.')[1]?.length??0
    const tol=Math.min(.500001*10**(-places),.025*Math.abs(expected))+1e-9
    if (Math.abs(n-expected)>tol)
      return 'the labelled '+metric.en+' disagrees with the board ('+Number(metric.value.toPrecision(7))+' '+metric.unit+'). Correct the spoken result. Keep all givens'
  }
}
