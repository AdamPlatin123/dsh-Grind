/** 只有方向、没有计数或底物时，画线粒体内膜两侧，不能假定电子入口和泵出量。
 * OpenStax Biology 2e 第 7.4 节。箭头只表示方向，不按复合体数目或化学计量绘制。 */
import { modelOf, settings, stopTime, checkModel } from '../physics/registry.js'
import type { PhysicsAction } from '../types.js'
import { pointer, scene, segment, tag, type Sketch } from './sketch-common.js'
import type { SceneAction } from '../scene.js'

const pumping=/(?:从|由|把|将)?(?:线粒体)?基质(?:侧|中|里)?(?:的质子|的?H\+|一侧)?(?:被|向)?(?:泵[入向到出]|运[向到]|移[向到]|转移至|到|进入|推到|送到)(?:到|膜的|线粒体)?膜间(?:隙|腔)|from (?:the )?(?:mitochondrial )?matrix (?:to|into) (?:the )?intermembrane space/i
const returnFlow=/(?:通过|经由?|穿过|沿着?)\s*ATP\s*合(?:成)?酶.{0,12}(?:回|流向|进入)(?:到|流至|流到)?(?:线粒体)?基质|through ATP synthase.{0,18}(?:to|into) (?:the )?matrix/i

export function membrane(q:Sketch): SceneAction|undefined {
  const s=q.line.normalize('NFKC').replaceAll('⁺','+')
  if(!/质子|氢离子|H\+|protons?/i.test(s)||!/呼吸链|线粒体|内膜|respiratory chain|mitochondri/i.test(s))return
  // 不把叶绿体、反向工作、特定复合体、电子供体或计量问题画成无条件的线粒体概图。
  if(/\d|叶绿体|类囊体|复合体|逆向|反过来|并非|不是|是否|不泵|漏回|电子供体|NAD|FAD|解偶联|[?？]|complex|reverse|uncoupl|chloroplast|\bnot\b/i.test(s))return
  const out=pumping.test(s)&&/泵|pump/i.test(s)
  const back=returnFlow.test(s)
  const electrons=/电子沿|电子.{0,6}传递|electron (?:transfer|transport)|electrons? (?:pass|flow)/i.test(s)
  if(!out&&!back||/合(?:成)?酶|synthase/i.test(s)&&!back||/泵|pump/i.test(s)&&!out)return
  const two=out&&back, pumpX=two?55:72, synthX=two?83:72
  const zh=q.zh
  const parts=[
    segment('top',5,25,95,25,{look:'faint',thick:true}),segment('bottom',5,44,95,44,{look:'faint',thick:true}),
    tag('gap',23,11,zh?'膜间隙':'Intermembrane space'),tag('matrix',23,58,zh?'线粒体基质':'Matrix'),
    tag('membrane',17,34.5,zh?'内膜':'Inner membrane'),
  ]
  if(electrons)parts.push(pointer('electrons',32,34.5,pumpX-6,34.5),tag('electron',38,29,'e⁻'))
  if(out)parts.push(pointer('exit',pumpX,54,pumpX,15,{tone:'mine'}),
    tag('out',pumpX,9,'H⁺'),tag('pump',pumpX,60,zh?'泵出':'Pump out'))
  if(back)parts.push(pointer('return',synthX,15,synthX,54,{tone:'mine'}),
    tag('in',synthX,60,'H⁺'),tag('synthase',synthX,9,zh?'ATP 合酶':'ATP synthase'))
  return scene(q,zh?'线粒体内膜 · 箭头只表示方向':'Inner membrane · directions only',parts)
}

/** 只拦导师在当前图上明确断言的读数。疑问、引述、反例、讲下一步时的预告不算断言。 */
export function bioReading(a:PhysicsAction,say:string):string|undefined {
  if(!['glycolysis','atpcoupling'].includes(a.model)||checkModel(a).length)return
  const s=say.normalize('NFKC').replaceAll('−','-')
  if(/[?？“”「」"]|误以为|误区|其实|错误|不[是对]|有人|以为|如果|是否|可能|假设|预计|猜|不一定|并[不非]|别把|\b(?:if|mistake|not|wrong|guess|imagine|suppose)\b/i.test(s))return
  if(a.model==='atpcoupling'){
    if(/(?:断[开裂]|打断).{0,10}ATP.{0,14}键(?:本身)?(?:就|会|能|可以|直接){0,3}(?:放能|释[放出]能量)|ATP.{0,9}键(?:的)?(?:断裂|断开)(?:本身)?(?:就|会|能|可以|直接){0,3}(?:放能|释放能量)|breaking (?:the |an )?(?:terminal )?(?:ATP|phosphate) bond (?:itself )?releases energy/i.test(s))
      return 'Breaking a bond requires energy. Explain the free energy change of the complete reaction and show the actual transfer.'
    return
  }
  if(/每个|每一|分别|每条|一侧|假如|之前|刚才|过去|下一步|接下来|如果|分支|per (?:molecule|glucose)|each|before|later/i.test(s))return
  const spec=modelOf(a.model)!,p=settings(spec,a),t=stopTime(a,p,spec)
  if(t!==spec.duration(p))return
  for(const m of s.matchAll(/(净得|净产[生出]?|净生成|共生成|一共生成|总共生成|共投入|一共消耗|总共消耗|net(?: gain of)?|gross production of)\s*(?:了|是|为|is|=)?\s*([+-]?\d+(?:\.\d+)?)\s*(?:个|分子)?\s*ATP\b/gi)){
    const label=/净|net/i.test(m[1]!)?'净得 ATP':/投入|消耗/.test(m[1]!)?'投入 ATP':'生成 ATP'
    const amount=spec.sample(p,t,true).metrics.find(x=>x.label===label)
    if(amount && typeof amount.value==='number' && amount.value!==Number(m[2]))
      return 'Check the glucose count. The board shows '+amount.en+' = '+amount.value+'. Distinguish gross production from net yield.'
  }
}
