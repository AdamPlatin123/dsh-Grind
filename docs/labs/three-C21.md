# C21–C26  处理器、存储和线程

前两图用同一个“读、加 1、写回”例子。第一图关心数据改在哪，第二图只画时序，两种步长不能互换。所有过程由固定指令和任务生成，不接受程序输入。cache 单独看矩阵从头读到尾的代价。

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C21 | 取指、译码、执行 | x 加 1 在这台机器上要取 3 条指令。01001000 读地址 8。第 6 步寄存器已经是 6，内存仍是 5，第 9 步才存回。 | [MIT L13](https://computationstructures.org/lectures/beta/beta.html) |
| C22 | 流水线与冒险 | 5 级里第一条仍需 5 拍。3 条独立指令共 7 拍。连续依赖，有旁路的加载后等 1 拍共 8 拍，关掉旁路要 11 拍。 | [MIT L15](https://computationstructures.org/lectures/pbeta/pbeta.html) |
| C23 | cache 命中与局部性 | 4×4 行主序矩阵，每块 4 字，2 行直接映射。按行 4 次缺失，按列 16 次。每次额外 10 周期，总成本分别为 56 和 176 周期。 | [MIT L14](https://computationstructures.org/lectures/caches/caches.html) |
| C24 | CPU 调度 | 8、4、2 ms 的任务每次换人花 1 ms。RR 时间片从 2 改到 1 ms，C 从 6 提前到 4 ms 开工，总时间从 19 增到 24 ms。 | [OSTEP 第 7 章](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf#page=8) |
| C25 | 竞态与互斥锁 | 两个线程都先读到 0，各写回 1。20 种交错中仅 2 种得到 2。锁住整段，20 种都得到 2。没有假定这些顺序一样常见。 | [OSTEP 第 26 章](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf#page=10) |
| C26 | 死锁与资源分配 | A 持 R 等 S，B 持 S 等 R。若 C 能归还另一份 R，就能按 C、B、A 完成。去掉 C 和那份 R，才有 2 个进程互等。 | [UIC Deadlocks](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/7_Deadlocks.html) |

- 教学 CPU 用自定编码，2 位操作码，6 位地址或补码加数，数据按 256 回绕。指令空间和数据空间分开。流水线每级 1 拍，单发射，先写寄存器后读。旁路接到 EX，含 ST 数据。ST 经过末级但不写寄存器。没有访存等待、分支或结构冲突。
- 矩阵从字地址 0 开始，边长 2–16，行尾可填充。块号为地址整除块大小，行号取块号除行数的余数。空 cache 起步，读 1 次占 1 周期，缺失再加指定周期。省略预取和重叠。
- 单核、无 I/O，3 个任务同到，运行时间已知且取整毫秒。FCFS、SJF 不抢占，平局按字母序。只为换人收费。读改写按顺序一致的抽象机讲，不外推到有未定义行为的源程序。
- 资源图里的请求是完成前所需的所有请求，每类资源有 1 或 2 份，不能抢占，同类实例等价。每次找能完成的进程，满足它再收回全部资源。图只展示归还前后。
