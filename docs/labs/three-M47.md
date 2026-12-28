# M47–M50 同余、计数与等待

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M47 | 同余条件与平方表 | 除以 4 余 1 的数是奇数，不能同时除以 6 余 2。余数改为 3，则 9 和 21 都满足。模 7 的平方值只有 0、1、2、4。 | [Conrad 中国剩余定理](https://kconrad.math.uconn.edu/blurbs/ugradnumthy/crt.pdf) 和 [MathWorld 二次剩余](https://mathworld.wolfram.com/QuadraticResidue.html) |
| M48 | 素数分布与 li | 100 内 25 个，1,000 内 168 个，占比分别为 25% 和 16.8%。li(100) 约 30.126。数量增加与密度下降可以同时发生。 | NIST 的[素数计数对照](https://dlmf.nist.gov/6.16#ii)和[幂级数](https://dlmf.nist.gov/6.6) |
| M49 | 泊松过程与等车 | 平均间隔 10 分钟，准点平均等 5 分钟，指数间隔等 10 分钟。2 和 18 分钟交替，平均等 (2² + 18²)/40 = 8.2 分钟。 | [MIT 6.262 更新过程](https://ocw.mit.edu/courses/6-262-discrete-stochastic-processes-spring-2011/931ffa0940899c27f34b71ad64fd2bb0_MIT6_262S11_chap04.pdf) |
| M50 | 布朗运动与鞅 | 最多 4 轮，按独立正态增量取符号。15 条正负序列各净得 1 点，另 1 条净亏 15 点，期望为 0。8 轮时罕见的亏损变成 255 点。 | [伊利诺伊大学 布朗运动](https://psdey.web.illinois.edu/MATH562FA23/lec01.pdf#page=1) 和 [Cornell 鞅与停时](https://pi.math.cornell.edu/~neldredge/6710/6710-lecture-notes.pdf) |

同余题枚举一整个公周期，平方表把 0 单列在所有可取值里。素数图使用筛法，有限表之外的结论用乘积加 1 的论证。泊松时刻按种子生成，图右端还要算下一班，面积只截到窗口边缘。布朗路径只在网格点采样，点间折线不代表连续过程真的走直线。有限轮的期望由全部路径算出。
