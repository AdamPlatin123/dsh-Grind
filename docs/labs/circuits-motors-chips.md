# 电路、电机和芯片 21 个实验

0.4.0 加的。图上的位置和读数都按下面的公式算，写在「假设」里的情况以外就不适用，导师会换成别的画法。

另外还有一种题目用的直流电路图，不算在这里面：电源、电阻、定阻灯泡、开关、电流表和电压表随便接，读数按节点电压法解出来，电表是理想的。

## 电路

### RC 半途换路

```math
U_*=U_s(1-e^{-t_s/(R_1 C)})
```

```math
U_C(t\ge t_s)=U_*e^{-(t-t_s)/(R_2 C)}
```

```math
i_-=(U_s-U_*)/R_1\;(t_s>0),\quad i_+=-U_*/R_2
```

假设：初始未充电。A 接直流电源经 R₁ 充电，B 断开电源经 R₂ 放电。理想瞬时换路，不计漏电。电流流入上板为正，换路当刻取 B 路值。观察窗 4 s。

资料：MIT Circuits, Recitation 6, Capacitors and 1st order dynamic circuits (p. 2)，Georgia Tech Physics Book, RC Circuit

### 交流串联相量与有效值

```math
U=I\sqrt{R^2+(X_L-X_C)^2}
```

```math
u=u_R+u_L+u_C=\sqrt{2}U\cos(\omega t+\varphi)
```

```math
\tan\varphi=(X_L-X_C)/R
```

假设：单相正弦稳态，理想串联 RLC。电抗为零表示该元件被短接。电流有效值给定，调电抗时相应改变电源幅值。电抗均是题设频率下的数值，改频率但保持电抗时，等效 L、C 随之调整。时间从电流正峰开始。

资料：OpenStax University Physics 2, 15.2–15.3，Simple AC Circuits and RLC Series Circuits with AC

### 同相运放与限幅

```math
G=1+R_f/R_g,\quad V_o=\max(-L,\min(L,GV_i))
```

```math
V_-=\frac{R_g V_o}{R_f+R_g}
```

假设：同相负反馈，开环增益和输入电阻取无穷大，输出限值对称。忽略共模范围、输出电流限制和动态效应。从零扫描至设定输入。

资料：MIT 6.310 Prelab 5, Non-inverting amplifier，HMC E84 Operational Amplifier, saturation rails，ideal static limit

### 二极管与负载线

```math
I_D=I_S(e^{V_D/V_T}-1),\quad V_T=k_BT/q
```

```math
I_D=(V_s-V_D)/R
```

假设：恒温 300 K，肖克利方程，理想因子 1。电源从零缓慢升到设定值。只看正向稳态，忽略串联寄生电阻、击穿和自热。

资料：USC Introduction to Electrical Engineering ch. 2, diode and series resistor，Anoka-Ramsey ENGR 2219 Load Line Analysis of a Diode

### CMOS 反相器

```math
I_n(V_{in},V_o)=|I_p(V_{DD}-V_{in},V_{DD}-V_o)|
```

```math
V_o(V_M)=V_M
```

假设：缓慢扫输入，空载稳态，衬底各接源极。Level 1 平方律，βn = 1 mA/V²，λ = 0.05 V⁻¹。忽略亚阈值漏电和电容。VM 不代表噪声容限。

资料：MIT 6.012 Lecture 13 CMOS transfer curve，HSPICE MOSFET Models, Level 1 IDS

## 电机

### 直流电机的电刷换向

```math
F_{P,y}=NB\ell I_P,\quad x_P=r\cos\theta
```

```math
T_z=x_P F_{P,y}+x_Q F_{Q,y}=2x_P F_{P,y}
```

假设：单线圈、两极、匀强横向磁场。外力带动每秒一圈，给定电流，忽略电感、刷宽和摩擦。电刷恰对绝缘缝时瞬时开路。滑环直连保持线圈接线不变。只求电磁转矩。

资料：MIT 6.685 Electric Machines, notes 6 sec. 1.3，OpenStax Physics 20.2, torque on a loop.

### 异步电机负载与转差

```math
n_s=\frac{60 f}{p},\qquad s=\frac{n_s-n}{n_s}
```

```math
s\simeq s_0+(s_N-s_0)\frac{T_L}{T_N}
```

```math
\theta_m=\frac{\theta_e}{p},\qquad \Delta\theta_m=s\,\theta_m
```

假设：三相对称，正相序。各组按固定电压、频率下空载到额定的两个点近似小转差稳态。改条件表示另一工况，标记从对齐开始。不外推到启动、加速、堵转或过载。空载零转差只对应理想无损极限。

资料：University of Utah ECE 5670/6670 Lab 8, Torque Curves of Induction Motors (p. 2)，ECE 3600, Induction Motors (p. 3)

### 异步电机启动、带载与失速

