/** A fixed-bias wiring diagram is still relevant when the next line works
 * out a voltage. Promote it to the measured load line only if all four
 * independent inputs have been stated. Never solve a pending table cell. */
import type { PhysicsAction, Step } from '../types.js'
import { checkModel } from '../physics/registry.js'
import { bindVisual } from './bind.js'

const elsewhere=/分压偏置|射极跟随|输出特性族|静态失真|差分|频响|小信号|等效电路|负载电阻|正弦|截止失真|削顶|换成|改接|改为|断开|\bpnp\b|sinusoid|emitter follower|small.signal/i
const calculation=/(?:基极|集电极|晶体管|三极管|电源|输出|放大倍数|压降|collector|transistor|base current|i_?[bc]|R_?C)/i

function spoken(s:string):string {
  return s.replace(/集电极(?:上面|上|这边|端)?\s*(?:接着?|串着?|串联着?)\s*(?:一(?:个|只|颗))?\s*(?=\d)/g,'集电极电阻 ')
    .replace(/基极(?:流入|流进|注入|流过)(?:了|的是|的)?\s*(?=\d)/g,'基极电流 ')
    .replace(/(?:晶体管|三极管)(?:把[它这](?:股电流)?)?放大\s*([\d.]+)\s*倍/g,'β=$1')
    .replace(/(?:接到|接着|接在)\s*([\d.]+\s*(?:[mM]?V|伏))\s*(?:的)?电源/g,'接到电源 $1')
}

export function collectorStage(earlier:PhysicsAction,steps:readonly Step[],i:number,source:string,id:()=>string): Step|undefined {
  const circuit=earlier.model==='bjtguide'&&(earlier.params?.find(v=>v.key==='mode')?.value??0)===0
  if(!circuit&&earlier.model!=='bjtload')return
  const line=steps[i]!,word=line.say
  if(!line.do||!['write','derive','table','fill'].includes(line.do.type)||elsewhere.test(word)||!calculation.test(word))return
  const from=steps.slice(0,i).findLastIndex(s=>s.do?.type==='physics'&&s.do.model==='bjtguide')
  if(from<0)return
  const now=steps.slice(from,i+1).map(s=>s.say).join('\n')
  if(elsewhere.test(source+'\n'+now))return
  // The learner has to supply this output. Keep the last known condition.
  if(line.do.type==='table'&&line.do.rows.some(r=>r.some(cell=>/[?？]/.test(cell)))&&steps[i+1]?.do?.type==='ask')
    return line
  if(line.do.type!=='derive'&&line.do.type!=='write')return
  const b=bindVisual('bjtload',spoken(source+'\n'+now))
  if(b.status==='conflict')return
  if(circuit&&b.status==='ready'&&!steps.slice(i+1).some(s=>s.do&&'guess' in s.do&&s.do.guess)){
    const action:PhysicsAction={type:'physics',id:id(),model:'bjtload',params:b.params,at:6}
    if(!checkModel(action).length)return {...line,beside:action}
  }
  // If only an intermediate value is being explained keep the actual circuit;
  // missing conditions are not permission to introduce a numerical model.
  if(!/图上|曲线|波形|轨迹|负载线|工作点|交点|时刻|graph|load line|waveform/i.test(word))return line
}
