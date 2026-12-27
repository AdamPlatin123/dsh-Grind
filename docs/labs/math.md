# 数学 · 盯住不变的东西

用 `physics` 放上模型，`tune` 带着同一组数走到下一步。`guess` 可用于切线和正弦。不需要学生预测时不传。坐标、系数和角度要从题面抄进参数，题型不同就用原有板书。常规函数作图仍用 `plot`，一般矩阵推导仍用 `derive`。进度条表示变化的参数或步骤，不代表实际秒数。

- 高斯消元固定左侧为 `[[2,1,1],[4,-6,0],[-2,7,2]]`。右侧取 `[5,-2,9]`，先把 R2 化为 `[0,-8,-2 | -12]`。再把 R3 化为 `[0,8,3 | 14]`，加新 R2 后得到 `[0,0,1 | 2]`。回代依次得 z=2、y=1、x=1。若题目左侧不同，不使用这个特例。
- 面积取样的 n、泰勒展开的 n 是整数。角度使用度，余弦近似单独使用弧度。特征向量图里的 A 是上三角矩阵，图外其他变换不能套入。
- 数学画面均由 SVG 和 KaTeX 计算生成。没有地形、照片或需要生图的物件。素材文件夹记录坐标和接点。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 割线逼近切线 Secant to tangent (`secant`)

两点重合以后，能把 0 除以 0 当斜率吗？

$f(x)=x^2$ · $\frac{(a+h)^2-a^2}{h}=2a+h\quad(h\ne0)$ · $f'(a)=\lim_{h\to0}(2a+h)=2a$

- 条件范围为切点横坐标 (point) -1.5–1.5，初始横向间隔 (stepX) -1–1。
- 读数为斜率 ，横向间隔 ，纵向变化 。只演示平方函数，图上横纵 1 格代表 1 个单位。进度表示间隔缩小，不是物理时间。 · `start` 两点起始位置、`half` 间隔减半、`near` 间隔剩 1%、`limit` 切线
- 根据 [OpenStax · 导数的定义](https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative)。

### 面积切分与黎曼和 Riemann sums (`riemann`)

切成很多条以后，每个小矩形的高度该取哪一点？

$f(x)=x^2,\quad\Delta x=b/n$ · $S_n=\sum_{i=0}^{n-1}[(i+s)\Delta x]^2\Delta x$ · $R_n-L_n=b^3/n,\quad\int_0^b x^2\,dx=b^3/3$

