import { describe, expect, it } from 'vitest'
import { visualNeed, type VisualKind } from '../../src/model/lecture/visual/need.js'

// 保留导师原句，不把知识点或标题并入这一步的话。空模型只表示课堂仍需准确的板书。
const lessons: [course:string, title:string, say:string, kind:VisualKind, explicit:boolean, model?:string][] = [
  ['大学物理', '斜面受力', '把物块放在倾角为 30° 的光滑斜面上。重力竖直向下，支持力垂直斜面向上。', 'force', false, 'incline'],
  ['高中物理', '平抛运动', '从高 5 m 的平台以 10 m/s 水平抛出小球，g 取 10 m/s²，画出小球的轨迹和落点。', 'force', true, 'projectile'],
  ['力学', '弹簧振子', '看弹簧振子的位移和速度曲线，穿过平衡位置时速度最大。', 'force', true, 'spring'],
  ['电磁学', '电场强度', '画出正点电荷的电场线，箭头从电荷向外。', 'field', true, 'field'],
  ['电磁学', '电磁感应', '看磁铁 N 极靠近线圈时的磁场方向。', 'field', true],
  ['模拟电子技术', '共射', '输入正峰时，集电极电压降到最低，输出下沿被削平。', 'wave', false, 'cescope'],
  ['模电', '共射放大器', '输出从集电极取，发射极接地，基极通过电阻接正电源。', 'wiring', false],
  ['数学', '导数的几何意义', '在 y=x² 上，标出点 (1,1)，让割线逼近这个点的切线。', 'function', true, 'secant'],
  ['高中数学', '直角三角形', '画直角三角形 ABC，∠B = 90°，AB = 3，BC = 4。', 'geometry', true],
  ['机械制图', '工程图学', '移动剖切面，看看那个圆孔在正视图里怎么变化。', 'space', true, 'sectioncut'],
  ['中学化学', '水分子', '看水分子 H₂O 的空间结构，两根 O-H 键构成一个折角。', 'micro', true, 'vsepr'],
  ['生物', '有丝分裂', '画出有丝分裂的中期和后期，姐妹染色单体向两极分开。', 'micro', true, 'division'],
  ['历史', '工业革命', '把 1765 年、1785 年和 1825 年标在时间线上。', 'timeline', true],
  ['地理', '板块边界', '看欧亚板块和印度板块的碰撞示意图。', 'map', true],
  ['计算机', '二叉树', '画出二叉搜索树，依次插入 5、3、7。', 'structure', true, 'bst'],
  ['编程', '单链表', '沿着链表 A → B → C 移动指针，B 的后继是 C。', 'structure', false, 'linked'],
  ['计算机', '递归', '画出递归调用栈，从 f(3) 到 f(2)，再到 f(1)。', 'structure', true],
  ['数电', 'D 触发器', '画出时钟与输出的时序图，上升沿时 Q 采样 D 的值。', 'timing', true, 'latchclock'],
  ['数字逻辑', '组合逻辑', '把 A 和 B 接到与门，输出再接一个非门，画出逻辑电路。', 'wiring', true],
  ['概率统计', '概率分布', '用条形图比较三次结果，甲 3 次、乙 5 次、丙 2 次。', 'distribution', true],
  ['电路', '并联电路', '画出 6 V 理想电源，3 Ω 和 6 Ω 两个电阻并联。', 'wiring', true],
  ['物理', '光的折射', '入射角为 30°，光从空气进入水中。画出法线和折射光线。', 'geometry', true],
  ['英语语法', '句子结构', '在 I saw a man with a telescope 里，画出介词短语的两种修饰关系。', 'process', true],
  ['深度学习', '自注意力', '画出查询向量和各个键如何计算权重的过程。', 'process', true, 'attention'],
  ['数据结构', '栈', '看这里，元素 A、B、C 按顺序入栈，出栈顺序恰好反过来。', 'structure', true, 'lifo'],
  ['地理', '地轴', '看地轴倾斜方向，地球公转到另一边，地轴仍指向同一方向。', 'space', true, 'seasons'],
  ['经济学', '需求和供给', '画出需求曲线和供给曲线，把它们相交的地方标出来。', 'function', true, 'market'],
  ['力学', '匀减速', '画出初速度 20 m/s，加速度 −5 m/s² 的速度时间图，刹车到停止。', 'function', true, 'motion'],
  ['模电', '共射', '先看静态工作点，再看输出怎么削顶。', 'bias', true, 'bjtload'],
]
describe('依据正在讲的原题定位第一处可见关系',()=>{
  it.each(lessons)('%s · %s · %s',(course,title,say,kind,explicit,model)=>{
    const ctx=[title,course]
    expect(visualNeed(say,ctx)).toEqual({kind,explicit,models:model?[model]:[]})
    expect(visualNeed('先想想上一句。',ctx)).toBeUndefined()
    expect(visualNeed('不用图，只讲定义。',ctx)).toBeUndefined()
  })
})

describe('相似提法换了教学对象或题设',()=>{
  const cases: [string, string, VisualKind, string?][]=[
    ['看二氧化硫 SO₂ 的空间结构，两个键构成一个折角。','分子构型','micro'],
    ['Look at the spatial structure of water.','Molecules','micro','vsepr'],
    ['把公元前的两个年份标到时间线上。','朝代更迭','timeline'],
    ['Place the events on a timeline.','Industrial Revolution','timeline'],
    ['画出俯冲板块的碰撞剖面图。','板块运动','space'],
    ['Sketch the collision of the Indian and Eurasian plates.','Plate tectonics','map'],
    ['画出小车一维弹性碰撞的过程。','动量','force','collision'],
    ['画出多头自注意力的权重计算过程。','深度学习','process'],
    ['画出查询向量和三个二维键之间的点积。','自注意力','process'],
    ['Draw the query and key vectors used to compute the weights.','Self-attention','process','attention'],
    ['画出向量 u 和 v 的夹角。','自注意力','geometry'],
    ['画出普通二叉树的中序遍历。','二叉树','structure'],
    ['画出阶乘递归调用栈，从 f(3) 到 f(2)。','递归','structure','recursion'],
    ['画出 I saw a guide with binoculars 里介词短语的两种附着。','英语','process','attachment'],
    ['画出 I saw a man with a telescope 里介词短语的两种附着。','英语','process'],
    ['画出与门的两个输入和输出。','逻辑门','wiring'],
    ['先看输出波形，再看静态工作点。','共射','wave','cescope'],
  ]
  it.each(cases)('%s',(line,topic,kind,model)=>{
    expect(visualNeed(line,[topic])).toEqual({kind,explicit:true,models:model?[model]:[]})
  })

  it('只谈词、取消操作或跨题不能靠上一张图激活',()=>{
    const ctx=['板块边界','自注意力','水分子 H₂O','工业革命年表']
    for(const line of ['“空间结构”这个词怎么读？','什么是板块构造？','板块碰撞的定义是什么？',
      '这里的注意力不集中。','显卡板块今天上涨了。','不用继续画水分子。','不要把日期标在时间线上。',
      '不要在时间轴上标这几件事。','先别画自注意力计算过程。','Only the definition of a tectonic plate.']){
      expect.soft(visualNeed(line,ctx),line).toBeUndefined()
    }
  })
})
