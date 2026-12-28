# M37–M41 从局部变化看全局

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M37 | 复可导与保角 | 在 1 + 0.5i 处平方，任意复增量 h 给出差商 2 + i + h。原点导数为 0，不保角。只拉伸纵轴，实方向与虚方向差商固定为 1 和 2。 | ComplexAnalysis.org 的[柯西–黎曼方程](https://complexanalysis.org/web/sec_cauchy-riemann.html)和[共形映射](https://complexanalysis.org/web/sec_conformal-mappings.html) |
| M38 | 围道与留数 | 圆心 −1，半径 0.75 或 1.5，正向积分均为 2πi。半径 2 穿过右极点，普通积分无定义；半径 2.5，两个留数 1 和 −1 抵消。 | [俄亥俄州立大学留数定理](https://ximera.osu.edu/math/complexBook/complexBook/complexResidue/complexResidue) 和 [UCLA 围道示例](https://www.math.ucla.edu/~tao/java/Residue.html) |
| M39 | 正交序列与投影 | 3e₁ + 4e₂ 在第一方向投影长 3，余项长 4。任意两个不同的单位正交基函数距离平方 2，有界也挑不出收敛子列。 | [MIT 泛函分析 18.102](https://ocw.mit.edu/courses/18-102-introduction-to-functional-analysis-spring-2021/pages/lecture-notes-and-readings/) |
| M40 | 测地线与高斯曲率 | 北纬 45° 跨 90° 经度，单位球大圆距离 π/3，纬线长 π/(2√2)。鞍面 z = (x²−y²)/2 的原点高斯曲率 −1。 | MathWorld 的[球面距离](https://mathworld.wolfram.com/SphericalDistance.html)、[双曲抛物面](https://mathworld.wolfram.com/HyperbolicParaboloid.html)与[高斯曲率](https://mathworld.wolfram.com/GaussianCurvature.html) |
| M41 | 平行移动 | 从北极到赤道，东行 90° 再回北极。面积 πR²/2 乘曲率 1/R² 得 π/2。半径加倍，箭头仍偏转 90°。 | [澳大利亚国立大学联络讲义](https://maths-people.anu.edu.au/andrews/DG/DG_chap8.pdf#page=7) 和 [UCLA 曲面课](https://math.ucla.edu/~sucharit/120A-notes.html) |

差商取两条方向仅能用于找反例。围道将绕行角分离成整圈与连续小角，不把支割线跳变当绕行。希尔伯特空间按正交恒等式计算，屏幕只画有限项。球面按等路程比例走，鞍面用对称截线弧长原函数。赤道对跖点有多条等长路线，图选赤道。平行移动沿每段大圆传递同一个三维向量，检查单位长度、切向性和回程旋角。
