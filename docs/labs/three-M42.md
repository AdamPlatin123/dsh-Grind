# M42–M46 曲面、纽结与图

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M42 | 非欧与射影几何 | 等腰直角测地三角形的两腰长 π/2。球面角和 270°，平面 180°，双曲面约 133.46°。两条平行线在透视图中的间距 2/z，只在极限为 0。 | [UCLA 球面超额](https://www.math.ucla.edu/~robjohn/math/spheretrig.pdf#page=17)、[双曲三角](https://webpages.charlotte.edu/ghetyei/courses/old/S20.6118/hypsingen.pdf)和[MIT 透视与消失点](https://visionbook.mit.edu/3d_scene_understanding_single_view.html) |
| M43 | 同胚与基本群 | 环面 6 × 6 网格给 36 − 72 + 36 = 0。球面两极合并后得 32 − 66 + 36 = 2。环面外圈投到单位圆的绕数为 1，不能缩成点。 | [Schwartz 曲面](https://www.math.brown.edu/reschwar/MathNotes/surface.pdf) 和 [Hatcher 基本群](https://math.uchicago.edu/~farb/algtop2023/Hatcher.pdf) |
| M44 | 纽结与三色着色 | 平凡结原图有 6 个交叉，消掉小圈和两对反交叉后剩 1 个。两图 9 组入口均只有 3 组合法。三叶结有 9 组，其中 6 组非常数。 | [Kauffman 纽结与变换](https://homepages.math.uic.edu/~kauffman/Tots/Knots.htm) |
| M45 | 鸽笼、生成函数和拉姆齐 | 5 人可避开同色三角形。加上 F 后，实线 2 条、虚线 3 条，同色邻居对 1 + 3 = 4。六人所有 32,768 种图里，同色三角形最少 2 个。 | [俄亥俄州立大学拉姆齐理论](https://ximera.osu.edu/math/combinatorics/combinatoricsBook/combinatoricsBook/combinatorics/ramseyTheory/ramseyTheory) 和 [耶鲁生成函数](https://www.cs.yale.edu/homes/aspnes/pinewiki/GeneratingFunctions.html) |
| M46 | 最大流最小割 | 所有边容量为 1，先过中间得到流量 1。残量图沿 B 到 A 撤回，流量增到 2。四个割的容量分别为 2、3、2、2。 | [MIT 6.854 网络流](https://courses.csail.mit.edu/6.854/21/Scribe/s6-maxflow/s6-maxflow.html) |

M42 只比等腰直角三角形，两条腰的长度取正，球面限制到 1/4 大圆。射影变化单独使用透视公式。M43 网格是闭曲面的胞腔分解。M44 局部第三类变换另核对 27 组入口，着色只能区分部分结。M45 实线与虚线同时用颜色和线型标识，生成函数只数与枢纽相连的同类边对。M46 在这一张固定网络上选路，测试穷举 243 种小整数容量与两种顺序，核对流量守恒、容量约束、最小割。
