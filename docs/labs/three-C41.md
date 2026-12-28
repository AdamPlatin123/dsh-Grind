# C41–C45 结构、算法与有限状态

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C41 | AVL 和红黑树旋转 | 按 30、10、20 插入。AVL 先在 10 左旋，再在 30 右旋。20 到根，按左、根、右读始终是 10、20、30。换左倾红黑树还能看见翻色。 | [MIT AVL](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/a2c80596cf4a2b5fbc854afdd2f23dcb_MIT6_006S20_lec7.pdf) 和 [Princeton 红黑树](https://algs4.cs.princeton.edu/33balanced/RedBlackBST.java.html) |
| C42 | KMP 字符串匹配 | 在 ABABABAC 中找 ABABAC，失配时已对上 ABABA。保留前后相同的 ABA，原文下标还在 5。KMP 查找比较 9 次，朴素法 13 次，起点都为 2。 | [Brown KMP 讲义](https://cs.brown.edu/courses/csci1810/fall-2024/lectures/kmp.pdf) |
| C43 | 均摊分析和顶点覆盖近似 | 追加 9 次，9 次新写加 1＋2＋4＋8 次搬移，合计 24，小于 27。这是每个前缀的界，不假设输入概率。换六点星形图，匹配边两端取 2 点，选中心只需 1 点。 | [Cornell 均摊分析](https://www.cs.cornell.edu/courses/cs3110/2009sp/lectures/lec21.html) 和 [CMU 近似算法](https://www.cs.cmu.edu/~15451-f17/lectures/lec24-approx.pdf) |
| C44 | NFA 和 DFA 的子集构造 | 判断 1011 的倒数第 2 位是不是 1。NFA 依次可在 {0,1}、{0,2}、{0,1}、{0,1,2}。DFA 用其中整个集合当作一个状态，终点 2 在集合内，两台机器都接收。 | [Columbia 有限自动机](https://www.cs.columbia.edu/~aho/cs3261/Lectures/L2-Finite_Automata.html) |
| C45 | 文法、下推自动机与泵引理 | (()()) 的栈深为 1、2、1、2、1、0。若有正则泵长度 p，取 p 对相嵌的括号。前 p 位的任何非空段都只有左括号，删去必然配不平。 | [Columbia PDA](https://www.cs.columbia.edu/~aho/cs3261/Lectures/L8-PDA.html) 和 [George Mason 正则泵引理](https://people.cs.gmu.edu/~gordon/teaching/cs330/content/pumping/lecture_pumping_lemma.pdf) |

C41 只演插入，平衡条件在每次完整插入后检查。节点横坐标由键的大小顺序决定。双线标红链接。C42 按字符计数，查找不含生成前缀表的比较。边界长度是这条前缀的真前缀兼后缀的最长长度。

C43 两种保证分别给界。势能为非空时的 2n−C，空时为 0。无权覆盖中，一个点最多盖住匹配中的一条边，所以任意覆盖至少取匹配边数那么多个点。取匹配两端足以盖住每一条边，因为匹配已经极大。对照最优值来自枚举，保证对所有无权图的证明靠前面这两句。

C44 从初始子集按两种输入逐层生成可达子集。不带 ε 转移，DFA 反向看作每条转移目的集合只有一个元素的 NFA。C45 文法和栈处理单种括号。有限画面只试若干 p，证明用任意正整数 p。这里讨论形式语言里的正则，不泛指带递归功能的正则引擎。图形全部由程序按当前状态画。
