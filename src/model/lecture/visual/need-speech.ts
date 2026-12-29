import { observesPart } from './need-parts.js'
import { lessonIndex } from './need-titles.js'
import { aboutTerms } from '../physics/choose.js'

// 只拼源文件里的固定表达式。每一组分别处理中文和英文，不把讲稿当正则或代码。
export const either = (...rules: RegExp[]) => new RegExp(rules.map(r => r.source).join('|'), 'i')

// 保留乘方。课题选择器会剥掉“什么是”等话头，判断这一步是否需要图时还要用到它们。
export const clean = (s: string) => s.replace(/([xe])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gi, '$1^$2')
  .normalize('NFKC').replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim()
  // 宿主也会传入 aloudOf 的读法。这里仅统一对象名及常见口述记号，不能用来重建题设。
  .replace(/(速度|位移),\s*时间(?=图)/g, '$1-时间')
  .replace(/\b([fg])\s+(?:of )?x(?=\s*(?:等于|equals?\b|=))/gi, '$1(x)')
  .replace(/(\by|\b[fg]\(x\))\s*(?:等于|equals?\b|is equal to\b)\s*/gi, '$1=')
  .replace(/x(?:\s*的平方|\s+squared\b)/gi, 'x^2').replace(/x(?:\s*的立方|\s+cubed\b)/gi, 'x^3')
  .replace(/([HOCNS])_\{?([234])\}?/g, '$1$2')
  .replace(/\b(?:H\s*2\s*[OS](?:\s*2)?|[NSC]\s*O\s*2|C\s*H\s*4|N\s*H\s*3|O\s*3)\b/g, m=>m.replace(/\s/g,''))

