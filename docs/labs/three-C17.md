# C17–C20  数字逻辑与数值表示

位图里的第 0 位在右边。点 a 或 b 的一位可以翻转它。补码读有符号数，行波进位读无符号数。前者可看 1 到 32 位，后者可看 1 到 16 位，都先取低 w 位。最高位的权为 −2^(w−1) 或 +2^(w−1)。具体编程语言遇到溢出时的规则另算。

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C17 | 补码与溢出 | 0111＋0001 得 1000，按 4 位补码读 −8。有符号溢出，最高位没进位。1111＋0001 正相反，进 1，留下 0。 | [MIT 6.004 ALU](https://computationstructures.org/exercises/alu/lab.html) |
| C18 | 浮点数 | 0.1 存成 3602879701896397/36028797018963968，0.2 恰为它的 2 倍。两个存入值的和正好在相邻两格中间。最低位为 0 的右格写作 0.30000000000000004。 | [Python 浮点教程](https://docs.python.org/3.14/tutorial/floatingpoint.html) 和 [Oracle IEEE 运算](https://docs.oracle.com/cd/E19957-01/806-3568/806-3568.pdf#page=32) |
| C19 | 半加器与行波进位 | 15＋1 的低 4 位依次写 0，每次都向前传 1，连同最后的进位是 16。13＋1 的进位到第 2 级就停了。 | [MIT Design Tradeoffs](https://computationstructures.org/lectures/tradeoffs/tradeoffs.html) |
| C20 | D 触发器 | 时钟每 2 ns 一周期，1 ns 和 3 ns 取样，整段 1.5 到 2.5 ns 的脉冲都错过了。往左移 1 ns，Q 可以保持到 3 ns。 | [MIT Sequential Logic](https://computationstructures.org/notes/sequential_logic/notes.html) |

浮点数输入各在 ±10¹² 内，按收到的 binary64 的最短往返十进制串计算十进制对照。用 2⁻¹⁰⁷⁴ 作单位，整数计算两侧距离。仅横坐标缩到 40 个二进制小数位。最近舍入，中点取偶，忽略零的符号。行波图每级一个逻辑步骤，只表示依赖，不能用来测器件延时。时序图按 ns 画 5 个周期，Q 初值 0，传播延时设为 0。建立、保持时间相同，碰到边界标 X，含义是该次采样不保证结果。
