/** 要求学生在脑中拼出什么，和最后让哪种教具来画是两件事。
 * 近处的标题只能消歧。没有在说形状、连接、位置或变化时，不从标题制造要求。 */
import { links } from './sight-links.js'
import type { VisualKind } from './need.js'
import { clean, contextLine, noPicture } from './need-speech.js'

export type Sight = 'resistor'|'junction'|'node'|'direction'|'force'|'section'|'waveform'|
  'range'|'dot'|'tail'|'molecule'|'shape'|'map'|'path'|'mechanism'
export const sightKind: Record<Sight,VisualKind> = {
  resistor:'wiring',junction:'wiring',node:'structure',direction:'geometry',force:'force',section:'space',
  waveform:'wave',range:'function',dot:'function',tail:'distribution',molecule:'micro',shape:'space',map:'map',
  path:'process',mechanism:'micro',
}
const observe = /(?:看|观察|留意|找出|盯[着住]|对照|请指|标出|圈[住出]|注意|顺着|沿着?|指向|看清|涂[出上]|画出|如图|图中|图上|显示|跟着|盯紧).{0,20}|(?:沿|看)?[这那该](?:一|两|几)?[个条处片张块支根组只段种]|(?:左|右|上|下)(?:侧|方|边)的|\b(?:look at|see|notice|mark|watch|follow|consider|trace|observe|highlight|shade|these|this|that|those|here|as shown)\b/i
const mention = /(?:这个|这条|这支|那条|这一|该|那个|这么|图中|图上|画出|看|观察|哪个|哪条|沿|请标|着色|标出|圈出|涂出|箭头|阴影|左侧|右侧|上方|下方)|\b(?:this|that|these|those|draw|mark|label|look at|point out|highlight|shade|along)\b/i
const offTopic = /(?:文章|论文|叙事|语篇|句子|段落|段落间|篇章|职业|团队|组织|代码|项目|文本|措辞)(?:的|中|里)?(?:结构|方向|节点)|(?:方向|结构|节点).{0,10}(?:文章|论文|职业|就业|前景|研究|值得|可行性|规划|计划|团队|安排|时间表)|时间节点|关键节点.{0,6}(?:任务|上线)|发展方向|努力方向|研究方向|学习方向|这个方向对吗|指向未来|行政区|这个区域的经济|项目进度|组织架构|数据结构这门课|(?:research direction|career path|project milestone|essay structure|data structure course)/i
const network = /有向图|图论|邻接[表矩]|有向边|[节结]点|指针|链表|拓扑|路由|网络|数据包|报文|路径|流向|依赖|箭头|[入出]边|\b(?:directed graph|node|packet|route|edge|linked list|pointer|graph theory|data flow)\b/i
const circuit = /基尔霍夫|电路|电流|电阻|电压|电源|支路|接线|安培|KCL|(?:\d\s*[mμ]?A\b|Ω)|\b(?:circuit|current|resistor|voltage|junction)\b/i
const nodes = /[节结]点|分[叉岔]点|交汇点|\b(?:node|junction)\b/i
const oriented = /(?:\b[A-Za-z]\d{0,2}|[节结]点)\s*(?:[和与、]\s*[A-Za-z]\d{0,2}\s*)?(?:[再都也各]?\s*指向|→|->|连到|传给|流向|发送?到)\s*(?:[节结]点)?\s*[A-Za-z]\d{0,2}\b|\b(?:edge|arrow|packet|link)\s+(?:goes\s+)?from\s+[a-z]\d*\s+to\s+[a-z]\d*\b/i
const arrow = /(?:水平|竖直|垂直|向|朝|指向|指往|沿|由|从|往|方向|方向为)|\b(?:point\w*|directed|upward\w*|downward\w*|left\w*|right\w*)\b/i
const aboutTeaching = /(?:叫什么|怎么念|怎么写|先不讲|下次再|下节课|只是(?:术语|概念)|是指|的含义|的定义|定义是|名词解释|是什么(?:意思|概念)|解释.{0,6}的意思)|\b(?:terminology|definition of|spelling of|in the next lesson)\b/i
const organism = /细胞|跨膜|蛋白|分子|原子|器官|晶格|键角|糖酵解|质子|线粒体|[肽氢]键|碳骨架|酶促|molecul|proton|glycolys|protein|membrane/i

/** 学习者说“只说不画”时，课程标题里的课题不得覆盖这个选择。 */
export function wordsOnly(request: string): boolean {
  const s=clean(request)
  return noPicture.test(s) && !/(?:但是?|改(?:成|为)?|而是|不过|instead|but).{0,9}(?:看|画|显示|给我图|show|draw|plot|sketch)/i.test(s)
}

