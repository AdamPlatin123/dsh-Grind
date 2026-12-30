import { changingDrive } from './drive-change.js'
import { needsRedraw } from '../seen.js'
import { handsOf } from '../pending.js'
import { cardOf } from '../talk.js'
import type { LectureView, LessonCard, Segment, SegmentKind, Step } from '../types.js'
import { aboutTerms } from '../physics/choose.js'
import { modelOf } from '../physics/registry.js'
import { analogNeed, analogTopic, changedCircuit, type Analog } from './analog.js'
import { deviceView, type DeviceView } from './device.js'
import { visualNeed, type VisualKind } from './need.js'
import { trigPair } from './overlap.js'
import { subjects } from './need-objects.js'
import { reliance, sightKind, wordsOnly, type Sight } from './sight.js'

type Goal = NonNullable<LessonCard['see']>[number]
export interface PartContext {
  view: LectureView
  kind: SegmentKind
  title: string
  points: readonly string[]
  covers?: readonly number[] | undefined
  replyTo?: readonly string[] | undefined
  card?: LessonCard | undefined
  lesson?: { title: string; ask?: string | undefined; en?: string | undefined } | undefined
  subject: readonly (string | undefined)[]
  /** 正课只看正式讲稿。举手只看光标已经播到的部分。 */
  prior: Segment[]
  /** 只有上一次明确报错、这一次仍不合法的画面；值为真表示它原来要先猜。 */
  damaged?: ReadonlyMap<number,boolean> | undefined
}
export interface Demand {
  kind: VisualKind
  sight?: Sight | undefined
  generic?: boolean | undefined
  mismatch?: { requested:string; setup:string }
  models: string[]
  explicit: boolean
  analog?: Analog | undefined
  device?: DeviceView | undefined
  goal?: Goal | undefined
  line: string
  context: string[]
  conditions: string
  zh: boolean
}

const tidy = (parts: readonly (string | undefined)[]) => [...new Set(parts.map(t=>t?.trim()).filter((t): t is string=>!!t))]
const text = (s: Step) => {
  const a = s.do
  return a?.type === 'write' ? s.say+'。'+a.text : s.say
}
const turn = /另[举换]|新(?:的)?(?:例[子题]|条件|问题)|换(?:个|成|一组|一个|成另一)|另一(?:组|道|只|个)|different (?:example|problem)|new (?:case|example)|instead (?:take|use)/i
const askDrawing = /(?:应该|应当|到底|要)?(?:怎么|如何)(?:来|去|才能)?画|(?:为什么|怎么|还)?没(?:有|看到|给我)(?:这张)?(?:电路图|波形图|示意图|图)[呢啊吗?？。！!]*$|(?:把|将).{1,28}画(?:在|到|成|出来)|请画出?|画一下|画一画|画个|^画出|^画张|^(?:please )?(?:draw|plot|sketch)\b|how (?:can|do|would) (?:we|i|you) (?:draw|plot|sketch)\b/i
const marked = /(?:请|给我|能不能|能否|能|想看|需要|show me|could you|please).{0,12}(?:画|图|接法|示意|波形|演示|draw|show|illustrate|graph|diagram|plot)|(?:画|绘|看|沿着|顺着|观察|对着|标在|标出).{0,18}(?:图|坐标|箭头|曲线|波形|电路|点|接线|影子|图形|位置|回路)|(?:这张|图里|图上|如图|下图|图中|图示|上图)|\b(?:draw|plot|sketch|trace|graph|show|look at)\b.{0,22}\b(?:diagram|circuit|figure|graph|wire|curve|wave|plot|map|picture|shape|field|tree)\b/i
const wait = /(?:不要|不必|不想|不用|无需|无须|暂不|先不|不需要|别|不靠).{0,5}(?:配图|画|看图|图示|图片|波形|看电路|演示|作图)|(?:后面|接下来|下一步|下次|明天|以后|稍后|待会).{0,6}(?:再|才|会|讲|画|用|看)|暂时不讲|没有合适|模型.{0,6}(?:不适用|不支持)|without (?:a |the )?(?:plot|graph|diagram)|don['’]t (?:draw|show)|next (?:we|time|lesson)|later (?:we|on)|this model cannot/i
const verbal = /^(?:(?:请问|为什么|什么是|你知道|能否|能不能).{0,5})?(?:我们|你|大家)?(?:今天|现在|这节课|这里先|下面|先来|先)?(?:要|将|会)?(?:学习|了解|复习|回顾|介绍|想想|讨论|认识|分析|讲解).{0,25}[。？！]?$|是指|指的是|定义为|的定义|(?:说|指)的是同一|是同一个(?:概念|意思)|别名|的英文是|一(?:下|个)定义|名词解释|先给出定义|称(?:之)?为|翻译成|先确认|已知条件有哪些|明天|再回顾|还记得|today we|is defined as|what is meant by|remind me/i
const visualWord = /图|曲线|时序|剖面|形状|通路|接线|支路|电路|波形|相位|信号|流向|指针|角度|摆动|轴|轨迹|地图|时间线|路径|连到|斜面|分解|受力|连线|射线|磁场|电场|峰值|工作点|输入端|输出端|负反馈|投影|示意|截距|diagram|draw|visual|plot|path|circuit|waveform|graph|loop|curve|slope|point|phase|timeline/i
const near = (a:string, b:string) => {
  const x = a.toLowerCase().replace(/\s+/g,'')
  return (b.toLowerCase().match(/[\u3400-\u9fff]{2,}|[a-z\d-]{3,}/g) ?? []).some(tok =>
    x.includes(tok) || tok.length >= 4 && Array.from({length:tok.length-2},(_,i)=>tok.slice(i,i+3)).some(t => x.includes(t)))
}
const continuation = /(?:看|沿|顺着|再|这|那|这里|图|位置|它|对照|读出|找|在这|这一|就是|所以|同时|移|指向|画|标|接着|here|it |this |that |follow|see|now |mark|look at)/i
const specific = /[a-z]\s*(?:\([^)]{1,18}\))?\s*=|[-+]?[\d.]+\s*(?:mV|V|k?Ω|μA|A|k?Hz|N|m\/s|kg|m|cm|牛|千克|度|伏|安|米)|\d+(?:\.\d+)?\s*(?:年|[%°])|[A-Z]\s*→|[A-Z][A-Z₀-₉0-9]+\b/i

