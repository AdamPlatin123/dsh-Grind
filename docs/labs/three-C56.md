# C56–C60 处理器、并行和存储隔离

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C56 | 乱序和预测 | 慢读第 6 周期完成，独立加法第 2 周期已完成。预测 A 的 7 在第 7 周期作废，正确路径产生 3。按序提交周期是 7、8、9、10。 | [MIT 6.823 乱序执行](https://csg.csail.mit.edu/6.823F21/Lectures/L09.pdf) |
| C57 | MESI 与伪共享 | 两核先读，随后各给不同的计数器交替加 1 共 2 轮。同一缓存行导致 4 次失效，分到两行是 0 次，计数器结果都是 2 和 2。 | [Cornell 缓存一致性](https://courses.cs.cornell.edu/cs3410/2026sp/notes/cachecoherency.html) 和 [UT Austin MESI](https://www.cs.utexas.edu/~pingali/CS377P/2026sp/lectures/sharedMemoryLectures/mesi.pdf) |
| C58 | Amdahl 与分支分歧 | 单核 100 s，10% 不能并行。100 核理想耗时 10＋90/100＝10.9 s，只快约 9.17 倍。另看 8 道分成两组各 4 道，2 轮发射共 16 个槽，只有 8 个工作。 | [Cornell 加速比](https://cvw.cac.cornell.edu/parallel/efficiency/amdahls-law) 和 [NVIDIA 编程模型](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html) |
| C59 | 硬链接和日志恢复 | A、B 两个名字指向 1 个 inode。删完两个名字，若还开着文件，描述符仍能读。另从链接数 2 开始，删 A 的日志若已提交，计数页即使还没改，恢复后也是 1。 | [Linux unlink](https://man7.org/linux/man-pages/man2/unlink.2.html) 和 [OSTEP 日志](https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf) |
| C60 | 容器和虚拟机 | 两个环境里都能看到 PID 1。服务 A 的内核停止，原生 Linux 容器还运行 0 份，独立客体内核的虚拟机还运行 1 份。物理主机断电，两种都剩 0 份。 | [Docker 概念说明](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/) 和 [Linux PID 命名空间](https://man7.org/linux/man-pages/man7/pid_namespaces.7.html) |

C56 只比较固定的 4 项指令，延迟来自课堂设定。在错路上做的工作不一定会延后最后一条提交。C57 用 MESI 写回、失效协议，无逐出，总线事务用符号表示。C58 两个时间模型独立，8 道用来说明锁步掩码，未假设真实 GPU 的发射带宽。

C59 用元数据写后镜像演示日志重放，原子提交标志在回写前持久化。C60 无守护进程重启，客体内核故障和宿主断电分开。所有试验只改内存中的教学状态，不操作本机文件、容器或进程。
