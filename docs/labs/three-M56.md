# M56–M60 压缩、选择、反馈和统计推断

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M56 | 信息熵和霍夫曼树 | 次数 8、4、2、2 合并出 4、8、16，每个符号平均 1.75 位。正文 28 位，加假设的 16 位开销共 44 位，超过原来的 32 位。 | [MIT 6.02 压缩算法](https://ocw.mit.edu/courses/6-02-introduction-to-eecs-ii-digital-communication-systems-fall-2012/95605227801c1ef2e1b6ddfd8da7a8a2_MIT6_02F12_chap03.pdf) |
| M57 | 囚徒困境与混合策略 | 都背离，各得 1，单方换成合作得 0。都合作各得 3，却有单方改拿 5 的机会。猜硬币的双正面奖 5 分时，双方都以 1/4 概率出正面才无差异。 | [Stanford 博弈论](https://web.stanford.edu/~niederle/GameTheory.pdf) 和 [均衡](https://web.stanford.edu/~jdlevin/Econ%20286/Solution%20Concepts.pdf) |
| M58 | 采样 PID 与超调 | 1 kg 小车受 4 N 推力 0.1 秒，走 0.02 m。第一次到 1 m 时还在以约 0.828 m/s 前进。只把 Kp 改成 64，6 秒里峰值超过 30 m。 | [Michigan 控制讲义](https://seiler.engin.umich.edu/wp-content/uploads/sites/99/2020/01/ClassicalControl_Master.pdf) 和 [数字控制 PID](https://engineering.purdue.edu/~dionysis/EE452/Lab14/Lab14_Supporting_Materials/DMC%20Library%20Details_spru485a.pdf) |
| M59 | 方差分析与二项 GLM | 3 组均值 −1.1、0、1.1，各 3 点，样本标准差都为 1。F = 3.63，整体 p 约 0.0926。A 与 C 用共用误差比较，p 约 0.0358，没低于 0.05/3。 | [Ohio 方差分析与多重比较](https://people.ohio.edu/brooksg/Rmarkdown/BB_Statpro_Chapter_15_2025.html) 和 [Penn State 二项逻辑回归](https://online.stat.psu.edu/stat504/Lesson06) |
| M60 | 贝叶斯更新、分组和自相关 | Beta(8,2) 加 10 次成功、10 次失败，按独立模型均值为 18/30。先失败、后成功，一阶自相关 0.85。前后分组差 1，每对随机分给两组后差 0。 | [Bayes Rules! 第 3 章](https://www.bayesrulesbook.com/chapter-3.html) 和 NIST 的[自相关](https://itl.nist.gov/div898/handbook/eda/section3/eda35c.htm)与[时间漂移](https://itl.nist.gov/div898/handbook/pmd/section4/pmd443.htm) |

Huffman 原始编码固定 2 位，开销单列。博弈同时独立选招，点击一格只改本次试验。控制器以测得的速度做微分反馈，积分用每步开头的误差，采样间隔内匀加速。峰值也检查相邻采样间的速度零点，只谈这段时间。M58 复用[原器材清单](../../src/client/lecture/art/physics/README.md)里的 cart.webp 和 wheel.webp，车轮接轨，车身中心对应位置，不新增图片。

F(2,6) 与双侧 t(6) 的尾部直接按积分化简式算。切换到二项计数后，比较 3 个 logit 对共用概率的偏差，期望频数太小不报卡方近似 p 值。最后一题的人为排序用来检查独立假设。先验权重是两项参数之和除以更新后的两项参数之和。常数序列自相关无定义，超过 64 点图下方按等距抽样，统计仍用全段。
