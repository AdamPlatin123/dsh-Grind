# P41–P46 从占据数到参考系

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P41 | 玻尔兹曼分布与配分函数 | 能隙等于 kBT，低能态 1 个、高能态 3 个。高能态各自的权重只有 1/e，合起来的概率却为 3/(e+3) ≈ 52.46%。 | [UCLA Astro 115](https://astro.ucla.edu/~larkin/astro115/lecture3.PDF#page=2) |
| P42 | 玻色与费米占据数 | E/kB = j² K，μF/kB = 5 K，0 K 时填到 ±2。相反动量抵消，动能除以 kB 仍有 2 × (1+4) = 10 K。 | [Harvard 量子统计](https://schwartz.scholars.harvard.edu/sites/g/files/omnuum7046/files/schwartz/files/10-quantumstatmech_0.pdf#page=7) · [新墨西哥大学 费米和玻色分布](https://goldphysics.unm.edu/phys330/lec16.pdf#page=7) |
| P43 | 伊辛模型 | 零外场、四邻同向时翻转一格要 8 J₀。kBT/J₀ = 1.6 时，抽中后接受概率为 exp(−5) ≈ 0.674%。 | [Clark 统计物理模拟](https://stp.clarku.edu/simulations/ising/ising2d/index.html) · [Illinois 二维伊辛](https://courses.grainger.illinois.edu/phys466/fa2018/2DIsing/IsingText.html) |
| P44 | 双生子与尺缩 | 4 光年，0.8c 往返。地球过 10 年，飞船过 6 年。掉头时对远方的同时判定从 1.8 换到 8.2 年，地球钟没跳。 | [Oregon State 双生子](https://sites.science.oregonstate.edu/coursewikis/GSR/book/gsr/twin.html) |
| P45 | 等效、潮汐与偏折 | 60 kg 物体在地面受支持力 588 N，在共同自由落下的秤上为 0。太阳边缘弱场偏折约 1.751″，完整偏折不能靠局部匀加速直接算。 | [Einstein Online](https://www.einstein-online.info/en/spotlight/equivalence_principle/) · [Rochester 潮汐力](https://www.pas.rochester.edu/~dmw/astr111/Lectures/Lect_17.pdf#page=26) · [Rutgers 光偏折](https://www.physics.rutgers.edu/~shapiro/617/genrel.pdf#page=77) |
| P46 | 黑洞圆轨道与红移 | 长度按 GM/c² 计，视界在 2，光子球在 3，稳定圆轨道边界在 6。托住半径 3 处的发光者，远方测得 z = √3−1。 | [Rochester 圆轨道](https://www.sas.rochester.edu/pas/assets/pdf/undergraduate/schwartzchil_geometry.pdf#page=6) · [Rochester 时钟与红移](https://www.pas.rochester.edu/~kdouglass/Classes/Astr142/lectures/09_lecture.pdf#page=14) |

P42 取 11 个截断动量态，固定各自化学势，0 K 用正温极限。玻色基态在 μ = 0 时留给粒子数约束。P43 小方格只显示一个有限样本，不能拿一次扫描定位无限系统临界点。P44 忽略掉头时长和引力。P45 潮汐演示只在小区域内把引力梯度视为常数，弱偏折另按引力半径与瞄准距离之比估算。P46 静止发光者和绕行物体分开，圆轨道稳定性由解析条件判断，未模拟坠落。两题取 [IAU B3 名义太阳质量参数](https://www.iau.org/common/Uploaded%20files/IAUGA2015-Resolution-B3-recommended-nominal-conversion.pdf#page=2)。秤上砝码沿用[原器材](../../src/client/lecture/art/physics/README.md)的 mass.webp，下缘落在秤盘，小球沿用程序绘制的球。其余为几何、轨道和计数图。
