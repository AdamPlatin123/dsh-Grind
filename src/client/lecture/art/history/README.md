# 历史 · 海陆轮廓、日历与证据

| 文件或组件 | 作用 | 投影和坐标 |
| --- | --- | --- |
| land.webp | 首次环球航行的定位图，无文字、疆界和航迹 | 1440 × 720。等距圆柱投影，x = 4 × (180 + 经度)，y = 4 × (90 − 纬度)。本初子午线和赤道相交于 (720,360) |
| coast-data.ts | 缺图时保留同源简化海岸 | 同投影，按 2° 合并相邻点，保留主要陆块。细小岛屿可能省略。港口点另按经纬度叠放 |
| Journey | 位置标记、示意连线、记录轴 | 纬度北正，经度东正。麦克坦岛按 (124°E, 10.3°N) 定位。太平洋两侧在 180° 处断开，曲线仅示意航段先后，记录没有提供每日船位。坐标只作大区定位，不画现代疆界、不假造古地图 |
| Dates | 4 条日期记录和预测 | 以所选起始日为 0，轴两端各留 42。将实际间隔与预测都换到同一尺度上 |
| Plains | 3 条材料汇合在风暴当日，法案另列 | 窄图会合点 (266,152)，宽图 (452,115)。虚线指当天触发，实线指先前背景。没有百分比权重 |

底图和简图由 [Natural Earth 1:110m Physical Vectors · Land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/) 4.0.0 的 [原始矢量数据](https://naturalearth.s3.amazonaws.com/110m_physical/ne_110m_land.zip) 计算。主要作者 Tom Patterson、Nathaniel Vaughn Kelso 及贡献者。[公有领域声明](https://www.naturalearthdata.com/about/terms-of-use/)。没有用生成图冒充史料，也没有取用其他照片。

重制时解压出 `ne_110m_land.shp`，执行 `node tools/lessons/labs/coast.mjs ne_110m_land.shp land.svg src/client/lecture/labs/coast-data.ts`。将生成的 SVG 按原尺寸透明栅格化，用 cwebp 无损压缩。宿主只为航行课加载这一张图，缺图时照常读记录和拖时间。其余图形为项目自写 SVG，随代码许可。
