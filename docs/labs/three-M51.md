# M51–M55 求根、离散化与优化

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M51 | 牛顿法与二分法 | 三次函数 x³ − 2x + 2，从 0 出发按切线截距走，先到 1 又回 0。在 [−2, 0] 折半 6 次，区间宽度为 2/64。 | [Texas A&M 牛顿法](https://people.tamu.edu/~kapita/newton.html) 和 [Stanford 二分法](https://web.stanford.edu/class/math114/lecture_notes/bisection_method_notes.pdf) |
| M52 | 多项式插值与数值积分 | 取 −1、0、1 三点，插值为 1 − 25x²/26。在 x = 0.95 从等距 10 次改到 20 次，误差从 1.88 增到约 39.995。用同批采样做梯形求积另算。 | [FNC 插值的稳定性](https://fncbook.com/stability-1/) 和 [Colorado 求积](https://www.colorado.edu/amath/sites/default/files/attached-files/quadrature.pdf) |
| M53 | 欧拉法与 RK4 | 衰减率 1 s⁻¹，步长 2.5 s。欧拉法乘 −1.5，RK4 乘 83/128。4 步后各为 5.0625 和 0.1768，精确解约 0.0000454。稳定也可能差很远。 | [Berkeley 初值问题](https://persson.berkeley.edu/math128a/lecture_notes/math128a_lecture_notes_chapter_5.html) 和 [FNC 11.3 稳定域](https://fncbook.com/absstab-diffusion/) |
| M54 | 线性规划 | x ≤ 4、y ≤ 3、x+y ≤ 5，均非负。2x+2y 在 (4,1) 到 (2,3) 整条边取 10。改成 3x+2y，只有 (4,1) 得到 14。 | [Oregon State 图解线性规划](https://owic.oregonstate.edu/sites/default/files/pubs/EM8719-e.pdf) |
| M55 | 驻点和非凸优化 | 双井函数在 0 处一阶导数 0、二阶导数 −1。牛顿法从 0.2 到约 −0.0182，再回到峰顶。动量法从同处第一步到 0.2576。 | [Berkeley 梯度优化](https://persson.berkeley.edu/Programming_for_Mathematical_Applications/content/Optimization/Gradient_Based_Optimization.html) 和 [CMU 牛顿法](https://stat.cmu.edu/~ryantibs/convexopt-F18/scribes/Lecture_14.pdf) |

求根仅对给出的三次函数，遇到过平切线、无法继续细分或二分条件不满足会说明原因。插值用 Runge 函数的对称节点乘积计算。数值时间步统一在完整步上比较，长序列按相邻两步成对抽样，极大、极小数另用对数计算。线性规划的 3 个上限都为正，连续变量，最大值从顶点计算。优化中的牛顿法直接求一阶导数的零点，未用线搜索。所有图形按程序画，无新增外部图片。
