import { aboutTerms } from '../physics/choose.js'
import { subjects, type Subject } from './need-objects.js'
import { candidates } from './need-models.js'

export type VisualKind = 'wiring'|'bias'|'wave'|'equivalent'|'space'|'force'|'field'|'geometry'|
  'function'|'structure'|'timing'|'micro'|'map'|'timeline'|'distribution'|'process'

type Need = { kind: VisualKind; models: string[]; explicit: boolean }

// 保留乘方和坐标中的逗号。不要像短课题检索那样去掉“什么是”等话头。
const clean = (s:string) => s.replace(/([xe])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gi,'$1^$2')
  .normalize('NFKC').replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').trim()

const noPicture = /(?:不[必用要需想再去]|无需|无须|别|免去|省[去略]|跳过|不需要|用不着|没必要|不依赖)(?:再|用|去|看|在这里|给我|任何|新的?|这[个张幅]){0,4}(?:画|绘|作图|演示|示意|展示|可视化|动[画图]|[^\s,。]{0,6}图(?!书))|不(?:画|绘|作图|看图|演示|配图)|(?:画图|图|演示)(?:就)?(?:算了|免了|不必了|不用了)|只(?:要|需要|用)?(?:文字|口头|口算|说结论|给答案|列式|算数|讲定义|背诵)|\b(?:do not|don['’]t|never|no need to|needn['’]t|skip|without|avoid|no) (?:\w+ ){0,3}(?:draw\w*|plot\w*|graph\w*|show\w*|illustrat\w*|sketch\w*|diagrams?|visuals?|pictures?|animation|charts?|maps?)\b|\b(?:text only|words only|in words only|just (?:the )?(?:answer|definition))\b/i
const deferred = /^(?:下[一步节次段]|一会儿?|待会儿?|等[下会]|稍后|后面|接下来会|以后|回头|最后再|讲完.{0,6}再|我们[将会].{0,8}再)|(?:稍后|等会|下节课|下一步|一会儿?|以后|到时)再[演画看]|\b(?:later (?:we|you|in)|(?:draw|show|plot|sketch)\b.{0,50}\blater|in (?:the )?next (?:lesson|step|section)|we(?: will|['’]ll) eventually)\b/i
const wordsOnly = /怎么(?:念|读|拼)|的读音|英文怎么说|怎样发音|词义|(?:图|图画)(?:画得|做得|真|很|挺|非常)(?:很|真|不错|好|漂亮|清楚|太)|谢谢.{0,5}图|字面意思|背单词|记住.{0,5}(?:名词|定义|术语)|图书馆|画蛇添足|(?:图|曲线)这个词|\b(?:pronounce|pronunciation|translate|spell(?:ing)?|vocabulary|etymology)\b/i
const definition = /^(?:我们|今天|这一[步节课]|现在|首先|先|来|请|只|简单|继续|了解|介绍|讲讲|复习|回顾|讨论|学习|说说|解释|记住|研究|知道|认识|区分|定义|什么叫|什么是|何为|所谓){1,8}(?:什么是|什么叫|何为|所谓)|^(?:什么是|什么叫|何为|所谓)|定义[为是]|是指|称[为作]|叫做|[是叫]什么(?!形状|方向|位置|角度|样子)|(?:什么)?意思|的(?:定义|含义|概念|名称|单位|全称|符号|拼写)|^(?:what (?:is|are)|define\b|the term\b)|\b(?:is defined as|refers to|is called|definition of|stands for|meaning of)\b/i
const announce = /^(?:今天|这节课|这一节|本节|本课|下面我们|接下来我们|我们先|先来).{0,9}(?:学习|了解|认识|讲讲|讨论|介绍|复习|回顾|说一下)|\b(?:today we|in this (?:lecture|lesson)|we(?: will|['’]ll) (?:study|discuss|learn|cover))\b/i

// 独立于实验名。图像识别、画家、图书和“show that”证明题均不是看图指令。
const request = /(?:[绘描]制|[绘描]图|(?<![动漫图计油名壁绘插中])画(?![面家质作笔展派廊册布风蛇像])|作图|作出|示意一下|演示|可视化|标[出上注记]|圈[住出起来]|涂[上成]|用图|给.{0,3}看.{0,3}图|图解|[显展]示.{0,8}(?:图|曲线|位置|路径|波形))|\b(?:draw|redraw|sketch|visuali[sz]e|illustrate|animate|highlight|shade|mark|label|trace|map out|show me (?!that)|show (?:a|the) (?:diagram|graph|plot|curve|path|shape|map|cross.section|timing diagram))\b|(?:^|\bplease |\blet.s |\bcan you )(?:graph|plot|diagram|outline)\b/i
const showing = /(?:如图|(?:看|瞧|盯|读|对照)[^,。]{0,6}(?:图(?!书|像识别)|曲线|箭头|阴影|虚线|红线|蓝线|坐标轴|波形|色块)|(?:图|图像|图象|坐标轴|曲线|数轴|地图|时间轴|波形|白板)[上中里]|[这那][根条张幅块些个].{0,4}(?:图|箭头|曲线|阴影|虚线)|[拖挪][动移着到一下]|沿.{0,4}箭头)|\b(?:(?:look at|on|in|from|along|see|using) (?:this|our|the|a) (?:\w+ ){0,2}(?:graph|chart|plot|map|diagram|figure|curve|arrow|axis|grid|waveform)|(?:this|these|that|those|shaded|highlighted) (?:curve|arrow|dot|line|region|diagram|graph|plot|figure)s?|drag|slide the point)\b/i
const deictic = /(?:[这那][个根条幅张些片两三一]|把它|它的|这[里儿]|图[里上中]|其[中形]|接着|这时|刚才的)|\b(?:it|its|these|those|this|that|them|their|here|there)\b/i
const plainRequest = /^(?:请|能否|能不能|可不可以|可以|给我|帮我|你|我们|来|先|再|试着|把它|用|做|看|看一下|在白板上|能){0,7}(?:画|演示|示意|作图|图解|可视化|展示|看图|补[张个]?图|读图)(?:一[个张下幅]|个|张|出|出来|看|它|这个|图|示意图|直观点|吗|吧|一下|给我|看看|说明){0,7}$|^(?:(?:please|can|could|would|you|let['’]s|now) )*(?:draw|show|sketch|illustrate|plot|graph|visuali[sz]e)(?: (?:me|it|this|that|a|the|picture|diagram|graph|again|please))*$/i

// 这些词确实能让旧的关键词检索命中，但对象不是对应的教具。
function misleading(kind:VisualKind, s:string):boolean {
  switch(kind){
    case 'force': return /财务|金融|融资|贸易摩擦|经济杠杆|心理压力|影响力|组织合力|弹簧床|斜面培养基|拖动滑块|技术支持|force push|force quit|workforce|labou?r force|financial leverage|block on social media/i.test(s)
    case 'map': return /思维[导地]图|知识地图|路线图|散列[映地]图|网站地图|麦哲伦星云|地图投影矩阵|hash ?map|site ?map|concept map|mind map|roadmap|magellanic cloud|\bmap\s*\(/i.test(s)
    case 'structure': return /技术栈|客栈|快递队列|队列研究|技术路线|入队仪式|鼠标指针|钟表指针|stack of (?:books|plates)|technology stack|mouse pointer|waiting in (?:a |the )?queue/i.test(s)
    case 'space': return /空间复杂度|三视图.{0,8}(?:人物|角色|动漫)|主视图.{0,8}CSS|四季酒店|视图控制器|view controller|character design/i.test(s)
    case 'micro': return /分子[与和、]?分母|分母.{0,8}分子|分数的?分子|知识分子|[不恐]法?分子|电子[邮件表商务书琴]|电子[在从].{0,5}(?:发票|产品)|cell phone/i.test(s)
    case 'function': return /函数调用|函数值传递|编程语言|期货|金融衍生|软件需求|导数这个词|functional programming|function call|derivatives? trad/i.test(s)
    case 'timing': return /时间[序列]数据|时间序列|历史时序|故事时序|扳机|案件触发器|数据库触发器|time series|database trigger/i.test(s)
    case 'distribution': return /分布式|概率分布式|地理分布|人口分布|空间分布|软件分发|配送中心|distribution (?:network|center|centre|channel)/i.test(s)
    default: return false
  }
}

const objectOf = (s:string, active=false) => subjects.find(r=>r.object.test(s) && !misleading(r.kind,s) && (!active||r.action.test(s)))

// 代词、空间指示语，或本学科能独立表达动作的短句。无具体指代的“看看”“变了”不算。
const follow: Partial<Record<VisualKind,RegExp>> = {
  structure:/[A-Z]\s*(?:指向|→|->)\s*[A-Z]|(?:合并|回滚|路径压缩|左旋|右旋|出队|入队|队首|回跳)|\b(?:push|pop|enqueue|dequeue|next pointer)\b/i,
  space:/从.{0,5}看|投影.{0,8}虚线|被遮住|转过.{0,6}度|viewed from|hidden edges?/i,
  map:/向[东西南北].{0,6}(?:行|走|航|穿过|前进)|从.+出发|沿岸|sail(?:s|ed)? (?:north|south|east|west)/i,
  process:/先.+(?:送[到进]|传[给送]|输[入出]|流入)/,
  timeline:/when .+ (?:was|were) (?:already )?\w+ing|was \w+ing when|正在.+时.+响/i,
}

function reference(s:string,explicit:boolean,prior:readonly string[]):Subject|undefined{
  for(const t of prior){
    const r=objectOf(t)
    if(!r)continue
    if(explicit&&(plainRequest.test(s)||showing.test(s)||deictic.test(s)))return r
    if(follow[r.kind]?.test(s)||(deictic.test(s)&&r.action.test(s)))return r
    break
  }
}

export function visualNeed(line:string,context:readonly string[]):Need|undefined {
  const text=clean(line)
  if(!text || !/[\p{L}\p{N}]/u.test(text))return
  const prior=context.map(clean).filter(t=>t&&!wordsOnly.test(t)&&!noPicture.test(t)&&!deferred.test(t))
  // 保留 (1,2) 和小数点。按讲述顺序取第一处，不预取“下一步要画”的另一张图。
  const clauses=text.split(/[。;!?]|\.(?=\s|$)|,(?=\s*(?:再|接着|然后|而是|但|只|先|改|不用|别|不必|不要|请|画|now |then |but |instead ))|(?:而是|然后再|接着再)/i)
  // 允许“别画甲，改画乙”。末尾的“不用图”也约束前面的要求。
  const veto=clauses.findLastIndex(s=>noPicture.test(s))
  for(const raw of clauses.slice(veto+1)){
    const s=raw.trim()
    if(!s||deferred.test(s)||wordsOnly.test(s)||aboutTerms(s))continue
    const explicit=request.test(s)||showing.test(s)
    if(definition.test(s)&&!/(?:[画绘]|标出|圈出|图[上里中]|看图|\b(?:draw|plot|sketch|highlight|on the (?:diagram|graph))\b)/i.test(s))continue
    if(!explicit&&(veto>=0||announce.test(s)))continue
    const own=objectOf(s,!explicit)
    const topic=own??objectOf(s)
    const r=own??(!topic?reference(s,explicit,prior):undefined)
    if(r){
      const near=prior.find(t=>r.object.test(t)&&!misleading(r.kind,t))
      return {kind:r.kind,models:candidates(r,s,prior,near,!own||deictic.test(s)),explicit}
    }
    if(topic)prior.unshift(s)
  }
}
