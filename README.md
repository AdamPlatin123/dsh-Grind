# Grind

Grind (`dsh-grind`) is a learning plugin for DeepSeek Harness (DSH). Tell it what you want to learn and how: understand something quickly, study it over weeks, or review for an exam.
The tutor asks a few multiple-choice questions, drafts a day-by-day route for you to edit and confirm, then teaches each lesson on a whiteboard and quizzes you afterwards.
After a lesson you can swap places: explain it back on the same whiteboard with the key words covered (the Feynman technique), and the tutor marks what was right, what was not and what you left out, right on the board.

## 怎么用

点 DSH 左栏的「学习」，先到主页。上面是今天的日期和学习记录，中间可以接着上次学或开始新的主题，下面是以前学过的。

一共三层：**主页 › 课程页 › 某一节**。点一门课先到它的课程页，看得到路线、上完几节；要直接接着上，点主页上写着「接着上」的按钮。顶栏写着现在在哪一层，箭头回上一层，点前面的名字能一下回去。

1. **说想学什么**，选「短时间搞懂」「长期自学」或「复习备考」。
2. **答几道选择题**：基础怎么样、想学到什么程度、有多少时间，再加导师按主题出的几道。都可以自己写，也可以交给导师定。
3. **看路线**。导师排好每天上什么、每节多久。你可以自己加课、删课、改名、换顺序、换日子，也可以说一句让导师改。你点头了才开始。
4. **一节一节上**。导师边讲边在白板上写字、画图。随时可以暂停、快进、举手提问。说不清哪里没懂，就点「圈一下」，在白板上把它圈出来：几个字、式子里的一个数、曲线的一段、图上的一块都行，导师就着那一处讲。举手后能点「打个比方」「讲简单点」让导师换个讲法；觉得讲错了就点「这里讲错了吧？」，导师会从头核对，真错了就在白板上划掉、写上对的。有些图画之前会先问你想不想猜：点「我先试试」就自己先画一笔，再看真的差在哪；点「直接听」就接着讲。想以后都一样，勾上「以后都这样」。下课时会列出这节课你停下来的地方（圈过的、问过的、猜偏的），点一下翻回白板那里；想的话，让导师只围着这几处考你。白板的字体、字号、语速、谁来念都在播放条右边的设置里。
5. **换你来讲**（费曼学习法）。下课时点「我来讲一遍」，把刚学的讲给导师听，不想讲就点「不用了」。白板上的图还在，关键的字先挡住；你点一下图上的一处，再打字说说它。导师当自己没学过，在你的话上一处处标：讲对的画线，不对的圈到图上，写明其实是怎样，漏了什么也说出来。点「回去听这里」把那一处再听一遍，然后换更简单的话再讲一遍。导师没学过的词，下一遍就试着不用它。这里不打分。
6. **做小测**。答一题看一题的对错和原因。做完可以上下一节、再来一份新题，或者让导师把答错的再讲讲。
7. **回看**。上过的课和小测都在路线页里，随时能打开，不会再叫导师。
8. **看小抄**。听过的重点和答错过的题收在一页里，在路线页点「小抄」。可以挡住重点考自己，也可以复制，或者存进工作区的「学习笔记」文件夹。
9. **每天回顾几题**。小测里答过的题会隔 1、3、7、14、30 天再问你，答错的明天重来。到日子的题在主页上，左栏图标也会有个小点。

10. **存成文件，发给别人**。讲完的课，在结尾或课程页点「存成文件，发给别人」，得到一个网页文件。对方用电脑上的浏览器打开就能听，不用装 DSH，也不用联网。你的回答和提问不会放进去，但导师讲课时提到你的话会留着，发之前自己先听一遍。

也可以从 DSH 别的地方开始学：

- 普通对话里，回答下面点「拿去学」，就照着那段回答开一门课。
- 右侧栏里打开一个文件，点「学这份」，导师会先读它再来问你。

有些图不是画死的，你可以自己动手：曲线、柱子、小分子、灯泡电路、光线。导师画之前会问你要「我先试试」还是「直接听」。选了试试，就自己画一笔、摆一摆，再看真的差在哪，不打分。讲完以后，原子能拽、灯泡能拧、激光笔能转，图上的数都是程序算的，不是导师编的。

导师觉得看实物更清楚时，会在白板上贴一张真实的照片，下面写着作者、授权和出处。照片从维基百科和维基共享资源找，发出去的只有导师写的几个英文搜索词。不想要，就在播放条右边的设置里把「真实图片」改成「不要」。

配音可以用电脑自带的，也可以用 DeepSeek 的语音。DeepSeek 语音用的是你在 DSH 里登录的账号或填的 key，按字数另外收费，自己选了才会用。

想看完整对话，点右上角「打开对话」，再点「单独打开」；看完点左上角「回到白板」。

以前用「教学」「复习考试」开的主题都还在，能接着学，但主页上不再新开这两种。

主页上 DeepSeek 模型的发布日期写在 `src/client/study/releases.tsx` 的 `RELEASES` 里，出了新模型要手动加一行。

## 开发状态

`2.0.0` 正在开发中，尚未发布。现在是 `2.0.0-beta.3`，小范围试用。

