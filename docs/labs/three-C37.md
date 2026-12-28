# C37–C40、C107  小样本计算和一次实时调度

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C37 | 过拟合 | 7 个训练值之和 27，常数拟合取 27/7。二次拟合的验证均方误差约 0.058。六次能穿过每个训练点，验证误差却约 5.348。 | [scikit-learn 过拟合示例](https://scikit-learn.org/stable/auto_examples/model_selection/plot_underfitting_overfitting.html) |
| C38 | k-means | 前两点横坐标 0、1，第一次平均得 0.5，另一组是 6。分组稳定时平方和约 26.67。把 B 起点从 2 改成 12，结果 30.8。 | [scikit-learn k-means](https://scikit-learn.org/stable/modules/clustering.html#k-means) |
| C39 | 决策边界 | 对调 12 点里最左和最右正中的标签。直线错 2 个训练点。1 近邻在每个训练点处距离是 0，全对，但 80 个新位置上错 12 个。 | [scikit-learn 分类方法比较](https://scikit-learn.org/stable/auto_examples/classification/plot_classifier_comparison.html) |
| C40 | token 和 embedding | 6 个汉字经过 3 次合并，剩 3 个 token。苹果和香蕉的计数向量为 (3,1)、(4,0)，余弦是 3/√10。和饼干 (0,4) 比则是 1/√10。 | [Hugging Face BPE](https://huggingface.co/learn/llm-course/en/chapter6/5) 和 [Jurafsky、Martin 第 6 章](https://web.stanford.edu/~jurafsky/slp3/ed3book_jan72023.pdf#page=116) |
| C107 | 中断与实时调度 | 第 2 ms 到达，屏蔽到 6 ms，先等 4 ms，再处理 1 ms、工作 2 ms。第 9 ms 才完成，超过第 8 ms 的截止线。 | [Micrium 实时系统概念](https://micrium.atlassian.net/wiki/spaces/osiidoc/pages/163855/Real-Time%2BSystems%2BConcepts) |

- 自编训练点在 −3 到 3 的整数处，平方值上交替减、加同一个偏移。验证点取 6 个相邻中点的平方。横坐标缩至 [−1,1]，对多项式列做两遍正交化再投影。误差为各自集合的残差平方平均值。训练误差越小并不保证新数据更好。
- k-means 两起点都在 y＝2 上，等距归 A，空组中心不动，分组不再变即停。只演示这 6 点的欧氏距离。虚线圈表示移动前的位置。
- 分类用横坐标正负决定干净标签。逻辑回归从零用平均梯度算 80 步，步长 0.4，概率达到 0.5 判 1。kNN 用欧氏距离，同距先取原表靠前的点。树按最小加权 Gini 二分，不再改善时停止。底图每格宽高为 1/12 数据单位。80 个验证点与训练点不同，直接算，不从颜色取值。结果不能当成实际模型的排名。
- 分词先规定词界，以汉字起步，词内最高频对同频时按首次出现。独立的计数向量来自 12 条自编语境，忽略真实词库和大模型参数。不调用模型。最后一个实验按整毫秒，单个可挂起中断在屏蔽结束后才响应。只分析一个待执行的高优先级任务，未建模抢占链、调度开销和硬件细节。
