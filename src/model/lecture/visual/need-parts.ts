import { courseViews } from './need-course.js'
import type { Topic } from './need-objects.js'

// “看这两根轴”里没有实验名。部件、动作和实验依据分开，只有同句或最近主题能补上依据。
// cue 是原选课器认识的课题名，仍走原来的条件排除规则，不表示能按默认设置上板。
interface Part extends Topic {
  anchor: RegExp
  part: RegExp
  action: RegExp
  context?: RegExp
  continuation?: RegExp
  other?: RegExp
}
const parts: readonly Part[] = [
  ...courseViews,
  {
    kind:'field',models:'slipmotor',cue:'异步电机转差率',
    anchor:/转差(?:率)?|(?:三相)?(?:异步|感应)电?(?:动)?机|induction motor|motor slip/i,
    part:/磁场.{0,10}转子|转子.{0,8}磁场|(?:转子|同步|稳态)转速|rotor.{0,16}field|synchronous speed/i,
    action:/超前|滞后|落后|快|慢|赶上|追上|追赶|转过|lags?|slower|faster/i,
    other:/起动|启动|突然|突加|刚加|堵转|步进|FOC|矢量控制|start.?up|locked rotor/i,
  },
  {
    kind: 'field', models: 'vectorfoc', cue: 'FOC',
    context: /\bPMSM\b|永磁同步/i,
    continuation: /电流[矢向]量|转子(?:磁链|电角)|\b(?:current vector|rotor flux)\b/i,
    anchor: /\bFOC\b|磁场定向|矢量控制|派克变换|field[ -]oriented control|Park transform|\bd\s*轴.{0,8}q\s*轴|\bq\s*轴.{0,8}d\s*轴|\bd[、,及和与 ]+q\s*轴|\bdq\s*(?:轴|坐标系)|直轴.{0,6}交轴|交轴.{0,6}直轴|\bd[ -]+(?:axis|and).{0,12}\bq[- ]ax(?:is|es)|\bq[- ]axis.{0,15}\bd[- ]axis/i,
    part: /FOC.{0,8}(?:电流投影|投影|projection)|\b[dq]\s*轴|\bdq\s*(?:轴|坐标系)|直轴|交轴|[两这那][根条个]轴|两[根支个]箭头|\b(?:two|both) arrows\b|电流[矢向]量|电角误差|转子磁链|相电流.{0,8}投影|\b(?:[dq][- ]ax(?:is|es)|dq axes|current vector|rotor flux|phase current projection)\b/i,
    action: /指向|朝[向哪上下左右]|随.{0,8}转|逆时针|顺时针|正交|垂直|平行|对齐|投影[到在]|夹角|转过|相差\s*(?:[\d.]+\s*[°度]|九十度)|超前|滞后|\b(?:leads?|lags?|perpendicular|parallel|points? (?:up|down|to)|rotates?|projected onto|aligns? with)\b/i,
  },
  {
    kind: 'force', models: '',
    other: /剖视|三视图|正视图|装配图|爆炸图|\b(?:sectional view|exploded view|orthographic)\b/i,
    anchor: /齿轮|齿圈|啮合轮|\bgear\b.{0,16}\b(?:rotat|turn|spin|clockwise)|\b(?:gears|gear (?:wheels?|train|pair|teeth)|pinion|meshing gear|spur gear|driven gear|driving gear)\b/i,
    part: /齿轮|齿圈|啮合轮|主动轮|从动轮|[转旋]向|转动方向|\b(?:gears?|pinion|direction of rotation)\b/i,
    action: /顺时针|逆时针|同向|反向|带动|转向.{0,8}(?:反|同)|方向.{0,8}(?:反|同)|[向往][哪左右].{0,3}转|怎样转|如何转|\b(?:rotates?|turns?|clockwise|counterclockwise|anti-clockwise|opposite directions?)\b/i,
  },
  {
    kind: 'micro', models: 'pnfield', cue: 'PN 结耗尽区',
    context: /\bp[ -]?n\s*结|\bp[ -]?n (?:junction|diode)\b/i,
    other: /整流电路|\brectifier circuit\b/i,
    continuation: /二极管.{0,12}(?:[正反]向|[正反]偏|偏压|偏置)|(?:forward|reverse)[ -]bias.{0,16}diode/i,
    anchor: /耗尽(?:区|层|宽度)|空间电荷区|硅突变结|\b(?:depletion (?:layer|width|region)|space[ -]charge region)\b/i,
    part: /耗尽[区层]|耗尽宽度|空间电荷区|结区宽度|内建电势|势垒的?高|[两这那][条侧片个](?:区域|边界)|[正反]偏.{0,18}边界|\b(?:depletion (?:region|layer|width)|space[ -]charge region|junction width|barrier height|boundaries)\b/i,
    action: /变[宽窄厚薄大小]|宽度.{0,6}增[加大]|收[窄缩]|缩小|越[宽窄]|扩[大展]|移[向动]|变[高低]|[增扩]宽|减小|升高|降低|更[宽窄]|[左右]移|\b(?:narrow\w*|widens?|shrinks?|expand\w*|thicker|thinner|moves? (?:closer|apart))\b/i,
  },
  {
    kind: 'micro', models: 'lighthom', cue: '双光子干涉',
    continuation: /曲线.{0,6}(?:最低点|低谷)|光子.{0,18}(?:分束器|探测器)|分束器.{0,18}光子|photon.{0,32}beam ?splitter/i,
    other: /地图|地形|山谷|等高线|海拔|股价|抛物线|二次函数|函数图像|\by\s*=|\b(?:map|terrain|parabola|quadratic)\b/i,
    anchor: /双光子干涉|洪[·-]?欧[·-]?曼德尔|hong[ -]?ou[ -]?mandel|\bhom\b(?!\s*\()|two[ -]photon interference/i,
    part: /符合(?:概率|计数|谷|率)|凹谷|凹陷|谷底|谷深|谷宽|曲线.{0,6}(?:最低点|低谷)|波包|分束器|输出端口|光程差|光子.{0,10}(?:同时|同步)到达|\b(?:dip|coincidences?|wave packets?|beam splitter|output ports?|path difference)\b/i,
    action: /下降|出现(?:凹陷|凹谷)|变[浅深窄宽]|降到|(?:达到|到达|降至)最低|重[合叠]|同[时步]到达|错开|回升|趋近|消失|从同一|\b(?:reach(?:es)? (?:a|its) minimum|bottoms? out|deepens?|shallower|drops?|decreases?|overlap\w*|arrive together|same (?:output|port))\b/i,
  },
  {
    kind: 'structure', models: 'linked', cue: '链表',
    continuation: /\bnext\s*(?:指向|指针|=)|\.next\b|原来?的?后继/i,
    other: /树|[根父子][节结]点|图论|网络|电路|支路|电压|电阻|服务器|路由器|\b(?:tree|circuit|network|router|graph|DOM|server)\b/i,
    anchor: /链表|单链[的上中里]|\blinked[ -]lists?\b/i,
    part: /[节结]点|前驱|后继|next\s*指针|\b[a-z]\s*[接插放][在到进].{0,16}(?:之间|中间)|\b(?:insert|splice|put|place|link) [a-z] between\b|\b(?:nodes?|next pointer|predecessor|successor)\b/i,
    action: /(?:接|插|放|移|连)[进入在到].{0,22}(?:之间|中间|前面|后面|之前|之后)|(?:之间|中间).{0,5}(?:插入|接入|放入)|指[向回]|改指|\b(?:insert|splice|link|place|put|attach|point\w* to|redirect)\b/i,
  },
]

const look = /(?<![好难么])看(?!懂|明白|起来|法|过)|观察|对照|盯[着住]|留意|注意到|\b(?:look at|watch|observe|notice|compare|focus on)\b/i
export const observesPart = (s: string) => look.test(s) && parts.some(r=>r.part.test(s)&&!r.other?.test(s))

// “PN 结”“永磁同步机”只能帮忙解释当前明确指向的部件，不能单独指定耗尽层或 FOC。
export const experimentOf = (s: string): Topic|undefined => parts.find(r=>r.anchor.test(s)&&!r.other?.test(s))

export function detailOf(s:string, explicit:boolean, prior:readonly string[], resolve:(line:string)=>Topic|undefined):Topic|undefined {
  for(const r of parts){
    if(!r.part.test(s)||r.other?.test(s)||(!explicit&&!r.action.test(s)))continue
    if(r.anchor.test(s)||r.context?.test(s))return r
    // 指着地图上的两片区域时，以本句的地图为准。电流向量等兼有通用含义的部件可继续核对。
    const current=resolve(s)
    if(current&&(current.named||current.kind!==r.kind&&!r.continuation?.test(s)))continue
    for(const [i,line] of prior.entries()){
      if(r.other?.test(line))break
      const context=resolve(line)
      if(!context?.named&&r.context?.test(line))return r
      if(!context)continue
      if(context===r||(r.models&&context.models===r.models))return r
      // “电流向量不变”虽含几何关键词，仍可能在延续上一句 FOC。只让过一句相关操作。
      if(i>0||context.named||!r.continuation?.test(line))break
    }
  }
}
