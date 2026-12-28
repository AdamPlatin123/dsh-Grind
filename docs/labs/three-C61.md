# C61–C65 连接、缓存和数据的去向

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C61 | TLS 1.3 握手 | 交换公开份额后，能导出握手流量密钥的有 2 方，持有证书私钥的只有 1 方。站点名不匹配时，即使已有握手密钥，应用请求仍为 0。身份核对不能验证网页内容的真假。 | [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html) 和 [RFC 9525](https://www.rfc-editor.org/rfc/rfc9525.html) |
| C62 | HTTP 缓存与多路复用 | 20 ms 往返，正文需要 80 和 5 ms。交错让小对象在 20＋1＋5＝26 ms 到齐，按序时要等 105 ms，总耗时一样。新鲜副本耗 0 ms 网络时间，304 仍耗 20 ms。 | [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html) 和 [RFC 9113](https://www.rfc-editor.org/rfc/rfc9113.html) |
| C63 | 无损分解与范式 | 甲选 A、B，乙选 B，每门课一个独立教室。按人连接得到 2×2＋1＝5 行，比原表多 2 行。按课连接利用课程决定教室这一依赖，恰得 3 行。 | [Purdue 数据库范式](https://www.cs.purdue.edu/homes/clifton/cs348/Normalization.pdf) 和 [K-State 无损分解](https://textbooks.cs.ksu.edu/cc520/09-obtaining-good-design/11-lossless-decomp/) |
| C64 | 连接顺序与代价 | 8 行、80 行、1 行。朴素嵌套循环，A、B 先连需 8×80＋80×1＝720 次比较，B、C 先连需 80×1＋10×8＝160 次。结果都是 10 行。 | [PostgreSQL 查询计划](https://www.postgresql.org/docs/current/explicit-joins.html) |
| C65 | 预写日志与断电 | 100 加 30。只有更新日志时断电仍为 100。提交已持久化而没有收到回复时恢复为 130。页也写回后，按页序号判断可跳过重做。 | [CMU 日志课](https://15445.courses.cs.cmu.edu/fall2020/notes/20-logging.pdf) 和 [PostgreSQL WAL](https://www.postgresql.org/docs/current/wal-intro.html) |

C61 只画完整握手的身份和密钥分工，不访问任何站点、证书或密钥。C62 不计建连，假设边缘命中和网络带宽固定，比较同连接的响应顺序，不对比实际版本吞吐。C63 关系按集合处理，投影去重。C64 是教学成本模型，不是数据库测速。C65 一页一事务，未提交值不会落到数据页，提交不要求立即写页。所有数据为自编例子，所有图按状态绘制。
