# 从场的模式到粒子反应

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P62 | 场的量子化 | 1 个量子激发一整个模式。8 格固定边界，m=1、k=3 得 ω=√2。第 2 格方差增加 1/(6√2)，第 3 格因节点增加 0，真空方差仍非零。 | [Tong《量子场论》第 2 章](https://www.damtp.cam.ac.uk/user/tong/qft/qfthtml/S2.html) |
| P63 | 费曼图与顶点 | 图线表示连接。正负电子各 125 MeV，内线 q²=250²=62500 MeV²，出射 μ 动量约 66.793 MeV。转角不改大小。把 e⁺ 换成 μ⁺，电荷仍对，顶点却不允许。 | [UC Davis QFT I](https://higgs.physics.ucdavis.edu/QFT-I.pdf#page=12) · [CODATA 2022](https://physics.nist.gov/cuu/pdf/RevModPhys.97.025002.pdf#page=46) |
| P64 | 跑动耦合 | 固定 5 味的一圈近似。参考值 0.1180，降到 10 GeV 得 0.17308，升到 160 GeV 得 0.10916。 | [PDG 2024 QCD](https://pdg.lbl.gov/2024/reviews/rpp2024-rev-qcd.pdf#page=39) · [Z 质量](https://pdg.lbl.gov/2024/listings/rpp2024-list-z-boson.pdf#page=1) |
| P65 | 粒子反应的必要条件 | p + e⁻ → n + γ 在 1000 MeV 时能量够，轻子数却从 1 变成 0。把 γ 换成 νₑ 后这 4 项都满足。若降至 939 MeV，又低于中子静能。 | [OpenStax 11.2](https://openstax.org/books/university-physics-volume-3/pages/11-2-particle-conservation-laws) · [CODATA](https://physics.nist.gov/cuu/pdf/RevModPhys.97.025002.pdf) |
| P66 | 希格斯机制 | a=−1、λ=1、g=0.5 得 v=1，径向质量 √2，规范场质量 0.5。另看现实，2×2.16+4.70=9.02 MeV，远小于质子约 938.27 MeV，价夸克质量加法解释不了质子质量。 | [Cambridge](https://www.hep.phy.cam.ac.uk/~thomson/MPP/partIIIparticles/Handout_14_2011.pdf#page=14) · [PDG 夸克表](https://pdg.lbl.gov/2024/download/db2024.pdf#page=28) · [CERN](https://home.cern/other-99/) |

P62 用标准最近邻差分离散自由实标量场，边界 0、9 固定，格距、波速、ℏ 均取 1。正交正弦基对角化。灰柱叠加 8 个零点项，颜色增量只来自选中数态。虚线连接仅指模式形状。测试核对 8×8 内积和新增方差的总和。
P63–P65 采用 c=1。P63 只算树级电磁 s 通道，质心系。错接的线只演示守恒量和味的选择规则。出射图使用方向单位圆，大小独立标数。P65 只查四项必要条件，不从通过推出反应必然发生。恰到阈值时有质量的粒子可以静止，忽略质量的粒子必须带正能量。
P64 在固定 5 味区间 5–170 GeV 用一圈近似比较尺度，1/αₛ 的改变量是 23 ln(Q/M_Z)/(6π)。只作教学，不能代替阈值匹配和高阶拟合。
P66 径向场用标准动能归一化，取 Abelian Higgs 模型，势能沿直径切面显示。破缺侧的两个谷底对应同一圆周上的不同参数点。质子部分按 2 GeV 的 MS-bar 质量数值作量级对照。这个比值不能解释为希格斯对质子质量的贡献百分比。
