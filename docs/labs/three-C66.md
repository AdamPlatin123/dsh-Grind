# C66–C70 传消息、对齐副本和分片

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C66 | 逻辑时钟与向量时钟 | A1 在 3 s 发出，B 慢 4 s，在本地 0 s 就接到了消息。把接收从 B3 推迟到 B4，B3 的标量时间仍是 3，向量却从 (1,3) 变成 (0,3)，和 (1,0) 不可比。 | [Lamport 原文](https://lamport.azurewebsites.net/pubs/time-clocks.pdf) 和 [Temple 时钟课](https://cis.temple.edu/~giorgio/old/cis307f01/readings/newlogicalClock.html) |
| C67 | 复制与 CAP | A 写入 7 并确认，之后才读 B。分区中本地读返回 0，恢复后两边都是 7，已答复的 0 仍然存在。坚持核实就可能无限等。 | [Gilbert 和 Lynch 论 CAP](https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer2.pdf) |
| C68 | Raft 选举与日志 | A 隔离。若 X 已由 A、B 提交，C 少 1 项，只能拿 1 票。若 X 原只在 A，C 可拿到 2 票，重新连接后 X 会被新任期的 Y 替换。两条路径都保住 P。 | [Raft 论文 5.2–5.4](https://raft.github.io/raft.pdf) |
| C69 | 拜占庭法定人数 | 最多 1 台故障，3 台中两组 2 票最少重合 1 票，可能正好是双投者。4 台中两组 3 票重合至少 2 票，必有 1 张正常票。全票制会被沉默卡住。 | [Stanford CS244b 法定人数](https://www.scs.stanford.edu/22sp-cs244b/notes/pbft-bg.pdf#page=7) |
| C70 | 一致性哈希 | 12 格各 1 份，A、B、C 在 0、4、8。D 加到 6，只有 5、6 两份易主。改到 11，原来交给 A 的 9、10、11 移给 D。 | [MIT 6.824 分布式哈希表](https://css.csail.mit.edu/6.824/2014/notes/dht/index.html) |

时钟用同一条消息，假定速率一样、表差固定。CAP 比较一个写者和一次后续读。Raft 的旧项都在任期 1 写入，只在末任期相同时按长度投票。重叠票的推导限定在来源可识别、成员固定的同一轮，不等同完整的容错协议。环上的键值已经给定，每台 1 个位置，无多副本。图和状态按事件生成。