```math
s=1-\frac{n}{1500},\quad T_e=\frac{2T_b s s_b}{s^2+s_b^2},\quad s_b=0.25
```

```math
T_b=20(U/U_N)^2\ \mathrm{N\,m},\quad J\dot\omega=T_e-T_L\quad(\omega>0)
```

假设：三相对称、50 Hz、两极对，忽略定子电阻和机械损耗。用准稳态转矩曲线积分机械运动，不含合闸电磁暂态。临界转差率 0.25，额定电压下峰值 20 N·m。单向恒转矩制动，停住后静摩擦按需抵消驱动转矩。

资料：MIT 6.685 Electric Machines, notes 10 pp. 2–3，University of Illinois ECE 431 manual, induction motor torque and mechanical dynamics.

### 同步电机的励磁与负载角

```math
n_s=\frac{60f}{p},\qquad \delta_e=p\,\delta_m
```

```math
T_e=T_{\max}\sin\delta_e,\qquad T_{\max}=\frac{3p\,\psi_s\psi_f}{2L_s}
```

假设：三相隐极同步电动机，固定供电电压与频率，忽略电阻、磁饱和和损耗。峰值磁链 ψₛ = 0.4 Wb，ψf 的 100% 为 0.25 Wb，Ls = 15 mH。励磁可调，永磁机取定值。只比各组同步稳态，取上升支，峰顶单列。不模拟起动或失步过程。

资料：MIT 6.685 Electric Machines, notes 4 sec. 6.1, round rotor power angle. Positive motor lag and peak phase quantities.

### 两相步进电机的步序与反转

```math
\Delta\theta_m=\frac{\Delta\theta_e}{p},\quad |\Delta\theta_e|=90^\circ\ \text{or}\ 45^\circ
```

```math
\theta_m-\theta_{m0}=(k_+-k_-)\,|\Delta\theta_m|
```

假设：理想两相永磁步进电机，正交绕组相差 90° 电角，通电相为 ±1 A。每个脉冲后直接显示最近的稳定位置，忽略惯性、负载、失步和电流建立过程。初始保持不计作一步。双相整步从 45° 电角起算。

资料：Microchip AN907, Stepping Motors Fundamentals, examples 2–4，AN1307, full and half stepping (p. 3).

### 无刷直流电机的六步换相

```math
i_\alpha=i_A,\qquad i_\beta=\frac{i_B-i_C}{\sqrt3}
```

```math
P_e=e_Ai_A+e_Bi_B+e_Ci_C,\qquad T_e=\frac{P_e}{\omega_m},\quad \theta_e=p\theta_m
```

假设：星形绕组、三线制，外力维持恒速，每电周期 20 ms。理想梯形相反电势相差 120°，开关瞬时切换，导通电流给定，不计 PWM、二极管续流和换相重叠。所测反电势相对电机星点，非对母线地。A、B、C 相轴为 0°、120°、240°，电流矢量只表示基波，方向图按其幅值归一。

资料：Microchip AN885, Commutation Sequence and Six-Step Commutation 14.5.1，MIT 6.685, notes 7, power conversion.

### FOC 磁场定向与电流投影

```math
\theta_e=p\theta_m,\quad i_d+j i_q=(i_d^*+j i_q^*)e^{j\varepsilon}
```

```math
i_\alpha+j i_\beta=(i_d+j i_q)e^{j\theta_e}
```

```math
i_A=i_\alpha,\quad i_{B,C}=\frac{-i_\alpha\pm\sqrt3\,i_\beta}{2}
```

```math
\psi_d=\psi_m+Li_d,\quad \psi_q=Li_q,\quad T_e=\tfrac32 p\,\psi_m i_q
```

假设：表贴永磁同步机，Ld = Lq = 10 mH，永磁磁链 100 mWb。固定转速，三相平衡，幅值不变变换，A、B、C 相轴为 0°、120°、240°。理想跟踪估计坐标系的电流指令；忽略饱和、限流、电压上限与控制环暂态。

资料：Microchip AN2590, Park transform and surface PM machines，Microchip FOC, Clarke transform，MathWorks PMSM Torque Estimator.

## 半导体和芯片

### 硅掺杂与费米能级

```math
n-p=N_D-N_A,\quad np=n_i^2
```

```math
E_F-E_i=kT\ln(n/n_i)
```

假设：均匀硅，300 K 热平衡，浅杂质完全电离，非简并。取 ni = 10¹⁰ cm⁻³，Ei 近似在 1.12 eV 禁带中央。逐个比较平衡样本，接近等量处放慢。

资料：MIT 6.012 Lecture 1, compensated silicon，C. Hu, Modern Semiconductor Devices, ch. 1.8–1.9

### PN 结的耗尽区与电场

```math
V_{bi}=V_T\ln(N_A N_D/n_i^2)
```

