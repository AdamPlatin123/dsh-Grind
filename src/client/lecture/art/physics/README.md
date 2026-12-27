# 物理实验的器材与图层

蓝色、茶色和暖木色对照 `78436ef` 的手绘器材。图像与题设无关。尺寸和接点以压缩后图片左上角为原点，x 向右，y 向下。课堂只向本地宿主要正在显示的零件，断图时保留下方的 SVG。保存课程只收这节课和勘误用到的图。

| 文件 | 用到的地方 | 接点（px） | 分工 |
| --- | --- | --- | --- |
| block.webp | 浮力的木块、水平弹簧的滑块 | 164 × 164，中心 (82,82)。弹簧接左中点 (0,82)，轨道接底部 (82,164) | 木纹正视。弹簧图按现有滑块压为 79 × 54。浮力图中高 10 cm，宽度示意 |
| mass.webp | 浮力的高密度物块 | 同上，中心 (82,82) | 冷灰金属外壳。材质纹理仅作识别，计算用题设密度 |
| cart.webp | 直线运动、碰撞 | 172 × 78，保险杠左右边缘 x = 0、172。两个轮心分别在 (42,84)、(130,84)，位于车身下沿之外 | 正视蓝车壳。程序写甲、乙和标线 |
| wheel.webp | 车轮和定滑轮 | 128 × 128，转轴 (64,64)，车轮接地点 (64,128)，滑轮侧面切点 (0,64)、(128,64) | 车轮按路程除以半径转动，转盘按绳长转动。滑轮架和绳单独用 SVG 画 |
| satellite.webp | 卫星圆轨道 | 228 × 39，仪器中心 (114,19.5) 放在轨道上 | 太阳翼跟星体刚性连接，整个星体只表示位置。向量、地球示意轮廓和半径另画 |

水槽、球心、力箭头、量角器、刻度、液面、受力点、斜线和伸缩的钢丝必须对齐，保留参数化图形。水面在大图 y = 110，窄图 y = 143。木块中心相对其移动，每米像素数分别为 156 / 0.23、199 / 0.23。弹簧左钩 x = 30，滑块端随位置变。

来源为本项目新生成的器材图，无外部照片或标志。本次未取得额外的第三方素材许可。沿用项目 NOTICE 的插画使用条件，未另行授予商业授权。导师形象仍只在导师位置，作者和许可见 NOTICE 与 src/client/ui/art/README.md。

## 制图记录

使用内置 imagegen 生成透明物件。按透明边缘裁切并压成 WebP。只作器材外观，数据由白板叠画。图片未取自第三方素材库，没有挪用导师形象。

### block

A single real transparent sprite for a quiet hand-inked science textbook. A single square broad flat front face of a small floating wooden experiment block. It completely fills a square silhouette with corners ever so slightly rounded. The wood is a pale honey tan with just three thin darker umber sweeping grain lines going left to right, one looping round a small oval knot. One narrow darker cut edge on the right with four diagonal hatch lines. No water, no top visible. Enclose the entire square with a dark ink contour. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.

### mass

A single real transparent sprite for a quiet hand-inked science textbook. Perfectly square front plate of a plain steel block, single shape with a tiny rounded corner radius, matte very light cool blue-grey front face with a flat narrow darker slate edge along the right, four tiny recessed slotted screw heads at the corners, one fine pale diagonal scuff. It is completely flat against the picture plane, no top or sides visible. A continuous dark ink outline encloses it. No extraneous hardware. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.

## 制图记录

使用内置 imagegen 生成透明物件。按透明边缘裁切并压成 WebP。只作器材外观，数据由白板叠画。图片未取自第三方素材库，没有挪用导师形象。

### cart

A single real transparent sprite for a quiet hand-inked science textbook. A single squat horizontal rectangular CHASSIS ONLY of a high-school science lab collision trolley in absolute side view, 2.2 times as wide as tall. A light desaturated pastel cornflower blue enamel slab, narrow cobalt stripe #4D6BFE at its very bottom, subtle small dark metal fasteners at left and right, one continuous thin dark bumper base protruding slightly each end. Empty blank front face. Wheels will be added separately. No wheels, no axles, no axle cutouts, no writing, no track. Strict horizontal flat bottom edge. Show just the rectangle in isolation. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.

### wheel

A single real transparent sprite for a quiet hand-inked science textbook. One single perfectly circular wheel of a laboratory trolley viewed broadside from the axle end, a precise flat concentric circle. Dark charcoal ink rim, pale cold grey wheel face with exactly three bold navy blue spokes from a small dark central hub to the rim, spaced at 120 degrees. The hub must be exactly the centre. A flat spare part. No perspective, no oval, no vehicle, no background. No screws or tread patterns. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.

### satellite

A single real transparent sprite for a quiet hand-inked science textbook. Tiny research satellite viewed directly face-on, strongly horizontal silhouette with total width 3 times height. A short pale cream box for a central bus spans one third of the width, one small grey circular instrument centered on that bus. Two identical broad royal blue #4D6BFE flat solar arrays extending strictly horizontally left and right with 3 thin pale vertical separators each. No antenna, no details outside the silhouette. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.