export function reliance(line:string, near:readonly string[]):Sight|undefined {
  const s=clean(line)
  if(!s||!contextLine(s)||offTopic.test(s)||aboutTeaching.test(s))return
  const scope=[s,...near.slice(0,4)].join(' ')
  const pointed=mention.test(s)&&observe.test(s)
  if (nodes.test(s) && (pointed||/流入|流出|分成|分流|汇合|分[岔叉]|inflow|outflow|split|merge/i.test(s)) &&
    (circuit.test(s)||!network.test(s.replace(nodes,''))&&circuit.test(scope)))return 'junction'
  if ((pointed||/阻值|接在|流过/.test(s)) && /(?:[这那该只个]电阻(?!率|器的定义)|\bR_?\d{1,2}\b|电阻(?:器)?\s*R\b|\bresistor\b)/i.test(s) &&
    !/串联|并联|电桥|小信号|电阻率|等效电阻|电阻定律|series|parallel|bridge|resistivity/i.test(s))return 'resistor'
  // 即使课名没说“图论”，也能从明确给出的汇合、分叉、next 关系认出来。
  if (!circuit.test(s) && /指向|\.next|连到|→|->|points? to|sends? to/i.test(s) &&
    !/反应式|化学方程|转化为|蕴[涵含]|假言|趋[于近]|极限|映射|reaction|limit as|implication/i.test(s)){
    const f=links(s)
    if(f.pairs.length&&(f.list||network.test(scope)||f.pairs.length>=2&&
      /指向|流转|数据|信息|转发|传递|合并|汇合|分支|points? to|sends? to/i.test(s)))return 'node'
  }
  if (!circuit.test(s) && (oriented.test(s)&&network.test(scope)||
    network.test(scope)&&/(?:从|经)\s*[A-Z]\d*\s*(?:发往|到|发送?到|传[到给]|经过|转发至|指向)\s*[A-Z]\d*/.test(s) ||
    pointed&&nodes.test(s)&&!/(?:接|插|放)[在到入]|路径压缩|父[节结]点|前驱|后继|入队|出队|顶点坐标/i.test(s)))return 'node'
  if (/横截[面图]|剖切面|横断面|剖面|截面|断面图|断面形状|\b(?:cross[ -]section|transverse section|sectional view)\b/i.test(s)&&
      (pointed||/空心|孔|实心|切开|外[径圈]|半径|面积|剖线|交于|中空|环形|hole|hollow|annul|radius|diameter/i.test(s)) ||
      /(?:圆管|空心轴|空心圆柱|圆环|空心管).{0,70}(?:切开|截开|剖开|内径|内半径)/.test(s))return 'section'
  if (/波形|脉冲|电平|信号.{0,16}(?:V|电压)|\b(?:waveform|voltage pulse|square wave)\b/i.test(s)&&
      (pointed||/上升沿|下降沿|跳到|跳变|跃升|翻转|回落|延迟|反相|削平|保持|pulses? from|jumps? to|rises? to/i.test(s)))return 'waveform'
  if (/正态|概率密度|[左右双]尾|标准分|[μσ]|normal distribution|gaussian|normal curve|density function/i.test(scope) &&
    /尾部|[左右双]尾|[左右]边|[左右]侧|阴影|面积|贴近|钟形|以[左右]|密度曲线|tail area|shaded|area under|to the (?:left|right)/i.test(s))return 'tail'
  if (/(?:[这那该][一两]?[块片个]?|阴影|所围|围成的?|曲线下的?)区域|[曲抛]线.{0,24}面积|与.{0,4}轴.{0,6}围成|(?:shaded|this|that|the enclosed) region|area under/i.test(s) &&
    !/内存|存储|端口|行政|地图|地理|气候|饱和区|阻断区|领土|合并单元格|海拔|降水|memory|address range/i.test(scope))return 'range'
  if (/点\s*[A-Za-z]\w{0,3}\s*(?:在|是|位于|坐标为|的坐标是)?\s*\(|[A-Za-z]\s*点.{0,8}\(|(?:mark|point)\s+[A-Za-z]\s*(?:at\s*)?\(/.test(s)&&
      /\b[fy]\s*(?:\(x\))?\s*=|抛物线|函数图|曲线上|parabola|curve/i.test(scope))return 'dot'
  if (/(?:重力|拉力|推力|支持力|合外力|摩擦力|力\s*[FG]\b|\b(?:gravity|weight|tension|force)\b)/i.test(s)&&
      arrow.test(s) && /[上下左右]|[东南西北]|箭头|right|left|down|up/i.test(s))return 'force'
  if (/(?:沿着?|顺着|朝着?|指着|看)[这那该](?:一?[支根条个])?(?:方向|箭头)|[这那][支根条]箭头.{0,7}(?:指|朝|向)|\b(?:along|follow|in|look at) (?:this|that) (?:direction|arrow)\b/i.test(s))return 'direction'
  if (/(?:分子|原子|键角|共价键|[共双叁三]键|[OHNC]\s*-\s*[OHNC]|molecul|bond angle)/i.test(s) &&
      /构型|结构|键角|中心原子|夹角|共面|折[形线]|直线形|立体|geometry|angle|central atom/i.test(s) && !/分母|分式/.test(s))return 'molecule'
  if (/质子|氢离子|H\+|电子传递|呼吸链|ATP 合酶|糖酵解|三碳|葡萄糖|氧合血红蛋白|底物浓度|抑制剂|protons?|electron transport|glycolysis|inhibitor/i.test(s) &&
    /跨膜|流回|泵出|泵[向到入]|回到.{0,4}基质|穿[过越]|梯度|分成|拆成|转移|合成|[曲折]线|分[布流]|峰值|[左右]移|pump|transfer|flux|curve|split/i.test(s))return 'mechanism'
  if (pointed && /[这那该](?:一?[种个处])?(?:结构|构型|形状|剖开处)|\b(?:this|that) (?:structure|shape)\b/i.test(s))return organism.test(scope)?'molecule':'shape'
  if (/航线|山脊|等高线|经线|板块|河谷|地形图|海峡|(?:迁徙|远征|贸易)路线|contour lines|shipping route/i.test(s)&&
      (pointed||/(?:穿过|越过|交汇|汇入|指向|绕过|向[东南西北]|弯曲|密集|稀疏|converge|steeper|cross)/i.test(s)))return 'map'
  if (/从.{1,12}(?:依次|开始).{0,8}(?:穿过|流经|经过|传[到入给]).{1,12}(?:到达|进入|流到|最后|再传)|分成(?:两|三|[23])路.{0,10}(?:合并|汇合|接入|经过)|split into (?:two|three) paths.{0,22}(?:merge|rejoin)/i.test(s))return 'path'
}
