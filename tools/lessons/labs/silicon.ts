import type {Example,Pair} from './cases.js'

export const subject:Pair=['半导体器件','Semiconductor devices']
export const examples:Record<string,Example>={
  pnfield:{
    setup:['硅突变结左 p 右 n，温度 300 K。p 侧受主浓度为 4×10¹⁶，n 侧施主浓度为 10¹⁶，单位都是每立方厘米。加 0.4 V 正向偏压。','An abrupt silicon junction at 300 K has p on the left and n on the right. NA is 4×10¹⁶ and ND is 10¹⁶ per cubic centimeter. Apply 0.4 V forward bias.'],
    ask:['从中央结面向右量，n 侧耗尽区有多宽？','From the central junction, how far does depletion extend to the right?'],
    lecture:[
      ['n 侧约 0.190 微米，p 侧只有约 0.048 微米。n 侧离子密度只有四分之一，要凑出等量的正电荷，就得占四倍宽度。','The n side spans about 0.190 micrometers and the p side about 0.048. A quarter of the ion density takes four times the width to balance the charge.','end','xn'],
      ['退到零偏。结面左边留下带负电的受主，右边留下带正电的施主。电场从右指向左，图上的负号表示它朝向左边。','Return to zero bias. Exposed acceptors on the left are negative and donors on the right are positive. The field points left. Its negative value records this direction.','zero','field'],
      ['看两个粒子的箭头。电子从 n 侧向左扩散，电场却让它向右漂移。空穴恰好相反。零偏时，两种粒子各自的两股通量抵消。','Follow the particle arrows. Electrons diffuse left from n and drift right in the field. Holes do the reverse. At zero bias each carrier’s two flows balance.','zero','flow'],
      ['给 p 端加负 0.6 V。把三角形的面积换成电压，势垒从约 0.75 V 升到 1.35 V。越过势垒的多数载流子变少，只剩微小反向电流。','Set the p side to −0.6 V relative to n. The triangle’s area gives a barrier that rises from about 0.75 to 1.35 V. Fewer majority carriers cross, leaving a small reverse current.','reverse','barrier'],
      ['换成正 0.2 V。电场仍向左，势垒降至约 0.55 V。扩散占优，常规电流从 p 流向 n。','Apply +0.2 V. The field still points left, but the barrier falls to about 0.55 V. Diffusion dominates and conventional current runs from p to n.','forward','flow'],
      ['回到正 0.4 V。总宽缩到约 0.238 微米。两侧的掺杂没变，宽度之比仍是四比一。','Back at +0.4 V, total width is about 0.238 micrometers. With doping unchanged, the width ratio is still four to one.','end','width'],
      ['保持偏压，把右侧施主也调到 4×10¹⁶。现在离子密度相同，耗尽区才左右对称，每边约 0.079 微米。','Keep the bias fixed and raise the donor density on the right to 4×10¹⁶. Equal ion densities give equal widths, about 0.079 micrometers on each side.','end','xp',{nd:4}],
      ['再把左侧受主降到 10¹⁶。较宽的耗尽区换到了左边，电场方向和电流方向都没有翻转。','Now lower the acceptor density on the left to 10¹⁶. Depletion extends farther left. Both field and current keep their directions.','end','xp',{na:1}],
    ],
  },
  doping:{
    setup:['300 K 的硅里，施主浓度为 4×10¹³，受主为 8×10¹³，单位都是每立方厘米。取本征浓度 10¹⁰，把本征能级 Ei 记作零。','In silicon at 300 K, donors and acceptors number 4×10¹³ and 8×10¹³ per cubic centimeter. Use an intrinsic density of 10¹⁰ per cubic centimeter and set Ei to zero.'],
    ask:['费米能级 EF 在哪里？在禁带中标出它相对 Ei 的位置。','Where is the Fermi level EF? Mark its position relative to Ei in the gap.'],
    lecture:[
      ['受主多出 4×10¹³。看空穴的橙色标记，它升到上方。费米能级反而落在 Ei 下方约 0.214 电子伏。','Acceptors outnumber donors by 4×10¹³ per cubic centimeter. The orange hole marker rises. The Fermi level goes the opposite way, about 0.214 eV below Ei.','end','ef'],
      ['先拿掉受主。施主交出电子，自己留下正电。现在电子多，费米能级移到 Ei 上方。','Remove the acceptors. Donors give up electrons and stay positively charged. Electrons dominate, and the Fermi level rises above Ei.','start','n'],
      ['再加回受主。现在两排只差 0.01 格。施主还多出每立方厘米 10¹¹ 个，电子浓度仍比空穴大约一百倍。','Add acceptors until the rows differ by just 0.01 of a site. The excess donor density is still 10¹¹ per cubic centimeter. Electrons outnumber holes about a hundred to one.','nSide','net'],
      ['两排正好一样长。带电的杂质仍在，固定电荷相互抵消。热激发让电子和空穴各有每立方厘米 10¹⁰ 个。','Now the rows match. The ionized dopants remain, but their fixed charges cancel. Thermal excitation leaves 10¹⁰ electrons and just as many holes per cubic centimeter.','balance','holes'],
      ['再加 0.01 格。两种载流子的标记交换高低，费米能级落到 Ei 下方。把电子和空穴浓度相乘，乘积仍是本征浓度的平方。','Add another 0.01 of a site. The carriers swap places and EF falls below Ei. The product of their densities still equals the square of the intrinsic density.','pSide','ef'],
      ['回到原样本。每立方厘米约有 4×10¹³ 个空穴，电子仍约有 250 万个。两条能带的间距一直没变。','Return to the first sample. About 4×10¹³ holes per cubic centimeter coexist with roughly 2.5 million electrons. The band gap has stayed fixed.','end','n'],
      ['把两种杂质都去掉。比较刚才等量补偿的样本，离子数量不同，电子和空穴浓度却相同。','Remove both dopants. Compare this pure sample with the compensated one. The ion counts differ but both carrier densities match.','end','type',{donor:0,acceptor:0}],
    ],
  },
}
