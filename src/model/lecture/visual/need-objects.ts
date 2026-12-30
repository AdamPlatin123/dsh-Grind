import { courseViews } from './need-course.js'
import type { VisualKind } from './need.js'
import { either } from './need-speech.js'

/** 对象和对它做的事必须同时在场。只说对象名称可以用来消歧，但不会触发上板。
 * models 是该对象允许的实验范围。只从正式选课器的结果中取交集，不按分支取默认实验。
 */
export interface Topic {
  kind: VisualKind
  models: string
  cue?: string
  named?: true
  action?: RegExp
}
export interface Subject extends Topic {
  object: RegExp
  action: RegExp
}
const subject = (kind: VisualKind, object: RegExp, action: RegExp, models = ''): Subject =>
  ({ kind, object, action, models })

const direction = /向[上下左右东西南北外内]|[朝指通]向|朝哪|往哪|竖直|水平[向分抛]|垂直|平行|逆时针|顺时针|\b(?:points? (?:to|at|toward|up|down|left|right|in|out)|directions?|upwards?|downwards?|leftwards?|rightwards?|counterclockwise|clockwise|perpendicular|parallel)\b/
const move = /移[到向动入出]|拖[动到]|左移|右移|靠近|远离|接近|转[过动向到]|旋转|滑[动行向下]|经过|越过|穿过|绕着|相交|交[于点]|偏转|\b(?:mov(?:e[sd]?|ing)|shifts?|rotat\w+|slide[sd]?|passes? through|intersect\w*|cross(?:es|ing)?|approach\w*)\b/
const change = /变[大小高低短长宽窄陡缓快慢]|增[大加长]|减[小少弱]|上升|下[降沉]|升高|降低|变成|如何变|怎么变|变化[到时]|随.+变|比.+[高低大小长短]|翻倍|\b(?:rises?|falls?|increas\w+|decreas\w+|doubles?|grow\w*|shrinks?|steeper|flatter|widens?|changes? (?:when|as|from|to))\b/
const topology = /相连|连到|连接|串联|并联|接[入到在通地上]|断开|断路|短路|流[经向过入出]|回到|分流|闭合|绕过|\b(?:connect\w*|in (?:series|parallel)|wire[ds]? to|flows? (?:through|into|from)|bypass\w*)\b/
const sequence = /依次|同时|先后|时间顺序|早于|晚于|排在|先.{1,24}再|哪[个件].{0,6}(?:在先|先发生)|发生在|重叠|\b(?:before|after|during|while|earlier|later|overlap\w*|in order|comes? first)\b/
const geometry = either(direction,move,
  /连[接线结]|作[出条一垂]|相切|外接|内切|平分|夹角|对称|投影[到在]|所对|同一[条段]弧|共线|围成|延长|翻折|重合|交叉|平移|端点|中点/,
  /\b(?:join|bisect\w*|tangent to|midpoint|reflec\w*|angle between|lies? on|symmetric|project\w* onto|translate|collinear)\b/)
const force = either(direction,move,
  /受到|受哪|(?:分析|看|找出|标出|判断).{0,16}受力|哪[几些]个?力|分解|分量|施加|静止释放|松手|推[动拉]|拉[着动]|悬[挂浮]|漂浮|上浮|浮[起在出]|没入|浸[入没]|排开|伸长|拉长|拉伸|伸缩|压缩|振[动荡]|摆[动到]|弹[回起出]|抛[出去向]|飞[向行]|落[地点下入]|下落|顶点|最高点|轨迹|加速[运动下]|减速[运动到]|返回原点|速度反向|掉头|改变方向|由静止|从静止|停下|减至|相撞|碰[上后]|平衡位置|接到.{0,8}作用点/,
  /\b(?:components?|acts? (?:on|along|at)|forces? (?:on|acting)|resolv\w*|pushes|pulls|displac\w*|float\w*|sinks?|submerg\w*|stretch\w*|compress\w*|swing\w*|oscillat\w*|launch\w*|lands?|falls?|trajectory|path of|collid\w*)\b/)
const graph = either(move,change,
  /交[点于]|最[高低]点|顶点|关于.+对称|对称轴|开口|上[凸凹]|凹凸|截距|斜率|贴近|逼近|切[于点]|下[方面]的?面积|围[出成住]|阴影|曲线下|极[大小]值|零点|单调[增减]|递[增减]|平移|伸缩|渐近|陡[峭缓]|趋[于近]|与.+相切/,
  /\b(?:vertex|opens? (?:up|down)|intercept\w*|slope|tangent at|area under|shaded|enclosed|peaks? at|approximat\w*|translate|stretch\w*|converge\w*|asymptot\w*)\b/)