- 条件范围为最多几份 (parts) 2–64，区间右端 (endX) 0.5–4，取样位置 (sample) 0–1。
- 读数为矩形面积和 ，矩形个数 ，面积和减真值 ，曲线下面积 。在 [0,b] 等宽切分。s 是取样点在小区间的位置，0 取左端，1 取右端。面积用坐标单位的平方。 · `one` 1 份、`two` 2 份、`last` 最后一次切分
- 根据 [OpenStax · 近似面积](https://openstax.org/books/calculus-volume-1/pages/5-1-approximating-areas)。

### 单位圆与正弦曲线 Unit circle and sine (`sine`)

角越大，圆上的点就一直越高吗？

$P=(\cos\theta,\sin\theta)$ · $\sin^2\theta+\cos^2\theta=1$

- 条件范围为终点角度 (angle) 10–720 °。
- 读数为纵坐标 sin θ ，已转过 °，横坐标 cos θ 。半径为 1，横轴使用度，逆时针为正。曲线与圆共用竖直刻度。 · `deg90` 90°、`deg180` 180°、`deg270` 270°、`end` 转到终点
- 根据 [OpenStax · 单位圆](https://openstax.org/books/algebra-and-trigonometry/pages/7-3-unit-circle)。

### 高斯消元法 Gaussian elimination (`elimination`)

第二行的 4x 能消掉，等号右边的数可以不动吗？

$R_2\gets R_2-2R_1,\quad R_3\gets R_3+R_1$ · $R_3\gets R_3+R_2$

- 条件范围为第 1 行右侧 (rhsA) -20–20，第 2 行右侧 (rhsB) -20–20，第 3 行右侧 (rhsC) -20–20。
- 读数为这次改的行 ，解 z ，解 y ，解 x 。只用于给定系数的三元一次方程组。每行按 x、y、z、常数排列，右边可以单独调整，显示数会取近似值。 · `first` 消第 2 行的 x、`second` 消第 3 行的 x、`third` 消 y、`backZ` 先解 z、`backY` 再解 y、`end` 代回第 1 行
- 根据 [OpenStax · 三元一次消元](https://openstax.org/books/college-algebra/pages/7-2-systems-of-linear-equations-three-variables)。

### 矩阵变换与特征向量 Matrix action and eigenvectors (`eigen`)

特征向量一定朝原来的方向吗？

$A=\begin{pmatrix}a&b\\0&1\end{pmatrix},\quad Av=\lambda v$ · $A_s=(1-s)I+sA,\quad0\le s\le 1$

- 条件范围为横向倍数 (stretch) -2–2，水平剪切 (shear) -1.5–1.5，向量方向 (direction) -180–180 °。
- 读数为与原向量相比 ，新横坐标 ，新纵坐标 ，行列式 。输入为单位向量。中间帧取单位矩阵与目标矩阵的线性插值，只在终点判断目标矩阵的特征向量。 · `initial` 原平面、`zero` 压成一条线、`mapped` 目标矩阵
- 根据 [MIT · 特征向量与特征值](https://math.mit.edu/~gs/linearalgebra/ila5/linearalgebra5_6-1.pdf#page=2)。

### 复数相乘与旋转 Complex multiplication (`complex`)

乘一个模为 1 的复数，点还会动吗？

$r e^{i\theta}\,s e^{i\phi}=rs e^{i(\theta+\phi)}$

- 条件范围为原幅角 (start) -180–180 °，原来的模 (radius) 0.1–2，乘数幅角 (turn) -180–180 °，乘数的模 (factor) 0.1–2。
- 读数为累计角度 °，模 ，实部 ，虚部 。非零复数。界面输入度，计算先转弧度。中间取长度和角度的线性插值。累计幅角可相差整圈。 · `input` 原位置、`half` 转过一半、`product` 乘完
- 根据 [OpenStax · 复数的极形式](https://openstax.org/books/algebra-and-trigonometry-2e/pages/10-5-polar-form-of-complex-numbers)。

### 函数平移与伸缩 Function transformations (`transform`)

把函数括号里的 x 换成 2x，横向会变成原来的 2 倍吗？

$f(u)=u^2,\quad y=f(k(x-h))$ · $k(x-h)=u\ \Rightarrow\ x=h+u/k$

- 条件范围为括号内的倍数 (factor) 0.5–3，平移量 (shift) -2–2，原横坐标 u (original) -2–2。
- 读数为新横坐标 ，不变的高度 ，从顶点量的宽度倍数 。平方函数，k 为正。横纵刻度分别标出。动画从 k=1、h=0 过渡。 · `old` 变换前、`mid` 参数变到一半、`new` 变换后
- 根据 [OpenStax · 函数图像变换](https://openstax.org/books/college-algebra/pages/3-5-transformation-of-functions)。

### 圆周角与圆心角 Inscribed angles (`inscribed`)

顶点移动时，只要对着同一段弧，角也会跟着变吗？

$\angle APB=\tfrac{1}{2}\angle AOB$

- 条件范围为小弧的度数 (arc) 30–170 °，沿大弧走的比例 (travel) 0.1–1。
- 读数为圆周角 APB °，圆心角 AOB °，P 的方位 °。同一圆，A、B 固定，P 只走对面的大弧，离两端至少 12°。 · `start` 靠近 A、`half` 走了一半、`end` 终点
- 根据 [Dickinson · 圆周角与圆心角](https://blogs.dickinson.edu/playing-with-polygons/files/2022/09/About-Inscribed-Angles.pdf#page=1)。

### 余弦的泰勒展开 Taylor series for cosine (`taylor`)

在 0 附近贴得很准，离 0 远一点也一样准吗？

$P_{2n}(x)=\sum_{j=0}^n(-1)^j\frac{x^{2j}}{(2j)!}$ · $E=P_{2n}(x)-\cos x$

- 条件范围为非常数项数 n (pairs) 1–7，观察位置 (point) -3.2–3.2 rad。
- 读数为多项式减真值 ，近似值 ，最新一项 ，次数 。展开中心 0，用弧度。纵轴随次数调整以保留完整曲线，误差最多显示 6 位小数，显示 0 不保证恒等。 · `zero` 常数项、`second` 加二次项、`end` 最后一项
- 根据 [OpenStax · 泰勒级数](https://openstax.org/books/calculus-volume-2/pages/6-3-taylor-and-maclaurin-series)。
