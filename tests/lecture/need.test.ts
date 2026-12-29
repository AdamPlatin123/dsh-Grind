import { describe, expect, it } from 'vitest'
import { aloudOf } from '../../src/model/lecture/said.js'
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
      ['看正点电荷周围的电场线，它们向外辐射。','field',true,'field'],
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

describe('视觉依赖和同名误配的边界',()=>{
  it('学生在评价图、背诵、预告或取消时不因为上文有实验而补一张',()=>{
    silent([
      '我已经能看懂这张图了。','不要再重复刚才画的那张图。','不用列图，口算就好。','这一步只介绍为什么要画受力图。',
      '只需要口头解释链表插入，不用图。','这里先只列条件，下一步画出受力图。','我们下一步才画三视图。',
      '把“画电路图”用英文说一遍。','我要背诵“重力竖直向下”。','这叫链表插入。','入栈','栈顶','入队','锁存器','概率密度',
      '半透膜两边的渗透作用','置信区间的覆盖率','技术栈和服务器预算都不变。','请问这幅画是谁创作的？',
      'Later, we will draw a free-body diagram.','I will draw the map in the next part.','We can solve this without a drawing.',
      'What does “double” mean in that graph?','Explain the term “cross section”.','The spring festival starts in February.',
    ],['斜面受力','二次函数图像','单链表插入'])
  })
  it('同一步只有名称没有图的动作时，留到真正要看的地方',()=>{
    const topic=['平抛运动','受力分析']
    const steps=['小球质量 1 kg，初速度 5 m/s。','水平抛出以后，小球的轨迹向下弯曲。','先保留两位小数。']
    expect(steps.map(s=>visualNeed(s,topic)?.kind)).toEqual([undefined,'force',undefined])
    check([
      ['用箭头标出自由体图上每个力的方向。','force',true,'incline',['斜面上的物块']],
      ['看小车的速度—时间图像，斜率就是加速度。','function',true,'motion',['匀加速直线运动']],
      ['小球落地之前的轨迹是什么形状？','force',false,'projectile',['平抛运动']],
      ['把弹簧拉长再释放，小球在平衡位置两侧振动。','force',false,'spring'],
      ['Draw the trajectory of the projectile with air resistance.','force',true,''],
      ['把偏心安培环路转到导线附近。','field',false,'amperepath'],
      ['电场中的载流子向结区两侧扩散。','micro',false],
      ['看从上面投影下来后被遮住的两条虚线。','space',true,'firstangle',['三视图']],
    ])
  })
  it('具体表示方法优先，不能从相邻课题挪取不同的函数、结构或分子',()=>{
    check([
      ['画圆的半径和过圆上一点的切线。','geometry',true,'',['用导数求切线']],
      ['画出 y = 2x² - 3x + 1 在 [-1,4] 的图像。','function',true,'',['二氧化碳']],
      ['画出点 A(-2,1.5) 和 B(3,0)。','geometry',true,'',['圆周角']],
      ['画出 SO₂ 的键角。','micro',true,'',['水分子的形状']],
      ['画甲烷的正四面体构型。','micro',true],
      ['画出这条双向链表插入后的指针。','structure',true,'',['线段树']],
      ['画出无权图里从 A 到 D 的最短路。','structure',true,'',['广度优先搜索']],
      ['这张时序图怎么读？','timing',true,'latchclock',['D 触发器']],
      ['把这一拍的 D 输入移到时钟沿前面。','timing',false,'latchclock',['D 触发器']],
      ['沿着有向边走，C、D、E 构成了一个环。','structure',false,'topoqueue',['拓扑排序']],
      ['We push B onto the stack and pop the top element.','structure',false,'lifo'],
    ])
  })
  it('文史、地理、音乐和分组比较也要有本句依据',()=>{
    check([
      ['1789 年攻占巴士底狱，1792 年废除君主制。','timeline',false,''],
      ['1945 年 8 月 15 日先广播，9 月 2 日才签字。','timeline',false,'surrender',['日本投降时间线']],
      ['When the phone rang, I was already reading.','timeline',false,'pastContinuous',['Past continuous']],
      ['两种节拍同时响起，在哪一拍重合？','timing',false],
      ['甲组 30 人，乙组 50 人。','distribution',false,''],
      ['从长安出发，向西穿过河西走廊。','map',false,'',['丝绸之路']],
      ['Compare the migration routes across the Atlantic.','map',false,''],
      ['画出光合作用从输入到输出的过程。','process',true,''],
    ])
    silent(['1789 年是个重要年份。','今年的总人数是 50。','今天要学习地理。','Past progressive'],['历史时间线'])
  })
})

