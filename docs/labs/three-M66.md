# 箭头的唯一性、根的对称与数值波动

| 编号 | 实验 | 容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M66 | 积、余积与拉回 | 能接上还不够。两个不同的点都投到 00，4 个要求中仅 3 个有唯一解。拉回用恒等和翻转，只要求 01、10。 | [Stacks Project 第 4 章](https://stacks.math.columbia.edu/download/book.pdf#page=41) · [UT Austin](https://web.ma.utexas.edu/users/gdavtor/notes/category_notes.pdf#page=14) |
| M67 | 五次方程与伽罗瓦群 | x⁵−4x+2 有 5 个复根含 3 个实根。共轭只交换 2 个根。导出列阶数 120→60→60。x⁵−1 也有 5 个根，阶数却是 4→1。 | [Columbia 第 20 讲](https://www.math.columbia.edu/~khovanov/ma2_fall/files/lect_20.pdf#page=3) |
| M68 | S₃ 表示和特征标 | 同一 3 循环的置换矩阵与分块矩阵看起来不同，迹都是 0。3 维置换表示的特征标是 (3,1,0)，重数 (1,0,1)。 | [Kamnitzer 讲义](https://www.math.toronto.edu/jkamnitz/courses/reptheory/reptheory.pdf#page=12) |
| M69 | 双覆盖与李括号 | 转过 360° 空间向量复原，旋量多出负号；和未转支路干涉时，同相出口概率 (1 + cos 180°)/2 = 0。转到 720° 后回到 1。 | [Rochester 双覆盖与李代数](https://www.sas.rochester.edu/pas/assets/pdf/undergraduate/su-2s_double_covering_of_so-3.pdf) |
| M70 | ζ 零点与素数幂 | x=8 处直接求和取 ln 420 + ½ ln 2，再减 8 得 −1.61317。取 4 对零点得 −1.70233，24 对得 −1.65332。有限拟合不能证明猜想。 | [显式公式](https://mathworld.wolfram.com/ExplicitFormula.html) · [NIST](https://dlmf.nist.gov/25.18) · [Clay](https://www.claymath.org/millennium/Riemann-Hypothesis/) |

M66 限于 Set。每个兼容值对都恰有一个原像，才能对任意来源集合逐点定义唯一箭头。两个带标记的单点做余积时，合并会丧失存在性，多出自由点会丧失唯一性。用二元目标逐一枚举。
M67 在有理数域上。对 x⁵−4x+2 用素数 2 的 Eisenstein 判别，三个变号区间和导数的两个实零点给出恰好三个实根。传递群阶被 5 整除，故含 5 循环。和复共轭的对换生成整个 S₅。程序以全部置换作等价编号，用二分和韦达关系求根，枚举交换子生成的子群。单位根对照按指数乘 2 模 5。
M68 3 个共轭类的大小是 1、3、2。用完整的特征标内积计算重数，部分和未必是整数。M69 用绕 z 的自旋向上态，参考臂等振幅同相。对小角 ε，以单位四元数算两次小旋转的群交换子 XYX⁻¹Y⁻¹。2q_z/ε² 对 XY、YX、XX 分别趋向 +1、−1、0。
M70 用 Euler–Maclaurin 和 8 项 Bernoulli 修正，实部 ½ 的直线上计算 32 个正虚部，用两套步长 0.1、0.037 寻找 Hardy Z 的变号并细化。结果差小于 5×10⁻¹⁴，改用 512 项复算，未舍入时 ζ 的模最大约 1.7×10⁻¹³，随代码保留小数点后 12 位。这里只列找到的数值零点，没有验证它们以外的零点。图以 x 为取样位置，比较素数幂求和与有限共轭对，减去相同的 x 以便看波动。
