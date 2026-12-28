# 上线、可达路径、全局比对与干涉

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C103 | CI/CD 与灰度发布 | 测试过了，仍可能只在真实流量上出错。每窗 10000 请求，错误率从 0.2% 到 2.2%。首批 5% 多错 10 个，一次全放多错 200 个，只看全站累计多错 260 个。 | [Google SRE Workbook](https://sre.google/workbook/canarying-releases/) |
| C104 | 二连杆逆运动学与路径 | 3 m、2 m 的杆接到 (3, 2) m，肘能在 (3, 0) 或 (15/13, 36/13) m。直线穿过半径 1 m 的不可达区，半径 √13 m 的圆弧能走。 | [伊利诺伊大学逆运动学](https://motion.cs.illinois.edu/RoboticSystems/InverseKinematics.html) · [路径规划](https://motion.cs.illinois.edu/RoboticSystems/WhatIsMotionPlanning.html) |
| C105 | 全局序列比对 | RAIN 和 TRAIN 对头排，按 4 次替换和 1 个空位得 −9 分。最前面留 1 格，4 次匹配共得 4 × 2 − 1 = 7 分。 | [Hampton 第 2 章](https://www.d.umn.edu/~mhampton/m5233s10/MathMethodsBioinf.pdf#page=17) |
| C106 | Grover 干涉 | 只变号不改概率。8 格标记 1 格，1 轮后命中 25/32，2 轮 121/128，3 轮 169/512，多做也会回落。 | [IBM Quantum Learning](https://quantum.cloud.ibm.com/learning/en/modules/computer-science/grovers) |

C103 只演自造的发布记录。每窗等量、给定错误率不变。阈值 0.6 个百分点，超过才撤回，下一窗生效。第二窗比例取 25% 和首窗中较大的值，第三窗全量。比较的是期望和旧版的差，不替代线上统计检验。没有执行部署。
C104 杆与关节都是数学构造。给定两端半径 r 和夹角 θ，线段最短距离 r cos(θ/2)，圆弧恒为 r。检查整段是否落在闭圆环内，不抽帧猜。边界两解合一，等长完全折回时无穷多解。直径路径过中心时换支让肘位置连续。画的是几何可达性，无关节限位和碰撞约束。
C105 固定普通单词，全局线性空位惩罚，每个前缀选 3 个前驱中分数最大的。同分展示其中 1 条。C106 只做 8 个抽象格点的实振幅推演。标记连续循环，初始振幅 1/√8，每轮先变号再关于均值反射。只给读到标记的概率，没有真实量子计算或测量。
