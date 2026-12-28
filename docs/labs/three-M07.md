# M07–M12  从峰高到主轴

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M07 | 方波与吉布斯现象 | 第 1 项首峰 4/π。4 项和 16 项的首峰从约 1.1842 降到 1.1793，离跳点的距离却从 π/8 缩到 π/32。高度超出平台的部分要除以整个跳幅 2。 | [MIT 18.03SC](https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/05cce833730ffd3c39f420a41ad82fd6_MIT18_03SCF11_s22_7text.pdf) |
| M08 | 矩形脉冲的傅里叶变换 | 电压 1 V、持续 1 s，零频处是 1 V·s。持续时间减到 0.5 s，首个正零点从 1 Hz 移到 2 Hz，主瓣变宽。 | [Ohio University](https://www.its.ohio.edu/foundations/basic-fourier/fourier-transform-rect-pulse.html) |
| M09 | 行列式和面积 | 两列 (2,0)、(1,−1) 的行列式为 −2，单位正方形变成面积为 2 的平行四边形。负号说明转向反了。 | [Georgia Tech, Determinants and Volumes](https://textbooks.math.gatech.edu/ila/determinants-volumes.html) |
| M10 | 换基与线性相关 | (3,2)＝2×(1,0)＋1×(1,2)。终点没变，系数从 (3,2) 变成 (2,1)。两列重合后，(3,2) 够不到，(3,0) 有无穷多组系数。 | [MIT 18.06SC 换基](https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/pages/positive-definite-matrices-and-applications/change-of-basis-image-compression/) |
| M11 | 正交投影与最小二乘 | (1,1) 乘任何数都不等于 (3,2)。取 2.5 时，残差 (0.5,−0.5) 与列向量点积为 0，残差平方和最小，等于 0.5。 | [MIT 18.06SC 投影](https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/pages/least-squares-determinants-and-eigenvalues/projection-matrices-and-least-squares/) |
| M12 | SVD 与低秩近似 | 2 行 3 列矩阵把 (x,y,z) 送到 (3x,2z)。奇异值 3、2。只留第 1 项，长轴端点不动，短轴端点移到中心。矩阵误差的 F 范数始终为 2。 | [MIT 18.06SC SVD](https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/pages/positive-definite-matrices-and-applications/singular-value-decomposition/) 和 [MSU 低秩近似](https://users.math.msu.edu/users/wangron6/MTH415_Lecture18.pdf) |

方波按奇次谐波部分和推进，用导数首次变号算首峰，不从屏幕像素估计。首峰预测纵轴预先固定。居中矩形脉冲按 Hz 算实偶频谱，第一零点之后还有旁瓣。矩阵实验无量纲，坐标平面等比例。M09 从 I 线性过渡到指定的 A，解二次方程找压扁时刻。M10 第一列固定，第二列可以经过相关情形。M11 只有一个未知量，零列时每个系数都最优。M12 取两个右奇异向量所在平面的圆。用 AAᵀ 的主方向和各 2 阶子式求奇异值，等轴时允许不同最优秩一近似。
