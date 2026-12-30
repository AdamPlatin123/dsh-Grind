/** Align spoken *stages* to a scene whose objects and inputs already passed validation.
 * A cue may move the playhead. It must not generate an answer, change a datum, or
 * turn a vague mention of time into a nearby sample. */
import { analyticPhase } from './chalk-progress.js'
import { schedule } from '../chalk/flow-sim.js'
import { read as propagation } from '../chalk/wave-field.js'
import { measured, timeUnit } from '../chalk/flow-time.js'
import { deg, machine } from '../chalk/linkage-machine.js'
import type { Chalk } from '../chalk/types.js'

function exact(value:number,end:number){
  const frame=Math.round(value)
  return frame>=0&&frame<=end&&Math.abs(frame-value)<1e-9?frame:undefined
}

function elapsed(line:string){
  const amounts=[...line.matchAll(/(?:^|[^\d.−-])(\d+(?:\.\d+)?)\s*(毫秒|纳秒|微秒|秒钟?|分钟|小时|ns|μs|µs|ms|s|min|h)(?![\w/])/ig)]
  if(amounts.length!==1||!/(?:\bt\s*=|在|经过|到达|时刻|[秒s]\s*(?:时|处|整|那一刻)|\bat )/i.test(line))return
  const a=amounts[0]!
  const {n,d}=measured(Number(a[1]),timeUnit(a[2]))
  return {n,d}
}

export function spokenPhase(s:Chalk,line:string,end:number,at:number):number|undefined {
  if(s.domain==='incline'&&/^(?:如果|若|假如)(?:它|木块|物体)?(?:沿坡)?(?:开始)?(?:下滑|向下滑|滑下来|滑下时|往下滑)[，,]/.test(line)&&
    !/[?？]|(?:改|调|换)[变成到为]|[0-9]/.test(line))return analyticPhase(s,line,end)
  if(/[?？]|要是|如果|假设|先不|还没|准备|能否|是不是|会不会|等会|稍后|待会|接下来要|下次|what if|suppose|not yet/i.test(line))return
  const traced=analyticPhase(s,line,end)
  if(traced!==undefined)return traced
  if(s.domain==='rig'){
    if(end===3&&/求出.*反力|解出.*(?:反力|张力)|反力(?:为|是|等于|合起来)|由此.{0,8}(?:绳|拉索)|代回.{0,5}平衡|从而求得|solv(?:e|ing) for the reaction|reaction (?:is|equals)/i.test(line))return 3
    if(/取矩|力矩和|力矩(?:为|是|等于)|有[逆顺]时针|乘(?:以|上).*力臂|taking moments|moment (?:is|about)/i.test(line))return 2
    if(/量出|作用线|垂[线距]|分布图的面积|等效集中力|perpendicular distance|line of action/i.test(line))return 1
  }
  if(s.domain==='chance'&&end===3){
    if(/相除|除以|概率(?:为|是|等于)|约占|彼此独立|并不独立|并非独立|divide by|probability (?:is|equals)/i.test(line))return 3
    if(/只[保留下]{1,2}|新的?分母|分母(?:换成|变成|是|为)|缩小样本空间|当作新的?整体|new denominator|restrict the sample/i.test(line))return 2
    if(/交集|重[合叠]的部分|顺着.{1,15}这[一条]*支|同时满足|joint event|intersection/i.test(line))return 1
  }
  if(s.domain==='matter'&&s.parts.some(p=>p.kind==='energy')){
    if(/合起来|总[账帐]|合并两|合并后|净(?:得|生成|收支|变化)|相互抵消|抵消两边|总反应|net (?:change|gain)|combined reaction/i.test(line))return end
    const step=line.match(/第\s*([一二三四五六七八九]|\d+)\s*(?:步|个反应)|\bstep (\d+)/i)
    if(step){
      const n=Number(step[1]??step[2])||' 一二三四五六七八九'.indexOf(step[1]!)
      if(n>0&&n<end)return n
    }
  }
  if(s.domain==='exchange'){
    if(end===1&&/平稳分布|稳态|stationary/i.test(line))return 1
    const t=line.match(/第\s*([1-9]\d*)\s*(?:期|轮|次转移|天)|\b(?:round|period) (\d+)/i)
    if(t){
      const tick=Number(t[1]??t[2])*2
      if(/流出|出发|离开|送出|转出|depart|leaving/i.test(line))return exact(tick-1,end)
      if(/到达|流入|合计|结束|汇合|[期轮天]末|转移后|arriv|end of/i.test(line))return exact(tick,end)
    }
  }
  if(s.domain==='signal'){
    const sample=line.match(/\bn\s*[=＝]\s*(\d+)\b|第\s*(\d+)\s*个采样(?:点|值)/i)
    if(sample&&(!s.parts.some(p=>p.kind==='conv')||sample[1]===undefined))
      return exact(sample[1]===undefined?Number(sample[2])-1:Number(sample[1]),end)
    if(s.parts.some(p=>p.kind==='conv')&&/(?:再|接着|往右|向右)平移[一1]格|再移[一1]格|shift one (?:more|step)/i.test(line))return exact(at+1,end)
    const period=s.parts.find(p=>p.kind==='time')?.dt
    const t=elapsed(line)
    if(t&&typeof period==='number'&&period>0)return exact(Number(t.n)/Number(t.d)/period,end)
  }
  if(s.domain==='quantum'){
    const count=s.parts.find(p=>p.kind==='trials')?.count
    if(typeof count==='number'&&count>0){
      const start=end-Math.min(64,count)
      if(/只(?:做|测|看)[一1]次|第一次测量的记录|single trial|one trial/i.test(line))return start+1
      const n=line.match(/(?:重复|累计|共做了?)\s*(\d+)\s*次|repeat(?:ed)?\s*(\d+)\s*times/i)
      if(n&&Number(n[1]??n[2])===count)return end
    }
  }
  if(s.domain==='wave'){
    const t=elapsed(line)
    if(t){
      const field=propagation(s)
      return exact((Number(t.n)/Number(t.d)-field.start)*end/field.duration,end)
    }
    if(/再过四分之一个周期|前推四分之一周期|another quarter.cycle/i.test(line)){
      const field=propagation(s)
      if(field.sources.every(a=>a.hz===field.selected.hz))
        return exact(at+end/(4*field.selected.hz*field.duration),end)
    }
  }
  if(s.domain==='flow'){
    const t=elapsed(line)
    if(t){
      const f=schedule(s)
      const tick=f.timer.ticks(t)
      return tick*t.d===t.n*f.timer.base('s')?exact(f.frame(tick),end):undefined
    }
  }
  if(s.domain==='linkage'){
    const a=line.match(/(?:主动轮|输入[轴杆]?|曲柄|驱动轮|driver|crank)\s*(?:(?:顺|逆)时针)?\s*(?:转过|转到|旋转|turns?|rotates?)\s*([+−-]?\d+(?:\.\d+)?)\s*(?:°|度|degrees?)/i)
    if(a){
      const m=machine(s)
      if(m.sweep===0||/顺时针/.test(a[0])&&m.sweep>0||/逆时针/.test(a[0])&&m.sweep<0)return
      const val=Number(a[1]!.replace('−','-'))*deg
      return exact(end*(a[0].includes('转到')?val-m.start:val*Math.sign(m.sweep))/m.sweep,end)
    }
  }
}
