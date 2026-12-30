import { clean, contextLine, explicitUse, namedLesson, noPicture, plainRequest, showing } from './need-speech.js'
import { subjects, type Topic } from './need-objects.js'
import { candidates } from './need-models.js'
import { detailOf, experimentOf } from './need-parts.js'
import { courseViews } from './need-course.js'
import { selectModels } from '../physics/choose.js'

export type VisualKind = 'wiring'|'bias'|'wave'|'equivalent'|'space'|'force'|'field'|'geometry'|
  'function'|'structure'|'timing'|'micro'|'map'|'timeline'|'distribution'|'process'

type Need = { kind: VisualKind; models: string[]; explicit: boolean }

// 这些词确实能让旧的关键词检索命中，但对象不是对应的教具。
function misleading(kind:VisualKind, s:string):boolean {
  switch(kind){
    case 'force': return /财务|金融|融资|贸易摩擦|经济杠杆|心理压力|影响力|组织合力|弹簧床|斜面培养基|拖动滑块(?!.*(?:斜面|受力|弹簧|重力|力矩))|技术支持|春节|弹簧秤|spring (?:landscape|break|festival|season|boot|framework|collection)|force push|force quit|workforce|labou?r force|financial leverage|block on social media/i.test(s)
    case 'map': return /逻辑[导地]图|学习地图|知识图谱|思维[导地]图|知识地图|(?:学习|技术|项目|产品)路线图|散列[映地]图|网站地图|麦哲伦星云|地图投影矩阵|hash ?map|site ?map|concept map|mind map|roadmap|magellanic cloud|\bmap\s*\(/i.test(s)
    case 'structure': return /工作队列|代码仓库|[Gg]it (?:push|commit|merge)|技术栈|客栈|快递队列|队列研究|技术路线|入队仪式|鼠标指针|钟表指针|stack of (?:books|plates)|technology stack|mouse pointer|waiting in (?:a |the )?queue/i.test(s)
    case 'space': return /空间复杂度|三视图.{0,8}(?:人物|角色|动漫)|主视图.{0,8}CSS|四季酒店|视图控制器|view controller|character design/i.test(s)
    case 'micro': return /量子化学软件|原子操作|原子性|电子[邮表琴发价]|离子烫|分子[与和、]?分母|分母.{0,8}分子|分数的?分子|知识分子|[不恐]法?分子|电子[邮件表商务书琴]|电子[在从].{0,5}(?:发票|产品)|cell phone/i.test(s)
    case 'function': return /函数指针|代码[调库]|数学函数名|函数调用|函数值传递|编程语言|期货|金融衍生|软件需求|导数这个词|functional programming|function call|derivatives? trad/i.test(s)
    case 'timing': return /时间序列|历史时序|故事时序|扳机|案件触发器|数据库触发器|time series|database trigger/i.test(s)
    case 'distribution': return /分布式|软件分发|配送中心|distribution (?:network|center|centre|channel)/i.test(s) ||
      /(?:地理|人口|空间|山脉|河流|城市|矿产|植被|降水|气候)的?分布|(?:geographic|population) distribution/i.test(s) &&
      !/统计图|直方图|条形图|柱状图|箱[线形]图|频数|histogram|box plot|bar chart/i.test(s)
    case 'geometry': return /光线追踪算法|光线路径依赖|半径管理|树的直径|有向图的直径|向量数据库|词向量|平面设计|plane ticket|vector database|graph diameter/i.test(s)
    default: return false
  }
}

function objectOf(s:string, active=false):Topic|undefined {
  const named=!active&&namedLesson(s)
  if(named){
    const cue=subjects.find(r=>r.kind===named.kind&&r.object.test(s))
    return cue?{...named,action:cue.action}:named
  }
  return subjects.find(r=>r.object.test(s) && !misleading(r.kind,s) && (!active||r.action.test(s)))
}

// 代词不能单独激活课题。只补“把它画出来”或在本学科有明确指向的省略句。
const placeholder = /(?:它[们的]?|这[个条两张]图|它[俩的]|其(?:方向|位置|形状|变化)|[这那][两三几]?[根条支个]箭头)|\b(?:it|its|them|their|this arrow|those arrows)\b/i
const meaningful = /向[上下左右外内]|沿[着轴]|[左平右]移|平行|垂直|交于|相切|穿过|从.+到|先.+再|形状|轨迹|折线|斜率|拐点|变[宽窄陡缓]|回到原点|\b(?:upwards?|downwards?|left|right|moves? to|shifts?|trajectory|slope|intersects?)\b/i
const follow: Partial<Record<VisualKind,RegExp>> = {
  structure:/[这那]棵树|\b(?:this|that) tree\b|[A-Z]\s*(?:指向|→|->)\s*[A-Z]|这条边.{0,12}(?:删|加|遍历)|路径压缩|左旋|右旋|回跳|(?:[0-9A-Z]|节点).{0,15}(?:合并|回滚|出队|入队|插入)|\b(?:push|pop|enqueue|dequeue|next pointer)\b/i,
  space:/从.{0,5}看|投影.{0,8}虚线|被遮住|转过.{0,6}度|viewed from|hidden edges?/i,
  map:/向[东西南北].{0,6}(?:行|走|航|穿过|前进)|从.+出发|沿岸|sail(?:s|ed)? (?:north|south|east|west)/i,
  process:/先.+(?:送[到进]|传[给送]|输[入出]|流入)/,
  timeline:/when .+ (?:was|were) (?:already )?\w+ing|was \w+ing when|正在.+时.+响/i,
  force:/往下多压|压入水中|飞到最高点|运动到最高点|落地前|拉长(?:后|再)松手|水平方向.{0,12}竖直方向|reaches the apex|after release/i,
  timing:/[第上下一].{0,3}拍.{0,14}(?:输出|翻转|[DQ]|移[位到])|\b(?:at|on) (?:the )?next (?:tick|clock|edge)/i,
  field:/指向纸[内外]|[出入]纸面|顺着场线|反转电流|into the page|out of the page/i,
  function:/(?:最[高低]点|顶点).{0,8}(?:在|落到|移到|位于)|[这那]条线.{0,6}(?:向|往)[左右上下]|曲线.{0,8}(?:最低|最高|斜率|截距)|横坐标.{1,18}纵坐标/,
}

function contextOf(s:string):Topic|undefined {
  const topic=objectOf(s)
  return topic?.named?topic:experimentOf(s)??topic
}

function reference(s:string,explicit:boolean,prior:readonly string[]):Topic|undefined{
  for(const t of prior){
    const r=contextOf(t)
    if(!r)continue
    // 一旦找到了具体对象就停。不能跳过不相干的近题，把更远的实验硬接上来。
    if(misleading(r.kind,s))return
    if(explicit&&(plainRequest.test(s)||showing.test(s)||placeholder.test(s)))return r
    if(follow[r.kind]?.test(s)||(placeholder.test(s)&&meaningful.test(s)&&r.action?.test(s)))return r
    return
  }
}

// 保留 (1,2) 和小数点。按讲述顺序取第一处，不预取“下一步要画”的另一张图。
const split = /[。;!?]|\.(?=\s|$)|,(?=\s*(?:再|接着|然后|而是|但|只|先|改|不用|别|不必|不要|请|画|下一步|稍后|now |then |but |instead ))|(?:而是|然后再|接着再)/i

// 题设常把对象放在第一句，最后才说「比较哪条线」。仅在本步指向单一模型、
// 部件和动作都讲明且与先提到的画法相容时，合起来读。标题本身不能触发这条。
function wholeProblem(s:string,context:readonly string[],kind?:VisualKind):Need|undefined {
  const explicit=explicitUse(s)
  if(explicit===undefined||!/[。;.!?]/.test(s))return
  const found=courseViews.filter(v=>(!kind||v.kind===kind)&&v.object.test(s)&&v.part.test(s)&&v.action.test(s))
  if(found.length!==1)return
  const r=found[0]!
  if(misleading(r.kind,s)||selectModels([s],context)[0]!==r.models)return
  return {kind:r.kind,models:[r.models],explicit}
}

/** 仅输出本句的意图。是否已有合适的图、能否按原题上板，由调用方判断。 */
export function visualNeed(line:string,context:readonly string[]):Need|undefined {
  const text=clean(line)
  if(!text || !/[\p{L}\p{N}]/u.test(text))return
  const clauses=text.split(split)
  // 允许“别画甲，改画乙”。末尾的“不用图”也约束前面的要求。
  const veto=clauses.findLastIndex(s=>noPicture.test(s))
  const vetoed=veto>=0?objectOf(clauses[veto]!)?.kind:undefined
  const prior=context.map(clean).filter(contextLine)
  for(const [i,part] of clauses.entries()){
    const s=part.trim(), explicit=explicitUse(s)
    if(explicit===undefined||(!explicit&&veto>=0)){
      if(contextLine(s))prior.unshift(s)
      continue
    }
    const own=detailOf(s,explicit,prior,contextOf)??objectOf(s,!explicit)
    const topic=own??objectOf(s)
    // “画圆，不要画抛物线”只取消被点名的那张；“都不用画”则整步取消。
    if(i<veto&&(!vetoed||!own||own.kind===vetoed))continue
    const r=own??(!topic?reference(s,explicit,prior):undefined)
    if(r){
      const near=prior.find(t=>contextOf(t)?.kind===r.kind ||
        r.kind==='process'&&/\b(?:saw|see|watch\w*) (?:a|an|the) [a-z]+ with\b/i.test(t)||
        r.kind==='function'&&/速度.{0,5}时间|velocity.time/i.test(s)&&/匀[加变减速]|constant acceleration/i.test(t))
      // “从台面抛出小球，画出小球的轨迹”仍是本步的明示要求。不能把下一张图的要求提前。
      const next=clauses[i+1]?.trim()
      const requested=!!next&&explicitUse(next)===true&&(plainRequest.test(next)||objectOf(next)?.kind===r.kind)
      const models=candidates(r,s,prior,near,!own)
      if(!models.length&&!r.named&&veto<0) {
        const full=wholeProblem(text,context,r.kind)
        if(full)return {...full,explicit:full.explicit||explicit||requested}
      }
      return {kind:r.kind,models,explicit:explicit||requested}
    }
    if(contextLine(s))prior.unshift(s)
  }
  if(veto<0)return wholeProblem(text,context)
}
