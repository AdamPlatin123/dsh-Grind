# 概率统计 · 先弄清分母里有谁

以下为课堂模拟，示例和随机数均在本机产生。固定种子后每次从头计算。线性同余序列只用于复现，不能据此作推断或保证样本性质。样本量、次数、种子必须为整数。连续比例可以填题目里的值。

- 硬币用种子 17。第 2 次回到 50%，第 3 次又离开。前 10 次有 6 个正面，讲这一段时横轴只铺 10 次。200 次共有 101 个正面。
- 区间的半宽是 1.96 × 2 / √16，等于 0.98。种子 17 和 38 的 100 条区间分别漏过真均值 9 次和 5 次。固定种子只改样本量，标准化偏差也就相同，不能把两次当成独立抽样。
- 标记出 9 张有章卡片、99 张无章卡片。9 / 108 约为 8.33%。比较两个百分数的差用百分点。
- 每组取相同伪随机序列中的前 n 次均匀抽样。组数保持 120，改变 n。均值的理论标准差从 1 / √12 变成 1 / √192，缩到 1/4。
- 辛普森悖论的实色面积在摊平时不变。甲为 0.2 × 90% + 0.8 × 40% = 50%，乙为 0.8 × 80% + 0.2 × 30% = 70%。同样都做 80% 简单题，甲回到 80%。能看见权重的作用，推不出教法的因果效果。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 抛硬币与大数定律 Coin tosses and the law of large numbers (`coin`)

抛得越多，正面比例每一步都会更接近真实概率吗？

$\hat p_n=H_n/n,\qquad n\ge1$ · $\operatorname{Var}(\hat p_n)=p(1-p)/n$

- 条件范围为总次数 (trials) 20–1000，正面概率 (chance) 0–1，种子 (seed) 1–999。
- 读数为正面比例 %，正面次数 ，已经抛了 ，频率减概率 。独立、固定正面概率的伯努利试验。次数与种子为整数。连线只连接离散次序。 · `ten` 前 10 次、`half` 一半、`end` 全部抛完
- 根据 [OpenStax · 大数定律](https://openstax.org/books/statistics/pages/3-1-terminology)。

### 置信区间的覆盖率 Confidence interval coverage (`coverage`)

95% 的方法做 100 次，一定正好有 95 条盖住真值吗？

$\bar X\sim N(10,4/n)$ · $\bar X\pm z_{1-\alpha/2}\,2/\sqrt n$

- 条件范围为置信水平 (level) 0–2，每次样本量 (sample) 4–100，种子 (seed) 1–999。
- 读数为没盖住的条数 ，盖住的条数 ，每条宽度 ，已抽样次数 。正态总体均值 10，已知标准差 2。直接模拟 100 次独立样本均值。切换样本量共用同一批标准化偏差，分位数取近似值。 · `one` 第 1 条、`twenty` 20 条、`end` 100 条
- 根据 [OpenStax · 已知标准差的置信区间](https://openstax.org/books/introductory-business-statistics/pages/8-1-a-confidence-interval-for-a-population-standard-deviation-known-or-large-sample-size?modal=MH)。

### 贝叶斯公式与基率 Bayes rule and base rates (`bayes`)

有章的卡片能认出 90%，被标记的卡片里就有 90% 真的有章吗？

$P(S\mid F)=\frac{P(F\mid S)P(S)}{P(F\mid S)P(S)+P(F\mid \neg S)P(\neg S)}$

- 条件范围为有章比例 (base) 0.1–90 %，有章时标记率 (hit) 1–100 %，无章时误报率 (falseRate) 0–100 %。
- 读数为标记中有章的比例 %，正确标记 ，误报 ，标记总数 。自拟卡片，S 为有章，F 为被标记。按每 1,000 张的期望数折算，允许小数。所有输入均用百分数。 · `base` 先分组、`yes` 看有章组、`no` 再数误报、`all` 合并标记
- 根据 [OpenStax · 条件概率与贝叶斯公式](https://openstax.org/books/principles-data-science/pages/3-4-probability-theory)。

### 样本均值的抽样分布 Sampling distribution of the mean (`sampling`)

每组多抽几个数，原来均匀的数也跟着挤向中间吗？

$X_i\sim U(0,1)$ · $E(\bar X)=1/2,\quad \sigma_{\bar X}=1/\sqrt{12n}$

- 条件范围为每组个数 (sample) 1–16，种子 (seed) 1–999。
- 读数为均值的标准差（理论值） ，本组均值 ，各组均值的平均 ，已抽组数 。独立均匀抽样。每组从相同的 16 个伪随机数里取前 n 个。下图每格宽 0.1，柱高按组数计。120 组只是一次模拟。 · `one` 第 1 组、`thirty` 30 组、`end` 120 组
- 根据 [OpenStax · 样本均值的分布](https://openstax.org/books/introductory-statistics/pages/7-1-the-central-limit-theorem-for-sample-means-averages) · [OpenStax · 均匀分布](https://openstax.org/books/introductory-statistics-2e/pages/5-2-the-uniform-distribution)。

### 辛普森悖论 Simpson’s paradox (`simpson`)

甲在简单题和难题上都领先，总正确率一定更高吗？

$r=w r_E+(1-w)r_H$ · $r_A=0.4+0.5w_A,\;r_B=0.3+0.5w_B$

- 条件范围为甲的简单题占比 (a) 1–99 %，乙的简单题占比 (b) 1–99 %。
- 读数为甲减乙 ，甲总正确率 %，乙总正确率 %，简单题占比（甲、乙） 。两组题量可以不同。横向占比在各自组内归一，E 为简单题，H 为难题。正确率按理论比例计。 · `groups` 分开看、`merge` 看权重、`end` 合起来看
- 根据 [Stanford Encyclopaedia of Philosophy · Simpson’s Paradox](https://plato.stanford.edu/entries/paradox-simpson/)。