const operation = either(move,
  /插入|增加一|追加|删除|删[去除掉]|旋[转入]|查找|沿.{0,8}指针|弹[出栈]|出[队栈]|入[队栈]|进[队栈]|压[入栈]|队首|栈顶|指向|指回|改指|改成|改为|断开|连接|相连|交换|比较|合并|分裂|分割|回[跳退溯滚]|撤销|压缩|扩容|访问|遍历|走到|跳到|跳过|剪枝|命中|更新|改写|松弛|标记|染色|构成.{0,5}环|入度[减变]|匹配|失配|填[入表格]|先取|取出|排序后|扫描/,
  /\b(?:insert\w*|delet\w*|remov\w*|append\w*|push(?:ed|es|ing)?|pop(?:s|ped|ping)?|(?:en|de)queue\w*|points? to|redirect\w*|rewir\w*|link to|swap\w*|merg\w*|split\w*|backtrack\w*|roll back|compress\w*|visit\w*|travers\w*|prun\w*|updat\w*|relax\w*|mismatch\w*|fall back|fill in|skip\w*)\b/)
const pulse = either(sequence,
  /跳变|翻转|锁存(?!器)|才变|采[样集]|保持.{0,5}[01高低]|变[为成]|拉[高低]|移到|先[到来]|错开|第.{1,3}[拍级]|进位|输出[01高低]|延迟了|触发时|响应[时点]|到达|读入|传到|生效|对齐|持续|抖动/,
  /\b(?:toggl\w*|switch\w*|sample[sd]?|latche[sd]|delay\w*|arriv\w*|high to low|low to high|goes (?:high|low)|on (?:a |the )?(?:rising|falling|clock) edge|at (?:tick|cycle)|shift\w* (?:in|out))\b/)
const micro = either(direction,move,
  /分开|(?:两根|两条).{0,12}键.{0,10}(?:构成|形成|弯成|夹角)|键角.{0,7}[0-9]|(?:比较|对比).{0,30}(?:形状|结构|构型|键角)|分离|解离|配对|分裂[时成]|排[成列在]|排列|结合|断[裂开]|连接|成键|摆成|弯[曲折]|线形|直线型|四面体|折线形|围[绕成]|转[录运]|复制|渗[入出]|渗透[到向过]|扩散(?!系数|方程)|通过|流[向入出]|跃迁|隧穿|发射|吸收|散射|干涉|振荡|自旋.{1,5}翻转/,
  /\b(?:compare .{0,30}(?:shapes?|structures?|angles?)|separat\w*|split\w*|pair up|align\w*|arrang\w*|replicat\w*|traver\w+|migrat\w*|binds? to|bonded|bent|tetrahedral|diffus\w*|flow\w*|tunnels?|absorbs?|emits?|transitions? (?:to|from)|oscillat\w*)\b/)

