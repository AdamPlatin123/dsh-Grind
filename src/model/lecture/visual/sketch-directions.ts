/** 两个经常需要只看方向的局部图。量值齐全时仍由相量实验、简支梁实验优先计算。 */
import type { ScenePart } from '../scene.js'
import { scene, segment, pointer, dot, tag, type Sketch } from './sketch-common.js'

// 逆时针为正，坐标画布的 y 轴向下。只比较相对方向，不把伏特与安培画成同一根标尺。
export function phaseAngle(text:string):number|undefined {
  const s=text.normalize('NFKC').replace(/\s/g,'')
  if(/并联|三相|功率因数|非纯|并非|并不|不同相|不超前|不滞后|否定|错误|以电流为参|谐波|线电压|瞬时|电压表|波形|接法|时间轴|正弦曲线|harmonic|instantaneous|waveform|currentasreference/i.test(s))return
  const angles:number[]=[]
  if(/纯电感|理想电感|purelyinductive|idealinductor/i.test(s))angles.push(-90)
  if(/纯电容|理想电容|purelycapacitive|idealcapacitor/i.test(s))angles.push(90)
  if(/纯电阻|理想电阻|同相(?!端)|purelyresistive|inphase/i.test(s))angles.push(0)
  for(const m of s.matchAll(/(电流|电压|current|voltage)(?:比|相对(?:于)?)?(?:(电流|电压|current|voltage)(?:相位)?)?(超前|领先|滞后|落后|leads?|lags?)(?:于)?(电流|电压|current|voltage)?(?:的相位|相位|by)?(\d+(?:\.\d+)?)(?:°|度|degrees?)/gi)) {
    const who=m[1]!, other=m[2]??m[4]
    if(!other||who.toLowerCase()===other.toLowerCase())return
    const angle=Number(m[5])
    if(!(angle<=180))return
    angles.push((/电流|current/i.test(who)?1:-1)*(/超前|领先|lead/i.test(m[3]!)?1:-1)*angle)
  }
  if(new Set(angles).size!==1||[...s.matchAll(/(\d+(?:\.\d+)?)(?:°|度|degrees?)/gi)].some(m=>Number(m[1])!==Math.abs(angles[0]!)))return
  return angles[0]
}

export function phasors(q:Sketch,text:string) {
  if(/[\d.]\s*(?:[mkμ]?(?:Ω|H|F|A|V|Hz)|千?欧|伏|安培)|阻抗三角形|阻抗图|接线|电路图|impedance/i.test(text))return
  const a=phaseAngle(text.includes(q.line)?text:text+'。'+q.line)
  if(a===undefined)return
  const phi=Math.PI*a/180,x=Math.cos(phi),y=-Math.sin(phi)
  const label=a===0?(q.zh?'电压、电流同相':'Voltage and current in phase'):
    (q.zh?(a>0?'电流超前电压 ':'电流滞后电压 '):(a>0?'Current leads voltage ':'Current lags voltage '))+Math.abs(a)+'°'
  const parts:ScenePart[]=[
    segment('zero',12,35,87,35),segment('ref',48,9,48,61),
    pointer('voltage',48,35,76,35,{look:'plain'}),tag('u',84,35+(y<0?6:-6),a===0?'U, I':'U'),
    dot('origin',48,35),
    tag('scale',21,y>.55?60:9,q.zh?'只比相位':'Phase only'),
  ]
  if(a!==0)parts.push(pointer('current',48,35,48+28*x,35+28*y),tag('i',48+33*x+(Math.abs(y)>.9?6:0),35+30*y,'I'))
  parts.push(tag('phase',50,y>.55?7:62,label))
  return scene(q,q.zh?'电压 U 作参考 · 等长只比较相位':'Voltage U is the reference · direction only',parts)
}

export function supports(q:Sketch,text:string) {
  if (/[\d.]\s*(?:[kcm]?(?:N|m)|米|牛|°)|载荷|荷载|集中力|向下的力|反力大小|读数|计算|求解|梁的受力图|倾斜|斜面|斜坡|侧面|墙|摩擦力|固定端|空间|moment|load|inclined|vertical wall|calculate/i.test(text))return
  // 分开画支座，不画成一根没有荷载却有确定支反力的梁。
  const parts:ScenePart[]=[
    tag('pinName',24,7,q.zh?'固定铰支座':'Pin'),tag('rollerName',75,7,q.zh?'滚动支座':'Roller'),
    segment('aL',22,36,14,48),segment('aR',22,36,30,48),segment('footA',10,48,34,48),
    segment('bL',74,36,66,48),segment('bR',74,36,82,48),segment('footB',66,48,82,48),
    {id:'wheel1',is:'shape',x:70,y:50.5,r:2.5},{id:'wheel2',is:'shape',x:78,y:50.5,r:2.5},
    segment('floor',61,53,87,53),dot('pin',22,36),dot('roller',74,36),
    pointer('ax',22,36,41,36),pointer('ay',22,36,22,17),pointer('normal',74,36,74,17),
    tag('x',38,30,'Ax'),tag('y',29,19,'Ay'),tag('n',81,19,'N'),
    tag('two',23,62,q.zh?'2 个分量':'2 components'),tag('one',75,62,q.zh?'只沿法向':'Normal only'),
  ]
  return scene(q,q.zh?'平面理想支座 · 以水平面为例，箭头为假设正向':'Ideal plane supports · horizontal surface, assumed positive directions',parts)
}
