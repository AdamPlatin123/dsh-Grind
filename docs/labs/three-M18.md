# M18–M22  改动一个条件再看

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M18 | 混杂与碰撞点偏差 | 两个独立开关各以 0.8 的概率开。只看灯亮的情况，A 关则 B 必开，A 开时 B 仍有 80% 的机会开。控制共同结果制造了 20 个百分点的差。 | [Cole 等的示例](https://pmc.ncbi.nlm.nih.gov/articles/PMC2846442/) 和 [因果图](https://pmc.ncbi.nlm.nih.gov/articles/PMC3720648/) |
| M19 | 期望与方差 | 均匀取 1 到 6，期望 21/6＝3.5，方差 91/6−3.5²＝35/12。单次取不到期望。 | [Penn State 期望](https://online.stat.psu.edu/stat414/Lesson08) 和 [二项分布](https://online.stat.psu.edu/stat414/Lesson11) |
| M20 | 马尔可夫链 | A 占 40%，B 占 60%。下一步 0.4×0.3＝0.6×0.2＝0.12，双向流量相同。比例稳定，个体仍然能换边。 | [ProbabilityCourse 11.2.6](https://www.probabilitycourse.com/chapter11/11_2_6_stationary_and_limiting_distributions.php) |
| M21 | 关系、函数与双射 | B 同时去 2 和 3 时，左右都有线也不能算函数。撤掉 B 到 3，得到 A→1、B→2、C→3，恰好双射。 | [Discrete Mathematics 函数](https://discrete.openmathbooks.org/more/mdm/sec_background-functions.html) |
| M22 | 数学归纳法 | 从 1 每次跨 2，证明只到达奇数。换成“前 n 个奇数之和不超过 25”，前 5 项成立，第 6 项 25＋11＝36 推翻了结论。 | [Levin 数学归纳法](https://discrete.openmathbooks.org/dmoi3/sec_seq-induction.html) |

开关为自拟结构模型，给定共同原因后开关独立，或两个独立输入产生共同结果。只比较观测比例。抽样和单条马尔可夫路径使用固定种子，理论期望、方差和状态概率另算。双向转移都为 0 时没有唯一平稳分布，双向都为 1 时分布可以来回振荡。函数连线限 2 或 3 个输入和输出，保留多值和空像，请学习者动手修。归纳步在正整数上以恒等式说明，界面前 10 项分别显示验算结果、从起点能推出的部分。
