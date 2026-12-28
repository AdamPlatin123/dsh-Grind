# C92–C97 计算、概率与样本

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C92 | 空间与随机检验 | 两个前缀表各算 6 × 4 格，保留全表用 7 × 5 = 35 格，轮换只用 10 格。另看 Miller–Rabin，对预先固定的奇合数独立均匀抽 3 轮，全通过的概率至多 1/64。 | [Stanford 滚动表](https://web.stanford.edu/class/archive/cs/cs161/cs161.1236/Resources/concept_checks/dp2.pdf#page=1) · [Cornell 随机检验](https://www.cs.cornell.edu/courses/cs482/2008sp/handouts/mrpt.pdf#page=1) · [UCSD 随机算法](https://cseweb.ucsd.edu/classes/wi18/cse200-a/notes/8-randomized%20algorithms.pdf#page=4) |
| C93 | 零知识证明的重复挑战 | 看不出差别，独立猜对 3 次交换的概率为 1/8。换到能区分的人，只说交换与否，验证者无需得知是哪种颜色。 | [UCLA 数学圈，双色球](https://circles.math.ucla.edu/circles/lib/data/Handout-3564-3009.pdf#page=1) |
| C94 | IoU 与非极大值抑制 | 交集 900、并集 1500，IoU 是 0.6。阈值 0.5 时最高分 A 抑制 B，B 不能再抑制 C。阈值正好为 0.6 则全留。 | [Torchvision NMS](https://docs.pytorch.org/vision/main/generated/torchvision.ops.nms.html) |
| C95 | 声谱图与窗长 | 4000 Hz 采样下，16 点窗长 4 ms，256 点窗长 64 ms。长窗能分开 500、625 Hz，却早在 72 ms 就会跨过 80 ms 的换音点。 | [librosa 的窗长与分辨率](https://librosa.org/doc/1.0.1/api/generated/librosa.stft.html) · [语音处理手册](https://jontalle.web.engr.illinois.edu/Public/HandbookSpeechProcessing.08.pdf#page=249) |
| C96 | 协同过滤与曝光 | A 和 B 各 4 位读者，重叠 3 位，余弦为 0.75。保持点击概率与抽样不变，只让首轮先展示 C，同一个种子下 C 的展示从 0 增至 8。 | [Carleton 协同过滤](https://www.cs.carleton.edu/cs_comps/0607/recommend/recommender/collaborativefiltering.html) · [Chaney 等的反馈研究](https://arxiv.org/abs/1710.11214) |
| C97 | n-gram 与词向量 | 读后面 4 次里没有地图。3 个后词各加 1，估计从 0 变为 1/7。书和地图的左邻向量仍是 (3,2,0) 和 (0,1,4)，余弦 2/√221。 | [Jurafsky 与 Martin 语言模型](https://web.stanford.edu/~jurafsky/slp3/ed3book_jan72023.pdf#page=54) · [词向量](https://web.stanford.edu/~jurafsky/slp3/ed3book_jan72023.pdf#page=134) |

C92 只求序列长度，空间数含表边，不计输入。素性检验只用固定小整数 15、17 演示正向运算。C93 展示诚实验证者的思想实验，解释独立重复的概率。概率界的前提与固定种子的演示分开。C94 同类框、连续面积、分数互异。C95 用合成信号，无录音，窗外按同一信号延拓。C96 点击率不变，换种子不保证同样的结果。C97 小语料与上下文计数都是自造的。图由程序按格数、坐标和离散采样绘制。
