# C07–C11  算法怎么作选择

每格是一次逻辑操作。调换输入后，从第一步用新条件复算。排序只数键与键之间的比较。硬币的单位是金额的最小整数单位，输入金额 0 到 100000，面值是最多 3 种正整数。无解时不拿不完整的找零当答案。

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C07 | 二分查找 | 中点等于 2 也不必停。1、2、2、2、4、6、9 从 0 编号，左右插入点为 1 和 4。把开头换成 5、1，二分给 2，逐个找却是 0。 | [Python bisect](https://docs.python.org/3/library/bisect.html) |
| C08 | 快排与归并 | 快排会遇到坏划分。1 到 8 取末项作基准，共比 7＋6＋…＋1＝28 次。归并每层 4 次，3 层共 12 次。 | [Princeton 2.2](https://algs4.cs.princeton.edu/22mergesort/) 和 [2.3](https://algs4.cs.princeton.edu/23quicksort/) |
| C09 | 动态规划 | 关键是复用同一格。6 级楼梯每次走 1 或 2 级，末步分成 8＋5＝13 种。第 4 级在递归树出现 2 次，只填 1 格。 | [MIT 6.006 第 19 讲](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/lecture-19-dynamic-programming-i-fibonacci-shortest-paths/) |
| C10 | 贪心找零 | 先拿大的可能多花硬币。用 1、3、4 凑 6，4＋1＋1 比 3＋3 多 1 枚。改成 1、2、4 就能用 4＋2。 | [Runestone 找零](https://runestone.academy/ns/books/published/cppds2/recursion_dynamic-programming.html) · [马里兰大学 贪心与最少硬币](https://math.umd.edu/~immortal/CMSC351/notes/coinchanging.pdf#page=3) |
| C11 | N 皇后回溯 | 第 1、2 行选第 1、3 列，下一行走不通。先撤第 2 行，保留第 1 行。该起点试完才换列，首解为 2、4、1、3。 | [Google OR-Tools](https://developers.google.com/optimization/cp/queens) |

二分演示 7 个整数键。每次保证被查条件在待查区间内从假到真就够了，完整排序是充分条件。排序用 8 个整数键，Lomuto 分区把与基准相等的放左边，归并相等时先取左段。整数键限 5 位，可为负。台阶从 1 到 72，跨步 2 到 12。用反向递推数调用次数，没真的展开递归树。皇后穷举到第一个解，1 到 12 行，长搜索只显示头 22 步和尾 8 步。棋格画的叉是当前行已经受攻击的位置。
