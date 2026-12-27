# 历史 · 让记录对得上人、地点和时间

只处理列出的案例。参看上课前写的《第 7 轮先读做法和资料》。学生拖动的是记录、日历，或选择先看哪份材料。不要给虚线读出航速，也不要把一张因果图当作历史的全部解释。

- **环球航行**从塞维利亚启程，展示南美南端海峡、麦克坦岛、马鲁古群岛、圣卢卡尔和返回塞维利亚的记录。船队与麦哲伦共用日历，后者的个人记录止于 1521 年 4 月 27 日。海峡通过期只写 1520 年 10–11 月。菲律宾纪念碑与基金会对于埃尔卡诺的船长任期表述有出入。麦克坦事件日取纪念碑，1521 年 9 月的任命时间按埃尔卡诺基金会年表。课上不说他从麦哲伦身亡当日即已接任。地图没有政治边界。
- **1945 年投降时间线**只看兰斯签署、柏林签署、日本广播、日本签署 4 条记录。柏林按美国国家档案馆列出的当地签署日期。它不排斥其他地区采用不同纪念日。广播距日本正式签字 18 个日历日。当天算 0，间隔从第二天开始数，单位 d。时间条平分的是所选起点到 9 月 2 日的日历天数。from = 0、1、2 依次从 5 月 7 日、5 月 8 日、8 月 15 日起算。
- **黑风暴**只对照开垦与水土保持、干旱、冷锋和立法。立法隔了 13 天。镜头从一类证据切到另一类时只收起材料，不取消历史事件。风暴前只列较早的 2 段干旱，不把整个 1930 年代写成一场连续干旱。lens = 0 看全部，1–4 分别看上述 4 类。

## 逐项核对

题设按下列单位传入，滑块步长仅供手动调节。整数数量的限制按各模型说明。图线、箭头、导师回执和时间条在同一时刻取同一组数。下表中的关键时刻以默认条件列举，改条件后重算。标成示意的运动不能用来量时。事件依据以下机构的档案和年表，编号与图形布局由程序给出。

### 麦哲伦与首次环球航行 Magellan and the first circumnavigation (`voyage`)

维多利亚号回到塞维利亚时，麦哲伦也在船上吗？

$i_{\rm fleet}=i,\qquad i_{\rm Magellan}=\min(i,2),\quad i=0,\dots,5$

- 条件范围为跟着谁 (follow) 0–1。
- 读数为最后到达 ，所看日期 ，当地记录 。选了 6 条记录。地点为近似位置，间距不代表时长。现代海岸线仅供定位，不画疆界。 · `passage` 过海峡、`mactan` 麦克坦岛、`port` 返港、`home` 回起点
- 根据 [西班牙海军](https://armada.defensa.gob.es/ArmadaPortal/page/Portal/ArmadaEspannola/conocenosnoticias/prefLang-en/00noticias--2019--08--NT-094-NAVY-CELEB-500-en?_pageAction=selectItem&_pageNum=40&_selectedNodeID=3937097&paramNo=000000) · [智利国家图书馆](https://www.memoriachilena.gob.cl/602/w3-article-95895.html) · [菲律宾国家历史委员会](https://philhistoricsites.nhcp.gov.ph/registry_database/ferdinand-magellans-death/) · [埃尔卡诺基金会专题](https://artsandculture.google.com/story/gAUBxpmE6qJTIA) · [Natural Earth 海陆数据](https://www.naturalearthdata.com/downloads/110m-physical-vectors/) · [公有领域说明](https://www.naturalearthdata.com/about/terms-of-use/)。

### 1945 年投降时间线 Surrender dates in 1945 (`surrender`)

广播终战诏书和在投降书上签字，隔了几天？

$\Delta d=d_{\rm now}-d_0$

- 条件范围为从哪天数 (from) 0–2。
- 读数为相隔 d，当前日期 ，最近记录 。只对照列出的 4 条记录。按当地公历日期相减，不换算时区。起始日不计入天数。 · `radio` 8 月 15 日、`signature` 9 月 2 日
- 根据 [美国国家档案馆 · 德国投降书](https://www.archives.gov/milestone-documents/surrender-of-germany) · [日本国立国会图书馆年表](https://www.ndl.go.jp/constitution/e/etc/history.html) · [美国国家档案馆 · 日本投降书](https://www.archives.gov/milestone-documents/surrender-of-japan)。

### 美国黑风暴与干旱 Dust Bowl and drought (`dustBowl`)

1935 年 4 月的冷锋，能独自解释这场尘暴吗？

$N=\sum_{i=1}^{3}\mathbf1_{\{i\ \mathrm{visible}\}}$

- 条件范围为翻看材料 (lens) 0–4。
- 读数为当前记录 ，成因材料 ，立法距风暴 。取美国大平原的部分记录，比较证据，不预测天气。计数无权重。立法在风暴之后，先后顺序不能证明它只有一个原因。 · `dry` 干旱、`wind` 风暴当天、`act` 立法
- 根据 [内布拉斯加大学国家干旱减灾中心](https://drought.unl.edu/DustBowl/) · [美国国家气象局](https://www.weather.gov/ddc/BlackSunday1935) · [美国农业部自然资源保护局](https://www.nrcs.usda.gov/about/history/brief-history-nrcs) · [美国国家气象局 · 俄克拉何马](https://www.weather.gov/oun/events-19350414)。
