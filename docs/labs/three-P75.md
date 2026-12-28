# 致密星、微波背景、干涉仪与三体问题

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P75 | 致密星的质量上限 | 冷白矮星从 0.6 到 1.2 个太阳质量，半径从约 8658 降到 3846 km。中子星示例把中心密度从 3.18 加到 6，质量从约 1.637 降到 1.538。 | [冷星近似](https://iopscience.iop.org/article/10.1086/324074/pdf#page=7) · [TOV 方程](https://n3as.berkeley.edu/wp-content/uploads/2024/07/sumsc24_Lattimer-opt.pdf#page=18) · [Font 等图 1](https://arxiv.org/pdf/gr-qc/0108006#page=5) |
| P76 | 最后散射面与暗能量 | 换观察者也能收到四面八方的光。2.725 × (1 + 1090) = 2972.975 K。另一幅图取物质 0.3、暗能量 0.7，转为加速的尺度因子是 (3/14) 的立方根，约 0.5984。 | [NASA FIRAS](https://lambda.gsfc.nasa.gov/product/cobe/firas_overview.html) · [ESA](https://www.esa.int/ga/articles/about-us/directorates/science/planck/why-the-microwave) · [剑桥宇宙学](https://www.damtp.cam.ac.uk/user/ep551/cosmology_my_lecture_notes_2.pdf#page=17) |
| P77 | 引力波与干涉仪 | 本地激光测往返相位差。4 km 臂、应变 10⁻²¹，横臂增 2 am、纵臂减 2 am，差 4 am。转 45° 时粒子环仍变形，差分读数却为 0。 | [LIGO 校准](https://dcc.ligo.org/public/0125/P1600139/016/UncertaintyMethodsPaper.pdf#page=2) · [偏振和粒子环](https://pages.uoregon.edu/jimbrau/LIGO/gravsearch.PDF#page=9) |
| P78 | 限制性三体与 L1–L5 | μ = 0.012151，L1 离质心约 0.837，ω = 1，合引力加速度就是 ω²r ≈ 0.837。改为等质量双星，L1 才会落在质心上。 | [Rochester 第 11 章](https://www.pas.rochester.edu/~rajeev/phy411/LectureNotesf11.pdf#page=83) · [科罗拉多大学](https://www.colorado.edu/faculty/bosanac/sites/default/files/2025-11/JoyBos_2025_ASC.pdf#page=3) |

P75 是不同平衡星的序列。冷白矮星的 Nauenberg 近似取 1.44 M☉，半径系数为 0.0112 倍[太阳标称半径](https://www.iau.org/common/Uploaded%20files/IAUGA2015-Resolution-B3-recommended-nominal-conversion.pdf#page=3)，到极限及以上只报告无正半径解。中子星在 G=c=M☉=1 下取 P=100ρ²、ε=ρ+P。用中心展开起步，四阶 Runge–Kutta 积分到焓 ln(1+200ρ)=0，比较步长 0.004 和 0.002。密度单位为 10⁻³ M☉⁻²。首峰是这条状态方程的结果，虚线不表示稳定。
P76 光路画共动截面和归一化共形时间，圆半径不代表测得的距离。改变 z 只检验自由传播热谱的温度关系。晚期单独看无辐射的平坦物质加 Λ 解，从 a=0.1 走到 1。年龄按这个简化解外推到 a=0。H₀ 用 km/s/Mpc，时间用十亿年。
P77 正入射加偏振，弱场长波一阶。臂长 × 频率超过光速的 1/100 时提示长波近似范围。按 h 的 2 倍角投影取臂长，横竖两臂只画轴向变化，形变按峰值归一到 20%。相位按单次往返，未计真实光学腔增益。用 1 am=10⁻¹⁸ m。
P78 主星间距、角速度、总引力参数取 1。二分求 3 个共线位置，另 2 个取等边三角形顶点。无偏移时直接用共转解。其余以共转初速度 0 作四阶积分，只看 0.8 rad 内的短弧并检查雅可比常数。复用已有物理卫星图 physics/satellite，中心接点 (17, 3.58)，旋转跟随绕质心的切线，加载失败时退回线段与圆点。授权沿用原清单。
