# 生物 · 哪个量变了

1. 豌豆花色按两个亲本等可能传递的等位基因组合，Pp 与 Pp 有 1/4 白花概率。方格给的是概率，不能拿来预言播下 4 粒种子一定各得几株。
2. 种群从 20 起，K 为 100，r 为每年 0.5。数量到 50 时年增长量最大，等于 12.5。若起点高于容量或窗口内达不到半容量，不提供虚构的曲线峰值。
3. 同温等压、隔膜可移动时，3 mmol 和 1 mmol 的溶质对应平衡体积 75 和 25 mL。两侧浓度都是 0.04 mmol/mL。换成不能移动的膜或存在液面高差时，不照用这条比例。
4. 自然选择只演示两种可遗传类型对下一代的贡献。初始占比 20%，相对适合度 2 时，1 代后为 1/3，2 代后为 1/2。
5. 分裂只数几个稳定阶段。对于初始 1 对同源染色体，复制前有 2 条染色体、2 个核 DNA 分子，复制后有 2 条、4 个。两条路径结束时分别有 2 个各含 2 条的细胞与 4 个各含 1 条的细胞。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 豌豆花色与遗传方格 Pea flowers and the Punnett square (`mendel`)

同样开紫花，两株的等位基因组合也相同吗？

$\Pr(pp)=\Pr(p_A)\Pr(p_B)$

- 条件范围为上方亲本 (a) 0–2，左方亲本 (b) 0–2。
- 读数为开白花的概率 %，杂合的概率 %，已配对 。单基因两种等位基因，P 对 p 完全显性。亲本分别独立地等概率贡献一个等位基因，无选择偏差。 · `one` 第 1 格、`two` 上面一行、`all` 四种配对
- 根据 [OpenStax · 孟德尔遗传与配子组合](https://openstax.org/books/concepts-biology/pages/8-2-laws-of-inheritance) · [OpenStax · 豌豆花色](https://openstax.org/books/biology-2e/pages/12-2-characteristics-and-traits)。

### 种群增长与环境容纳量 Logistic growth and carrying capacity (`population`)

种群数量最大时，每年增加的数量也最大吗？

$\dot N=rN(1-N/K)$ · $N(t)=K/(1+(K/N_0-1)e^{-rt})$

- 条件范围为初始数量 (start) 5–120，环境容纳量 (limit) 40–200，内禀增长率 (rate) 0.1–1 /yr。
- 读数为此刻年增长量 /yr，种群数量 ，经过时间 yr。封闭种群，增长率和环境容纳量固定。年为时间单位。连续曲线描述数量的近似值，忽略季节和随机波动。 · `start` 开始、`peak` 增长量最大、`end` 第 12 年
- 根据 [OpenStax · 种群增长的限制](https://openstax.org/books/biology-2e/pages/45-3-environmental-limits-to-population-growth)。

### 半透膜两边的渗透作用 Osmosis across a semipermeable membrane (`osmosis`)

只有水能通过时，两边最后一定各占一半吗？

$c_i=n_i/V_i,\quad c_L=c_R\;\text{at equilibrium}$ · $V_L=V_{\rm total}\,n_L/(n_L+n_R)$

- 条件范围为左边溶质 (blue) 1–8 mmol，右边溶质 (gold) 1–8 mmol，左边起始体积 (left) 15–85 mL。
- 读数为左边体积 mL，右边体积 mL，左侧净流入 mL，左边浓度 ，右边浓度 。同温等压。理想稀溶液，非电解质溶质不过膜，忽略溶质的体积。无摩擦隔膜可移动，不考虑静水压差。体积用 mL，物质的量用 mmol。 · `start` 初始、`half` 转移一半、`balance` 平衡
- 根据 [OpenStax · 被动运输与渗透](https://openstax.org/books/biology-ap-courses-2e/pages/5-2-passive-transport)。

### 自然选择与群体比例 Natural selection and population shares (`selection`)

一种特征越来越常见，说明每个个体都朝那个方向变了吗？

$p_{t+1}=\frac{w p_t}{w p_t+1-p_t}$

- 条件范围为甲的起始占比 (share) 0–100 %，相对繁殖成功率 (factor) 0.5–2。
- 读数为甲的占比 %，乙的占比 %，代数 。只演示两类性状完全传递、相对适合度固定的理想大群体。乙的相对适合度为 1。代际分开，忽略漂变、突变和迁入。 · `start` 亲代、`one` 下一代、`two` 第 2 代、`end` 第 6 代
- 根据 [OpenStax · 种群频率与选择](https://openstax.org/books/biology-2e/pages/19-3-adaptive-evolution)。

### 有丝分裂和减数分裂 Mitosis and meiosis (`division`)

染色体复制以后，单个细胞里的染色体数就翻倍了吗？

$2n\xrightarrow{\text{mitosis}}2\times(2n)$ · $2n\xrightarrow{\text{I}}2\times n\xrightarrow{\text{II}}4\times n$

- 条件范围为同源染色体对数 (pairs) 1–2。
- 读数为有丝每个细胞的染色体数 ，减数每个细胞的染色体数 ，减数每个细胞的 DNA 分子 。二倍体细胞。只取一个可能的同源染色体分配，不画交换与分裂中期。DNA 分子数只计算核染色体。 · `before` 复制前、`copy` 复制后、`first` 第 1 次分裂后、`second` 减数分裂结束
- 根据 [OpenStax · 减数分裂和有丝分裂](https://openstax.org/books/biology-2e/pages/11-1-the-process-of-meiosis)。
