# P10–P13 量子力学

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P10 | 无限深势阱 | 第 2 能级的实部变成 0，节点和密度仍然不动。取中间 10%，概率为 0.1−sin(0.2π)/(2π)≈0.645%。换第 1 能级约为 19.84%。 | [OpenStax 3，7.4](https://openstax.org/books/university-physics-volume-3/pages/7-4-the-quantum-particle-in-a-box) |
| P11 | 势垒隧穿 | E＝1 eV，V＝2 eV，矩形势垒宽 0.2 nm。κ≈5.123 nm⁻¹，透射率为 1/cosh²(κw)≈40.44%。宽度加倍后约为 6.42%。 | [定态散射](https://openstax.org/books/university-physics-volume-3/pages/7-6-the-quantum-tunneling-of-particles-through-potential-barriers) 和 [传递矩阵](https://facultystaff.richmond.edu/~ggilfoyl/research/gilfoyle/node2.html) |
| P12 | 高斯波包 | 无仪器噪声。初始位置标准差从 1 nm 减到 0.5 nm，动量标准差除以 ℏ 从 0.5 增至 1 nm⁻¹。初态乘积为 ℏ/2，自由演化时可以大于它。 | [不确定性](https://openstax.org/books/university-physics-volume-3/pages/7-2-the-heisenberg-uncertainty-principle) 和 [Reed College 波包](https://www.reed.edu/physics/faculty/wheeler/documents/Quantum%20Mechanics/Miscellaneous%20Essays/Gaussian%20Wavepackets.pdf) |
| P13 | 斯特恩–盖拉赫连续测量 | +z 粒子改测 x，分开记录再各自测 z。两个 1/2×1/2 合计 50% 到 +z。挡掉一支只剩入射总数的 25%，跳过中间测量是 100%。 | [电子自旋](https://openstax.org/books/university-physics-volume-3/pages/8-3-electron-spin) 和 [UNM 讲义 12](https://goldphysics.unm.edu/phys330/lec12.pdf) |

前三项用 [NIST CODATA 2022](https://physics.nist.gov/cuu/pdf/RevModPhys.97.025002.pdf) 的电子质量与 SI 定义常数，单位为 eV、nm、fs，非相对论模型。P10 只取单个能量本征态，阴影为解析积分区间，画的是实部和密度。P12 取一维无初始位置动量相关的最小不确定度高斯，动量轴用 p/ℏ。两轴各按均值对齐，虚线作初态参照。

P11 以右侧只有出射波作为边界，数值解一维定态薛定谔方程，逐层反传波函数和导数。平顶分层常数解，斜坡取 256 个中点构成阶梯势。指数增长的公共因子单独存对数。反射和透射分别从匹配系数求，检查概率流之和。矩形势低于、等于、高于势垒均对解析解，样题下坡用 1024 层复算。极厚势垒可能超出浮点数范围，透射率保留科学记数。探针沿空间扫描，不解释为穿越用时。P13 共面理想测量，分支已被测量，没模拟相干合束。
