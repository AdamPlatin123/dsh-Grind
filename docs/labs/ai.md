# 人工智能 · 把每个中间数算出来

没有调用语言模型，没有加载权重。全部用自拟的极小数组或标量。能直接展示的普通表格和单式推导继续用旧板书。只在需要拖动、逐次更新、滑窗或改变条件比较时使用对应演示。模型名称和 `physics`、`tune` 参数见各节。将这节课的数代入，别拿默认数套另一道题。

- 梯度下降。3 在学习率 1.5 下依次变成 −1.5、0.75，距离减半。学习率 2 会等幅摆动，2.2 则离 0 越来越远。小于 1 时从一边靠近，1 到 2 之间来回跨过 0 再停下。起点取 0 就在最低点，斜率是 0，学习率取多少都不动。画面会写明，点「对比」换成从 3 出发。横轴跟着最大绝对值变，先看刻度再量距离。
- softmax。分数固定为 2、1、0。温度从 1 升到 2，第一项从约 66.52% 变为 50.65%。先减最大值，所有分数平移不影响结果。
- 缩放点积注意力。d=1，q=1，键为 −1、0、1，值为 2、4、0。C 的权重约 0.66524，乘以 0 没有贡献。仅把它的值换成 6，输出增加约 3.99145。不能用这 3 个字母分析现实文本。
- 卷积窗口。左侧 2 列为 3，右侧 2 列为 1。差分核每行取左减右，窗口输出每行是 0、4、0。只支持分界线竖直的小数组。
- 反向传播。w=−1，x=2，y=3。正向值为 −2、4、0.5。反传梯度为 1、−4、−8。用微小正负扰动的中心差分独立核对。这里只算一次导数。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 梯度下降和学习率 Gradient descent (`descent`)

越过最低点就一定跑飞了吗？

$L(x)=x^2/2,\quad L'(x)=x$ · $x_{k+1}=x_k-\eta x_k=(1-\eta)x_k$

- 条件范围为学习率 (rate) 0–2.25，起点 x (start) -4–4。
- 读数为当前位置 x ，损失 ，已更新 。固定一元二次损失 x²/2，常数学习率，只走 6 步。坐标超出时整张图换刻度。不能用这个阈值推断一般网络。 · `initial` 起点、`first` 第 1 步、`twice` 第 2 步、`last` 第 6 步
- 根据 [D2L · 梯度下降](https://d2l.ai/chapter_optimization/gd.html)。

### softmax 的温度 Softmax temperature (`temperature`)

调高温度，原来排第 1 的选项会换成另一个吗？

$p_i=\frac{\exp((z_i-m)/T)}{\sum_j\exp((z_j-m)/T)},\quad m=\max_j z_j$

- 条件范围为目标温度 (tau) 0.2–5，分数 A (logitA) -4–4，分数 B (logitB) -4–4，分数 C (logitC) -4–4。
- 读数为A 的概率 %，B 的概率 %，C 的概率 %，概率和 %。3 个自拟 logit。温度从 1 变到目标值。只算概率，不抽词。显示的百分比有舍入。 · `base` 温度 1、`half` 变到一半、`end` 目标温度
- 根据 [Keras · 温度缩放](https://keras.io/api/models/distillation/logits_distillation/) · [Stanford CS224N · softmax 的温度](https://web.stanford.edu/class/archive/cs/cs224n/cs224n.1234/slides/cs224n-2021-lecture12-generation.pdf#page=37)。

### 缩放点积注意力 Scaled dot-product attention (`attention`)

注意力权重最大的 token 会独占输出吗？

$s_i=q k_i/\sqrt{d},\quad d=1$ · $\alpha=\operatorname{softmax}(s),\quad o=\sum_i\alpha_i v_i$

- 条件范围为查询 q (query) -3–3，键 A (keyA) -3–3，键 B (keyB) -3–3，键 C (keyC) -3–3，C 的值 (last) -6–8。
- 读数为已加到的值 ，C 的权重 %，权重和 %，C 的分数 。单头、单个查询、键维度 1。A 和 B 的值为 2、4，C 可变。不含掩码和输出投影，不能据此解读模型意图。 · `dot` 算点积、`weights` 分配权重、`two` 加完 A 和 B、`end` 加完 3 项
- 根据 [D2L · 缩放点积注意力](https://en-v2.d2l.ai/chapter_attention-mechanisms-and-transformers/attention-scoring-functions.html)。

### 卷积窗口与互相关 Convolution window (`convolution`)

同一块亮区，中间和边缘的输出会一样吗？

$Y_{ij}=\sum_{u,v=0}^1 X_{i+u,j+v}K_{uv}$

- 条件范围为左边占几列 (cut) 0–4，左边的值 (light) 0–5，右边的值 (dark) 0–5，核 (kind) 0–1。
- 读数为窗口结果 ，输出行 ，输出列 。单通道 4 × 4 输入，各行相同。2 × 2 核不翻转，步幅 1，无补边，无偏置。采用深度学习常用的互相关。 · `start` 左上角、`next` 右移 1 格、`row` 换一行、`end` 右下角
- 根据 [D2L · 滑窗互相关](https://classic.d2l.ai/chapter_convolutional-neural-networks/conv-layer.html)。

### 反向传播 Backpropagation (`backprop`)

输出偏大，权重就一定该调小吗？

$z=wx,\quad f=z^2,\quad L=(f-y)^2/2$ · $\frac{\partial L}{\partial w}=(f-y)2zx$

- 条件范围为权重 w (weight) -2–2，输入 x (x) -3–3，目标 y (target) 0–8。
- 读数为对 w 的梯度 ，预测值 ，损失 ，对 z 的梯度 。自拟标量计算图，一个样本，演示向前计算和反向求导，不更新权重。 · `pred` 平方后、`loss` 算出损失、`returning` 反传到 z、`end` 反传到 w
- 根据 [D2L · 前向、反向和计算图](https://en-v2.d2l.ai/chapter_multilayer-perceptrons/backprop.html)。
