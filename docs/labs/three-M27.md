# M27–M31 探针、相图与迭代

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M27 | 热方程 | 远处贴着横轴也可能是正数。κ = 1 m²/s，距 2 m，过 1 s 是中心的 exp(−1) ≈ 36.79%。当地最热在 2²/2 = 2 s。 | [Ivrii 一维热方程](https://www.math.toronto.edu/ivrii/PDE-textbook/Chapter3/S3.1.html) |
| M28 | 调和面与波动 | 静态 h 的两个二阶偏导分别是 −2 和 2。边界最高 0.25，中心为 0。初速度激发 A = 0.5 的波，过 1/4 周期中心可达 0.5。 | [Ivrii 极值原理](https://www.math.toronto.edu/ivrii/PDE-textbook/Chapter7/S7.2.html) 和 [Herman 方膜振动](https://math.libretexts.org/Bookshelves/Differential_Equations/Introduction_to_Partial_Differential_Equations_%28Herman%29/06%3A_Problems_in_Higher_Dimensions/6.01%3A_Vibrations_of_Rectangular_Membranes) |
| M29 | 相平面与双稳态 | 平衡点未必有吸引力。猎物 1.6、捕食者 1 的变化率为 0 和 0.6，H 沿轨迹不变。换双稳态，x 从 0.8 与 1.2 出发，趋向 0 与 2。 | [佛罗里达大学 Lotka–Volterra](https://cmp.phys.ufl.edu/files/Lotka-Volterra.html) 和 [平面流](https://www.d.umn.edu/~mhampton/DynSys/PlanarFlows/) |
| M30 | logistic 映射 | 没有抽随机数。3.9 × 0.2 × 0.8 = 0.624。起点差 0.000001，按程序顺序算到第 48 步约差 0.09752。改成 3.2，对照两周期。 | [MathWorld Logistic Map](https://mathworld.wolfram.com/LogisticMap.html) |
| M31 | 分形维数和 Mandelbrot 集 | 放大 2 倍正好有 3 份，极限维数 ln(3)/ln(2) ≈ 1.585。另一种构造取 c = −0.75 + 0.1i，第 32 步没逃，第 33 步才越过半径 2。 | [Sierpiński 三角形](https://mathworld.wolfram.com/SierpinskiSieve.html) 和 [Mandelbrot 集](https://mathworld.wolfram.com/MandelbrotSet.html) |

热核给的是无限均匀杆的理想解。对数计算保留拖到远处后很小的正尾部，纵轴逐帧以原点为 100%，绝对密度另给单位。方膜颜色在格子中心取样，切片和探针用解析式直接算。相图的双稳态方程为自编可解例子，方向场箭头只比方向。分岔图是有限采样，长时间迭代受浮点舍入影响。三角形的维数不用于 Mandelbrot 集，后者底图限 40 轮，探针能另设上限。
