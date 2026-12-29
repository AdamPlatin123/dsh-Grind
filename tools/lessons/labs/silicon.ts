import type {Example,Pair} from './cases.js'

export const subject:Pair=['半导体器件','Semiconductor devices']
export const examples:Record<string,Example>={
  mostube:{
    setup:['长沟道 nMOS 的栅压和漏压都为 3 V，阈值 1 V。栅氧电容每平方厘米 0.2 微法，探针放在离源端四分之三处。','A long-channel nMOS has gate and drain at 3 V, threshold at 1 V and oxide capacitance of 0.2 µF per square centimeter. Probe three quarters of the way from the source.'],
    ask:['在探针处标出反型电荷面密度的大小。','Mark the magnitude of inversion charge per area at the probe.'],
    lecture:[
      ['探针读到每平方厘米 0.2 微库。虽然漏端已经夹断，这里仍有反型电荷。沿着青色层往回看，它在源端更厚。','The probe reads 0.2 microcoulombs per square centimeter. The drain end has pinched off, yet inversion charge remains here. The teal layer thickens toward the source.','end','local'],
      ['先让漏压为零。栅压刚好升到阈值 1 V。在这个理想模型中，栅压还得再高一点，强反型层才开始形成。','Hold the drain at zero. The gate has just reached the 1 V threshold. In this ideal model, strong inversion begins above that threshold.','threshold','state'],
      ['栅压升到 3 V。整条沟道一样厚，每平方厘米有 0.4 微库的电荷量。源漏等电位，漏电流仍为零。','Raise the gate to 3 V. Charge is uniform at 0.4 microcoulombs per square centimeter. Source and drain are at equal potential, so drain current is still zero.','gate','current'],
      ['漏压升到 1 V，电子从源端向漏端运动。漏端的栅压余量只剩 1 V，青色层减到源端的一半，电流为 1.5 毫安。','Raise the drain to 1 V. Electrons travel from source to drain. Only 1 V of gate overdrive remains at the drain end. Its layer is half as thick, and current reaches 1.5 mA.','linear','right'],
      ['漏压升到 2 V，正好等于栅压减阈值。漏端的反型电荷趋于零，曲线在 2 毫安处开始变平。','At 2 V the drain voltage equals gate voltage minus threshold. Inversion charge vanishes at the drain end. The curve starts leveling off at 2 mA.','pinch','current'],
      ['把探针移到末端，漏压再加 1 V。多出的电压落在夹断区，电场把电子扫进漏极。反型层末端读零，电流仍为 2 毫安。','Move the probe to the end and add 1 V at the drain. That extra volt drops beyond pinch-off. The field sweeps electrons into the drain, carrying 2 mA even as the probe reads zero.','end','extra',{probe:100}],
      ['只把探针移到源端。现在读到每平方厘米 0.4 微库，同一条沟道里的电流没有变。','Move only the probe to the source. It reads 0.4 microcoulombs per square centimeter. The same current passes through the channel.','end','local',{probe:0}],
      ['保持长度和偏压，只把宽度减半。每单位面积的电荷量没变，漏电流却从 2 毫安减到 1 毫安。','Hold length and voltages fixed and halve the width. Charge per unit area stays the same. Drain current falls from 2 mA to 1 mA.','end','current',{ratio:5}],
    ],
  },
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
