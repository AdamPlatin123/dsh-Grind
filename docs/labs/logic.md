# 逻辑 · 真的找出一行反例

只分析给出的命题形式，全部采用经典二值命题逻辑。时间条控制展示顺序，不能据此推断事情的发生顺序。符号和颜色之外也会写出真假、排除和反例。抽去一个前提只改变可用的推理条件。

- **或、异或、并且**。A 和 B 分别表示卡片有图、有字。right 为 0 或 1，右列分别是异或与合取。相同的 4 行输入依次通过两个条件，逐行查异同。异或取两项恰有一项真。
- **前提依赖**。把有票、能入场、能领手册当作 3 个命题。每列是 1 种可能，列用 3 位二进制编号。第 1 条断言有票，第 2 条从有票推出能入场，第 3 条从能入场推出能领册。remove 为 0 时都保留，1 至 3 去掉对应条目。虚线框标出能使结论为假的情况。
- **条件推理**。下雨就会路湿是本例的前提，不是在描述气象规律。form 依次取 0 肯定前件、1 否定后件、2 肯定后件、3 否定前件。先剔除不符合两条前提的行，再核对每行的结论。结论可以为真且论证无效。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 逻辑或与异或的真值表 Truth table for OR and XOR (`connectives`)

一张卡片有图也有字，符合「有图或有字」吗？

$A\lor B$ · $A\oplus B\equiv (A\lor B)\land\neg(A\land B)$

- 条件范围为右边的规则 (right) 0–1。
- 读数为逻辑或 ，右列结果 ，已发现不同 。A 表示有图，B 表示有字。这里只比较经典二值逻辑里的联结词。日常说的「或」需要看语境。 · `neither` 都没有、`onlyB` 只有字、`onlyA` 只有图、`both` 图和字都有、`end` 查完
- 根据 [forall x · 真值联结词](https://forallx.openlogicproject.org/html/Ch10.html)。

### 前提依赖与反例 Premise dependence and counterexamples (`premises`)

拿掉一条前提，原来的结论就一定是假的吗？

$A,\;A\to B,\;B\to C \models C$ · $A,\;B\to C \not\models C$

- 条件范围为拿掉哪一条 (remove) 0–3。
- 读数为还可能有几种 ，能领册的情况 ，不能领册的情况 ，能否推出 。自拟规则。A 有票，B 可以入场，C 可以领手册。只看列出的前提，没说持票是入场的唯一办法。只演示经典命题逻辑。 · `base` 列出可能、`one` 第 1 条、`two` 第 2 条、`end` 第 3 条
- 根据 [forall x · 语义概念](https://forallx.openlogicproject.org/html/Ch12.html) · [forall x · 真值表检验](https://forallx.openlogicproject.org/html/Ch14.html)。

### 条件推理与肯定后件 Conditional inference and affirming the consequent (`inference`)

假定下雨路就湿。现在路湿了，能确定下过雨吗？

$A\to B\equiv \neg A\lor B$ · $A\to B,\;B \not\models A$

- 条件范围为第 2 条前提 (form) 0–3。
- 读数为检验结果 ，还可能有几种 ，推理形式 。只在假定下雨就会路湿的情境讨论。A 是下雨，B 是路湿。没有给出反向保证。这里判断能否必然推出，不估算可能性。 · `base` 列出可能、`one` 第 1 条、`two` 第 2 条、`end` 核对结论
- 根据 [OpenStax 哲学导论](https://openstax.org/books/introduction-philosophy/pages/5-4-types-of-inferences) · [forall x · 语义概念](https://forallx.openlogicproject.org/html/Ch12.html)。
