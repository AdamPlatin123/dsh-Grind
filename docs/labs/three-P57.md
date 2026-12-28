# P57–P61 从电子占据到星系转速

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P57 | 能带与电流 | 满带 12 个波数逐对抵消。将 ka = 0 的价带电子提到导带，再一起移动 30°，少了 +0.5 又多出 −0.5，总电流相对值从 0 到 −1，电子总数没变。 | [UNI 带论](https://faculty.chas.uni.edu/~shand/Physics_Modern_Materials_Lecture_Notes/PMM_Chap5_Bands_Notes.pdf#page=6) · [Illinois 半导体](https://courses.physics.illinois.edu/phys525/sp2025/units/Semiconductors.pdf#page=6) |
| P58 | PN 结、空穴和 nMOS | P 侧电子向左填空，空位向右挪一格。300 K、0.1 V 和 1 nA 饱和电流给出约 46.85 nA。nMOS 过驱动电压 2 V，系数 1 mA/V²，夹断处仍有 2 mA。 | [MIT PN 结](https://ocw.mit.edu/courses/3-15-electrical-optical-magnetic-materials-and-devices-fall-2006/7cc1e94191cd88d82d1385eeac20bb98_lecture4_5_6.pdf#page=3) · [USC MOS](https://ece-classes.usc.edu/ee348/Maby-SSEC.pdf#page=246) |
| P59 | 赫罗图与恒星演化 | 2 亿年时，1.7 倍太阳质量的模型光度约为太阳的 8.74 倍。早期燃料除以光度粗估约 10 × 1.7/8.74 ≈ 1.95 Gyr。两条轨迹长到 3 R☉，1 和 1.7 倍质量分别约 11.728、1.834 Gyr。 | [Dartmouth 轨迹](https://rcweb.dartmouth.edu/stellar/fehp00afep0.html) · [IAU B3](https://www.iau.org/common/Uploaded%20files/IAUGA2015-Resolution-B3-recommended-nominal-conversion.pdf#page=2) · [Ohio State 主序寿命](https://www.astronomy.ohio-state.edu/ryden.1/ast162_4/notes14.html) |
| P60 | 星系旋转曲线与暗物质 | NGC 3198 在 11.04 kpc 处是 155 km/s。点质量预测 44.08 kpc 处为 155√(11.04/44.08) ≈ 77.57 km/s，实测 149 ± 3 km/s。试加球形晕，再看其他点的差。 | [SPARC 表 2](https://astroweb.cwru.edu/SPARC/MassModels_Lelli2016c.mrt) · [Lelli 等 2016 年论文](https://iopscience.iop.org/article/10.3847/0004-6256/152/6/157) |
| P61 | 膨胀与红移 | 以 C 量 E 得 20 Mpc、1400 km/s。换 A 得 40 Mpc、2800 km/s。两次速度除以距离都是 70 km/s/Mpc。间距加倍时光从 500 nm 伸到 1000 nm。 | [Yale 膨胀模型](https://www.astro.yale.edu/vdbosch/astro610_lecture2.pdf#page=36) · [NED 红移定义](https://ned.ipac.caltech.edu/help/zdef.html) |

P57 取单自旋、1 维双带，电流单位由 2Ja/ℏ 归一化，画瞬时响应。P58 按理想方程计算电流，电子补位只表示方向。另取长沟道平方律，忽略调制与漏电。
P59 用 Dotter 等人的 [Dartmouth 模型原表](https://rcweb.dartmouth.edu/stellar/tracks/bvri/fehp00afep0_bvri.tgz) 的 m100、m120、m150、m170。同一成分，原文件头 [Fe/H] = 0.07。抽选时对照了 492 行，年龄方向分段线性插值，log₁₀ T 偏差不超过 0.00032，log₁₀ L 不超过 0.0008。圆盘按半径画。只演到 8 R☉。3 R☉ 是两条轨迹都能读到的比较点，不能当作核心氢耗尽的日期。
P60 取 SPARC 的 43 行数值。星盘按 3.6 μm 质光比缩放，气体保留原表符号，球状晕由对数势的径向导数给出。误差棒只画表列随机项，未计倾角系统误差。星系运动数据和理论曲线分开标。P61 取恒定 H 的平坦模型，未将退行速度当成局部相对速度。光和星系是同一膨胀比例下的两个例子。无天体照片或生成底图。
