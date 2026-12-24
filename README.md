# Diagnostic Tutor for DeepSeek Harness

Diagnostic Tutor is a learning plugin for DeepSeek Harness (DSH) with two modes.
In Teach mode the tutor talks you through a topic while writing on a whiteboard, and you can interrupt at any time.
In Review mode it asks one question at a time, adapts the next question to your answer, and shows the answers behind each assessment.

## 怎么用

点 DSH 左栏的「学习」，先到主页。主页可以接着上次学、开始新的主题，也可以打开以前学过的。
写下想学什么，选「教学」或「复习考试」，点「开始」，插件会新建一个对话。
进入主题后，顶部的开关随时可以换模式，左边是白板，右边是和导师的对话。

### 教学

导师备好一段课，边讲边在白板上写字、画图、画函数曲线。
你可以暂停、快进、调语速，也可以随时「打断提问」。导师在白板上回答，答完接着刚才的地方讲。
讲到一半导师会出题问你，答完再继续。

### 复习考试

目前是诊断和学习路线，还没有正式的考试规则。
你可以填上已有基础、学习目的和时间预算。

导师一次问一道诊断题，根据你的回答决定下一题。
你可以直接在对话里回答，遇到选择题也可以点选项。

白板按知识点列出证据，包括题目、你的原话、导师的判定和理由。
还没有问答记录的知识点会明确标出来。
诊断中随时可以点「结束诊断」，再展开知识点查看作答记录。

## 开发状态

`2.0.0` 正在开发中，尚未发布。

- **M1 已完成**。从学习目标到自适应提问，再到带证据的白板，已在桌面版 DSH `0.3.0-rc.2` 上实测。
- **两种模式和主页**。白板讲课原来是单独的插件 `dsh-whiteboard-lecture`，现在并进来作为教学模式。两种模式还没有互相衔接，比如答错了回去听一段、讲完了考一考。
- **M2 开发中**。宿主端与前端界面已实现导师起草学习蓝图、白板大纲表格编辑、版本历史、请导师重排、学习者确认和对话内大纲卡片，待端到端实测验收。

npm 上的 `dsh-diagnostic-tutor@1.1.0` 是旧版 v1，源码见 `v1.1.0` 标签。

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

#### 主页和两种模式

先启动隔离宿主，再在另一个终端走一遍：开课、切换模式、打断提问、接着学、深色和窄窗口。
脚本也核对导师每次实际拿到的是哪套工具和规则。

```sh
DTUTOR_E2E_ROOT=/tmp/dtutor-learn sh tools/e2e/run-m1.sh --mock
DTUTOR_E2E_ROOT=/tmp/dtutor-learn node tools/e2e/learn-walk.mjs
```

## 数据

插件在 DSH 的存储里用三个域：

| 域 | 内容 |
| --- | --- |
| `dtutor` | 学习目标、知识点地图、问答记录、各版学习蓝图 |
| `wblecture` | 白板课的每一段、讲到哪一步、你的提问和回答 |
| `dtstudy` | 每个对话现在是哪种模式、上次什么时候学的 |

v2 与 v1 的数据不兼容，也不会迁移 v1 数据。

## 文档

- [重做需求](docs/redo/REQUIREMENTS.md)
- [系统架构](docs/redo/ARCHITECTURE.md)
- [M0 验收报告与复现命令](docs/redo/M0-REPORT.md)

## 许可

代码：[MIT](LICENSE)。

插画（`src/client/ui/art/`）是二次创作，不在 MIT 里：原角色「溟月」来自 上善无形，DeepSeek 鲸鱼娘的设计来自 ZipZipPipe，按 CC BY-NC-SA 4.0 使用，不能商用。详见 [插画的出处和授权](src/client/ui/art/README.md)。