// 学科词表外的题目也会明确指图。这个判断只能要求导师补本题的图，没有权力挑一个相似实验。
const needsSpecificPicture=/(?:请|帮我|给我|能不能|能|想看).{0,10}(?:画(?:一下|个|一张|一幅|图)|配图|图示|用图|看图|示意图)|(?:画出?|绘制|标在|沿着|对着|看|读出|看看|展示|观察|放大|指着).{0,24}(?:示意图|结构图|路线图|剖面图?|接线图|框图|波形图?|图像|图形|流程图|原理图|受力图|电路图|等效图|等效模型|关系图|分布图|截面图?|坐标图|饱和失真|截止失真)|(?:如图所示|图中的|这张图|这幅图|从图上|图里的|图上标|下图中)|\b(?:draw|sketch|show|see|look at|follow|on)\b.{0,45}\b(?:diagram|chart|drawing|illustration|graph|schematic|cross.section|map|plot|figure)\b/i
const otherMeaning=/图书|图标|蓝图|企图|画蛇添足|涂鸦|图像分类|图像识别|图像处理|图形用户界面|发图|如何画图|提到画图|(?:图|画)这个字|图片授权|插图版权|\bgraph theory\b/i

/** 当句优先，选中的知识点和正在回答的那一问次之。卡上的目标不能把另一道题带进来。 */
export function demandFor(frame: PartContext, step: Step, already: readonly Step[]): Demand | undefined {
  const { kind, title, view, prior, points, lesson, subject } = frame
  // 口读会抹掉指数、分数和括号。选图和计算都用讲稿原文。
  const spoken = step.say
  const answer = kind === 'answer'
  const hands = answer ? handsOf(view.lecture).filter(hand => frame.replyTo?.includes(hand.id)) : []
  // 多个问题没有逐题对应关系时，不合并它们的数值。
  const hand = hands.length === 1 ? hands[0] : undefined
  // “请导师重画”是已知问题，不会再把同一句话记成一次新提问。
  const cursor = view.lecture.cursor
  const here = hand && !hand.asked && !hand.point && !hand.question && cursor && view.segments.find(s=>s.id===cursor.segmentId)
  const redraw = here && cursor && needsRedraw(view.segments,here,cursor.step) ? here.redraw?.find(r=>r.index===cursor.step) : undefined
  const question = hand?.question ?? redraw?.line
  const selected = answer ? hand?.point : frame.covers?.length === 1 ? frame.covers[0] : view.lecture.point
  const point = selected ? points[selected-1] : points.length === 1 ? points[0] : undefined
  const opening = !already.length && !prior.some(s => s.kind === 'lesson')
  const see = frame.card?.see ?? cardOf(prior)?.see ?? []
  const asked = !already.length && (question ?? (opening ? view.lecture.want ?? view.lecture.topic : undefined)) || ''
  const learner=question??view.lecture.want??view.lecture.topic
  if (wordsOnly(learner) || (!question&&!view.lecture.want&&wordsOnly(lesson?.ask??''))) return
  const aimed = asked ? reliance(asked,[title,point??'']) : undefined
  const request = (!!redraw && !already.length || marked.test(asked) || askDrawing.test(asked) ||
    !!aimed && !!hand && !already.length) &&
    !wait.test(asked) && !otherMeaning.test(asked) && !aboutTerms(asked)
  if (!request && (aboutTerms(spoken) || wait.test(spoken) && !/(?:但|现在先|而是|改为|instead|but).{0,8}(?:画|看|演示|show|draw)/i.test(spoken))) return
  const explicit = marked.test(spoken) || askDrawing.test(spoken) && !otherMeaning.test(spoken)
  if (!explicit && !request && verbal.test(spoken)) return
  const wrong=request && changedCircuit(asked,spoken)
  if(wrong) return {kind:'wiring',models:[],explicit:true,mismatch:{requested:wrong,setup:asked},
    line:asked,context:[],conditions:asked,zh:view.lecture.locale==='zh'}
  const line = request ? asked+'。'+spoken : spoken
  const earlier = [...prior.filter(p=>p.kind==='lesson'||answer).slice(-2).flatMap(p=>p.steps), ...already].slice(-7).map(text)
  const fresh = turn.test(spoken)
  const lastChange = earlier.findLastIndex(t=>turn.test(t))
  const history = fresh ? [] : earlier.slice(Math.max(0,lastChange)).reverse()
  const direct = tidy([question,hand?.asked?.words,point,title,lesson?.title,view.lecture.topic])
  const hints = see.filter(g=>near(line,g.what) || (see.length===1 && (explicit||request) && continuation.test(spoken)))
  const spokenNow = step.do?.type === 'write' && (explicit||request||continuation.test(spoken)) ? step.do.text : undefined
  const about=explicit && /这(?:个|张|里|条|幅)|如图|接线|这里|上面|该处|this (?:point|diagram|curve)/i.test(spoken)
    ? [...hints.map(g=>g.what),point,title]:[title,point]
  const context = tidy([spokenNow,question,hand?.asked?.words,...about,...history.slice(0,2),...hints.map(g=>g.what),
    lesson?.title,view.lecture.topic,lesson?.ask,lesson?.en,...history.slice(2),...subject])
  const device = deviceView(line,context)
  const analog = !device ? analogNeed(line,context,request || explicit && visualWord.test(line)) : undefined
  const pair=trigPair.test(line) && /画|看|图上|draw|plot|graph|same axes/i.test(line) ?
    {kind:'function' as const,models:[],explicit:true}:undefined
  const need = device ?? analog ?? pair ?? visualNeed(line,context)
  // 只在当句已经要求看图时，才允许目标或被选中的课题解释“这里”“这条”。
  const focus = (explicit || request) && continuation.test(line) ?
    tidy([...hints.map(g=>g.what),...direct.filter(t=>visualWord.test(t))])[0] : undefined
  const via = !need && focus && (analogTopic(focus,context.join(' ')) ?? visualNeed('画出'+focus+'的示意图',context)) || undefined
  // “看这个节点”先分清是电流分支还是链表。既有专用教具仍有优先权。
  const sight = device || analog ? undefined : reliance(line,context)
  const directSight = sight && {kind:sightKind[sight],models:[] as string[],explicit:true}
  const primary = need ?? via
  const chosen = directSight && (!primary || (sight==='junction'||sight==='resistor'||sight==='tail' ||
    sight==='dot'||sight==='section'||sight==='molecule'||sight==='node') && !primary.models.length)
    ? directSight : primary
  if (!chosen) {
    if (!request && !needsSpecificPicture.test(line) || otherMeaning.test(line) || aboutTerms(line)) return
    return {kind:'process',generic:true,models:[],explicit:true,line,context,
      conditions:tidy([...history.slice(0,2),question,spoken]).join('\n'),zh:view.lecture.locale==='zh'}
  }
  const target = 'guide' in chosen ? chosen : undefined
  const fitting = hints.find(g => chosen.models.includes(g.with) || target?.guide === g.with ||
    !target && ((chosen.kind==='function' && g.with==='plot') || (chosen.kind==='structure' && g.with==='diagram') ||
      (chosen.kind==='timeline' && g.with==='timeline') || (chosen.kind==='micro' && g.with==='molecule') ||
      (chosen.kind==='distribution' && g.with==='bars') || (chosen.kind==='geometry' && (g.with==='scene'||g.with==='plane'))))
  const models = chosen.models.slice()
  if (!target && !models.length) {
    const card = hints.find(g=>modelOf(g.with) && subjects.some(r=>r.kind===chosen.kind && r.models.split(' ').includes(g.with) &&
      (r.object.test(line)||r.object.test(g.what))))
    if (card) models.push(card.with)
  }
  const priorData = history.slice(0,4).filter(t=>specific.test(t)).reverse()
  // 讲到“把 5 V 改成 6 V”时，由后面的绑定器明确判断。不能在整门课里遍搜同名字母和数值。
  const base = !fresh && lastChange < 0 ? [view.lecture.topic, lesson?.ask, lesson?.title,point] : []
  const reset=question&&models.includes('cescope')?changingDrive(prior,question):undefined
  const conditions = tidy(reset?[reset,spokenNow,spoken]:[...base,title,...priorData,question,spokenNow,spoken]).join('\n')
  return {kind:chosen.kind, sight, models, explicit:!!sight||explicit||request||('explicit' in chosen && chosen.explicit),
    analog:target, device, goal:fitting, line,context,conditions,zh:view.lecture.locale==='zh'}
}
