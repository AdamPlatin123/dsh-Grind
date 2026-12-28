# 有限窗口、精度和最优解

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M76 | 算子的谱与右移 | 找不到特征值，谱仍可以是闭单位圆盘。取 λ=1，前 8 项各为 1/√8，残差首尾各一项，范数 1/2。改 128 项得 1/8。 | [明尼苏达大学 Garrett 单边移位](https://www-users.cse.umn.edu/~garrett/m/real/notes_2016-17/08b-examples_of_spectra.pdf#page=7) |
| M77 | Haar 小波 | 幅度没动，时间可以变。16 点单位脉冲从编号 2 移到 10，第 1 频格幅度都为 1，相位从 −45° 变成 135°。加回两层细节时占 4 格，各高 1/4。 | [Caltech](https://multires.caltech.edu/teaching/courses/waveletcourse/athome.pdf#page=20) · [UCSB 移位定理](https://web.ece.ucsb.edu/~yoga/courses/DSP/P3_DFT_2.pdf#page=7) |
| M78 | 网格与集中力 | 点载荷在 1/2，2 段恰过折点 1/4。3 段内节点各为 1/6，中点低 1/12。4 段又能精确表示。 | [MIT 一维 Green 函数](https://math.mit.edu/~stevenj/18.303/fall12/Green-explicit.pdf#page=1) · [FNC 10.6 伽辽金法](https://fncbook.com/galerkin/) |
| M79 | 凸包与 Voronoi 图 | 方形有角也凸。边长 4 的正方形加中心站点，面积 16、对偶边 8 条。中点移到 (5,2)，多出面积 4×1/2=2。 | [Drysdale](https://ics.uci.edu/~eppstein/gina/scot.drysdale.html) · [Cornell](https://www.cs.cornell.edu/info/people/chew/Delaunay05.html) |
| M80 | 整数规划与分支定界 | 两份预算都是 8，连续解 (8/3,8/3) 取整后各需 9。先查 x≥3 得 (3,2) 收益 13，x≤2 的上界仅 12。 | [Wolsey 分支定界](https://sites.math.washington.edu/~burke/crs/409/notes/wolsey_bb.pdf#page=5) |

M76 复 Hilbert 空间 ℓ²(N₀)。对 λ=reⁱᶿ 取前 N 项相邻相差 −θ 的单位向量。残差平方为 [r²+(N−1)(1−r)²+1]/N。r=1 时它趋于 0，逆不可能有界。此时伴随的对应特征向量不平方可和，所以值域稠密。r<1 时伴随的向量 (1,λ̄,λ̄²,…) 平方可和，值域不稠密。r>1 时用 Neumann 级数。
M77 与完整的复数频谱区分开。只看模丢失相位，循环平移不改变各频格的模。从最粗一层开始逆变换。测试按全 16 格对照与 Parseval 恒等式。
M78 比较不嵌套的 2 与 3 段均匀网格，不能从网格尺寸推断一次局部增益。−u″=δₐ，解在 a 处的导数跳跃为 −1。一次元装配后解三对角方程，和精确解独立核对。端点受力按固定支座处理。单元上最大误差为 f(1−f)/n，f 为载荷在所在单元的相对位置，其余单元误差为 0（忽略舍入）。
M79 欧氏平面，半平面裁剪得到最近区域。对偶按完整垂直平分线有无正长度交段判定。共圆的 4 点不随意加对角线。M80 非负整数产量，2x+y≤A，x+2y≤B，最大化 cx+2y。整份原料和整数单价。每支重算连续顶点，以当前已找到的整数解剪枝，另以小规模穷举验证。