export const noPicture = either(
  /(?:不[要用必再]?|(?<![分特])别|无需)(?:再|继续|急着)?(?:看|观察|对照|盯着)|\b(?:do not|don['’]t|no need to|skip|avoid) (?:look(?:ing)? at|watch(?:ing)?|observ(?:e|ing))\b/,
  /(?:不[必用要需想再去]|无需|无须|(?<![分特])别|免去|省[去略]|跳过|不需要|用不着|没必要|不依赖|没有必要|不是要你?)(?!公式|文字|列式|推导|算式)(?:再|继续|用|去|看|重复|在这里|给我|任何|新的?|这[个张幅]){0,4}(?:画|绘|作图|演示|示意|展示|可视化|动[画图]|[^\s,。]{0,8}图(?!书))/,
  /(?:不[要必用]|无[需须]|(?<![分特])别|不需要|没必要)(?:再|继续)?(?:在|把|将)?[^,。]{0,12}(?:标[在上到注明出记这那]|圈[出住]|涂[上成])|不(?:画|绘|作图|看图|演示|配图)|(?:画图|图|演示)(?:就|可以)?(?:算了|免了|不必了|不用了|省去|省略)|口头(?:说[明清]|解释|讲解)(?:就够|即可|就[行好])|只(?:要|需要|用)?(?:文字|口头|口算|结论|说结论|给答案|列式|算数|讲定义|背诵)/,
  /\b(?:do not|don['’]t|not|never|no need to|needn['’]t|skip|without|avoid|no) (?:\w+ ){0,3}(?:draw\w*|plot\w*|graph\w*|show\w*|illustrat\w*|sketch\w*|diagrams?|visuals?|pictures?|animation|charts?|maps?)\b/,
  /\b(?:text only|words only|in words only|just (?:the )?(?:answer|definition))\b/)

// 下文有图也不能在报课题、列条件时就把它搬过来。
const preview = either(
  /^(?:下[步节次段]|一会儿?|待会儿?|等[下会]|稍后|后面|接下来会|以后|回头|最后再|讲完.{0,6}再|我们[将会].{0,8}再)/,
  /(?:稍后|等会|下节|下一步|下一[句节段]|一会儿?|以后|到时|后面|稍晚).{0,8}(?:[演画看绘]|观察|作图|展示|示意)|只(?:讲|介绍|讨论).{0,6}为什么要画|(?:看|画|展示)[^,。]{0,10}图(?:之)?前(?:$|[, ]?先)/,
  /\b(?:later,? (?:we|you|i|in)|(?:draw|show|plot|sketch|observe|look at|watch)\b.{0,50}\b(?:later|in a moment)|in (?:the )?next (?:lesson|step|section|part)|we(?: will|['’]ll) eventually)\b/)
const terminology = either(
  /怎么(?:念|拼)|(?:单词|术语|英文|英语|这个词|符号)怎么读|的读音|英文怎么说|怎样发音|词义|字面意思|背[诵记]|背单词|记住.{0,5}(?:名词|定义|术语)|图书馆|画蛇添足|(?:图|曲线)这个词/,
  /这几个字|这个(?:短语|单词|词组)|(?:用|翻成|译成)(?:英|中|法|德|日|西班牙)[语文](?:说|怎么说|翻译)|语中[“"'].*[”"']怎么说/,
  /\b(?:pronounce|pronunciation|translate|spell(?:ing)?|vocabulary|etymology|explain the term|what does .{1,50} mean|how do you say)\b/)
const aside = either(
  /^(?:现在|所以)?(?:你们?|大家|同学们)?看(?:懂|清楚|明白)[^,。]{0,15}(?:吗|没有|了吧)$|\b(?:do|did) you (?:already )?understand (?:this|the) (?:picture|figure|diagram)\b/,
  /齿轮(?:形)?图标|设置(?:按钮|菜单).{0,8}齿轮|\b(?:gear icon|(?:camping|hiking|outdoor|fishing|camera|sports|rain) gear)\b/,
  /(?:已经|早就|都|我)能?看(?:得?懂|明白)|(?:刚才|以前|从前|昨天|之前|早就|已经).{0,6}画(?:过|好|完|了)|(?:图|图画)(?:画得|做得|真|很|挺|非常)(?:很|真|不错|好|漂亮|清楚|太)|谢谢.{0,5}图|这幅画|画布|绘画|美术作品/,
  /\b(?:looks? great|nice (?:picture|drawing)|already (?:saw|understand|drew|drawn|plotted|shown)|thanks? for the (?:graph|diagram|picture))\b/)
const definition = either(
  /^(?:(?:我们|今天|这一[步节课]|现在|首先|先|来|请|只|简单|继续|了解|介绍|讲讲|复习|回顾|讨论|学习|说说|解释|记住|研究|知道|认识|区分|定义)\s*){0,6}(?:什么是|什么叫|何为|所谓)/,
  /定义[为是]|是指|称[为作]|叫做|[这那]叫|[是叫]什么(?!形状|方向|位置|角度|样子)|意思|的(?:定义|含义|概念|名称|单位|全称|符号|拼写)/,
  /^(?:what (?:is|are) (?!(?:the )?(?:shape|direction|position|path|slope|angle|area)\b)|define\b|the term\b)|\b(?:is defined as|refers to|is called|definition of|stands for|meaning of)\b/)
const announce = either(
  /^(?:今天|这节课|这一节|本节|本课|下面我们|接下来我们|我们先|先来).{0,9}(?:学[习到]|了解|认识|讲讲|讨论|介绍|复习|回顾|说一下)/,
  /\b(?:today we|in this (?:lecture|lesson)|we(?: will|['’]ll) (?:study|discuss|learn|cover))\b/)

// 只提到某种“图”跟请人看它是两件事。
const request = either(
  /[绘描]制|[绘描]图|(?<![动漫图计油名壁绘插中])画(?![面家质作笔展派廊册布风蛇像])|作图|作出|作(?:一条)?垂线|作[△∠]|示意一下|演示|可视化(?!编码)|(?<![目指坐路地光])标[出上注记在到]|圈[住出起来]|涂[上成]|用(?:结构|语法|示意|柱状|条形|折线|几何|函数|电路|时序|流程|受力)?图|(?:给|来|要)(?:我|你)?一?[张幅个][^,。]{0,18}图(?!书)|给.{0,3}看.{0,3}图|图解|[显展]示.{0,8}(?:图|曲线|位置|路径|波形)/,
  /\b(?:draw|redraw|sketch|visuali[sz]e|illustrate|animate|highlight|shade|mark|label|trace|map out|show me (?!that)|show (?:a|the) (?:diagram|graph|plot|curve|path|shape|map|cross.section|timing diagram))\b/,
  /(?:^|\bplease |\blet.s |\bcan you )(?:graph|plot|diagram|outline)\b/)
// “看这棵二叉树”有具体对象时也是指图。“看这个例子”本身不能借上一步的图。
const pointing = either(
  /看这里[, ]|(?:看|瞧|观察|留意|注意|盯着)(?:一下|一眼|一看)?[这那][两三几]?[条个棵张幅段面块颗根组列排点支座只]|\b(?:look at|observe|notice|focus on) (?:this|that|these|those)\b/,
  /(?:看|观察|对照)(?:[^,。]|,(?=\s*[+−\d-])){0,24}(?:抛物线|割线|切线|电场线|磁场方向|电场方向|静态工作点|负载线|地轴|键角|分子构型|空间结构|电子云|半透膜|黎曼和|截面|投影线|受力方向|受力情况)/,
  /\b(?:look at|observe|notice) (?:the |an? )?(?:\w+ ){0,4}(?:molecular (?:geometry|structure|shape)|spatial structure|bond angle|magnetic field|electric field|axial tilt|bias point)\b/)
export const showing = either(
  /(?:看|观察|留意).{0,7}箭头|\b(?:look at|observe|notice|watch|follow) (?:the |this |these |those )?(?:two |both )?arrows?\b/,
  /(?:看|观察|留意).{0,8}(?:高亮|标亮|标色).{0,7}(?:格|区域|部分|一段|节点|位置)|\b(?:look at|observe|notice|watch) (?:the |this )?(?:highlighted|shaded) (?:cell|part|region|segment|area|node)s?\b/,
  /如图|图(?:像|象)?怎么[读看]|(?:看|瞧|盯|读|对照)[^,。]{0,18}(?:图(?!书|像识别)|曲线|箭头|阴影|虚线|电场线|磁感线|红线|蓝线|坐标轴|波形|色块)/,
  /(?:(?<!视)图|图像|图象|坐标轴|曲线|数轴|地图|时间[轴线]|波形|白板)(?:[上中里]|的?[左右上下](?:[上下]角|方|侧|边))|[这那][根条张幅块些个].{0,4}(?:图|箭头|曲线|阴影|虚线)|[拖挪][动移着到一下]|沿.{0,4}箭头|[红蓝绿黄]色?箭头/,
  /\b(?:look at|on|in|from|along|see|using) (?:this|our|the|a) (?:\w+ ){0,2}(?:graph|chart|plot|map|diagram|figure|curve|arrow|axis|grid|waveform|timeline)\b/,
  /\b(?:(?:this|these|that|those|shaded|highlighted|red|blue) (?:curve|arrow|dot|line|region|diagram|graph|plot|figure)s?|drag|slide the point)\b/)

export const plainRequest = either(
  /^(?:图呢|示意图呢|图没(?:出来|显示)|看不到图|补一下图|来张图|重画一下|图在哪里|再演示一遍|where is the (?:diagram|graph)|show it again)$/,
  /^(?:请|能否|能不能|可不可以|可以|给我|帮我|你|我们|来|先|再|试着|把它|用|做|看|看一下|在白板上|能){0,7}(?:画|演示|示意|作图|图解|可视化|展示|看图|补[张个]?图|读图)(?:一[个张下幅]|个|张|出|出来|看|它|这个|图像?|示意图|直观点|吗|吧|一下|给我|看看|说明){0,7}$/,
  /^(?:(?:please|can|could|would|you|let['’]s|now) )*(?:draw|show|sketch|illustrate|plot|graph|visuali[sz]e)(?: (?:me|it|this|that|a|the|picture|diagram|graph|again|please))*$/)

// 短标题里的“查找”“分解”等是名词。精确标题仍可给下一句“画出来”提供对象。
const titles = lessonIndex(clean)
const titleRequest = /^(?:(?:请|请你|能否|先|再|给我|帮我|把){0,4}(?:画出|画一下|画|演示|展示|示意|可视化|图解|看一下|看看|看)(?:一下|这节课|实验)?|(?:(?:please|can you|could you) )?(?:draw|show me|show|sketch|illustrate|visuali[sz]e|look at) )\s*/i
export const namedLesson = (s:string) => titles.get(s.toLowerCase()) ??
  titles.get(s.replace(titleRequest,'').toLowerCase())
const standalone = either(
  /^(?:入栈|出栈|压栈|栈顶|入队|出队|队首|队尾|队列|图的遍历|二分查找|可回滚并查集|发射极|波的叠加(?:与干涉)?|[横纵声]波的传播|[凸凹]透镜成像|双光子干涉|概率密度|电场方向|时间顺序|介词短语的修饰对象)$/,
  /^(?:[单双]向?链表|链表|哈希表|二叉(?:搜索|查找)?树|数组|并查集|二分查找)的?(?:查找|搜索|插入|删除|遍历|扩容|合并|左右边界)$/,
  /^(?:入栈[和与]出栈|入队[和与]出队|[上下][升降]沿(?:采样|触发)?|重力的?分解|(?:三角形|四边形|线段)的?(?:中点|中线|顶点)|(?:函数|抛物线|切线)的?(?:斜率|顶点|截距))$/,
  /^(?:normal distribution|electric field direction|graph traversal|linked list insertion|spring oscillator|projectile motion(?: and free fall)?|forces on an incline)$/)

export const contextLine = (s:string) => !!s && !noPicture.test(s) && !preview.test(s) && !terminology.test(s) && !aside.test(s)

/** undefined 为本步没有提出视觉任务，false 为还须核对实际的动作。 */
export function explicitUse(s:string):boolean|undefined {
  if(!contextLine(s)||aboutTerms(s)||standalone.test(s)||titles.has(s.toLowerCase()))return
  const explicit=request.test(s)||showing.test(s)||plainRequest.test(s)||!!namedLesson(s)
  if(definition.test(s)&&!explicit)return
  if(!explicit&&announce.test(s))return
  return explicit||pointing.test(s)||observesPart(s)
}
