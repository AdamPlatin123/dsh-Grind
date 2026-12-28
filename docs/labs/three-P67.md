# 看不见的粒子与材料内部的状态

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P67 | 粒子径迹和不变质量 | 横动量 1.2 GeV/c、磁场 2 T，单位电荷的半径约 2.0014 m。光子不留下这种带电径迹。CMS 第 1 对质量 122.797901 GeV。10 条已筛选的候选不能证明发现了峰。 | [CERN 探测器](https://home.cern/science/experiments/how-detector-works/) · [CMS 5209](https://opendata.cern.ch/record/5209) · [Louisville 曲率](https://prancer.physics.louisville.edu/classes/111/bubble_chambers/BCwebsite/articles/momentum%20from%20radius.pdf#page=1) |
| P68 | 中微子振荡 | 45° 混合，Δm²=0.0025 eV²，能量 1 GeV。500 km 相位 1.58375，原味概率 0.01678%，到 1000 km 恢复至 99.9329%。没有吸收。 | [PDG 双味近似](https://pdg.lbl.gov/2008/reviews/pdf-files/twonu_explain_s805-web.pdf#page=1) |
| P69 | 磁畴和磁滞 | 零外场时初态 12 对 12。峰值 1 A/m 翻转 8 对后撤场，20 对 4，磁化为 16/24。反向撤场留下 −16/24。 | [Modelica 矩形磁滞单元](https://doc.modelica.org/om/Modelica.Magnetic.FluxTubes.UsersGuide.Hysteresis.StaticHysteresis.Preisach.html) · [Cornell](https://www.classe.cornell.edu/CBETA_PM/notes/CBETA045.pdf#page=5) |
| P70 | 超导与零电阻 | 先加场再冷到 Tc/2。临界场比 0.75，λ/λ₀=√(16/15)。半厚度 10λ₀，外场比 0.2，中心场比约 0.00002495。只冻结原有磁通则保持 0.2。 | [MIT 6.732 迈斯纳效应](https://web.mit.edu/6.732/www/6.732-pt4.pdf#page=6) · [Maryland 平板](https://physics.umd.edu/courses/Phys732/einstein/HomeworkSpring2010/P732HmwkSet1.pdf#page=2) · [两流体近似](https://orca.cardiff.ac.uk/id/eprint/140909/1/2020HornsbyAPhD.pdf#page=46) |

P67 磁场垂直纸面向外，在理想 2 m 圆柱横截面画第一次到达外圈的圆弧，若达不到则画一圈。双光子部分使用 CMS / Thomas McCauley 的 [Higgs to two photons from 2011](https://opendata.cern.ch/record/5209)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，2019 年发布。原始 diphoton.csv 869 字节，Adler-32 为 dca4af81。仅保留两光子的横动量、赝快度、方位角，按 m²=2pT₁pT₂[cosh(η₁−η₂)−cos(φ₁−φ₂)] 重算，10 行与原 M 列偏差均小于 5×10⁻⁸ GeV。方位图只看横截面。单独的模拟固定种子 19，均匀背景 1500 条、可选正态峰 180 条。窗口 [122,128) 内 162→333。无显著性估计，不能将玩具样本当成实测。CERN 与 CMS 未为本实验背书。
P68 在真空相干双味近似下只讨论概率，角度、质量平方差和距离都可改，不用停在单个低谷解释粒子消失。P69 预先给定场的往返顺序，用独立方形开关的阈值逐一求翻转时刻，相同横坐标可以对应多个纵坐标。
P70 固定外场，I 型平衡态平板，无磁通钉扎。有场转变条件为 T < Tc√(1−Bₐ/Bc(0))，等号画正常态一侧。理想导体保持冷却前的场。用负指数重写 cosh 比，避免厚板溢出。
