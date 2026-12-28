# 交叉物理与测量

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P79 | 等离子体、屏蔽和磁约束 | 离小试探电荷 1 个德拜长度，电势是裸电势的 1/e，球内净电荷是试探电荷的 2/e。均匀磁场中把沿场速度调为 0，回旋半径不变。 | [科罗拉多大学](https://impact.colorado.edu/Kempf%20Teaching%20Portfolio/PHYS5150_2023/Scripts/plasma%203%20Debye%20length%20and%20energy.pdf#page=1) · [耶鲁](https://www.astro.yale.edu/vdbosch/Astrophysical_Flows.pdf#page=223) |
| P80 | 离子通道与膜电位 | gₙₐ=0.3、gₖ=0.1 mS/cm²，初始 −90 mV。钠电流向内，钾电流向外。持续开启会趋向 15 mV，开 5 ms 只到 15−105e⁻² ≈ 0.79 mV。 | [EPFL](https://neuronaldynamics.epfl.ch/online/Ch13.S6.html) · [芝加哥大学](https://nerve.bsd.uchicago.edu/thenerveimpulse2024.pdf#page=8) |
| P81 | 地震波与地球内部 | 竖直穿心时，P 波用时 2 × (2891/13 + 3480/8) ≈ 1314.77 s，直达 S 波却不能穿过液核。射线完全不穿核时，单看它分不清核心是固是液。 | [MIT 第 4 章](https://ocw.mit.edu/courses/12-201-essentials-of-geophysics-fall-2004/ch4.pdf#page=30) · [IRIS](https://www.iris.edu/app/earths_layers_poster/desktop/index.html) · [USGS](https://www.usgs.gov/media/videos/shadow-zone) |
| P82 | 辛积分与蒙特卡罗 | h=0.8，辛欧拉第 1 步能量比 0.36²+0.8²=0.7696。在同一步长下，RK4 从第 1 步的 0.99665 降到第 2000 步的约 0.001218。另一图里 1567/2000 × 4=3.134，标准误随点数的平方根倒数降低。 | [Rochester 第 7 讲](https://astro.pas.rochester.edu/~aquillen/phy411/lecture7.pdf#page=23) · [USNA](https://www.usna.edu/Users/cs/fknoll/shmem/Lesson4_estimatepi.html) |
| P83 | 测量误差与不确定度传递 | 每次把 100 × 50 mm 都多读 1 mm，算出来总是多 151 mm²。修正后，共用 0.25 mm 校准标准不确定度，面积的校准分量为 (100+50) × 0.25 = 37.5 mm²。 | [NIST 1297 第 5 节](https://www.nist.gov/pml/nist-technical-note-1297/nist-tn-1297-5-combined-standard-uncertainty) · [协方差项](https://www.nist.gov/pml/nist-technical-note-1297/nist-tn-1297-appendix-law-propagation-uncertainty) |

P79 静态线性响应，固定背景离子。电子热能给 eV，换焦耳后用国际单位制。德拜球内无扰动平均电子数不足 10 就退出这个演示，10 是演示用保守下限，不代表物理相变。球内净电荷由屏蔽电势求导再用高斯定律得到。另图为单质子正轴匀强磁场，端面和侧面同时画，不涉及真实装置。
P80 面电导 mS/cm²、比电容 µF/cm²、电位 mV，正电荷向外算正。钠通道关闭时刻取左极限，随后电流切换，膜电位连续。没有总电导时保持原电压。讨论一块被动膜的电压变化，不能外推成完整动作电位。
P81 表面点源、同心匀速两层。核半径 3480 km，壳层 P 和 S 速度 13 和 7.2 km/s，核内 P 默认 8，固态对照的 S 假定 4。各角均相对法线，射线参数 r sin(i)/v 在界面两侧一致。只画同类直接透射的波。到达角度取球面较短一侧，不拿课堂模型推算真实影区。
P82 端点按更新矩阵的 n 次幂计算，测试另用逐步迭代复核。辛欧拉先更新速度，在 0 < h < 2 时能量比在 1/(1+h/2) 和 1/(1−h/2) 之间。步数多时画这条界、抽取的实算步点和当前值，避免稀疏采样造成假振荡。四分之一圆独立抽样用固定种子，理论标准误用已知 π 作参照。
P83 两组独立正态读数，共用同一个种子。以已知单次标准差除以 √n，校准分量按完全相关或相互独立处理。偏差是演示中预先设定的已知量，未扣除时不作区间覆盖承诺。长度须大于剩余偏差绝对值加上 5 倍较大标准差，用于限制一阶近似。
