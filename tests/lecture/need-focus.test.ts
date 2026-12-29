import { describe, expect, it } from 'vitest'
import { visualNeed, type VisualKind } from '../../src/model/lecture/visual/need.js'

type Case = [line:string, context:string[], kind:VisualKind, explicit:boolean, model?:string]
const foc='FOC 磁场定向与电流投影', hom='双光子干涉', pn='PN 结的耗尽区与电场', list='单链表插入'

const check=([line,context,kind,explicit,model]:Case)=>{
  expect(visualNeed(line,context),line).toEqual({kind,explicit,models:model?[model]:[]})
}

describe('指着教具讲方向、相对位置和变化',()=>{
  const original:Case[]=[
    ['观察 d 轴和 q 轴的方向。',['FOC','电机控制'],'field',true,'vectorfoc'],
    ['看两齿轮的转动方向。',['齿轮传动','机械'],'force',true],
    ['在 PN 结两边加正向电压，观察耗尽层变窄。',['半导体','PN 结'],'micro',true,'pnfield'],
    ['把这个节点接在 A 和 B 之间。',[list,'数据结构'],'structure',false,'linked'],
    ['看 HOM 凹谷，光子在到达时没有路程差。',[hom,'量子光学'],'micro',true,'lighthom'],
  ]
  it.each(original)('%s',(...row)=>check(row))

  const spoken:Case[]=[
    ['Look at the directions of the d and q axes.',['Field-oriented control'],'field',true,'vectorfoc'],
    ['q 轴与 d 轴相差 90°。',['FOC'],'field',false,'vectorfoc'],
    ['The q-axis leads the d-axis by a quarter turn.',['FOC'],'field',false,'vectorfoc'],
    ['请观察 dq 坐标系里直轴和交轴的方向。',['FOC'],'field',true,'vectorfoc'],
    ['Watch the gear rotate clockwise.',['Mechanical engineering'],'force',true],
    ['Watch the two gears turn in opposite directions.',['Mechanical engineering'],'force',true],
    ['主动齿轮顺时针转，从动齿轮就逆时针转。',[],'force',false],
    ['正向偏压越大，耗尽层越窄。',['半导体'],'micro',false,'pnfield'],
    ['Under forward bias, the depletion region narrows.',['PN junction'],'micro',false,'pnfield'],
    ['增大反向偏压，耗尽区宽度随之增加。',['PN 结'],'micro',false,'pnfield'],
    ['Observe the depletion layer as we increase reverse bias.',['Semiconductors'],'micro',true,'pnfield'],
    ['Insert X between A and B.',['Linked list insertion'],'structure',false,'linked'],
    ['Splice this node between A and B.',['Linked list insertion'],'structure',false,'linked'],
    ['把新结点插到 B 和 C 中间。',['单链表'],'structure',false,'linked'],
    ['Look at the Hong–Ou–Mandel dip at zero delay.',['Quantum optics'],'micro',true,'lighthom'],
    ['两个光子同时到达分束器，符合概率下降。',['HOM 干涉'],'micro',false,'lighthom'],
  ]
  it.each(spoken)('%s',(...row)=>check(row))
})

