# 物理实验的计算约定

条件名、范围、单位、默认值以 `src/model/lecture/physics` 下的模型为准。`study.ts` 中有对应的公式、限制和常见误解。传值范围外会退回讲稿并报错。图示缩放不改变读数。

| 实验 | 学生可能先这样想 | 用图检验 | 限制 |
| --- | --- | --- | --- |
| 浮力 Buoyancy | 越往下压，浮力一定越大 | 拖到半浸、全浸和更深处各松一次。取体积 1 L，液体密度 1000 kg/m³，g = 10 N/kg，蓝线起点依次是 5、10、10 N。再对比密度 600 和 900，稳定时中心高度为 −1 和 −4 cm | 宽槽、恒定水位、10 cm 高的直立等截面物块、透水网架。F浮 = ρ液gV排，F阻 = −10ρ液Vv，V 用 m³。阻力系数 10 s⁻¹ 仅定示范节奏。液面为 0，向上为正，松手中心高度 −18 到 +5 cm。部分浸入阶段半隐式分步，全浸时加速求过界时间，平衡处位置误差低于 10⁻⁸ m 且速度低于 10⁻⁷ m/s 或触底才揭晓。网架从下方只能推不能拉 |
| 抛体 Projectile motion | 到最高点就停了，或两次图像同宽就是同射程 | A、B 用同一尺。无空气阻力时 x = v₀t cos θ，y = h + v₀t sin θ − gt²/2。速度箭头和图线同一时刻取值。20 m 高平抛、初速 20 m/s，g = 10 m/s²，2 s 后落在 40 m | 地面水平，初速向前上方，球心作质点算至第一次触地。对比中较早落地的一条停在触地瞬间，读数是触地前的速度 |
| 弹簧 Spring oscillator | 恢复原长就静止 | ω = √(k/m)，x = A cos ωt，v = −Aω sin ωt，F = −kx。0.2 kg、20 N/m、0.6 m 时，¼ 周期处速率为 6 m/s，½ 周期处 x = −0.6 m，速率为 0。三行纵轴分开标单位 | 水平无摩擦，轻弹簧，在线性范围，从静止开始。左侧压缩时从半周期开始。图上的弹簧圈数示意 |

## 对照资料

[液体与浮力](https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_%28OpenStax%29/Book%3A_University_Physics_I_-_Mechanics_Sound_Oscillations_and_Waves_%28OpenStax%29/14%3A_Fluid_Mechanics/14.S%3A_Fluid_Mechanics_%28Summary%29) · [抛体运动](https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_%28OpenStax%29/Book%3A_University_Physics_I_-_Mechanics_Sound_Oscillations_and_Waves_%28OpenStax%29/04%3A_Motion_in_Two_and_Three_Dimensions/4.04%3A_Projectile_Motion) · [简谐运动](https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_%28OpenStax%29/Book%3A_University_Physics_I_-_Mechanics_Sound_Oscillations_and_Waves_%28OpenStax%29/15%3A_Oscillations/15.S%3A_Oscillations_%28Summary%29) · [线性阻力与二阶方程](https://math.libretexts.org/Bookshelves/Calculus/Calculus_%28OpenStax%29/17%3A_Second-Order_Differential_Equations/17.03%3A_Applications_of_Second-Order_Differential_Equations)。以上链接是 OpenStax 教材的 LibreTexts 版。拖动范围、模拟阻力系数和停稳阈值是本项目的模型选择，不是实测数据。实验只用计算值，没有从资料中取图。
