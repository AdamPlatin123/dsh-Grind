# 从一次更新看到系统的边界

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C98 | 预训练、微调、LoRA、工具循环 | 更新会顺带改动没练过的组合。秩 1 例的 A 和 B 两列都变成 (−0.25, −0.25, −0.25, 0.75)，所以 A 后接 D 从 25% 变为 e/(3+e) ≈ 47.54%。工具则要等 7 × 8 返回才有 56。 | [LoRA](https://arxiv.org/abs/2106.09685) · [SFT](https://huggingface.co/docs/trl/en/sft_trainer) · [ReAct](https://arxiv.org/abs/2210.03629) |
| C99 | Fitts 定律 | 距离近也可能更难点。120 / 16 = 7.5，预计 389 ms。240 / 80 = 3，难度 2 bit，预计 80 + 100 × 2 = 280 ms。 | [MacKenzie](https://www.yorku.ca/mack/hhci2018.pdf) · [Soukoreff 和 MacKenzie](https://www.yorku.ca/mack/ijhcs2004.pdf#page=5) |
| C100 | 柱长与圆面积 | 原数 100 / 80 = 1.25。从 72 开始，柱长比变为 28 / 8 = 3.5。用半径表示数值，面积比变为 1.5625。 | [英国 ONS](https://service-manual.ons.gov.uk/data-visualisation/chart-types/bar-charts) · [ArcGIS](https://pro.arcgis.com/en/pro-app/3.1/help/mapping/layer-properties/proportional-symbology.htm) |
| C101 | 依赖传播 | 都拆成 6 个模块。存储改名后原样透传，要核对 1 + 1 + 2 + 2 = 6 处。读入层转换为稳定记录，只需核对前 2 处。 | [Parnas 1972](https://john.cs.olemiss.edu/~hcc/csci658/notes/localcopy/Parnas_Criteria_Decomposing.pdf) |
| C102 | 模型检验 | 总让 A 办完再让 B 来，会漏掉 A 查、B 查、A 领、B 领。原子复查后 3 × 3 个状态中有 8 个可达，唯一到不了的是双领。 | [Lamport 第 14 章](https://lamport.azurewebsites.net/tla/book-01-08-21.pdf#page=270) |

C98 用 5 项序列，只看前一项，做 1 次梯度算术。预训练例取全部 4 个目标，回答微调例取最后 2 个目标。初始 W 和 B 均为 0，输入是单位向量。设 G 为有效权重的平均损失梯度，A 首行 (1, 1, 0, 0)，缩放系数 1，更新量为 −ηGAᵀA。此例的第 1 步只有 B 更新。列共享取决于选的 A。工具模式是独立的出错、重试和停止演示，不访问服务。
C99 的 a 与 b 仅供演示。用目标沿移动方向的名义宽度，几何量随屏幕等比缩放。计时从按起点到按中条带，包括按偏后的调整。单次记录不能拿来验证人群定律。键盘不计时。C100 线性坐标，比较的是几何量，0 作分母时不计算倍数。
C101 每条边都传这个字段，只评估审查范围。C102 逐层枚举所有有效后继，失败不改状态，去重后仍保留一条最短路径。条件限定 2 人、1 券，每人最多成功检查和领取各 1 次。
