# 计算机 · 画面与接点

`src/client/lecture/labs/computer.tsx` 中每个组件生成自己的 SVG 场景和标记，使用 400 × 400 和 640 × 320 两种画布。数字、箭头、拖点和数据传播位置都由程序计算。坐标以左上角为原点。自制代码与程序图形按项目代码许可，位图沿用项目 NOTICE 的插画使用条件，未另行授予商业授权。导师形象不在实验图中。

| 文件或组件 | 哪儿用 | 接点 |
| --- | --- | --- |
| Sort | 冒泡排序 | 下边线 y=292 / 233。两侧各留 20，再等分 5 格。柱顶改原数，三角跟随同一项 |
| Frames | 阶乘 | 栈底 (119,300) / (211,238)。栈顶随每次进出移动 |
| Network | 图搜索 | 从 (55,48) / (79,48) 起，横距 94 / 103，纵距 76。边两端为顶点中心 |
| Pointers | 链表 | 原链 y=104 / 87，X 在 y=256 / 210。箭头指向下个节点外缘，自环另走曲线 |
| terminal.webp | RoundTrip 的请求端，正面笔记本 | 192 × 130。右侧中央 (192,65)，接线另留 7 单位。屏幕不承担数据 |
| server.webp | RoundTrip 的回复端，正面服务器 | 98 × 159。左侧中央 (0,79.5)，接线另留 19 单位。蓝色面板配米白机壳 |

先看正面笔记本，与物理的蓝色车身、暖木色物块同样使用深色轮廓和平涂，再定服务器。预览见离线页中的「网络请求的往返时延」。正式课堂按需取本地图片，单课文件仅带相应设备。设备下面有 SVG 外壳，丢图仍可读传播过程。

## 制图记录

使用内置 imagegen 生成透明物件。按透明边缘裁切并压成 WebP。只作器材外观，数据由白板叠画。图片未取自第三方素材库，没有挪用导师形象。

### terminal

A single real transparent sprite for a quiet hand-inked science textbook. A small librarian's laptop shown directly from its keyboard side, open screen clear matte light cornflower blue #99B7ED with absolutely no content, a broad ivory case with blue-black contour, and one thin low horizontal keyboard base with two fine lines. Compact silhouette, nearly square aspect ratio 1.4:1, displayed at just 60 pixels. Scientifically plain neutral front view. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.

### server

A single real transparent sprite for a quiet hand-inked science textbook. One compact box-shaped computer server seen exactly from front. A slightly taller than wide ivory rectangle with gently rounded corners and dark ink edge. Just two horizontal pale blue drive bays in the upper half and a small group of three round air-holes lower down, plain body, no lights or glowing details. All details big enough to read at 48 pixels. Same family as a blue-screen laptop with ivory case. Perfect orthographic front elevation, flat and straight edges, center, no perspective. One isolated object, centered on transparent background, no floor or shadow. Drawn with extremely economical slightly imperfect near-black dark navy #242B38 ink contours, supple clean slightly dry linework 2.2% of the object's height, flat gouache fill, limited palette, broad unshaded areas. Almost diagrammatic, thoughtfully hand drawn for small sizes, no texture noise, no decorative props or accessories. No 3D rendering, gloss, gradient, kawaii, faces. Absolutely NO text, numerals, arrow, symbol, lettering, ticks, logos or watermark.
