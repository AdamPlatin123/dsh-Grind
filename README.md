# Diagnostic Tutor for DeepSeek Harness

Diagnostic Tutor is a DeepSeek Harness (DSH) plugin that asks one question at a time and adapts the next question to your answer.
The whiteboard shows the answers behind each assessment and explains the tutor’s reasoning.

## 怎么用

「诊断导师」是 DeepSeek Harness（DSH）的学习诊断插件。
在 DSH 里新建或打开一个对话，进入「诊断导师」，写下学习目标，点「开始诊断」。
你也可以填上已有基础、学习目的和时间预算。

导师一次问一道诊断题，根据你的回答决定下一题。
你可以直接在对话里回答，遇到选择题也可以点选项。

白板按知识点列出证据，包括题目、你的原话、导师的判定和理由。
还没有问答记录的知识点会明确标出来。
诊断中随时可以点「结束诊断」，再展开知识点查看作答记录。

## 开发状态

`2.0.0` 正在开发中，尚未发布。

- **M1 已完成**。从学习目标到自适应提问，再到带证据的白板，已在桌面版 DSH `0.3.0-rc.2` 上实测。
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

## 数据

学习目标、知识点地图、问答记录和各版学习蓝图保存在 DSH 的插件存储域 `dtutor` 下。
v2 与 v1 的数据不兼容，也不会迁移 v1 数据。

## 文档

- [重做需求](docs/redo/REQUIREMENTS.md)
- [系统架构](docs/redo/ARCHITECTURE.md)
- [M0 验收报告与复现命令](docs/redo/M0-REPORT.md)

## 许可

[MIT](LICENSE)