// 交叉处优先认所看的图。例如计数器波形是数字时序，场线不是函数曲线，航线不是算法路径。
export const subjects: readonly Subject[] = [
  ...courseViews,
  subject('timing', /复节奏|交叉节奏|节拍|节奏型|\b(?:polyrhythm|cross[ -]rhythm|beats? of music)\b/i,
    either(sequence,/重合|对齐|落在|错开|响起|coincide|align/), 'polyrhythm'),
  subject('timing', /(?:数字)?时序图?|时钟[沿脉信周边偏]|上升沿|下降沿|触发器|锁存器|移位寄存器|同步计数|异步计数|数字波形|逻辑电平|毛刺|门延迟|占空比|建立时间|保持时间|中断[请响]|流水线[冒时]|指令边界|时间片|曼彻斯特[编代]?码|\b(?:nrz(?:-[il])?|manchester (?:cod\w+|encod\w+)|clk|flip[ -]?flops?|clock (?:edge|cycle|signal|skew|pulse)|(?:rising(?: and falling)?|falling) edges?|latch|shift register|(?:binary|ripple|synchronous) counter|timing diagram|setup time|hold time|pwm|interrupt (?:request|latency))\b/i,
    pulse, 'latchclock shiftchain ripplecount gatehazard clockslack wirelag pwm irq realtime pipeline scheduling'),
  subject('timing', /包[头尾]|首个?比特|最后一?个?比特|传播时延|传输时延|往返时延|收齐|packet (?:head|tail|arrival)|first bit|last bit|propagation delay|round.trip time/i,
    pulse, 'roundtrip'),
  subject('equivalent', /等效(?:电路|电源|电阻|模型|图|内阻)|小信号|戴维[南宁]|戴[维威]宁|equivalent (?:circuit|source|resistance)|small.signal (?:model|circuit)|th[eé]venin/i,
    either(topology,/化简|替换|置零|短接|开路|等效成|replace|simplif|open.circuit/), 'sourceport netfold'),
  subject('bias', /静态工作点|直流偏置|负载线|[qQ]\s*点|operating point|load line|bias point/i,
    either(graph,/相交|交[于点]|落在|饱和|截止|intersection|lies on|saturation/), 'bjtload diodeload'),
  subject('micro', /(?:载流子|空穴|电子).{0,20}(?:漂移|扩散)|charge carriers?.{0,30}(?:drift|diffus)/i,
    either(micro,/漂移|drift/), 'pnfield doping junction'),
  subject('field', /电场|磁场|电磁感应|磁[通感]线?|电[势位]线|等势[线面]|场线|场强|磁感应强度|高斯面|安培环路|洛伦兹力|感应电流|点电荷|带电粒子|库仑力|磁[极铁针]|引力场|矢量场|\b(?:(?:electric|magnetic|gravitational|vector) fields?|field lines?|magnetic flux|lorentz force|point charges?|charged particles?|induced currents?|gaussian surface|equipotential\w*)\b/i,
    either(direction,move,change,/分布|疏密|出发|终止|环绕|穿[入出]|进[入出]|出纸面|入纸面|纸面[内外]|偏[向折]|吸引|排斥|切割|弯曲|闭合|radiat|curv|deflect|repel|attract|into the page|out of the page/),
    'field magnetic gaussball induction amperepath crossdrift biotloop lenzbrake rotatingfield pnfield dielectric maxwellgap'),
  subject('wiring', /接线图|接法|接线|电路图|原理图|回路|支路|导线|电路|电源|电阻|开关|灯泡|电容|电感|电流表|电压表|二极管|运放|三极管|基极|集电极|发射极|[与或]非?门|非门|异或门|\b(?:(?:and|or|nor|nand|not|xor) gates?|circuits?|schematic|wiring|resistors?|battery|bulbs?|capacitors?|diodes?|transistor|op[ -]?amp)\b/i,
    topology, 'netfold nodewalk sourceport currentprobe rcflow rcswitch logiccmos gpio'),
  subject('wave', /波形|正负半周|负半周|正半周|削顶|(?:信号|波[峰谷形]|输出).{0,12}被?[削截]平|纹波|信号[源波]|频谱|采样[点率]|混叠|相位差|横波|纵波|声波|波峰|波谷|波节|驻波|波的[传叠]|波长|相[消长]干涉|双缝[衍干]|电磁波|\b(?:waveforms?|waves?|wave crests?|troughs?|sound waves?|standing waves?|electromagnetic waves?|phase shift|interference fringes?|aliasing|clipping|(?:output|signal) (?:is |gets )?clipped|ripple voltage)\b/i,
    either(direction,move,change,/传播|叠加|相[消长]|[同反]相|错开|削[平掉]|被[削截]|峰值|通过|滤掉|重合|[正负]半周[时内]|propagat|superpos|out of phase|in phase|invert|align|peak at|clipped/),
    'aliaspair tonefilter rlcprobe cescope rectcap rcflow rcswitch wave sound standing interference doppler twoslit grating radiation groupwave'),
  subject('function', /供[求给需]曲线|供需[图线]|供求关系图|供给[线量]|需求曲线|均衡[点价]|价格上限|生产可能性|种群增长|滴定曲线|加热曲线|(?:p\s*-?\s*v|[vasx]\s*-?\s*t)\s*图|速度(?:随|与|和|-)?时间(?:图|的?变)|速[度率]时间[图线]|位移[与和-]?时间图|\b(?:(?:supply|demand) curve|price ceiling|(?:velocity|position)[ -]time graph|heating curve|titration curve|logistic growth)\b/i,
    graph, 'market ceiling elasticity frontier population titration phase heatpaths motion'),
  // 同样说“碰撞”，板块边界看地图，明确俯冲剖面时才看空间关系。
  subject('space', /板块.{0,22}(?:剖面|断面|截面)|(?:剖面|断面|截面).{0,22}板块|(?:cross.section|profile).{0,32}(?:subduction|tectonic plates?)/i,
    either(move,direction,/俯冲|下沉|挤压|抬升|subduct/)),
  subject('map', /(?:地质|构造|大陆|海洋|太平洋|南极洲|印度|欧亚|亚欧|非洲|北美|南美|美洲|印度洋|澳大利亚)板块|板块.{0,8}(?:边界|构造|碰撞|俯冲|挤压|交界|相向)|\b(?:(?:tectonic|oceanic|continental|eurasian|indian) plates?|plate (?:boundaries|tectonics))\b/i,
    either(move,direction,/碰撞|俯冲|挤压|相向|相背|分离|collid|collis|subduct|converg|diverg/)),
  subject('force', /受力|力的方向|力的分解|合外?力|分力|重力|正压力|支持力|法向力|摩擦力|拉力|推力|张力|弹力|力矩|力臂|牛顿第二定律|斜面|斜坡|滑轮|杠杆|[几两三四1-4][个支道]力|力的作用点|简支梁|支反力|支座反力|弯矩图|剪力图|浮力|浮沉|排开.{0,4}水|浸[入没]|漂浮|上浮|浮起|弹簧|单摆|双摆|摆球|向心力|线轴|定滑轮|\b(?:free.body|forces?|friction|tension|normal reaction|gravity|weight vector|pulley|incline[d]? plane|incline|torque|lever|support reaction|beam|buoyan\w+|spring(?:[ -](?:mass|oscillator))?|pendulum)\b/i,
    force, 'force incline recoilwedge spring pulley lever pendulum doublebob spoolpull buoyancy simplebeam strikepivot rollrace spinwork circular'),
  subject('force', /斜抛|平抛|上抛|抛体|抛出|自由落体|小球|小车|木块|物块|滑块|匀(?:速|加速|减速|变速)(?:直线)?运动|刹车|运动轨迹|碰撞|圆周运动|卫星轨道|机械能|\b(?:projectile|free fall|launch angle|ball|block on|wood(?:en)? block|cart|constant acceleration|circular motion|collision|satellite orbit)\b/i,
    either(force,/等[距间]|速度[分方]|水平方向|减速|刹车|constant velocity|horizontally|from rest|stops?|turns? around/),
    'projectile motion collision circular incline recoilwedge orbit equalarea energytrack force'),
  subject('space', /三视图|主视图|正视图|左视图|俯视图|侧视图|剖视|剖面线|剖切|透视图|正投影|第一角法|投影面|装配图|爆炸图|装配关系|盲孔|沉孔|底孔|通孔|孔深|长对正|高平齐|宽相等|\b(?:orthographic|first.angle|exploded view|front view|side view|top view|section view|hatching|blind hole|counterbore|through hole)\b/i,
    either(direction,move,/从.{1,4}看|投影[到成]|投到|虚线|实线|对齐|遮[挡住]|可见|不可见|被挡|剖开|切到|穿孔|分开|装[入上]|隐藏|hidden|dashed|visible|aligned|seen from|looking from|hatch/),
    'cubeplane firstangle sectioncut explodedfit holeoffset boredepth sketchlock'),
  subject('micro', /(?:甲烷|氨气|分子|CH4|NH3|methane|molecul\w+).{0,25}(?:正?四面体|三角锥|tetrahed\w*)/i,
    micro, 'vsepr'),
  subject('space', /立体几何|立方体|正方体|长方体|四面体|圆柱[体的]|圆锥[体的]|棱[锥柱]|空间[向直平几]|截面|球[体面]|三维|地轴|直射点|昼夜长短|日食|月食|月相|地球[公自]转|天体轨道|机械臂|\b(?:3d|cube|cuboid|tetrahedron|cross.section|plane section|solid geometry|lunar eclipse|moon phases?|axial tilt|robot(?:ic)? arm)\b/i,
    either(geometry,/切[开过到出]|截[得出成]|过.{0,6}[角棱边点]|投[到在]|绕[着轴]|轴转|遮[挡住]|重[合叠]|展开|公转|自转|照[亮到]|slice|cut|project|orbit|tilt/),
    'cubeplane robotarm seasons moonPhase eclipse perspective'),
  subject('distribution', /概率[密质分]|分布[图曲函形]|正态分布|二项分布|泊松分布|均匀分布|抽样分布|样本均值|样本点|置信区间|拒绝域|尾[部端]概率|\bp\s*值|频[数率]分布|频数表|直方图|散点图|箱[形线]图|条形图|柱[形状]图|饼[状形]图|占比|各[组地班国类].{0,6}[数量比]|供需比例|光子数[分统]|速率分布|\b(?:distribution|histogram|box plot|scatter ?plot|bar (?:graph|chart)|pie chart|probability density|normal curve|bell curve|rejection region|confidence intervals?|p.value|sample means?|photon counts?)\b/i,
    either(move,change,/尾部|密集|聚[集在]|集中[在于]|分[散布]在|更[宽窄高低]|偏[斜向]|覆盖(?!率)|两侧|所占|占比.{0,12}\d+%|占[了到]?\s*\d|分别占|柱[高宽]|对比|比较|阴影|面积|频数|右尾|左尾|落在|cluster|tail|spread|cover\w*|compar\w*|area|shad\w*|skew\w*|proportions?/),
    'coverage coin bayes testtail sampling simpson leverage expectation priorupdate groupmeans lightcount kineticbox'),
  subject('distribution',
    /[甲乙丙AB一二三四]组.{0,18}\d+\s*(?:%|人|票|件|分).{0,18}[甲乙丙AB一二三四]组.{0,18}\d+\s*(?:%|人|票|件|分)|\bgroup [a-z].{0,20}\d+%.{0,20}group [a-z].{0,20}\d+%/i,
    /%|人|票|件|分/),
  subject('micro', /细胞|染色[体单]|姐妹染色|半透膜|渗透作用|双螺旋|碱基[对配]|核糖体|线粒体|叶绿体|遗传方格|杂交|豌豆花色|\b(?:dna|rna|osmosis|mitosis|meiosis|chromosomes?|chromatids?|cell (?:membrane|division|nucleus)|semipermeable membrane|punnett square)\b/i,
    micro, 'osmosis division mendel'),
  subject('micro', /分子(?![母式])|双氧水|过氧化氢|二氧化[碳硫氮]|甲烷|硫化氢|臭氧|原子|化学键|共价键|键角|孤对电子|晶格|离子|电子对|电子式|氢键|\b(?:H2O2?|H2S|CO2|SO2|NO2|O3|CH4|NH3|VSEPR|carbon dioxide|sulfur dioxide|nitrogen dioxide|ozone|hydrogen sulfide|molecules?|molecular (?:shape|geometry|structure)|spatial structure of (?:water|methane|carbon dioxide)|atoms?|chemical bonds?|bond angles?|crystal lattice|ions?)\b/i,
    micro, 'vsepr balancing bragg bandflow'),
  subject('micro', /量子[态比纠]|能级|原子核|电子云|光子|光电效应|隧穿|电子[在从跃运]|粒子[在从碰]|载流子|耗尽[区层]|能带|p\s*-?\s*n\s*结|\b(?:qubits?|photons?|energy levels?|electrons?|quantum (?:state|tunneling)|spin states?|charge carriers?|p[ -]?n junction)\b/i,
    micro, 'lightpairs lighthom lightrabi bloch bellpair tunneling fieldmode photoelectric oscillator zeeman hydrogen spinpath kineticbox doping pnfield junction'),
  subject('structure', /链表|链[头尾]|指针|头结点|头节点|尾结点|尾节点|[节结]点\s*[a-z0-9]\b|前驱[结节]|后继[节结]|二叉[树堆]|二叉(?:搜索|查找|排序)树|根[节结]点|左[子孩]|右[子孩]|父[节结]点|子树|字典树|前缀树|线段树|并查集|栈顶|入栈|出栈|压栈|\bnext\s*(?:指向|从|由|改为|=)|\bhead\s*指向|(?<![客技满仓用堆])栈(?!道|桥)|队列|队[首尾]|[入出]队|[大小]根堆|最[大小]堆|哈希表|散列表|动态数组|\b(?:linked[ -]lists?|pointers?|head node|binary (?:search )?tree|bst|avl|tree nodes?|subtrees?|segment tree|trie|disjoint set|union.find|dsu|stacks?|queues?|(?:min|max|binary)[ -]heap|hash table|dynamic array)\b/i,
    operation, 'linked bst heap probing lifo growing disjoint rotations ufundo segsum trieword topoqueue'),
  // 只给了节点和相对位置时可看出结构变化，还不足以认定它是链表。
  subject('structure', /[节结]点.{0,20}(?:之间|中间)|\bnode (?:\w+ )?between\b/i,
    /[接插放连移][在到进入]|\b(?:insert|splice|place|link|put|attach)\b/i),
  subject('structure', /拓扑排序|入度|出度|有向图|无向图|有向边|无权图|邻接[表矩]|最短路|广度优先|深度优先|[图树]的?遍历|前缀表|失配表|模式串|排序算法|冒泡排序|快速排序|二分查找|递归[树栈]|调用栈|动态规划|背包问题|状态转移表|数组[下中]|数组.{0,14}(?:元素|两格|第.{1,5}格)|哈夫曼|卡诺图|\b(?:KMP|Kahn|BFS|DFS|dijkstra|graph traversal|in[ -]?degree|topological (?:sort|order)|quicksort|bubble sort|binary search|prefix table|call stack|dynamic programming|knapsack|Huffman|Karnaugh map)\b/i,
    operation, 'topoqueue dijkstra spanning astar traversal bubble partition bisect recursion stairs kmptable kmp bagdp huffman kmap'),
  subject('map', /地图|等高线(?!上|与梯度)|地形[图剖]|经纬[度线网]|纬度|经度|海岸线|分水岭|河流|流域|长江|黄河|珠江|湄公河|亚马孙河|尼罗河|洋流|航线|航海路线|行军路线|迁[移徙]路线|迁徙|贸易路线|丝绸之路|麦哲伦|环球航行|地理分布|人口分布|空间分布|疆域|版图|地理位置|河西走廊|山脉|\b(?:map|coastline|latitude|longitude|river|watershed|trade routes?|migration routes?|silk road|magellan|circumnavigation|population distribution|geographic\w* distribution|territor\w*)\b/i,
    either(direction,move,/出发|抵达|到达|沿海|沿着|途经|流[入经向到]|分布在|集中在|入海|绕[过行]|穿越|横跨|位于|相邻|交界|疏密|flows?|borders?|runs? (?:from|to)|sailed|travels?|along|located|across|compare/),
    'voyage contours longitude'),
  subject('timeline', /(?:1\d{3}|20\d\d)\s*年[^,]{1,32},\s*(?:1\d{3}|20\d\d)\s*年.+|(?:1\d{3}|20\d\d)\s*年\s*\d{1,2}\s*月\s*\d{1,2}\s*日.{1,24}\d{1,2}\s*月\s*\d{1,2}\s*日/,
    /\d(?:\s*年|\s*日).{0,12}(?:发生|建立|成立|开始|结束|废除|签|广播|投降|宣布|攻[占克]|颁[布发]|独立|爆发)/, 'surrender'),
  subject('timeline', /时间[轴线]|年表|时间顺序|按年代|朝代[更顺]|公元前?\s*\d+\s*年.{1,24}公元前?\s*\d+\s*年|历史事件|大事[记年]|[12]\d{3}\s*年.{0,35}[12]\d{3}\s*年|投降[书日时签广]|先后顺序|过去(?:进行|完成)时|\b(?:timeline|chronolog\w*|sequence of events|surrender dates?|past continuous|past progressive|past perfect|(?:1\d{3}|20\d\d).{1,45}(?:1\d{3}|20\d\d))\b/i,
    either(sequence,/(?:时间[轴线]|年表)\s*:\s*(?:公元前?)?\d+年|排[列出]|标在|持续到|分[别布]在|相隔|先.{1,16}后|开始.{1,18}结束|arrange|put in order|lasted until/),
    'surrender dustBowl pastContinuous'),
  subject('process', /自注意力|注意力(?:机制|分数|权重|计算)|缩放点积|查询(?:向量)?.{0,16}键.{0,16}(?:分数|相乘|权重|点积)|\b(?:(?:dot.product|self|transformer)[ -]attention|attention (?:weights|scores|mechanism)|query.{0,24}keys?.{0,40}(?:scores?|weights?|dot products?))\b/i,
    either(change,sequence,/点积|加权求和|归一化|计算权重|分配权重|dot product|weighted sum|normali[sz]/), 'attention'),
  subject('geometry', /圆[的上心O内外周和切]|圆\s*[A-Z]\b|半径|直径|弦长|\b(?:circle|radius|diameter)\b/i,
    geometry, 'inscribed conic sine'),
  subject('function', /最[高低]点.{0,6}(?:原点|坐标轴|横轴|纵轴)|函数图[像象形]|函数曲线|函数[的图值]|三角函数|函数[式与和]|二次曲线|[一二三]次函数|指数函数|对数函数|正弦[函曲]|余弦函数|[xy]\s*轴|横坐标|纵坐标|[fg]\s*\(\s*x\s*\)|\by\s*=|[xy]\s*\^|sin\s*\(?x|cos\s*\(?x|导数|切线(?!段)|割线|曲线下|定积分|黎曼和|泰勒[级展多]|抛物线|函数的?极限|渐近线|\b(?:(?:square root|absolute value|logarithmic|exponential|cubic) function|function graph|graph of|graph y|parabola|quadratic|linear function|sine curve|derivative|tangent line|secant line|riemann sum|definite integral|taylor series|asymptote)\b/i,
    graph, 'secant riemann epsilon taylor transform sine newtonroot'),
  subject('geometry', /三角形|四边形|正方形|矩形|菱形|梯形|多边形|圆[周心弧形上内外切的]|(?:[作画个出一]圆)(?!锥|柱|盘|球)|圆\s*[A-Z]\b|半径|直径|焦点与准线|圆锥曲线|双曲线|椭圆|线段|直角|斜边|两条直线|直线\s*[A-Z]|作垂线|垂直平分线|角平分线|[∠△⊥]|向量|坐标[系轴点平]|数轴|复平面|原点|(?<![节结])[点边角]\s*[A-Z]\b|\b[A-Z]\s*\(\s*[+-]?\d+(?:\.\d+)?\s*,|\b(?:(?:two |three )?points? \(?[+-]?\d|origin and|triangles?|quadrilateral|rectangle|polygon|circle|ellipse|hyperbola|line segment|right angle|perpendicular bisector|vectors?|coordinate (?:plane|system)|number line|complex plane|point [a-z])\b/i,
    geometry, 'inscribed conic sine complex coordinates residual oriented eigen voronoi'),
  subject('geometry', /透镜|光线|光路|折射[角率]|反射角|入射角|入射光|主光轴|焦距|法线|平面镜|\b(?:lens(?:es)?|light ray|ray diagram|angle of (?:incidence|reflection|refraction)|focal length)\b/i,
    either(geometry,/会聚|汇聚|发散|成像|折射|反射|聚焦|反向延长|converge|diverge|refract|reflect|focus/), 'lens aberration'),
  subject('function',
    /(?:[画绘]出?|绘制|描出|看这个|这条|这个|该)(?:一个|一条|一下)?(?:函数|曲线|图像)|[随和与].{1,10}变化.{0,8}曲线|(?:函数|变化)关系图|\b(?:function|slope) (?:of x|curve)|\b(?:plot|curve) of\b/i,
    graph),
  subject('process', /主谓宾|主语|谓语|宾语|定语|状语|介词短语|从句|句子成分|句法[树成]|修饰关系|构词顺序|词缀|句子结构|\b(?:prepositional phrase|subject and verb|predicate|subordinate clause|sentence (?:diagram|structure)|relative clause|syntax tree|unlockable)\b/i,
    /修饰|连到|指向|挂[在到]|接在|拆[开分]|划分|分[成出]|连起来|充当|附着|\b(?:modif(?:y|ies|ied|ying)|attach(?:es|ed|ing)?|refers?|split)\b|break (?:up|down)/i, 'attachment unlockable'),
  subject('process', /流程图|因果[链图关]|关系图|传递路径|依赖关系|状态转移|反馈环|调用关系|工作流程|数据[流包]|请求[到流]|客户端|服务端|服务器|光合作用|呼吸作用|食物[链网]|水循环|血液循环|化学平衡|可逆反应|供应链|产业链|\b(?:flow ?chart|flow diagram|causal (?:chain|diagram)|feedback loop|state transition|data flow|client|server|workflow|food (?:chain|web)|water cycle|photosynthesis|chemical equilibrium)\b/i,
    either(topology,sequence,/流[动转]|传[给递入出到]|运[送输]|送[给到出]|转[到化发]|发送|返回|吸收|释放|产[出生]|导[向致]|分[叉支解]|上下游|sends?|returns?|travels?|propagat|turns? into|causes?|leads? to|releases?|absorbs?/),
    'modules reachability roundtrip dnscache httpcache equilibrium'),
]