describe('当句指向一个可见对象',()=>{
  it('引用图上位置，或直接请看某个对象，不要求重复“图”字',()=>{
    check([
      ['看这条抛物线 y=x^2，最低点在原点。','function',true,'',['函数图像']],
      ['最低点在原点。','function',false,'',['函数图像']],
      ['看这个三角形 ABC。','geometry',true,''],
      ['看这棵二叉树，左子树在左边。','structure',true],
      ['看这棵树，先找根。','structure',true,'',['二叉树的中序遍历']],
      ['看这张剖视图，孔口在右边。','space',true],
      ['看图的左上角。','function',true,'',['二次函数的图像']],
      ['Look at this parabola. The vertex is at the origin.','function',true,''],
      ['Look at this binary tree.','structure',true],
      ['请在地图上画出这座城市从火车站到学校的实际路线。','map',true,''],
      ['看水分子的键角和孤对电子。','micro',true,'vsepr'],
      ['Plot the square root function on [0, 9].','function',true,''],
      ['Mark the rising and falling edges of a clock.','timing',true,''],
      ['时间轴：公元前206年秦朝灭亡，公元前221年统一六国。','timeline',false,''],
    ])
  })
  it('没有明确对象就不继承上一张图',()=>{
    silent(['看这个定义。','看这个例子。','看这张成绩单。','看这棵树。','看这个函数的定义。','看这条题干。',
      '看这张图之前，先念一下单词。','我看懂这张图了。','Look at this email.','Look at this definition.'],['二次函数图像'])
  })
})

describe('只为原题挑能讲清这一步的候选',()=>{
  it('公式、区间、物件和史料不能由相似例子代替',()=>{
    check([
      ['画出 y=2x² 在 x=1 处的切线斜率。','function',true,''],
      ['画 y=x²+1 的导数。','function',true,''],
      ['Draw the derivative of 2x².','function',true,''],
      ['画出导数的几何意义。','function',true,'',['给定 f(x)=2x²。']],
      ['画出 $f(x)=x^{2}$ 在原点的切线斜率。','function',true,'secant'],
      ['看 y=x² 在 [0,2] 上的黎曼和。','function',true,'riemann'],
      ['画出函数 y=x² 在 [1,2] 上的黎曼和。','function',true,''],
      ['画出这个立体几何截面，圆锥被平面切开。','space',true,''],
      ['看立方体截面和它的正视图。','space',true,'cubeplane'],
      ['画 H₂O₂ 的分子形状。','micro',true,''],
      ['画出麦哲伦船队的精确航迹和距离。','map',true,''],
      ['画个时间轴表示过去完成时。','timeline',true,''],
      ['看人口分布的直方图。','distribution',true,''],
      ['画出山脉的分布图。','map',true,''],
      ['画出数字 1001 的曼彻斯特码波形。','timing',true,''],
    ])
  })
  it('物理运动和结构变更可从相邻条件辨认，不把各类受力图都当作运动轨迹',()=>{
    check([
      ['画出小球的下落轨迹。','force',true,'projectile',['小球质量 0.8 kg，从 5 m 高处由静止释放，不考虑空气阻力。']],
      ['画出小球做平抛运动时的受力图。','force',true,''],
      ['画出拉长再松手以后的运动。','force',true,'spring',['弹簧水平放置。']],
      ['按进水里再松手，物块向上浮起。','force',false,'buoyancy',['木块的浮沉条件']],
      ['节点 B 和 C 之间插入 X。','structure',false,'',['双向链表']],
      ['p.next 指向 q。','structure',false],
      ['把 A 的 next 从 B 改成 C。','structure',false],
      ['用语法图分析“He gave her a book.”的主谓宾。','process',true],
    ])
  })
  it('标题、回顾、理解反馈和全局撤销应当保留板面，局部否定只取消对应对象',()=>{
    silent(['我昨天画过受力图。','这张三角形的图我已经看明白了。','我能看懂水分子的键角。',
      '不是要画受力图，只要结论。','重力向下，口头解释即可。','链表插入','二叉树遍历','二分查找的左右边界',
      '上升沿采样','时间顺序','重力的分解','函数的斜率','三角形的中点','Graph traversal','Spring oscillator',
      'Projectile motion and free fall','We have already drawn the force diagram.'],['斜面受力','二次函数'])
    check([
      ['画出圆的半径，不要画抛物线。','geometry',true,''],
      ['不用公式画出受力图。','force',true,''],
      ['给我一张三角形 ABC 的图。','geometry',true,''],
    ])
  })
})