```math
N_A x_p=N_D x_n
```

```math
W^2=\frac{2\varepsilon_s}{q}(\frac1{N_A}+\frac1{N_D})(V_{bi}-V_a)
```

```math
E(0)=-2(V_{bi}-V_a)/W
```

假设：300 K 硅突变结，ni = 10¹⁰ cm⁻³，相对介电常数 11.7。耗尽近似，低注入，外加电压落在结区。忽略复合、串联电阻与击穿。以 p 到 n 为正电流方向。

资料：MIT 6.012 Lectures 4–6，C. Hu, Modern Semiconductor Devices, ch. 4

### nMOS 沟道与夹断

```math
U=\max(V_{GS}-V_T,0),\quad v=\min(U,V_{DS})
```

```math
K=\mu_n C_{ox}W/L,\quad I_D=Kv(U-v/2)
```

```math
|Q_i(x)|=C_{ox}\sqrt{U^2-\frac{2I_D}{K}\frac{x}{L}}
```

假设：长沟道渐变沟道近似，体源短接，μn = 500 cm²/(V·s)，Cox = 0.2 μF/cm²。忽略亚阈值电流、体效应和沟道长度调制。先升栅压，再升漏压。截面为示意。

资料：MIT 6.012 Lectures 10–11, gradual channel approximation，C. Hu, Modern Semiconductor Devices, ch. 6

### NPN 三极管与直流负载线

```math
V_{CE}=V_{CC}-I_C R_C
```

```math
I_{\rm lim}=\frac{V_{CC}-V_{CE(\rm sat)}}{R_C}
```

```math
I_C=\min(\beta I_B, I_{\rm lim}),\quad I_E=I_C+I_B
```

假设：直流分段近似，发射极接地，理想基极电流驱动，放大区 β 恒定，饱和时 VCE 固定为 0.2 V。忽略漏电、厄利效应和开关延迟。剖面不按比例。

资料：MIT 6.012 Lecture 7，HMC E84 ch. 4, DC operating point，UCSD Physics 124 Lecture 5, switching

### CMOS 与非门和或非门

```math
Y_{\rm NAND}=\overline{A\cdot B}
```

```math
Y_{\rm NOR}=\overline{A+B}
```

```math
V_Y=YV_{DD}
```

假设：互补静态 CMOS，理想开关，0 接地、1 接 VDD。只比较空载稳态，忽略泄漏、切换延迟和短时贯通电流。每步只换一位输入，终点回到题设。

资料：MIT 6.004 3.1, complementary pullups and pulldowns，MIT 6.012 Lecture 14, digital CMOS

### 光刻对准与刻蚀

```math
d=\min(d_{\rm set},h),\quad W_{\rm Cu}=\begin{cases}|M\cap O|&d=h\\0&d<h\end{cases}
```

假设：晶圆上投影尺寸。理想二值曝光、完全显影、垂直刻蚀，底面完全停刻。忽略光学模糊、胶损耗和侧蚀。时间只表示顺序。

资料：ASML，Six crucial steps in semiconductor manufacturing，<https://www.asml.com/en/company/stories/2021/semiconductor-manufacturing-process-steps>

### 芯片的金属层与过孔

```math
I=\frac{V_{DD}}{R_A+R_B},\quad V_Y=IR_B
```

假设：理想过孔与金属。A 接电源，B 接地，各串电阻。Z 为高阻输入，≤0.3 VDD 读 0，≥0.7 VDD 读 1，中间为 X，悬空记 Z。只算直流。

资料：WVU EE 551，Graham，Analog Layout, contacts and vias，<https://community.wvu.edu/~dwgraham/classes/ee551/slides/analog_layout.pdf#page=16>

### 片上互连与 RC 延迟

```math
R_w=R_\square\frac Lw,\quad C_w=c'L
```

```math
\tau=(R_d+R_w)(C_L+C_w),\quad t_{50}=\tau\ln 2
```

```math
V_o=V_{DD}(1-e^{-t/\tau})
```

假设：理想阶跃，单段集总 RC，全部电容集中在末端，单位长度电容给定。忽略电感、漏电和耦合。用来比较趋势，实际长线要按分布参数求解。

资料：University of Michigan EECS 427, Lecture 3，Lumped and distributed interconnect models，<https://www.eecs.umich.edu/courses/eecs427/w07/lecture3.pdf>

### 建立与保持裕量

```math
S_h=t_{\rm early}-s-t_h
```

```math
S_s=T+s-t_s-t_{\rm late}
```

假设：同源上升沿寄存器。偏斜 s = 接收时刻 − 发射时刻，早晚数据都含 clk→Q。忽略抖动。负裕量表示不保证采对，0 为理想边界。

资料：MIT 6.004，Computation Structures，Dynamic discipline and register timing，<https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c5/c5s1/>