describe('上一句、上两句或课题限定局部指代',()=>{
  const focused:Case[]=[
    ['观察这两条轴的方向。',['先保持电流大小不变。','这里用 FOC，转子匀速旋转。','电机控制'],'field',true,'vectorfoc'],
    ['分别看 d 轴和 q 轴的方向。',['FOC'],'field',true,'vectorfoc'],
    ['看 q 轴上的投影。',['先保持电流向量不动。','上一句在讲 FOC。'],'field',true,'vectorfoc'],
    ['看电流矢量在 q 轴上的投影。',[foc],'field',true,'vectorfoc'],
    ['Look at the current vector projected onto this axis.',['We are using field-oriented control.'],'field',true,'vectorfoc'],
    ['Observe the two arrows.',['Hold the current vector fixed.',foc],'field',true,'vectorfoc'],
    ['Observe the two arrows.',[list,foc],'structure',true,'linked'],
    ['观察两根箭头的指向。',[list,foc],'structure',true,'linked'],
    ['看图里这两根箭头。',['已经标出了两个方向。','FOC'],'field',true,'vectorfoc'],
    ['看它们的转向。',['这两个齿轮是外啮合。'],'force',true],
    ['正偏增大时，这两条边界向中间移动。',['刚才标了左右两端。',pn],'micro',false,'pnfield'],
    ['看这片区域变窄的过程。',['这是硅突变 PN 结。'],'micro',true,'pnfield'],
    ['看两条边界的距离。',['给二极管加上正向偏压。',pn],'micro',true,'pnfield'],
    ['看这个谷底。',['两只光子从分束器的两个输入口进入。',hom],'micro',true,'lighthom'],
    ['看这条曲线的最低点。',['上面是 HOM 干涉实验。'],'micro',true,'lighthom'],
    ['看这个凹谷的最低点。',['相对延时现在为 0。',hom],'micro',true,'lighthom'],
    ['The coincidence rate reaches a minimum at zero delay.',['HOM'],'micro',false,'lighthom'],
    ['Observe the bottom of this dip.',['The delay is zero.','Hong–Ou–Mandel interference'],'micro',true,'lighthom'],
    ['看图中两个输出端口。',['上一句只调延时。','这里讲 HOM 干涉。'],'micro',true,'lighthom'],
    ['先让新节点指向原来的后继。',['把 X 放在 A 与 B 之间。',list],'structure',false,'linked'],
    ['看新节点的 next 指针。',['刚才在单链表里插入了 X。'],'structure',true,'linked'],
    ['看图中这根箭头。',['这个三角形有一条高。',foc],'geometry',true],
    ['把这个节点接在 A 和 B 之间。',['A.next 指向 B。',list],'structure',false,'linked'],
    ['把这个节点接在 A 和 B 之间。',[],'structure',false],
    ['看势垒的高度怎么变。',['PN 结'],'micro',true,'pnfield'],
    ['看这张图中的箭头。',['PN 结的伏安特性'],'micro',true],
    ['请看高亮的格子。',['沿右侧继续走。','线段树区间和'],'structure',true,'segsum'],
    ['Look at the highlighted cell.',['This is the "Segment tree sums" experiment.'],'structure',true,'segsum'],
    ['看这棵二叉树的根节点。',[list],'structure',true],
    ['看地图上这两片区域。',[pn],'map',true],
    ['看地图上谷底的位置。',[hom],'map',true],
    ['把电阻接在 A 和 B 之间。',[list],'wiring',false],
  ]
  it.each(focused)('%s',(...row)=>check(row))

  const incompatible:Case[]=[
    ['画出齿轮的三视图。',['齿轮传动'],'space',true],
    ['Put Y between B and C.',['Linked list insertion'],'structure',false],
    ['观察 d 轴和 q 轴的方向。',['内置式永磁同步电机','FOC'],'field',true],
    ['看 MOSFET 栅下耗尽区的宽度变化。',[pn],'micro',true],
    ['把这个节点接在 A 和 B 之间。',['双向链表'],'structure',false],
    ['在 A 与 C 之间插入节点 X。',[list],'structure',false],
    ['把节点 Y 接在 A 与 B 之间。',[list],'structure',false],
    ['把 X 接在 P，Q 之间。',[list],'structure',false],
    ['把新节点 Y 接在 A 和 B 之间。',[list],'structure',false],
    ['把新节点插在 P 与 Q 之间。',[list],'structure',false],
    ['画出单链表中 X 插在 A 和 C 之间的过程。',[list],'structure',true],
  ]
  it.each(incompatible)('不代入另一种模型 · %s',(...row)=>check(row))
})

it('术语、预告、否定、转换课题和一般反馈不自动取图',()=>{
  const silence=(lines:string[],context:string[])=>{
    for(const line of lines)expect.soft(visualNeed(line,context),line).toBeUndefined()
  }
  silence(['FOC','d 轴和 q 轴','什么是 d 轴？','q 轴的定义是什么？','观察这个概念的定义。','这个词怎么读？',
    '大家看懂这张图了吗？','Do you understand this diagram?',
    '先不用图，先讲方向。','先别看 d 轴和 q 轴的方向。','今天先讲 FOC 的定义。','明白这一步了吗？',
    'Look up the definition of the d-axis.','What does FOC mean?','Do not look at the axes yet.'],[foc])
  silence(['齿轮传动','今天先介绍齿轮的定义。','看设置按钮上的齿轮图标。','下一步再看两个齿轮的转向。',
    '齿轮的转动方向','你买的这套齿轮真好看。','What are gears?','Show me the gear icon.','Show me the camping gear.'],['齿轮传动'])
  silence(['PN 结的耗尽层','正向偏置的定义','下一句再观察耗尽层变窄。','我已经看懂耗尽区的图了。',
    '电池快耗尽了。','What is the depletion region?','This definition is enough.'],[pn])
  silence(['这只是一个节点。','不用画图，直接给出插入次序。','单链表插入','先看这个例子。','节点是什么意思？',
    'What is a node?','Put the meeting between A and B.'],[list])
  silence(['HOM','HOM 凹谷','HOM 的全称是什么？','“HOM dip”怎么读？','这个最低点是什么意思？',
    'We will look at the HOM dip later.','先不看 HOM 凹谷。','The dip is a term.','How do you pronounce Hong–Ou–Mandel?'],[hom])
  silence(['下一步再看这个高亮的格子。','继续。','只背公式。'],['线段树区间和'])
  silence(['看这个谷底。'],['这一步改讲三角形。',hom])
  silence(['看这两根轴的方向。'],['改看齿轮传动。',foc])
})
