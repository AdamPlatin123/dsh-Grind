# 地理天文 · 在不同视角之间对同一个量

- 四季图表示太阳与当地正午剖面的相对角度。地轴在空间中的朝向没有每半年翻一次。北纬 40° 的 6 月至日，几何白昼约 14.84 小时。南纬 40° 同日约 9.16 小时。实际日出日落还要考虑折射、地形等。
- 月相的两个视图共用一个相对转角。理想上弦与下弦都是 50% 亮。北朝上时，前者亮在右边，后者亮在左边。切换南朝上只是把观察画面转 180°。
- 等高线是自拟山丘的精确等值线。每个蓝点在俯视图和剖面都能对上。地形不是航测数据。抬高视角只是改变投影，坡度按未放大的实际水平距离和高差判断。
- 地方平太阳时用 360° 对应 24 h。东经 30° 比 0° 快 2 h，西经 30° 慢 2 h。日期提示只相对 0° 所在的日子计算。
- 月食的图把月球半径作为 1 R，本影半径近似为 2.6 R。两中心距达到 3.6 R 才外切，进入 1.6 R 以内时月面全在本影。两圆局部相交时用扇形面积减三角形面积，偏离 2 R 时最深遮住约 83.22% 的月面面积。此值不是天文食分，也不预报实际月食。

天体均为几何示意，未使用或生成观测照片。月相用 `moonPhase`，保留 `phase` 给旧课的熔化和沸腾实验。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。练习数据为自拟，资料用于核对原理。

### 地轴倾斜、四季与昼长 Axial tilt, seasons and daylight (`seasons`)

北半球白天最长那天，南半球也一样吗？

$\sin\delta=\sin\varepsilon\sin L$ · $D=\frac{24}{\pi}\arccos\big(\operatorname{clip}(-\tan\phi\tan\delta,-1,1)\big)$ · $h=90^\circ-|\phi-\delta|$

- 条件范围为纬度（北为正） (lat) -80–80 °，地轴倾角 (tilt) 0–30 °。
- 读数为白昼 h，黑夜 h，正午太阳高度 °，直射点纬度 °。球形地球、匀速圆轨道，春分黄经为 0°。以太阳中心到地平线为界，忽略折射和太阳半径。截面里倾的是直射点与赤道的相对方向。 · `march` 3 月分点、`june` 6 月至点、`september` 9 月分点、`december` 12 月至点、`year` 次年分点
- 根据 [NASA · 四季和地轴倾斜](https://science.nasa.gov/helio-and-you-seasons-on-earth-mars-and-beyond/) · [University of Washington · 太阳高度的几何关系](https://atmos.washington.edu/~sgw/ATMS321/orbit.pdf#page=15) · [NOAA · 太阳几何和时角](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF#page=1)。

### 月相与朔望月 Moon phases and the synodic month (`moonPhase`)

上弦月缺了半边，是地球挡住光了吗？

$\theta=2\pi t/T,\quad f=(1-\cos\theta)/2$

- 条件范围为月面朝向 (up) 0–1，朔望月长度 (cycle) 29–30 d。
- 读数为月面可见亮部 %，月龄 d，相对转角 °。理想圆轨道匀速转过相对太阳的角度，太阳光平行，忽略距离变化和轨道倾角。北朝上时上弦右侧亮。月龄与周期都用日。 · `new` 新月、`first` 上弦、`full` 满月、`last` 下弦、`next` 下一次新月
- 根据 [NASA · 月相](https://science.nasa.gov/moon/moon-phases/)。

### 等高线与地形剖面 Contour lines and topographic profiles (`contours`)

同一幅图上，等高线越挤，那里的海拔就越高吗？

$z=H\exp[-(x/a)^2-(y/0.75)^2]$ · $(x/a)^2+(y/0.75)^2=\ln(H/z)$

- 条件范围为东西尺度 (width) 0.35–1 km，峰高 (height) 200–1200 m，视角 (tilt) 0–60 °。
- 读数为剖面最高处 m，等高距 m，距中心向北 km。高程用 m，平面用 km。四条线依次为峰高的 20%、40%、60%、80%。正交投影，线框透明，剖面纵轴固定为 0 至 1,200 m。 · `south` 南坡、`ridge` 穿过山顶、`north` 北坡
- 根据 [USGS · 等高线与地形图](https://www.usgs.gov/faqs/what-a-topographic-map) · [USGS · 地形符号](https://www.usgs.gov/ngp-standards-and-specifications/100k-ondemand-topo-cartographic-specifications-map-symbol-guide)。

### 经度和地方平太阳时 Longitude and local mean solar time (`longitude`)

向东走 30°，当地的太阳时比原来快几个小时？

$\Delta t=\lambda/15^\circ\;\mathrm{h}$ · $t_{\rm local}=(t_0+\Delta t)\bmod 24$

- 条件范围为经度（东为正） (east) -180–180 °。
- 读数为相对 0° 的时差 h，地方平太阳时 ，0° 地方时 。匀速自转、平太阳位于赤道平面。用小时计算，在表盘上显示到分钟。经度以 0° 为基准，东正西负。忽略均时差和民用时区。 · `local` 当地正午、`base` 0° 正午、`midnight` 当地子夜
- 根据 [US Naval Observatory · 平太阳和地方时](https://aa.usno.navy.mil/faq/eqtime) · [NOAA · 经度](https://oceanservice.noaa.gov/facts/longitude.html) · [National Geographic · 本初子午线](https://education.nationalgeographic.org/resource/prime-meridian/)。

### 满月与月食 Full moon and lunar eclipse (`eclipse`)

到了满月，月球就一定穿过地球的本影吗？

$R_{\rm u}=2.6R,\quad d=\sqrt{x^2+y^2}$ · $d\le1.6R\Longrightarrow\text{totality}$

- 条件范围为轨道偏离影心 (offset) -4–4 R。
- 读数为月面进入本影的面积 %，位置 ，两圆心距离 R。满月附近用直线近似视轨迹。平均距离下本影半径近似取月球半径的 2.6 倍，面积按两圆交叠计算。颜色只标示遮挡，不模拟亮度。 · `nearest` 离影心最近
- 根据 [Ohio State University · 地球本影大小](https://www.astronomy.ohio-state.edu/thompson.1847/161/eclipses.html) · [NASA · 月食条件](https://science.nasa.gov/moon/eclipses/)。