- **M1 已完成**。从学习目标到自适应提问，再到带证据的白板，已在桌面版 DSH `0.3.0-rc.2` 上实测。
- **课程**。摸底、排课、上课、小测、回看已经连起来，用假模型在隔离的 DSH 里从头走通过，也在日常用的 DSH 里请真模型讲过一节。白板讲课原来是单独的插件 `dsh-whiteboard-lecture`，现在并在里面。
- **M2 开发中**。宿主端与前端界面已实现导师起草学习蓝图、白板大纲表格编辑、版本历史、请导师重排、学习者确认和对话内大纲卡片，待端到端实测验收。

这个插件以前叫 `dsh-diagnostic-tutor`。npm 上的 `dsh-diagnostic-tutor@1.1.0` 是旧版 v1，源码见 `v1.1.0` 标签。

只换了包名和显示的名字。接口路径、存储的域和数据文件夹还叫 `diagnostic-tutor`，这样以前学过的课才接得上，不要改。两个名字的包不能同时装，先卸掉旧的。

## 本地开发安装

DSH 版本要求为 `>=0.3.0-rc.2`，以 [package.json](package.json) 的 `engines.dsh` 为准。
本地构建需要 Node.js `^22.19.0 || >=24.0.0` 和 pnpm。

在仓库根目录安装依赖并构建插件。

```sh
pnpm install
pnpm build
```

在 DSH 的「插件」页用 `link:<本仓库路径>` 安装，把 `<本仓库路径>` 换成仓库根目录的绝对路径。
修改代码后，重新运行 `pnpm build`，再重启 DSH。

装过 `dsh-whiteboard-lecture` 的，先把它卸掉再装这个版本。两个插件用的是同一份讲课数据，不能同时装；卸掉以后，以前的课还在。

## 开发命令

| 命令 | 用途 |
| --- | --- |
| `pnpm typecheck` | 检查 TypeScript 类型 |
| `pnpm test` | 运行单元测试 |
| `pnpm build` | 构建宿主端和客户端，产物写入 `lib/` |

### 端到端测试

两个脚本都从本机安装的 DSH 桌面版提取宿主，默认读取 `/Applications/DeepSeek Harness.app`。
浏览器检查需要 Google Chrome。以下命令都在仓库根目录运行。

#### M0 宿主接口

先运行 `pnpm build`，再在第一个终端启动隔离宿主和本地模拟模型。

```sh
sh tools/e2e/run-m0.sh
```

另开终端执行检查，完成后回到第一个终端按 Ctrl+C 停止宿主。

```sh
node tools/e2e/check-m0.mjs --from-log /tmp/dtutor-m0/host.log --mock http://127.0.0.1:18739 --root /tmp/dtutor-m0
```

#### M1 诊断与 M2 学习路线

用模拟模型依次测试三种学习者的诊断、大纲修复、白板编辑、导师重排和确认流程。第二条命令单独检查程序生成的骨架草稿。

```sh
sh tools/e2e/run-m1.sh --mock --persona all
DTUTOR_E2E_ROOT=/tmp/dtutor-fallback sh tools/e2e/run-m1.sh --mock --persona novice --blueprint-fallback
```

每次需要一个尚不存在的隔离目录，默认为 `/tmp/dtutor-m1`。
再次运行时可用 `DTUTOR_E2E_ROOT` 指定 `/tmp` 下的新目录，详见 [M1 与 M2 测试说明](tools/e2e/README-m1.md)。

#### 主页、一门课和从 DSH 过来学

先启动隔离宿主，再在另一个终端走一遍。分成 `course`（主页、一门课、小抄）、`old`（以前的两种模式）、`dsh`（从回答和文件过来学）三段，不写就都走；各配一个宿主可以同时跑。
脚本也核对导师每次实际拿到的是哪套工具和规则。

```sh
DTUTOR_E2E_ROOT=/tmp/dtutor-learn sh tools/e2e/run-m1.sh --mock
DTUTOR_E2E_ROOT=/tmp/dtutor-learn node tools/e2e/learn-walk.mjs
```

## 数据

插件在 DSH 的存储里用这几个域：

| 域 | 内容 |
| --- | --- |
| `dtutor` | 学习目标、知识点地图、问答记录、各版学习蓝图 |
| `wblecture` | 白板课的每一段、讲到哪一步、你的提问和回答 |
| `dtstudy` | 每个对话现在是哪种模式、上次什么时候学的 |
| `dtcourse` | 课程：摸底的回答、路线、每节的小测 |
| `dtdays` | 每天学了几步、答了几题 |
| `dtrecall` | 每道回顾题答到第几轮、下次哪天问 |

白板上贴过的照片，和「能不能去网上找图」的开关，放在 DSH 数据目录下的 `diagnostic-tutor` 文件夹里。

v2 与 v1 的数据不兼容，也不会迁移 v1 数据。

## 文档

- [重做需求](docs/redo/REQUIREMENTS.md)
- [系统架构](docs/redo/ARCHITECTURE.md)
- [M0 验收报告与复现命令](docs/redo/M0-REPORT.md)

## 许可

代码：[MIT](LICENSE)。

插画（`src/client/ui/art/`）是二次创作，不在 MIT 里：原角色「溟月」来自 上善无形，DeepSeek 鲸鱼娘的设计来自 ZipZipPipe，按 CC BY-NC-SA 4.0 使用，不能商用。详见 [插画的出处和授权](src/client/ui/art/README.md)。