describe('字幕和宿主实际传入的朗读文本',()=>{
  it('讲稿的记号被念出来，仍能指向同一项教学任务',()=>{
    const cases: Case[] = [
      ['画出函数 y = x^2 的图像，沿着曲线从左往右看，先下降再上升。','function',true,'',['函数图像','坐标轴']],
      ['看这条抛物线 y=x^2，最低点在原点。','function',true,'',['二次函数','函数的图像']],
      ['画出单链表 A → B → C，沿着 next 指针从 A 找到 C。','structure',true,'linked',['单链表']],
      ['在时间轴上标出 1911 年辛亥革命和 1912 年中华民国成立。','timeline',true,'',['时间轴']],
      ['画出 $y=2x^2+3x-4$ 在区间 [-3,5] 的图像。','function',true,''],
      ['Plot $f(x)=x^2$ from -1 to 1.','function',true,''],
      ['Draw the derivative of $y=2x^2$ at x=0.','function',true,''],
      ['Draw the derivative of $y=x^2$ at x=0.','function',true,'secant'],
      ['画出 $y=x^2+1$ 的切线斜率。','function',true,''],
      ['看小车的速度—时间图像，斜率就是加速度。','function',true,'motion',['匀加速直线运动']],
      ['画出 $\\mathrm{SO_2}$ 的键角。','micro',true,''],
      ['画出 $\\mathrm{H_2O_2}$ 的键角。','micro',true,''],
      ['从 P 沿着 next 指针找到 R。','structure',false,'linked',['单链表 P → Q → R']],
    ]
    check(cases)
    check(cases.map(([line,...rest])=>[aloudOf(line),...rest]))
    silent(['先计算 $y=x^2+1$ 在原点的值。','代入 $y=x^2$ 后得 9。','What is $y=x^2$ called?',
      '这里只是说 $y$ 等于 3。','把 $y=x^2$ 翻译成中文。','下节我们画 $f(x)=x^2$ 的图像。'].map(line=>aloudOf(line)),['函数图像'])
  })
})

describe('准确点名课内实验',()=>{
  it('明确提到工科或人文课名也要等讲到用图时',()=>{
    check([
      ['画出指令流水线与数据冒险。','timing',true,'pipeline'],
      ['画一下。','timing',true,'pipeline',['指令流水线与数据冒险','时间轴']],
      ['请演示最小生成树 · Prim 与 Kruskal。','structure',true,'spanning'],
      ['请画出孔位与基准边。','space',true,'holeoffset'],
      ['请展示有丝分裂和减数分裂。','micro',true,'division'],
      ['看看美国黑风暴与干旱。','timeline',true,'dustBowl'],
      ['Draw Dust Bowl and drought.','timeline',true,'dustBowl'],
      ['Show me Morphological ambiguity.','process',true,'unlockable'],
      ['画一下。','distribution',true,'encoding',['可视化编码与误导的坐标轴']],
      ['请演示两支音叉的拍频。','wave',true,'beats'],
      ['请画出牛顿求根与二分法。','function',true,'newtonroot'],
      ['画出横波的传播。','wave',true,'wave'],
    ])
    silent(['指令流水线与数据冒险','可视化编码与误导的坐标轴','横波的传播','Dust Bowl and drought',
      '不要画孔位与基准边。','下次再看有丝分裂和减数分裂。','Just the definition of graph traversal.'],['二次函数图像'])
  })
  it('一旦另给模型不支持的条件，保留要求并清空候选',()=>{
    check([
      ['请画出第一角法三视图。','space',true,'',['题目采用第三角法。']],
      ['请画出单链表插入。','structure',true,'',['原题使用循环链表。']],
      ['Draw it.','geometry',true,'',['三角形 ABC','最小生成树 · Prim 与 Kruskal']],
    ])
  })
})
