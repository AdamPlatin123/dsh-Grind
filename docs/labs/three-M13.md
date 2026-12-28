# M13–M17  一整段都成立吗

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M13 | 极限的 ε-δ 定义 | 把 x² 在 1 处的值改成 2，极限仍是 1。ε＝0.44 时，δ＝0.3 会被 x＝1.25 推翻。缩到 0.2，误差严格小于 0.2×2.2＝0.44。 | [OpenStax Calculus 1, 2.5](https://openstax.org/books/calculus-volume-1/pages/2-5-the-precise-definition-of-a-limit) |
| M14 | 调和级数与平方倒数 | 项都趋近 0。第 5 到第 8 项里，调和级数至少又加了 4×1/8＝1/2，平方倒数加不到 4×1/4²＝1/4。以后翻倍，后一种上界每次减半。 | [OpenStax Calculus 2, 5.3](https://openstax.org/books/calculus-volume-2/pages/5-3-the-divergence-and-integral-tests) 和 [NIST DLMF](https://dlmf.nist.gov/2.10) |
| M15 | 变上限积分与链式法则 | 积分上限 x²。在 x＝−1 和 1 处，面积同为 1.5，边缘高度同为 2。乘上限的变化率，面积的导数分别是 −4 和 4。 | [OpenStax 积分](https://openstax.org/books/calculus-volume-1/pages/5-3-the-fundamental-theorem-of-calculus) 和 [链式法则](https://openstax.org/books/calculus-volume-1/pages/3-6-the-chain-rule) |
| M16 | 线性回归与杠杆值 | 5 点高度 4、1、0、1、4，拟合直线是 y＝2，残差平方和为 14。加 (20,40) 后 R² 约 0.96，原来那段残差仍先降后升。 | [Penn State STAT 501 残差](https://online.stat.psu.edu/stat501/Lesson04) 和 [影响点](https://online.stat.psu.edu/stat501/Lesson11) |
| M17 | p 值与两类错误 | 10 次中成功 9 次。按成功率 1/2 算，单侧 p 值为 (10＋1)/1024。α 从 0.05 到 0.1，拒绝门槛从 9 次降到 8 次，数据没变，p 值也没变。 | [Penn State STAT 504 二项推断](https://online.stat.psu.edu/stat504/Lesson02) 和 [STAT 415](https://online.stat.psu.edu/stat415/Lesson10) |

M13 以中心点和极限为坐标原点。用去心开区间的解析上确界判断，搜索反例无需枚举。M14 用倍增分块，横轴按对数排。对小于 64 的指标直接相加，此后用欧拉–麦克劳林尾项。连线辅助读离散点。M15 对带符号积分逐点求值，横轴从负到正。

M16 数据自拟，含截距普通最小二乘。杠杆值仅表示该点在横轴的位置有多特殊，结合残差才知道对拟合有多大影响。M17 独立同概率试验，原假设是成功率不超过指定上界。以边界上的二项右尾定拒绝域。两排用固定种子分别按精确错误率抽取错误指示量，展示次数与理论概率的区别。当另一个成功率仍属于原假设时，不报第 2 类错误。
