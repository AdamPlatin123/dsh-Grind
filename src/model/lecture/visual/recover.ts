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
  else if (d.sight==='junction') reason=d.zh?'先核对接点、每条支路的方向和电流。流入和流出的总量要相等。':'Check the junction and branch directions. Total current in must equal total current out.'
  else if (d.sight==='resistor') reason=d.zh?'先按原题核对电阻的编号、阻值和两端接法。':'Check the resistor name, resistance and connections against the question.'
  else if (d.sight==='node') reason=d.zh?'先确认节点叫什么、每条箭头从哪里指到哪里。':'Check the node labels and the start and end of each arrow.'
  else if (d.sight==='force'||d.sight==='direction') reason=d.zh?'先确认箭头从哪儿出发、指向哪里。':'Check where the arrow starts and which way it points.'
  else if (d.sight==='waveform') reason=d.zh?'先确认横轴、纵轴和变化发生的时刻。':'Check both axes and when each change occurs.'
  else if (d.sight==='section') reason=d.zh?'先核对形状、尺寸和切面的方向。':'Check the shape, dimensions and direction of the cut.'
  else if (d.sight==='range'||d.sight==='tail') reason=d.zh?'先确认哪条曲线、边界在哪里、要涂哪一侧。':'Identify the curve, boundary and side to shade.'
  else if (d.sight==='dot') reason=d.zh?'先核对点的坐标能不能代进原式。':'Check the coordinates against the original equation.'
  else if (d.sight==='mechanism' && /抑制剂|inhibitor/i.test(d.line)) reason=d.zh?'要先分清抑制剂能和游离酶结合，还是能和酶–底物复合物结合，或两者都能。':'Specify whether the inhibitor binds the free enzyme, the enzyme–substrate complex, or both.'
  const say=purpose+reason
  const keep=!remove && original.do && original.do.type!=='ask'
  // 一句里明说了画面上的位置、读数或颜色，就不能让它对着空处继续说。
  if (keep) return {say:pointsAt(original.say)||d.explicit?say:original.say,do:original.do}
  return { say,do:{type:'write',id,text:reason} }
}
