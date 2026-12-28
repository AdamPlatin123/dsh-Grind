# C71–C75 重复投递、分区任务与公开算例

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C71 | 重投与幂等 | 同一条加 5 分的消息投递 2 次。每次处理得到 10，处理记录与加分原子提交后凭编号去重得到 5。 | [AWS 至少一次投递](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html) 和 [Kafka 投递语义](https://kafka.apache.org/41/design/design/) |
| C72 | MapReduce 和倾斜 | A 有 8 条，B、C、D 各 2 条。2 台时最慢一台有 10 条。4 台时仍有 8 条。拆 A 后最慢分区 4 条，合并 4 个部分和再用 4 个单位。 | [MapReduce 原文](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/) 和 [Hadoop 分区与合并](https://hadoop.apache.org/docs/stable/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html) |
| C73 | 分组运算的输入 | 3 个 16 字节全零测试块共 48 字节。ECB 每次只用当前块，CTR 另取计数器 0、1、2。逐块核对公开测试向量的输出前 4 字节。 | [NIST SP 800-38A](https://csrc.nist.gov/pubs/sp/800/38/a/final) 和 [认证加密 38D](https://csrc.nist.gov/pubs/sp/800/38/d/final) |
| C74 | 公开份额与 RSA 整数运算 | 模 23 时，5 的 6、15 次幂分别余 8 和 19，两侧独立得到 2。RSA 小例子中 42³ 除以 55 余 3，3 的 27 次幂除以 55 余 42。 | [RFC 2631](https://www.rfc-editor.org/rfc/rfc2631.html) 和 [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017.html) |
| C75 | 哈希、加盐与签名 | 2 份候选文字配 3 种前缀，得到 6 个测试样例。首字母变大写时，S1blue 与 S1Blue 的摘要开头分别为 5473 和 0e00。原文验签另做，两种检查都要先有候选文字。 | [NIST 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) 和 [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032.html) |

C71 假定每次积分已提交后才丢确认，去重记录不过期。C72 每分区串行求和，只计每条 1 个工作单位，不把它当生产性能。C73 改成正向运算的输入与输出核对，没有分析受保护的图片。C74 仅为小整数算术，不提供可部署密码方案。C75 上方只抄前 4 字节，完整摘要及独立签名验签结果由测试用标准库重算，使用临时测试密钥对，不保存任何密钥。所有演示固定公开输入，离线播放。
