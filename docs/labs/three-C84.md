# C84–C87 复用、探索与变换顺序

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C84 | KV cache 与采样 | 4 个 token 逐个输入，复用时计算 4 个位置，重算为 1＋2＋3＋4＝10。权重 4、3、2、1 先留 3 个，再以 0.7 截取，4/9 不够、7/9 足够，留下前 2 个。独立新会话复用 0 格。 | Hugging Face 的 [KV cache](https://huggingface.co/docs/transformers/en/cache_explanation) 和 [生成参数](https://huggingface.co/docs/transformers/en/main_classes/text_generation) |
| C85 | MDP 与 Q-learning | 向右终止得 2，向下先得 0，下一步得 5。更新比例 1，折扣 0.8。向下的目标是 0＋0.8×5＝4。正序回放要第 2 轮才传到起点。 | [Berkeley CS188 无模型学习](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/mfl.html) |
| C86 | 双臂选择与策略梯度 | 种子 22 开始 A 成功、B 失败。纯贪心只试 1 次 B，20 次共得 7 分。留 30% 均匀探索时，B 被试 14 次，合计 13 分。单次轨迹不能证明一种策略总赢。 | [策略梯度推导](https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html) 和 [Berkeley 强化学习](https://inst.eecs.berkeley.edu/~cs188/textbook/rl/mfl.html) |
| C87 | 变换顺序与透视 | 尖端 (1,0,4)，绕世界 z 轴转 90° 再向右移 2，投影为 (1,0.5)。调换顺序为 (0,1.5)。成像面距 2 m，物体深度从 4 增至 8 m，后者变 (0,0.75)。 | WebGL Fundamentals 的 [矩阵变换](https://webglfundamentals.org/webgl/lessons/webgl-2d-matrices.html) 和 [透视](https://webglfundamentals.org/webgl/lessons/webgl-3d-perspective.html) |

KV 仅统计单层投影的位置数，不把它换算成总耗时。格子回放的是固定转移，顺序能切换。双臂每个选项的奖励流各自固定，策略梯度直接更新一个 logit。图形使用相机朝向正 z 的虚成像面约定，按最大需要等比取景。条件与例子都是自编的。
