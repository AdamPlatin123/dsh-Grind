# 经济金融 · 分清哪一项变了

数据为虚构课堂算例。价格、金额按元计，利率按题设周期计。年利率和每期利率不混用。本页不涉及实际产品建议。

1. 机会成本按同一组数演到底。总计 10 h，每小时收麦 10 斤或造 2 台机器。收麦 1 h 得 (10,18)，改为 0.5 h 得 (5,19)。多 1 台少 5 斤。
2. 冷饮单价由 4 到 6，数量沿线从 60 降到 40。天气转热时假设每个价位多买 20 份，维持 6 元也能回到 60。圆点是当前状态，原线用虚线保留。
3. 最高价由均衡价 5 降到 3，最多卖出 30 份、短缺 40 份。若上限为 8，价格仍为 5。约束卖家的只是上限。
4. 同样上涨 2 元、减少 20 份，按中点法算，价格区间 2 至 4 的弧弹性绝对值为 3/7，6 至 8 为 7/3。
5. 以第 0 年价格比较购买力。1,000 元的余额年增 5%，物价年增 8%，5 年后实际购买力为 868.62 元。纵轴按两条线的范围标价，图形不假设从 0 起。
6. 等额本息算例只用 3 期说明。每期还 402.11 元左右，首期本金约 302.11 元，末期归还约 365.56 元。零利率时本金均摊。内部按未舍入数值计算，最后一期以未还本金结清。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 生产可能性边界与机会成本 Production possibilities frontier and opportunity cost (`frontier`)

多造 1 台机器，放弃的是 1 小时里收的全部小麦吗？

$x=ah,\quad y=b(H-h)$ · $-\Delta x/\Delta y=a/b$

- 条件范围为可用工时 (hours) 2–24 h，每小时收麦（斤） (grain) 1–40，每小时造机器（台） (machine) 0.5–10。
- 读数为小麦与机器 ，每台放弃的小麦（斤） ，收麦用时 h，少造的机器（台） 。固定效率，只用工时，不另计材料。H、h 以小时计，x 为斤，y 为台，允许连续分配。a 和 b 分别为每小时的收麦量和机器产量。 · `start` 全造机器、`hour` 收麦 1 h、`half` 各用一半、`end` 全收小麦
- 根据 [OpenStax · 生产可能性边界与机会成本](https://openstax.org/books/principles-microeconomics-3e/pages/2-2-the-production-possibilities-frontier-and-social-choices)。

### 沿需求曲线移动和整条线移动 Moving along or shifting a demand curve (`market`)

涨价后少买了 20 份，需求曲线也要向左挪吗？

$Q_D=100-10P+\Delta$

- 条件范围为原来单价 (before) 1–8 ¥，后来单价 (after) 1–8 ¥，同价时多买的份数 (shift) -20–40。
- 读数为需求量（份） ，单价 ¥，同价时多买（份） 。线性例子。P 为每份价格，单位元，Q 为同一时期的份数。先只调价格，后只改截距。只画非负的量。 · `start` 原来、`along` 只变价格、`end` 再变需求
- 根据 [OpenStax · 需求和供给曲线的移动](https://openstax.org/books/principles-economics-3e/pages/3-2-shifts-in-demand-and-supply-for-goods-and-services)。

### 价格上限与短缺 Price ceiling and shortage (`ceiling`)

把最高价压下来，想买的人增加，买到的数量也一定增加吗？

$Q_S=NP/P_0,\quad Q_D=N-Q_S$ · $P=\min(P_{\rm cap},P_0/2)$

- 条件范围为价格上限 (cap) 0–12 ¥，需求降到 0 时的单价 (peak) 6–16 ¥，免费时的需求量 (units) 20–200。
- 读数为最多成交（份） ，供给量（份） ，需求量（份） ，短缺（份） ，成交单价 ¥。线性供需，N 是零价需求量，P₀ 是需求归零价格。每期以份计，价格以元计。只算最多成交量，忽略配给损耗和其他途径。 · `start` 原均衡、`half` 调整一半、`end` 新上限
- 根据 [OpenStax · 价格上限](https://openstax.org/books/principles-economics-3e/pages/3-4-price-ceilings-and-price-floors)。

### 需求价格弹性与中点法 Price elasticity of demand by the midpoint method (`elasticity`)

沿着同一条直线，斜率相同，弹性也相同吗？

$Q=100-10P$ · $|E|=\left|\frac{\Delta Q/\bar Q}{\Delta P/\bar P}\right|$

- 条件范围为起点价格 (a) 1–8 ¥，终点价格 (b) 1–8 ¥。
- 读数为需求价格弹性（绝对值） ，价格变化率 %，需求量变化率 %。同一条线性需求曲线上的两点，价格为每份元数，数量为份。中点法，结果取绝对值。两点重合时不把点弹性当弧弹性。 · `start` 同一点、`end` 第二个价格
- 根据 [OpenStax · 弹性与中点法](https://openstax.org/books/principles-microeconomics-3e/pages/5-1-price-elasticity-of-demand-and-price-elasticity-of-supply)。

### 复利与实际购买力 Compound interest and purchasing power (`purchasing`)

余额每年都增加，能买到的东西就一定更多吗？

$B_n=B_0(1+r)^n$ · $R_n=B_n/(1+\pi)^n$

- 条件范围为起始金额 (cash) 100–10000 ¥，年利率 (interest) 0–15 %，年通胀率 (inflation) -3–15 %，年数 (years) 2–20 yr。
- 读数为按起初物价折算 ¥，账面余额 ¥，价格倍数 。教学算例。固定年有效利率和通胀率，无税费和新增存取。金额为元，实际金额按第 0 年物价折算。 · `start` 存入时、`one` 满 1 年、`end` 期末
- 根据 [OpenStax · 复利](https://openstax.org/books/contemporary-mathematics/pages/6-4-compound-interest) · [St. Louis Fed · 实际值与价格指数](https://www.stlouisfed.org/publications/page-one-economics/2023/01/03/adjusting-for-inflation)。

### 等额本息与贷款摊销 Loan amortization with level payments (`repay`)

每期还同样的钱，欠的本金就每次少同样多吗？

$A=Pr/(1-(1+r)^{-n}),\quad A(0)=P/n$ · $I_k=rB_{k-1},\quad B_k=B_{k-1}+I_k-A$

- 条件范围为借款本金 (principal) 100–50000 ¥，每期利率 (rate) 0–12 %，期数 (periods) 2–18。
- 读数为当期归还本金 ¥，当期利息 ¥，剩余本金 ¥，每期还款 ¥。固定每期利率，期末支付，无其他费用。P 为元，r 为每期利率。中间不舍入，仅显示时四舍五入，分项显示相加偶尔差 0.01 元。 · `first` 第 1 期、`end` 最后一期
- 根据 [OpenStax · 等额还款和摊销](https://openstax.org/books/principles-finance-2e/pages/8-3-loan-amortization)。
