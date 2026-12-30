/** 一张图要能回答本句的具体问题。课名只用于核对画面，不能单凭课名要求上板。
 * 复用各模型的正反例筛选；part 与 action 让“这条支路”“这一拍”也能接回同一件事。 */
import { classroomCue } from '../labs/topic-context.js'
import { subjects as labs } from '../labs/catalog.js'
import type { Subject } from './need-objects.js'
import type { VisualKind } from './need.js'

function view(kind:VisualKind, models:string, part:RegExp, action:RegExp) {
  const lab=labs[models]!
  const anchor=classroomCue(models,lab.cue)
  return {kind,models,object:anchor,anchor,cue:lab.spec.title,part,action} satisfies Subject & {anchor:RegExp;part:RegExp}
}

export const courseViews=[
  view('wave','pidclamp',/积分项|限幅器|执行器|积分器|误差信号|integrator|actuator/i,
    /限幅后|触限|实际施加|饱和时|饱和后|降到|跳到|退饱和|退出限幅|还在累|继续积|回落|仍在|仍然|wind[s ]*up|clipp\w*|accumulat\w*|drops? to|reference steps|voltage is applied/i),
  view('wave','foldsum',/序列|抽头|相乘项|卷积和|h\[|samples?|taps?/i,
    /反折|翻转|移位|错位|重叠|相乘|相加|滑到|对齐|flip|overlap|shift|align|multiply|slide/i),
  view('wave','pulseconv',/脉冲|反折|冲激响应|重叠区|pulse|impulse response|h\(t\)/i,
    /交叠|重叠|相消|输出电压|output voltage|卷积的?面积|重合|覆盖|反折|扫过|平移|滑动|相交|overlap|cancel|slide|shift/i),
  view('wave','iqdecision',/星座[图点]|接收点|[IQ]路|最近点|Δ[IQ]|判决区|判决边界|正交分量|constellation|decision boundary/i,
    /投影|调制[后波]|波形|越过|跨过|接近|最近|落在|左拖|右拖|偏移|边界|cross|waveform|nearest|project|boundary/i),
  view('force','pitothead',/迎流口|取压口|静压孔|液面|差压计|驻点|pitot|stagnation point|pressure tap/i,
    /迎流|压差|差压|液面[高度]|[上下]移|升高|下降|变大|加倍|两侧|正对|face the flow|pressure difference|rise|double/i),
  view('force','shafttwist',/切应力|剪应力|扭转角|圆轴|内壁|外壁|shear stress|twist angle/i,
    /扭转后|扭过|扭动|增大|沿.{0,5}半径|分布|斜率|最大|最小|截面|内壁|外壁|扭矩反向|section|twist|radial|outer wall/i),
  view('force','slidercrank',/滑块|连杆|曲柄|止点|死点|slider|crank|dead cent(?:er|re)/i,
    /对齐|共线|转过|转到|换向|反向|往复|重合|夹角|移到|穿过|越过|平移|collinear|align|turn|revers|pass through/i),
  view('force','jointtruss',/杆[件力]|[斜底横]杆|受拉|受压|零力杆|力[的矢]量|[节结]点 [ABC]|truss member|zero.force/i,
    /拉[力压伸]|压[力缩]|平衡|合成|闭合|分解|向[左右上下]|抵消|变[号成]|沿[着杆]|翻转|compression|tension|balance|cancel|revers|close the/i),
  view('timing','bypassmux',/旁路|寄存器|转发线|EX\s*\/|MEM\s*\/|forwarding|bypass/i,
    /下一条.{0,9}(?:要用|需要|读取)|从.{0,24}接过来|冒险.{0,8}旁路|选[中择]|抢先|写回|写进|覆盖|插入|停[顿一]|气泡|前递|转发到|旁路到|冲突|stall|bubble|forwarded|wins|select/i),
  view('timing','prioritylock',/持锁|互斥锁|高优先级|临界区|mutex|lock holder/i,
    /阻塞|抢占|持有|阻挡|占用|拿到|持锁|让出|获得|等待|释放|插队|唤醒|block|preempt|wait|hold|release/i),
  view('structure','clockpage',/指针|页框|脏页|访问位|引用位|脏位|dirty page|reference bit|clock hand/i,
    /清[除零]|写回|转一圈|再访|再检查|扫过|走到|移[到动]|淘汰|换出|跳过|替换|evict|write.?back|clear|advance|second pass/i),
  view('timing','packettrain',/链路|包的?时序|时序图|首个?比特|最后.*比特|末比特|队首|入口|出口|first bit|last bit|link|timing diagram/i,
    /到达|发完|到齐|排队|等待|转发到|发送完|收齐|收完|进入|离开|拥塞|arriv|queue|wait|transmit/i),
  view('timing','iicwrite',/应答位|应答时钟|写时序|SDA|SCL|开漏|地址字节|ACK|NACK|write timing/i,
    /拉[高低]|放开|释放|应答[后时]|时序|采样|波形|[上下]升沿|下降沿|写入|第[9九]拍|pull|release|acknowledg|sample|rising|falling/i),
  view('geometry','polarcell',/径向|极径|圆弧|角宽|面积元|扇环|弧长|radial|arc length|area element/i,
    /拉直|摊开|弧长|切开|向外|变[宽长大]|重排|拼[成接]|展开|对齐|加倍|widen|lengthen|flatten|unroll|stretch/i),
  view('space','hessiancut',/截面|对角线|鞍点|两个坐标轴|saddle point|section|diagonal/i,
    /剖开|切开|切过|沿\s*y\s*=|取样距离|改变方向|换个方向|沿.{0,6}轴|转动|弯[向曲]|向[上下]弯|一升一降|along|turn|curvature|through/i),
  view('space','rankfiber',/列空间|零空间|解集|核空间|解空间|column space|null space|solution set/i,
    /压[成到]|落在|在.*[内外]|映到|退化|交[于点线]|平移|变成|偏离|降[到维]|沿着|collaps|map to|outside|shift|onto/i),
  view('distribution','jointslice',/竖[条带]|切片|截面|条件密度|支持集|vertical (?:strip|slice)|conditional density/i,
    /固定\s*x|只到斜边|收窄|切[出开]|截[取出]|竖切|变窄|缩小|移动|归一化|面积|拉[高伸]|narrow|shrink|normali[sz]|area|slice at/i),
  view('distribution','zerocov',/边缘[分概]|条件分布|协方差|对称点|左右两列|marginal|covariance|conditional distribution/i,
    /抵消|分布|对称|移动|集中在|保持不变|落[到在]|散点|切换|两列|cancel|symmetr|column|marginal|distribution/i),
  view('micro','aminocharge',/羧基|氨基|电荷数|等电点|两性离子|carboxyl|amino group|zwitterion|isoelectric/i,
    /带[正负]|失去|脱[去下]|接受|质子化|解离|所占|分布|过零|抵消|跨过|随.{0,5}pH|曲线|protonat|loses?|gains?|fraction|cancel|crosses/i),
  view('function','bufferpair',/弱酸|共轭碱|缓冲[对液容]|酸碱比|conjugate base|weak acid|buffer pair/i,
    /变[陡平缓小大]|跨过|消耗|转成|升高|降低|用[完尽]|曲线|比例|占比|上升|下降|移动|跳变|ratio|steeper|consum|curve|deplet/i),
  view('function','oxybind',/血红素|氧分压|饱和度|占有率|氧解离|结合位点|partial pressure|occupancy|saturation/i,
    /释放|陡|平缓|下降|升高|靠左|[左右]移|分离|移动|交叉|解离|结合[了到]|曲线|steep|release|occup|shift|curve/i),
  view('function','enzrate',/底物|半最大速率|抑制剂|抑制类型|反应初速|米氏常数|Km|Vmax|substrate|inhibitor/i,
    /平台|曲线|右移|左移|降低|趋近|移到|结合到|出现|饱和|达到一半|加倍|变[大高低小]|plateau|half.max|shift|curve|saturat/i),
  view('process','atpcoupling',/磷酸[基化]|水解|自由能|偶联反应|hydrolysis|phosphoryl|free energy/i,
    /首尾相接|总反应的?自由能变化|转移|跨过|抵消|消去|加[起在到]|叠加|相加|上坡|下坡|起点|终点|中间[态体]|变[正负]|净反应|transfer|cancel|uphill|downhill|net reaction/i),
  view('micro','atprotor',/转子|催化位点|c\s*(?:环|亚基)|合酶.{0,8}转|rotor|c.ring|catalytic site/i,
    /转[动了过几一两三]|怎么转|一圈|整圈|位点|转角|旋转|带动|回流|构象|rotate|turns?|revolution|conformation/i),
  view('micro','respchain',/线粒体内膜|膜间[隙腔]|电子对|基质侧|质子|复合体\s*(?:I|[1-4])|intermembrane|inner membrane|protons?/i,
    /流回|回流|跨膜|转移|泵[出入向到]|交给|传[给到递]|移向|穿过|流到|沿着|分两次|形成水|pump|transfer|hand off|pass through|returns?/i),
  view('process','citriccycle',/乙酰基|草酰乙酸|柠檬酸|碳骨架|脱羧|二氧化碳|acetyl|oxaloacetate|citrate|carbon atoms?/i,
    /来自|从哪|进入|排出|追踪|接上|变成|再生|释放|分离|脱[去羧]|连成|gives off|release|track|regenerat|enters|leaves/i),
  view('process','glycolysis',/三碳|六碳|葡萄糖|丙酮酸|两条支路|底物水平磷酸化|three.carbon|pyruvate|glucose/i,
    /分[叉成]|拆[成开]|一分为二|裂解|断成|翻倍|走两遍|两[份条路]|投入|先用|净[赚得产生成]|收支|回本|split|double|net (?:gain|ATP)|payoff|invest/i),
]
