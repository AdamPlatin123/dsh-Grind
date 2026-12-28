# M32–M36 顺序、反例与误差

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M32 | 二面体群 | 正方形的顶点 A 从 0 出发，先转再翻到 −1 ≡ 3，先翻再转到 1。改转两格，2 ≡ −2，这时两种排列相同。 | [Judson 二面体群](https://judsonbooks.org/aata-files/aata-html/permute-section-dihedral-groups.html) |
| M33 | 陪集与商群 | 在 D₃ 中取 H = {e, s}。e 与 s 同组，右乘 r 却分别得到 r 和 r²s，分属两组。换旋转子群，36 个乘积都符合。 | [Judson 商群与正规子群](https://judsonbooks.org/aata-files/aata-html/normal-section-factor-groups.html) |
| M34 | 剩余类环与理想 | 模 6，2 的倍数只能到 0、2、4，2 × 3 ≡ 0。模 7，2 × 4 ≡ 1。能除以某个数还不足以判定整个环是域。 | Judson 的[整环与域](https://judsonbooks.org/aata-files/aata-html/rings-section-domains-and-fields.html)和[环同态与理想](https://judsonbooks.org/aata-files/aata-html/rings-section-homomorphisms.html) |
| M35 | 逐点与一致收敛 | 0.8²⁰ ≈ 0.01153，固定点已经低于 0.1。每次改选 0.55 的 n 次根，误差都能保持 0.55。1 处误差为 0，整个闭区间的上确界仍为 1。 | [宾大实分析](https://www2.math.upenn.edu/~gressman/analysis/06-uniformconv.html) 和 [Gonzaga 函数列](https://connect.gonzaga.edu/asset/file/1558/ch08_123_pointwise_unif_conv_v00.html) |
| M36 | 康托集与两种积分 | 去掉中间开段两次，覆盖长 4/9，闭格上和 8/9。康托集不可数却是零测集。有理数指示函数的上下和总差 1，勒贝格积分仍为 0。 | [佛罗里达大学康托集讲义](https://www.cise.ufl.edu/~jnw/CIS6930fa10/Resources/CantorSet.pdf) 和 [MIT 勒贝格积分](https://math.mit.edu/~djk/calculus_beginners/chapter16/section04.html) |

Dₙ 用 2n 个置换表示。左边因子后作用。翻转中途是正投影，读数以完成一步为准。模 n 的生成理想按全部倍数枚举，大表显示当前窗口。M35 画的是与逐点极限之差的绝对值。M36 每个闭格都算端点，长缝的两头各影响一格，只有一格的短缝算一次。最多 3 倍覆盖长度的上和也趋于 0。两种积分均针对集合的指示函数。
