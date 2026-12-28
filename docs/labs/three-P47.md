# P47–P52 干涉、测量与光谱

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| P47 | 谐振子叠加态 | 等权叠加 0、1 两态，初相位差 0。半周期后右半边概率从 1/2 + 1/√(2π) 降到 1/2 − 1/√(2π) ≈ 10.11%。同权的混合态一直是 50%。 | [Illinois 振子](https://courses.physics.illinois.edu/phys487/sp2010/486Lectures/lect09.pdf#page=3) · [多伦多大学 谐振子本征函数](https://www.math.toronto.edu/courses/apm346h1/20151/AK.html) |
| P48 | 氢原子概率云 | 1s 点密度在核处最高。算半径要乘球壳面积，径向密度在 1 a₀ 处最高，球内概率只有 1 − 5/e² ≈ 32.33%。640 次独立制备在这个种子下有 203 点落在球内。 | [Texas A&M 氢原子](https://sibor.physics.tamu.edu/wp-content/uploads/sites/15/2021/03/lecture_11-chapter7HydrogenAtom-1new.pdf#page=67) · [Purdue 轨道](https://web.ics.purdue.edu/~ibilion/www.zabaras.com/Courses/MAE715/LecturesPDF/MAE715-AngularMomentumAndTheHydrogenAtom.pdf#page=29) |
| P49 | 变分、微扰与散射截面 | 刚度提高 44%，原单位下真实基态 0.6，β = 1.2 取到它。二阶微扰为 0.5979，截断级数没有上界保证。另看经典硬球，b = R/2 时转过 120°，总截面 πR²。 | [MIT 8.06 变分原理](https://ocw.mit.edu/courses/8-06-quantum-physics-iii-spring-2016/d7ef4fca98220af90a64670c57eaf046_MIT8_06S16_chap1.pdf#page=4) · [俄勒冈大学 6.5 硬球散射](https://pages.uoregon.edu/dbelitz/teaching/lecture_notes/Mechanics%20%28DB%29/611_2_Lecture_Notes.pdf#page=115) |
| P50 | Bloch 球与退相干 | 从 +x 起步，T₂ = 2 μs，4 μs 转一周。横向只剩 e⁻²，测 x 得 + 的概率为 (1 + e⁻²)/2 ≈ 56.77%。单次只读到 1 个结果。 | [IBM Bloch 球](https://quantum.cloud.ibm.com/learning/en/courses/general-formulation-of-quantum-information/density-matrices/bloch-sphere) · [Maryland 横向弛豫](https://www.cs.umd.edu/~amchilds/teaching/w10/nmr.pdf#page=34) |
| P51 | 纠缠与 CHSH | 自旋单态取左 0°、90°，右 ±45°，四项合成的绝对值 2√2。任意右侧角度下，把右侧两种结果加起来，左侧读 + 的概率都为 50%，不能靠调右侧方向发信。 | [IBM CHSH](https://quantum.cloud.ibm.com/docs/en/tutorials/chsh-inequality) |
| P52 | 离散谱线与塞曼效应 | 1 T 下正常塞曼相邻频移约 13.996 GHz，沿磁场看，中间线权重降到 0，能级仍在。另看零场氢跃迁，3 → 2 真空波长约 656.47 nm。 | [NIST μB/h](https://physics.nist.gov/cgi-bin/cuu/Value?mubshhz%7Ccategory=elecmag_in) · [Toledo 塞曼效应](https://astro1.panet.utoledo.edu/~relling2/teach/4780/Appendix_XXVII_Zeeman_Effect_P_and_Dietz-2010_rje.pdf#page=14) · [UC Davis 氢谱](https://122.physics.ucdavis.edu/sites/default/files/files/Balmer%20Series/Balmer%20Series%20Guide%202017.pdf#page=9) |

P47 只取最低两态。P48 画三维抽样的投影，筛选用实际半径。P49 试探态为归一化高斯，能量以原振子的 ℏω₀ 计，级数只在收敛范围内用作近似。散射另取三维硬球在入射平面内的轨迹。P50 两个投影共用一根向量，时间点间按独立制备来解读，种子固定便于看概率门槛。P51 画理论概率，四对方向各要一批新粒子。P52 氢只取非相对论能级，正常塞曼另取等布居单重态跃迁，忽略高阶效应，线型由仪器响应展宽。图均由公式和抽样生成，无新增器材图。
