# 化学 · 画面与接点

`src/client/lecture/labs/chemistry.tsx` 以 SVG 叠加程序图形。左上角为原点，先列窄屏 400 × 400，再列宽屏 640 × 320。延用物理蓝色车身、灰色砝码的平涂与墨线，窄屏也能看清。程序图形为项目原创，随代码许可。独立器材图沿用项目 NOTICE 的插画条件，不另授商业授权。没有使用导师形象。

| 文件或组件 | 用于 | 连接位置 |
| --- | --- | --- |
| Count | 方程式配平 | 氧、氢列位于宽度的 17%、37%，目标中心在 73%。H 和 O 各自带字母，空位用虚线，剩余原子加圈 |
| Shape | 分子转动 | 中心 (200,159) / (218,147)，投影半径 121 / 115。虚线键在后方，视角不影响键角 |
| Equilibrium | 浓度扰动 | x 从 54 到右侧留 43，1 s 对应轴长的 1/4。A 用方块和实线，B 用圆点和虚线 |
| stand.webp | Titration，铁架台 | 248 × 431。夹头 (87,66)，支杆中心 x=22，底座上沿约 y=403。缩放时夹头对准滴定管轴线，烧杯底对准底座 |
| Titration | 滴定管、烧杯、液面、轨迹 | 铁架台左上 (9,71) / (32,39)，展示宽度 105 / 124。刻度和曲线另画。没有图片时显示 SVG 支架 |
| Decay | 一级反应 | x 从 68 到右侧留 31，横轴 12 s。虚线标在 2 个半衰期的位置 |

铁架台是唯一新位图，按需从本地载入，单课只带引用的部件。其他画面全要跟随数值变化。

## 制图记录

使用内置 imagegen 生成透明物件。按透明边缘裁切并压成 WebP。只作器材外观，数据由白板叠画。图片未取自第三方素材库，没有挪用导师形象。

### stand

A single real transparent sprite for a quiet hand-inked science textbook. A bare laboratory retort stand, a single upright slim blue grey steel rod positioned on the LEFT of a low broad horizontal cornflower blue #7CA0E8 metal base extending far right of the rod. Thin dark navy outlines. Blank, clean L silhouette on transparent. One horizontal tiny screw clamp near the top extends towards the right. Same family as a little ivory textbook laptop. No glass or beaker or test tube at all. Height 1.6 times the base width. Flat front view of equipment. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.
