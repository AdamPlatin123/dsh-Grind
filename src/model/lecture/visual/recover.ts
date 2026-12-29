/** 课上只说暂时缺的是哪张图。待重画的原句留给本次导师，不能把有问题的画法再送到学生面前。 */
import type { VisualKind } from './need.js'
import type { Demand } from './demand.js'
import type { Step } from '../types.js'
import { pointsAt } from '../pointing.js'

const name:Record<VisualKind,[string,string]>={
  wiring:['接线图','wiring diagram'],bias:['工作点和负载线','operating point and load line'],
  wave:['波形','waveform'],equivalent:['等效电路','equivalent circuit'],
  space:['空间结构图','spatial view'],force:['受力或运动图','force or motion diagram'],
  field:['场的方向图','field diagram'],geometry:['几何图','geometric figure'],
  function:['曲线','curve'],structure:['结构图','structure'],timing:['时序图','timing diagram'],
  micro:['微观结构图','microscopic view'],map:['地图','map'],timeline:['时间线','timeline'],
  distribution:['分布图','distribution'],process:['过程图','process diagram'],
}

export function reasonFor(d:Demand, why?:string):string {
  const how=d.generic?'specific picture being referred to':d.analog?.view??name[d.kind][1]
  return 'This line depends on the '+how+'. '+(why?why+'. ':'')+
    'Show it here with the original setup and units. A later drawing, arithmetic or table alone cannot replace it. '+
    'If the experiment cannot represent it, use an accurate labelled drawing without made-up values. If essential information is missing, say exactly what is missing.'
}

export function recovery(d:Demand, original:Step, id:string, remove:boolean):Step {
  if (d.mismatch) {
    const say=d.zh?'这次讲的接法和你问的不同，需要按原题重画。':'This circuit differs from the one you asked about. It needs a new drawing.'
    return {say,do:{type:'write',id,text:d.zh?'按原题重画电路':'Redraw the requested circuit'}}
  }
  const subject=d.generic?(d.zh?'题目里的图':'picture of the original problem'):name[d.kind][d.zh?0:1]
  const purpose=d.zh?'这一步需要'+subject+'。':'This step needs a '+subject+'. '
  let reason=d.zh?'现有条件还不能确定图里该怎么画。':'The current information does not specify it accurately.'
  if(d.device?.name==='phase') reason=d.zh?'先确认元件或相位差，才能判断谁超前。':'Specify the component or phase difference before drawing the angles.'
  else if(d.device?.name==='supports') reason=d.zh?'需要按原题确认支座、受力方向和作用点。':'Check the supports, load directions and positions first.'
  else if(d.analog) {
    reason=d.zh?'现成的电路和这道题的条件对不上。':'The available circuit does not match the given conditions.'
    if (/高频|high.frequency/i.test(d.line)) reason=d.zh?'高频时不能省掉结电容。':'The high-frequency model must include junction capacitances.'
    if (/限幅|clip/i.test(d.line)) reason=d.zh?'需要按实际的限幅条件重画曲线。':'The curve needs the specified clipping limits.'
    if (/参考电压|V_?ref|reference voltage/i.test(d.conditions)) reason=d.zh?'画曲线时要算上参考电压。':'The curve needs to include the reference voltage.'
  } else if (d.kind==='map') reason=d.zh?'还缺能核对的位置或路线。':'A reliable source for the locations and route is missing.'
  const say=purpose+reason
  const keep=!remove && original.do && original.do.type!=='ask'
  // 一句里明说了画面上的位置、读数或颜色，就不能让它对着空处继续说。
  if (keep) return {say:pointsAt(original.say)||d.explicit?say:original.say,do:original.do}
  return { say,do:{type:'write',id,text:reason} }
}
