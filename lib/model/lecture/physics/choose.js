/** 给正在写讲稿的导师一次具体提醒。按本段的话、单元和课程挑选，保留学科边界。 */
import { subjects } from '../labs/catalog.js';
const cues = [
    ...Object.entries(subjects).map(([name, lab]) => [name, lab.cue]),
    ['buoyancy', /浮力|浮沉|沉浮条件|阿基米德原理|浮在水|漂在水|排开.{0,3}水|\bbuoyan(?:t|cy)\b|archimedes['’]s? principle/i],
    ['pressure', /压强|静水压|hydrostatic pressure|fluid pressure|water pressure/i],
    ['phase', /熔化(?:热|曲线|过程)|沸腾(?:时|曲线|过程)|冰.{0,6}(?:熔化|融化|加热)|水(?:的)?沸腾|熔点(?:和|与)沸点|加热.{0,6}冰|汽化热|物态变化|heating curve|latent heat|melting ice|melting and boiling/i],
    ['heat', /热传递|热平衡|热传导|冷热水|heat transfer|thermal equilibrium|^heat$/i],
    ['gas', /理想气体|玻意耳定律|查理定律|ideal gas|boyle.?s law/i],
    ['collision', /一维碰撞|弹性碰撞|非弹性碰撞|动量|恢复系数|\b(?:in)?elastic collision|conservation of momentum|one[- ]dimensional collision/i],
    ['spring', /胡克定律|简谐(?:运动|振动)|弹性势能|弹性形变|弹簧(?!床|刀|鞋)|劲度系数|hooke.?s law|spring[- ]mass|spring oscillator|simple harmonic motion/i],
    ['pulley', /阿特伍德(?:机|装置)|滑轮|atwood.{0,3} machine|\bpulleys?\b/i],
    ['incline', /斜面|inclined plane|forces on an incline/i],
    ['projectile', /自由落体|平抛|竖直上抛|斜抛|抛体运动|projectile motion|\bfree fall\b/i],
    ['motion', /^motion$|匀(?:变速|加速|减速|速)(?:直线)?运动|匀变速|匀减速|刹车距离|刹车时|制动距离|速度时间图|constant acceleration|kinematics/i],
    ['pendulum', /单摆|摆长|摆球|pendulum/i],
    ['orbit', /卫星.{0,5}(?:绕地|轨道)|地球同步轨道|orbital speed|satellite orbit|circular orbit/i],
    ['induction', /电磁感应|楞次定律|感应电动势|感应电流|electromagnetic induction|faraday.{0,3} law|lenz.{0,3} law/i],
    ['magnetic', /洛伦兹力|磁场中的质子|(?:质子|带电粒子).{0,8}磁场|磁场.{0,8}(?:质子|带电粒子)|lorentz force|(?:charged particle|proton).{0,15}magnetic field/i],
    ['circular', /圆周运动|向心力|向心加速度|centripetal|circular motion/i],
    ['lever', /杠杆|力矩平衡|平衡力矩|\blevers?\b|balanced torques/i],
    ['force', /牛顿第二定律|摩擦力|水平推力|Force & friction|newton.?s second law|\bfriction\b/i],
    ['interference', /波的叠加|相消干涉|相长干涉|波的干涉|wave interference/i],
    ['sound', /声波|疏密波|声音的传播|longitudinal (?:sound )?wave|sound waves?/i],
    ['wave', /横波|波速与波长|机械波|transverse wave/i],
    ['lens', /凸透镜|会聚透镜|convex lens|converging lens/i],
    ['field', /点电荷|库仑定律|point charge|coulomb.?s law/i],
    ['photoelectric', /光电效应|逸出功|光电子的|photoelectric effect/i],
];
const vocabulary = /(?:背|听写|拼写|翻译).{0,6}(?:单词|词汇)|怎么拼写|这个词怎么读|\b(?:spelling|vocabulary) (?:quiz|test)\b/i;
// 短标题是入口，不是承诺能演同名领域里的每道题。先排除同名词和明确不合模型的题型。
const different = {
    market: /(?:软件|用户|产品|业务|客户|系统|项目|功能|版本|变更管理|研发|产品经理).{0,8}需求量?(?:的)?(?:变动|变更)|需求变动管理|requirements? (?:change|management)/i,
    temperature: /情绪|情感|体温|气象|水温|水的温度|沸腾|热力学|温度传感器|测温|温度计|室温|天气|mood|weather/i,
    attention: /不集中|专注力|注意力缺陷|心理学|人脑|注意力训练|psychology|attention deficit/i,
    descent: /识字率|升学率|学习率统计|学习效率|(?:学员|课程|学生)的?学习率|学习率(?:调度|衰减)|learning rate (?:schedule|decay)/i,
    secant: /偏导数|高阶导数|二阶导数|方向导数|金融|证券|期权|期货|衍生品|financial|partial derivative|higher[- ]order|derivative works?|derivatives? (?:trading|market|contracts?|securities)|derivative of (?:a |the )?constant/i,
    riemann: /反常积分|广义积分|多重积分|二重积分|improper integral/i,
    complex: /重[复複]数|恢复数|反复数|奇复数|单复数|名词|复数(?:形式|后缀|变形|结尾|名词|的?[加减除]法)|复数相[加减除]|英语复数|plural|(?:add|subtract|divide) complex numbers?/i,
    eigen: /特征值分解算法|图像识别特征值/,
    recursion: /递归域名|递归查询|递归下降(?:分析|解析)|recursive (?:descent|query|dns)/i,
    linked: /(?:反转|翻转|逆置|删除).{0,6}链表|循环链表|双向链表|链表.{0,8}(?:反转|逆序|判环|删除|删节点|找环)|(?:revers(?:e|ing)|delet(?:e|ing)|remov(?:e|ing)).{0,24}linked list|linked list.{0,10}(?:deletion|reversal)|(?:doubly|circular) linked/i,
    balancing: /动平衡|飞机|飞行配平|天平|氧化还原|离子方程|电子守恒|(?:甲烷|氨气|氧化铁|二氧化碳|高锰酸钾|盐酸)|\b(?:CH4|CO2|NH3|HCl|KMnO4|NaCl)\b|redox/i,
    titration: /弱酸|弱碱|多元酸|氧化还原|络合|配位滴定|沉淀滴定|weak (?:acid|base)|redox titration/i,
    firstorder: /药物|药代|核素|原子核|放射性|游戏|同位素|衰变|radioactiv|isotope|drug|half.life (?:game|[12])/i,
    bayes: /朴素贝叶斯|贝叶斯(?:优化|网络|回归|分类器)|na[iï]ve bayes|bayes(?:ian)? (?:network|optimisation|optimization|classifier)/i,
    division: /二分裂|原核|细菌分裂|无丝分裂|binary fission/i,
    frontier: /(?:个人|人生|择业|上大学|恋爱|跳槽|我买).{0,12}机会成本|机会成本.{0,10}(?:择业|谈恋爱|上大学|跳槽)/,
    seasons: /四季(?:豆|酒店|歌|春|如春|的诗|奶青|海棠|青|轮胎)|(?:维瓦尔第|古诗|诗歌|散文|童谣|作文|描写|歌曲|小提琴).{0,8}四季|vivaldi|four seasons (?:hotel|concerto)|seasons of .*(?:show|series)/i,
    voyage: /麦哲伦(?:星云|星系|望远镜|探测器)|magellan(?:ic| telescope| spacecraft)/i,
    pressure: /大气压强|压强.{0,6}(?:天气|气象)|(?:固体|气体|气压|轮胎|理想气体|接触面|气球|密闭气缸).{0,5}压强|压强.{0,6}(?:受力面积|接触面积)|压强\s*[=＝]\s*F/i,
    force: /滚动摩擦|流体摩擦|金融摩擦|贸易摩擦|frictionless|rolling friction/i,
    collision: /角动量|动量矩|动量(?:法|优化|因子|交易|算子)|动量定理.{0,5}变力|光子动量|(?:梯度|投资|金融|量子).{0,8}动量|(?:financial|market|angular|story) momentum/i,
    spring: /阻尼振动|受迫振动|双摆|弹簧秤|弹簧测力计/,
    circular: /非匀速|变速圆周|竖直圆周|vertical circle/i,
    lever: /杠杆的?(?:率|资金|交易|融资|倍数|效应|投资|收购|基金)|(?:财务|金融|股票|经营|去|加|降|资本|债务|融资)杠杆|杠杆炒股/,
    pulley: /滑轮组|动滑轮|滑轮鞋|滑轮滑|滑轮运动|复合滑轮|movable pulley|pulley system/i,
    incline: /斜面图|斜面设计|建筑斜面|斜面培养基/,
    wave: /电磁波|地震波/,
    sound: /超声波|次声波/,
    lens: /凹透镜(?!和凸透镜)|透镜组合/,
};
const econ = /经济|市场|价格|需求曲线|供求|供需|均衡价|弹性系数|供给|economics?|microeconomics|demand curve/i;
const ai = /机器学习|深度学习|生成模型|大模型|神经网络|自然语言处理|人工智能|注意力机制|梯度|\b(?:LLM|AI|GPT|logits?|softmax|transformers?)\b|machine learning/i;
const language = /英语|德语|法语|语法|语文|写作|名词|词法|单词|外语|grammar|vocabulary/i;
const software = /软件工程|项目管理|产品经理|需求管理|需求分析|软件开发|产品设计|产品研发|用户研究|产品需求|项目需求/;
// NFKC 会把 x³ 折成 x3。先留下乘方，化学式里的下标仍照常转成数字。
const normalize = (s) => s?.replace(/([xe])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gi, '$1^$2').normalize('NFKC').replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim() ?? '';
// 标题可以只说「导数」或「递归」。一旦指定对象，演示的固定例子必须能用。
// 条件常在上一句或插话里，和标题分开检查。这里不解析、也不执行学生的表达式。
const notSquare = /立方|三次函数|反比例|绝对值函数|\bcos(?:ine)?(?:x\b|\b)|x\s*\^\s*\{?(?!2\b)[\da-z-]/i;
const otherCurve = /指数函数|对数函数|根号|\b(?:sin|tan|ln|log|exp|sqrt)(?:x\b|\b)|\be\s*\^|√/i;
const otherExample = {
    recursion: /斐波那契|斐波纳契|汉诺塔|快(?:速)?排序|快排|归并排序|二分查找|树的?遍历|fibonacci|towers? of hanoi|quick\s*sort|merge sort|binary search/i,
    linked: /双向的|换成双向|换成循环链|改成双向|倒转|就地逆序|\bdoubly\b/i,
    pressure: /(?:换成|改成|考虑|换作)(?:了)?(?:固体|气体)|(?:固体|气体)(?:呢|怎么办)|solid pressure/i,
    attention: /多头|掩码|因果注意力|multi[- ]?head|(?:causal|masked) (?:self[- ])?attention/i,
    titration: /醋酸|乙酸|碳酸|硫酸|磷酸|氨水|H2SO4|H3PO4|CH3COOH|acetic acid|sulf(?:uric|urous) acid/i,
    balancing: /过氧化氢|双氧水|氧化镁|氧化铜|碳酸|氯化|硫酸|燃烧镁|铁生锈|H2O2|Fe2O3|MgO|NaOH|CuO|H2SO4/i,
};
// 「三角函数、导数」是两项课题。「三角函数的导数」两张演示都讲不了。
function trigTask(text) {
    return text.split(/[、;；]/).some(part => /三角函数|正弦|余弦|正切函数|trigonometr|sine/i.test(part)
        && /导数|积分|求导|泰勒|平移|伸缩|derivative|integral|taylor/i.test(part));
}
function applicable(name, text, context) {
    if (different[name]?.test(text) || otherExample[name]?.test(context))
        return false;
    switch (name) {
        case 'sine': return !trigTask(text);
        case 'secant':
        case 'riemann':
        case 'transform':
            return !trigTask(text) && !otherCurve.test(context) && !notSquare.test(context);
        case 'taylor': return !otherCurve.test(context) && !/x\s*\^|正弦|正切函数|立方函数/i.test(context);
        case 'market': return /需求曲线|供求|供需|均衡价|quantity demanded|demand curve|shift in demand/i.test(text)
            || (!software.test(context) && (econ.test(context) || /需求量/.test(text)));
        // 设问常常只补一句「换成弱酸呢」。条件和实验名可能分散在提问、单元与课题里。
        case 'titration':
        case 'balancing':
        case 'linked':
            return !different[name].test(context);
        case 'temperature': return !different.temperature.test(context) || /softmax|logits?/i.test(text);
        case 'attention': return !different.attention.test(context) || /transformer|自注意力|self[- ]attention/i.test(text);
        case 'complex': return !language.test(context) || /复平面|乘法|相乘|虚数|complex numbers?/i.test(text);
        case 'lever': return !/金融|财务|会计|证券|资本市场|企业管理|银行业|投资组合|banking|finance/.test(context) || /支点|力臂|力矩/.test(text);
        case 'seasons': return !/音乐|小提琴|文学|作文|唐诗|乐曲|意大利作曲|vivaldi/i.test(context) || /地轴|昼长|直射点/.test(text);
        case 'firstorder': return !/药理|放射性|核物理|同位素|游戏/.test(context);
        case 'pressure': return !/大气|理想气体|气体定律|固体压强/.test(context) || /液体|水下|静水/.test(text);
        case 'force': return !/斜面/.test(text) || /水平/.test(text);
        case 'circular': return !/带电粒子|质子|磁场|卫星/.test(text);
        case 'spring': return !/单摆/.test(text) || /弹簧/.test(text);
        case 'collision': return !ai.test(context) || /碰撞|动量守恒/.test(text);
        case 'attachment': return !/介词短语.{0,4}背诵/.test(text);
        default: return true;
    }
}
/** 只把模型名交给导师。inputs 从当前一句排到课题，context 只消歧，不单凭整门课召回。 */
export function selectModels(inputs, context = [], unit) {
    const texts = inputs.map(normalize).filter(Boolean);
    if (texts.length && vocabulary.test(texts[0]))
        return [];
    const fallback = normalize(unit);
    const scope = [...texts, fallback, ...context.map(normalize)].join(' ');
    const names = new Set();
    // 本段明确在讲弱酸滴定，就别因单元叫「滴定」又给出强酸模型。
    const excluded = new Set();
    for (const [i, text] of [...texts, fallback].entries()) {
        if (i === texts.length && names.size)
            break;
        if (!text || vocabulary.test(text))
            continue;
        const local = new Set();
        const position = new Map();
        for (const [name, pattern] of cues) {
            const at = text.search(pattern);
            if (at < 0)
                continue;
            if (applicable(name, text, scope)) {
                local.add(name);
                position.set(name, at);
            }
            else
                excluded.add(name);
        }
        // 没有学科背景时，「温度」「注意力」「弹性」都可能在说另一件事。
        if (ai.test(scope)) {
            if (/温度(?:参数|采样|怎么调|有何影响)?|\btemperature\b/i.test(text) && applicable('temperature', text, scope))
                local.add('temperature');
            if (/注意力|\battention\b/i.test(text) && applicable('attention', text, scope))
                local.add('attention');
        }
        if (econ.test(scope) && /需求弹性|需求的弹性/.test(text))
            local.add('elasticity');
        if (econ.test(scope) && /需求量/.test(text) && !/弹性/.test(text) && applicable('market', text, scope))
            local.add('market');
        if (/液体|水下|静水|水深|流体静力/.test(scope) && /压力|深度|水深/.test(text)
            && !/工作|心理|情绪/.test(text) && applicable('pressure', text, scope))
            local.add('pressure');
        if (/^(?:momentum|linear momentum)$/i.test(text) && applicable('collision', text, scope))
            local.add('collision');
        // 同一句里有几个明确课题时按提到的顺序。只靠上下文推断的排在后面。
        const rank = (name) => position.get(name) ?? text.length;
        for (const name of [...local].sort((a, b) => rank(a) - rank(b))) {
            if (excluded.has(name))
                continue;
            names.add(name);
            if (names.size === 3)
                return [...names];
        }
    }
    return [...names];
}
export const matches = (...topics) => selectModels(topics);
export const modelFor = (text) => matches(text)[0];
export function omittedModel(title, steps, opening, context = []) {
    if (steps.some(({ do: a }) => a && ['physics', 'tune', 'plane', 'plot', 'table', 'bars', 'derive', 'circuit', 'ray', 'molecule', 'exam', 'clip', 'page', 'picture'].includes(a.type)))
        return;
    const speech = steps.map(({ say }) => say).join(' ');
    if (/模型.{0,10}(?:不适用|不支持|范围外)|超出.{0,8}模型|outside (?:this|the) model/i.test(speech))
        return;
    // 一句澄清可以直接说。中途的流程图，只在说的内容确实涉及该现象时提醒。
    const boxes = steps.some(({ do: a }) => a?.type === 'diagram' || a?.type === 'scene');
    if (!boxes && !opening && steps.length < 2)
        return;
    return selectModels([title, boxes ? speech : undefined, opening], boxes ? context : [...context, speech])[0];
}
/** 有现成的实验能演，这一段却没用上：请导师看看讲变化的那一步该不该演出来。 */
export const labHint = (model) => `a working model of this can move in front of them: {"type":"physics","id":"demo","model":"${model}"} with the actual parameters. If the conditions fit, show it at the line that explains the change instead of only boxes or words. If they do not fit, say which assumption differs and use an accurate alternative`;
//# sourceMappingURL=choose.js.map