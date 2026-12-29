import { describe, expect, it } from 'vitest'
import { visualNeed, type VisualKind } from '../../src/model/lecture/visual/need.js'

type Case = [line:string,kind:VisualKind,explicit:boolean,model?:string,context?:string[]]
const check = (cases: Case[]) => {
  for (const [line,kind,explicit,model,context=[]] of cases) {
    const got=visualNeed(line,context)
    expect.soft(got, line).toMatchObject({kind,explicit})
    if(model!==undefined)expect.soft(got?.models,line).toEqual(model?[model]:[])
  }
}
const silent = (lines: string[], context: string[] = []) => {
  for(const line of lines)expect.soft(visualNeed(line,context),line).toBeUndefined()
}

describe('当步要看的东西',()=>{
  it('先看当句。课题、已说过的例子或插话都不能代替这一步',()=>{
    const course=['画出物体沿斜面下滑的受力图','画一张图给我看看','三视图','电场强度','运动学']
    silent(['','   ','……','好，我们先想想。','先读题。','你觉得呢？','这句话是什么意思？','再代入刚才的数。',
      '这里很重要。','明白这一步了吗？','这个数大了两倍。','今天我们学习三视图。','受力分析','斜面','小车的质量为 2 kg。',
      '这题先不画图，直接给结论。','不用画斜面受力图，重力竖直向下。','这一步只用文字说明重力的方向。','下一步再画速度时间图。',
      'What do you think?','Can we go back?','How do you pronounce friction?','No diagrams, just the answer.',
      'We will draw the force diagram later.','What is a free-body diagram?','A linked list is defined as a sequence of nodes.'],course)
    silent(['麦哲伦','拓扑排序','二次函数','二次函数的定义','画图这个词怎么读','三视图的英文怎么说？','定义域是全体实数。'])
  })
  it('学科间相似字词不召回错误对象',()=>{
    silent(['公司想提高财务杠杆。','画一张知识地图。','我用的技术栈变成了 Go。','画出麦哲伦星云。','画出主视图的 CSS 布局。',
      '翻译成中文，draw the free-body diagram.','把分子与分母同时扩大三倍。','画一下鼠标指针。','画出数据库触发器的配置。',
      'The labour force grows.','Draw a concept map.','Draw a stack of plates.','Show me the mouse pointer.'])
  })
  it('力学、场与空间的图不同，沿用原模型的适用条件',()=>{
    check([
      ['沿斜面把重力分解成两个分量。','force',false,'incline'],
      ['画出小车受力图。','force',true,'incline',['小车静止在斜面上','单摆']],
      ['平抛的小球在空中划过怎样的轨迹？','force',false,'projectile'],
      ['物体浸入水中时，浮力竖直向上。','force',false,'buoyancy'],
      ['Draw the free-body diagram for a block on an incline.','force',true,'incline'],
      ['看正点电荷周围的电场线，它们向外辐射。','field',false,'field'],
      ['画出两个同号点电荷叠加的电场。','field',true,'gaussball'],
      ['Trace the magnetic field lines around a straight wire.','field',true,''],
      ['移动剖切面，观察通孔的剖面线在哪里断开。','space',false,'sectioncut'],
      ['俯视图放在主视图下方，对齐左右轮廓。','space',false,'firstangle'],
      ['Sketch the third-angle front view of the part.','space',true,''],
      ['移动截面去切立方体。','space',false,'cubeplane'],
    ])
  })
  it('能明确看什么，即使没有现成实验也保留视觉需求',()=>{
    check([
      ['连接三角形的顶点和对边的中点。','geometry',false,''],
      ['画出点 A(1,2) 和 B(3,4)，连成向量。','geometry',true,''],
      ['Draw a perpendicular bisector of this line segment.','geometry',true,''],
      ['画出 y = x² 在 x=1 处的切线斜率。','function',true,'secant'],
      ['Draw the tangent line of sin(x) and discuss the derivative.','function',true,''],
      ['整条需求曲线向右移动。','function',false,'market'],
      ['把发射极接地，再沿导线连到电源。','wiring',false],
      ['画小信号等效电路。','equivalent',true],
      ['负载线和特性曲线的交点就是静态工作点。','bias',false],
      ['看输入输出的波形，负半周被削平了。','wave',true],
      ['Show the timing diagram of this D flip-flop.','timing',true,'latchclock'],
      ['时钟上升沿采样 D，Q 随后翻转。','timing',false,'latchclock'],
    ])
  })
  it('结构操作要有动作；指令与工作流区分',()=>{
    check([
      ['把新节点插入链表，指针先指向原后继。','structure',false,'linked'],
      ['画出双向链表插入新节点后的指针。','structure',true,''],
      ['Draw the pointer changes after reversing a linked list.','structure',true,''],
      ['把线段树第 5 个叶子更新为 7。','structure',false,'segsum'],
      ['画出区间最小值线段树。','structure',true,''],
      ['拓扑排序里入度减到 0 才能入队。','structure',false,'topoqueue'],
      ['Draw a KMP prefix table and mark the fallback.','structure',true,'kmptable'],
      ['客户端先发送请求，再由服务器返回数据。','process',false],
      ['介词短语修饰的是动词还是名词？','process',false,'attachment'],
    ])
  })
  it('微观、分布、路线、时间各有独立判据',()=>{
    check([
      ['画出水分子中两个氢原子的连接方式。','micro',true],
      ['有丝分裂时，姐妹染色单体向两极分离。','micro',false,'division'],
      ['Water molecules move across a semipermeable membrane.','micro',false,'osmosis'],
      ['画直方图来比较甲乙两班的分数分布。','distribution',true,''],
      ['Shade the right tail of the normal distribution.','distribution',true,''],
      ['在地图上标出麦哲伦船队的航线。','map',true,'voyage'],
      ['Trace the migration route across the river.','map',true,''],
      ['把这三次改革按先后顺序排在时间轴上。','timeline',true,''],
      ['Draw a timeline of the surrender dates in 1945.','timeline',true,'surrender'],
    ])
  })
  it('代词找最近的对象。先说的动作优先，否定一张图不禁止改画另一张',()=>{
    check([
      ['画一下。','structure',true,'segsum',['线段树','斜面受力','算法']],
      ['Draw it.','geometry',true,'',['三角形 ABC','线段树']],
      ['标出它的方向。','field',true,'field',['单个点电荷的电场','浮力']],
      ['先画链表，再画受力图。','structure',true,'linked'],
      ['不画链表，而是画三角形 ABC。','geometry',true,''],
      ['先记下斜面的倾角。把重力分解到这两个方向。','force',false,'incline',['二次函数']],
    ])
  })
})
