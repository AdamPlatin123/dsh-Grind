# C12–C16  路径、代价与程序状态

图上各边用同一成本单位。拖权重，所有路径和选边次序一起重算。Dijkstra 用定点后不再入队的版本。只有非负边才给正确性保证。负边只用来演示假设失效，另作全路径核算。两种图都只有 4 个点，按图示拓扑计算，不接收任意图。操作数用次数计。后两个实验按语言规则在内存中算出每一步，不解析或执行输入代码。

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C12 | Dijkstra | S→A 花 2，先定 A。经过 B 后，5＋(−4)＝1 却更小。定点版到 T 得 4，独立枚举得 3。把负边改成 1，两边都是 4。 | [Princeton 4.4](https://algs4.cs.princeton.edu/44sp/) |
| C13 | 最小生成树 | 连接全图的最低成本为 4＋3＋2＝9，沿树去 T 也花 9。只考虑从 S 到 T，走 A 直接去 T 花 4＋4＝8。 | [Princeton 4.3](https://algs4.cs.princeton.edu/43mst/) |
| C14 | 大 O | 渐近上界不能给所有输入排快慢。n＝10 时 100n 为 1000，n² 为 100。n＝100 相交，n＝200 时分别为 20000 和 40000。 | [Cornell CS 2110](https://www.cs.cornell.edu/courses/cs2110/2013sp/L13-Searching%20and%20Asymptotic%20Complexity/L13cs2110sp13.pdf) |
| C15 | 赋值与指针 | x 指向装着 3 的列表，给 y 赋 x，通过 y 改元素，x 也读到 8。复制或重绑则 x 仍读到 3。C 示例经有效指针写入。 | [Python copy](https://docs.python.org/3/library/copy.html) 和 [GNU C 指针](https://www.gnu.org/software/c-intro-and-ref/manual/c-intro-and-ref.pdf#page=72) |
| C16 | 闭包 | make 返回后局部绑定仍可达。从 0 开始，a、b、a 两个独立计数器返回 1、1、2。b 指向 a 时则为 1、2、3。 | [MDN Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures) |

有向图边权从 −1000000 到 1000000，无向图边权非负。两棵最小生成树的权值相同，边不必都相同。本例平权按输入次序选。大 O 的模型输入规模与常数从 1 到 1000000，按整数规模比较。指针和闭包仅用 5 位以内的有符号整数，标签代表同一储存位置或同一环境，不表示真实地址。
