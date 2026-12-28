# P36–P40 场、光路与光强

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P36 | 位移电流与短偶极子 | 板间没有电荷穿越仍有磁场。R = 5 cm、r = 2.5 cm，导线电流 1 A，圈内位移电流 0.25 A，B ≈ 2 µT。短偶极子远区轴上为 0，侧向最大。 | [LibreTexts 27.1](https://phys.libretexts.org/Courses/Fresno_City_College/Physics%3A_A_Foundation_for_Scientists_and_Engineers/27%3A_Electromagnetic_Waves/27.01%3A_Displacement_Current) · [UT Austin 电偶极辐射](https://farside.ph.utexas.edu/teaching/em/lectures/node95.html) |
| P37 | 电介质插入平行板 | 充到 10 V，介电常数取 4。断开后覆盖一半是 10 ÷ 2.5 = 4 V，插到底是 2.5 V。换接电源，全程保持 10 V。 | [OpenStax 8.4](https://openstax.org/books/university-physics-volume-2/pages/8-4-capacitor-with-a-dielectric) |
| P38 | 球差、色差与透镜组 | 单球面 R = 10 cm、n = 1.5，近轴交点 30 cm，入射高 8 cm 时约 24.95 cm。两片焦距 10 cm 的薄透镜贴合得 5 cm，分开 20 cm 反而出射平行。 | [Tatum 像差](https://phys.libretexts.org/Bookshelves/Optics/Geometric_Optics_%28Tatum%29/04%3A_Optical_Aberrations/4.01%3A_Introduction_to_Optical_Aberrations) · [MIT 2.71](https://ocw.mit.edu/courses/2-71-optics-spring-2014/29862d5e41cfb75fd5eabfa10cd53b2d_MIT2_71S14_HW_1_sols.pdf#page=9) |
| P39 | 激光起振与损耗 | 相对反转量 D = 0.8、寿命比 5 时，净增长率 5(0.8−1) = −1。泵浦为阈值 2 倍、有种子光时稳态 D = 1、光强 S = 1。 | [MIT 6.977 第 4 章](https://ocw.mit.edu/courses/6-977-ultrafast-optics-spring-2005/f806ff596f9bffb74003360e2c05c086_MIT6_977S05_textbook.pdf#page=136) |
| P40 | 全息片与光纤 | 样题取 3 个方向，保留 64/128 格，三个方向的振幅减半、强度各剩 1/4。另算光纤，芯与包层折射率 1.50、1.48，空气接收半角约 14.13°。 | [UMass 全息片](https://web.cs.umass.edu/publication/docs/1970/UM-CS-1970-001.pdf#page=11) · [BIET 导光](https://bietdvg.edu/media/department/PHY/data/learning-materials/Optical_fibers_and_dielectrics.pdf#page=2) |

圆板用均匀场准静态近似，短偶极子另算归一化的周期平均方向图。电介质侧与真空侧并联，忽略边缘场。透镜组用近轴矩阵，单球面直接按折射定律核对。激光按四能级近似的单模速率方程积分，另查半步长、无种子光暗解和非零稳态，不模拟真实器件参数。全息用一维、三条分立物光和参考波的离散算例，保留原始强度直接重构，另以逐格复数求和核对。半片留三峰是这个算例的结果，随意裁剪不保证保留所有视角。全部为程序绘制的场、光路和数据图，无新增插画文件。
