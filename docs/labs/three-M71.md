# 相同的表面，不同的结构

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M71 | 唯一分解与理想 | ω²=−5。6=2×3=(1+ω)(1−ω)。范数分别拆成 4×9 和 6×6，找不到范数 2 或 3 的元素。两边拆成素理想都得到 P²QR。 | [Dummit 第 20 讲](https://dummit.cos.northeastern.edu/teaching_sp21_4527/4527_lecture_20_rings_and_ideals.pdf#page=30) · [Conrad](https://kconrad.math.uconn.edu/noether-dedekind-domains-no-pause.pdf#page=18) |
| M72 | 弦与切线 | (0,1) 与 (1,1) 坐标相加得到的 (1,2) 落在曲线外。水平弦的第三个交点是 (−1,1)，反射后才得到和 (−1,−1)，模 5 记作 (4,4)。 | [Michigan 第 2 讲](https://websites.umich.edu/asnowden/teaching/2013/679/L02.html) · [MIT 第一讲 点的几何加法](https://math.mit.edu/classes/18.783/2025/LectureSlides1.pdf#page=17) |
| M73 | 相交重数 | y=x² 与 y=0 相切，一个点计 2 次。换成 x=1，有限实点 (1,1) 只计 1 次，另 1 次在无穷远 [0:1:0]。 | [MIT 18.721 第 7.8 节](https://math.mit.edu/classes/18.721/ag-oct10-2020.pdf#page=176) |
| M74 | 奇点与一阶方向 | x=0 与 x²=0 有同样的实点。试 x=ε 时，ε≠0 而 ε²=0，切空间维数分别是 0、1。交叉曲线在原点还能放行所有一阶方向。 | [Stacks Project 33.16](https://stacks.math.columbia.edu/tag/0B28) |
| M75 | 持久同调 | 边多了，洞也可能消失。高 1、宽 1 和 1.3 的相邻矩形在距离 1.3 时有 2 个洞，到 √2 和 √2.69 时依次被面填掉。 | [Dey 边界约化](https://www.cs.purdue.edu/homes/tamaldey/course/CTDA/ClassNotes/persalgo1-5.pdf#page=5) · [GUDHI](https://gudhi.inria.fr/python/latest/rips_complex_ref.html) |

M71 用整数格 a+bω。P=(2,1+ω)，Q=(3,1+ω)，R=(3,1−ω)。相应商环分别代入 ω=1 模 2、ω=−1 模 3、ω=1 模 3 得到域。逐项相乘生成元，并加上它们的 ω 倍，先验证都在目标主理想内，再用所有 2 阶子式的最大公约数核对指数。5 个格指数是 4、9、6、6、36。图中窗口只供点选，不拿抽样当证明。
M72 仅用光滑曲线 y²=x³−x+1 的 6 个整数点做一次加法。竖线落在无穷远点，切线按重数计。实数版与模 5 方格版分别核对每一对选点。
M73 限复射影平面，不含公共分支。代入 X=cZ 得 Z(Y−c²Z)=0。水平线 y=c 的 c<0 情形有 2 个非实点。M74 在实数域上以对偶数代入，箭头表示方向。曲线相切无需整条直线都在曲线上。
M75 取边长阈值，Vietoris–Rips 复形，系数域 F₂。6 个点的边和三角形按出现距离排序，同批先放低维单形，约化边界矩阵，只读出 H₀、H₁。寿命区间含左端、不含右端，零长度区间不画。
