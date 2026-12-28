# P26–P30 驻定、对称与耦合

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P26 | 驻定作用量 | m = 1 kg，k = 1 N/m，在 3π/2 秒内扰动幅度取 1 m。半波数从 1 换到 2，作用量差从 −5π/24 变成 7π/24 J·s。真实路径可以是鞍点。 | [Gray 与 Taylor 的驻定作用量论文](https://www.eftaylor.com/pub/WhenActionNotLeast.pdf) |
| P27 | 相空间与刘维尔定理 | 质量 1 kg，劲度 4 N/m，同从 1 m 出发，动量 ±1 kg·m/s。半周期后同在 −1 m，动量仍相反。0.6 × 0.8 的框始终为 0.48 J·s。 | [UCSD 哈密顿力学](https://cseweb.ucsd.edu/~alchern/teaching/cse291_sp25/4-1HamiltonianMechanics.pdf) |
| P28 | 诺特定理 | 两向劲度各 1 N/m，初态 (1,0) m、(1,1) m/s。π/4 秒处同时加倍劲度，输入功 1.25 J，角动量却仍是 1 kg·m²/s。时间和平面旋转对称要分开看。 | [UCLA 经典力学 2.9](https://pa.ucla.edu/faculty-websites/dhoker-lecture-notes/graduate-courses/mechanics2015.pdf) |
| P29 | 双摆 | 上杆长 1 m，起角相差 0.1°，下杆初角相同。下球间距从 2 sin(0.05°) m 变到样题 8 秒时约 1.145 m。起角完全相同就一直重合。 | [myPhysicsLab 双摆方程](https://www.myphysicslab.com/pendulum/double-pendulum-en.html) · [伯克利 平面双摆](https://rotations.berkeley.edu/the-double-pendulum/) |
| P30 | 耦合振子与简正模 | 1 kg 两块，外簧 1 N/m、内簧 1.5 N/m，角频率 1 和 2 rad/s。左拉到 +1 m 后静放，π 秒时右块在 −1 m。右边 0.5 J，中间仍有 0.75 J。 | [Stanford 耦合与简正模](https://linqs.stanford.edu/EducationalModules/2026_QuantumHardware/m14.html) |

P26 用两种正弦路径的解析积分，另用中点数值积分核对。P27 直接算四个角和两边行列式，校验时间反演。P28 切换前后保持同一位置和速度。P29 角度从竖直向下算，g 默认 9.8 m/s²。粗细两种 RK4 用同一采样网格，最大末端差超过总长 1% 就提示，能量漂移超过重力势能尺度的 0.01% 就停。误差比较不能证明任意长时间的精度。P30 单独画中间弹簧的能量。两块用[原器材清单](../../src/client/lecture/art/physics/README.md)里的 mass.webp，中心定位，弹簧接左右边缘。双摆沿用原物理课程序画的摆球。
