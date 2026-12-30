import { bypassPlan } from '../labs/sysarch-bypass.js'
import { cycle as crankPeriod } from '../labs/mechanisms-crank.js'
import type { PhysicsAction } from '../types.js'

/** 只为漏画后按原题补出的图选停点。导师编排好的动作、暂停点和预测均保留。 */
export function courseFrame(action:PhysicsAction,line:string):string|undefined {
  if (action.at!==undefined || action.guess) return
  const {model}=action
  if (model==='iqdecision') action.at = 'sample'
  if (model==='pulseconv') action.at = 'probe'
  if (model==='prioritylock') action.at = /谁在运行|此刻谁|抢占时|which task runs/i.test(line)&&!/等了|等多久|wait time|how (?:much|long)/i.test(line)?'middle':'take'
  if (model==='pidclamp') {
    action.at=/切换前一拍|归零前一拍|sample before/i.test(line)?'before':
      /再过六拍|six samples later/i.test(line)?'later':/刚启动|initial sample/i.test(line)?'start':'drop'
    action.focus=/请求(?:电压|量|多少)|demand voltage/i.test(line)?'request':'u'
  }
  if (model==='bypassmux') {
    const stall=bypassPlan(Object.fromEntries((action.params??[]).map(p=>[p.key,p.value]))).ex>5
    if(stall&&/气泡|停一拍|停几拍|bubble|stall/i.test(line)) {
      action.at='bubble'; action.focus='stalls'
    } else if(/选择输入|操作数|用哪(?:一|个)|从哪里|选哪|哪条通路|operand|which (?:path|input|value)/i.test(line)) {
      action.at='select'; action.focus=/通路|哪里|which path/i.test(line)?'source':'operand'
    } else {
      action.at='end'; action.focus='result'
    }
  }
  if (model==='pitothead') {
    action.at=/半速|一半流速|half (?:the )?speed/i.test(line)?'half':'end'
    const question=line.trim().split(/[。！？\n]|[.?!]\s+/).filter(Boolean).at(-1)??line
    action.focus=/差压|高度差|高差|液面差|height difference|level difference/i.test(question)?'head':
      /静压侧|静压孔一侧|static side/i.test(question)?'left':
      /迎流口.{0,3}侧|总压侧|stagnation side/i.test(question)?'right':
      /总(?:表)?压|total (?:gauge )?pressure/i.test(question)?'total':
      /动压|压差|pressure difference|dynamic pressure/i.test(question)?'dynamic':'head'
  }
  if (model==='rankfiber') action.at='mid'
  if (model==='zerocov') action.at='end'
  if (model==='clockpage') action.at = 'end'
  if (model==='atpcoupling') action.at = /磷酸基转移|phosphoryl transfer/i.test(line)&&!/净|总|net|overall/i.test(line)?'align':'net'
  if (model==='atprotor') action.at = 'finish'
  if (model==='respchain') action.at = action.params?.some(p=>p.key==='back' && p.value>0)?'return':'water'
  if (model==='citriccycle') action.at = /进入循环前|入环前|before entry/i.test(line)&&!/也算|合计|一共|总共|结束|including|in total|after one turn/i.test(line)?'entry':'return'
  if (model==='jointtruss') action.at = /顶点|节点\s*C|joint C/i.test(line)&&!/底杆|底边|水平杆|bottom|base member/i.test(line)?'c':'a'
  if (model==='glycolysis') {
    // 只叙述碳架分叉时，不能把后半程的 ATP 结算也提前亮出来。
    action.at=/净[赚得产]|收支|丙酮酸|最后|net (?:gain|ATP)|pyruvate|final/i.test(line)?'finish':
      /分[叉成]|拆[成开]|裂解|三碳|两条支路|split|three.carbon/i.test(line)?'split':
      /投入|先用|前期|invest/i.test(line)?'invest':'finish'
  }
  if (model==='slidercrank') {
    const angles=[...new Set([...line.matchAll(/([+−-]?\d+(?:\.\d+)?)\s*(?:°|度|deg(?:rees?)?\b)(?!\s*\/)/gi)].map(m=>Number(m[1]!.replace('−','-'))))]
    const theta=angles[0]
    if (angles.length>1 || theta!==undefined && (theta<0||theta>360))
      return '请给出从水平向右起算的一个曲柄角（0° 到 360°）。 / Show one crank angle from 0° to 360°.'
    if (theta!==undefined) {
      // 一圈占 8 个播放秒，任意合法角度都能到，不吸附到最近刻度。
      const marks:Record<number,string>={0:'start',90:'quarter',180:'inner',270:'return',360:'end'}
      action.at=marks[theta]??crankPeriod*theta/360
    } else {
      action.at=/死点前|止点前|approach/i.test(line)?'before':/死点后|止点后|depart/i.test(line)?'after':
        /左[死止]点|内[死止]点|left stop/i.test(line)?'inner':/右[死止]点|外[死止]点|right stop/i.test(line)?'start':undefined
    }
    action.focus=/速度|velocity/i.test(line)?'velocity':/力矩|转矩|torque/i.test(line)?'torque':/力臂|moment arm/i.test(line)?'arm':'x'
  }
  if (model==='shafttwist') {
    const wall=/孔壁|内壁|内缘|bore wall|inner (?:rim|surface)/i.test(line)
    if (wall&&!action.params?.some(p=>p.key==='inner'&&p.value>0))
      return '实心轴没有孔壁。请核对内径和取点位置。 / A solid shaft has no bore. Check the diameter and probe position.'
    const left=/左(?:侧)?(?:孔壁|内壁|内缘|外缘)|left (?:bore|rim|inner|outer)/i.test(line)
    action.at=wall?(left?'left':'right'):/轴心处|在轴心|孔中|at the cent(?:er|re)/i.test(line)?'center':left?'start':'end'
    action.focus=/扭转角|转角|twist angle|angle of twist/i.test(line)?'twist':
      wall||left||action.at==='center'||/分量|component/i.test(line)?'local':'peak'
  }
  if (model==='jointslice') action.at=/宽度减半|半宽时|half[- ]width/i.test(line)?'half':
    /初始带|收窄前|before (?:narrowing|shrinking)/i.test(line)?'start':'end'
  if (model==='hessiancut') action.at='diagonal'
}
