# 计算机 · 一次只追一个值、一个指针或一个比特

按固定规则计算，不编译、不执行输入的程序，也不连网发包。`physics` 和 `tune` 是白板沿用的动作名。普通代码展示仍用原有板书。演示中的格号从 1 开始，递归的栈顶在上，队列的队首在左。只有冒泡排序默认样题包含可跳过的预测。

- 排序跟随最早的最小项。相等不换，保持原顺序。从左往右扫完 5、2、4、3、1 后变为 2、4、3、1、5。
- 阶乘基例取 0!=1。算 4! 最深有 5 层，最后一次返回 24。图搜索只支持边 AB、AC、BD、BE、CE、CF、EG、FG。按字母序访问，A 到 G 在 BFS 树上有 3 条边，在 DFS 树上有 5 条。
- 链表方式 0 先写 X.next，方式 1 先写前驱的 next。没有临时指针保存旧值。自环只显示第 1 圈，再继续会重复。
- 请求例子用 1000 B 发、500 B 回，2 Mb/s，信号走 400 km。收到完整请求要 6 ms，收完回复合计 10 ms。换到 4 Mb/s 后是 7 ms。图上圆点表示包头，方块表示末尾。末尾还没发出时留在发送端，已经抵达的开头停在接收端。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 冒泡排序 Bubble sort (`bubble`)

从左往右扫 1 趟，最小的数就能跑到最左边吗？

$a_j>a_{j+1}\ \Rightarrow\ (a_j,a_{j+1})\gets(a_{j+1},a_j)$

- 条件范围为原第 1 格 (v1) 0–12，原第 2 格 (v2) 0–12，原第 3 格 (v3) 0–12，原第 4 格 (v4) 0–12，原第 5 格 (v5) 0–12。
- 读数为最小数所在格 ，比较次数 ，已交换 ，已确定的末尾格数 。固定 5 个非负数，升序，读数只统计已完成的比较。每趟缩短右边界。 · `firstPair` 比完第 1 对、`first` 扫完 1 趟、`end` 排完
- 根据 [Runestone · 冒泡排序及提前退出](https://runestone.academy/ns/books/published/pythonds3/SortSearch/TheBubbleSort.html)。

### 递归与调用栈 Recursion and stack frames (`recursion`)

调用下一层时，上一层的乘法已经做完了吗？

$0!=1,\qquad n!=n(n-1)!\quad(n\ge 1)$

- 条件范围为阶乘的输入 (input) 0–7。
- 读数为还在栈里的层数 ，最近返回的值 ，已调用次数 。自拟的递归阶乘，整数 0 到 7。栈帧按规则重算，不执行任何输入代码。 · `base` 到 0 这一层、`first` 先返回 1、`end` 栈清空
- 根据 [Runestone · 递归与栈帧](https://runestone.academy/ns/books/published/pythonds3/Recursion/StackFramesImplementingRecursion.html)。

### 图的遍历 Graph traversal (`traversal`)

先找到一条路，这条路就一定最短吗？

$d(v)=d(\mathrm{parent}(v))+1,\quad d(s)=0$

- 条件范围为走法 (method) 0–1，起点编号 (root) 1–7。
- 读数为访问顺序 ，已访问 ，起点到 G 的树路径边数 。固定无权无向图，A 到 G 对应 1 到 7。按字母序看邻居。每步访问一个新点，省略中间的出栈动作。 · `root` 访问起点、`third` 第 3 个点、`end` 遍历完成
- 根据 [Open Data Structures · 图的遍历](https://www.opendatastructures.org/ods-python/12_3_Graph_Traversal.html)。

### 单链表插入 Linked list insertion (`linked`)

插入 X 时先把前一个节点指向 X，还能找回原来的下一个节点吗？

$X.next\gets P.next,\quad P.next\gets X$

- 条件范围为先改谁 (order) 0–1，插在谁后面 (after) 0–1。
- 读数为从 A 能走到 ，可达节点数 ，有环 。单向链表 A → B → C，X 原来独立。没有额外变量保存旧后继。只模拟指向关系。 · `before` 改之前、`first` 改 1 次、`second` 改 2 次、`end` 从头走一次
- 根据 [Open Data Structures · 单向链表](https://opendatastructures.org/ods-python/3_1_SLList_Singly_Linked_Li.html)。

### 网络请求的往返时延 Packet round trip (`roundtrip`)

带宽翻倍，从发出请求到收到回复的时间会减半吗？

$T=\frac{8(B_q+B_r)}{R}+\frac{2d}{v}$ · $v=2\times 10^8\ \mathrm{m/s}$

- 条件范围为请求大小 (request) 50–1500 B，回复大小 (reply) 50–1500 B，传输速率 (rate) 1–100 Mb/s，单程距离 (distance) 20–2000 km。
- 读数为已经过 ms，首比特单程传播 ms，请求到达比例 %，回复到达比例 %。单段双向链路，1 Mb/s = 10⁶ bit/s。收到完整请求立刻回复，忽略协议开销、排队、处理和重传。T 用 s，d 用 m。 · `bit` 首比特到达、`sent` 请求刚发完、`reply` 开始回复、`end` 收完回复
- 根据 [Loyola · 分组与时延](https://intronetworks.cs.luc.edu/current/html/packets.html) · [UIC · 传输与传播](https://www.cs.uic.edu/~jbell/CourseNotes/Networking/Slides/Chapter_1_V6.1.pdf#page=45)。
