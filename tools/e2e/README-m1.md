# M1 诊断与 M2 学习路线实跑说明

这套工具在**完全隔离**的 DeepSeek Harness（`/tmp/dtutor-m1`）里启动诊断导师插件，由无头 Chrome 自动扮演三种中文学习者（`novice` 零基础、`halfway` 学了一半、`overclaimer` 自称很会），从填写学习目标一路跑到确认学习路线，并输出可读记录、结构化报告和截图。

全程不碰你的 `~/.dsh`、真实 `~/Documents/deepseek-harness` 或任何现有会话。

---

## 1. 先用假模型自测（不花钱，不需要 API key）

先构建插件并确认基础测试通过：

```sh
pnpm typecheck && pnpm test && pnpm build
```

### 方式 A：一条命令跑完（推荐）

`run-m1.sh` 后面直接跟 `learner-sim.mjs` 的参数，跑完会自动停掉宿主和假模型：

```sh
# 依次跑完三种人设
sh tools/e2e/run-m1.sh --mock --persona all

# 单独检查连续三次不合格后生成的骨架
DTUTOR_E2E_ROOT=/tmp/dtutor-fallback sh tools/e2e/run-m1.sh --mock --persona novice --blueprint-fallback

# 只跑某一种人设（novice / halfway / overclaimer）
sh tools/e2e/run-m1.sh --mock --persona halfway

# 测试「学习者答完 1 题后主动点击结束诊断」
sh tools/e2e/run-m1.sh --mock --persona halfway --end-after 1

# 测试「导师误用宿主自带提问框 ask_user_question」时的自动代答与告警
DTUTOR_MOCK_HOST_QUESTION=1 sh tools/e2e/run-m1.sh --mock --persona halfway
```

> 每次运行需要一个全新的隔离目录（默认 `/tmp/dtutor-m1`）。再次运行前请先清理旧目录（`rm -rf /tmp/dtutor-m1`），或用 `DTUTOR_E2E_ROOT=/tmp/dtutor-m1-xxx` 指定新目录。

### 假模型如何走完 M2

答完五题或通过 `--end-after` 主动结束后，假模型在诊断结束的回合起草。模拟器把 `ready-for-blueprint`、`blueprint-draft`、`confirmed` 都视为诊断完成。是否完成学习路线要另看 `checks.confirmReadOnly`。

1. **默认修复**。假模型以 `expectedRev: 0` 颠倒前两课，收到 `prerequisite-order` 校验错误，再按前置链提交两个模块、六课的导师版 v1。
2. **骨架**。给 `run-m1.sh --mock` 加 `--blueprint-fallback` 后，脚本向假模型传入 `DTUTOR_MOCK_BLUEPRINT=fallback`。假模型连续提交三份倒序大纲。前两次工具返回校验错误，第三次由程序写入骨架 v1，模拟器还会检查白板上的骨架说明。
3. **学习者编辑**。两种场景都会核对首版表格和对话卡片，再改课名、改时长、下移一课、删除一课。每次等 `/blueprint/preview` 试算结果上屏，再读 `/goal` 检查原版。点保存后应出现学习者版 v2。
4. **重排与确认**。默认场景在白板请求恢复完整课序并把第一课改为 25 分钟。假模型收到中英文重排消息后先调 `tutor_state`，用最新版号填写 `expectedRev` 和 `basedOnRev`，把要求写进 `changeNote`。模拟器确认导师版 v3。骨架场景跳过重排，直接确认学习者版 v2。

### 方式 B：两个终端分开跑（方便连续重跑多个人设）

终端 1 启动隔离宿主和本机假模型（端口默认 `18742` / `18749`，与 M0 错开）：

```sh
sh tools/e2e/run-m1.sh --mock
```

终端 2 跑学习者模拟器：

```sh
node tools/e2e/learner-sim.mjs --mock --persona novice
node tools/e2e/learner-sim.mjs --mock --persona halfway
node tools/e2e/learner-sim.mjs --mock --persona overclaimer
```

---

## 2. 再用真 DeepSeek 模型实跑（会消耗 API 费用）

真模型也会继续编辑、重排和确认。真模型下 `blueprintRepaired` 只要求首版写入：首稿一次通过记为 `passed`；首版前被拒的次数记在 `rejectedBeforeFirst`；连续失败落到程序骨架时记为 `warning`（不影响退出码），作者见 `firstAuthor`。

**强烈建议先只跑 1 种人设、限制 5 轮发言，量一次 token 用量和费用**，确认正常后再跑完整三种人设：

```sh
rm -rf /tmp/dtutor-m1
sh tools/e2e/run-m1.sh --real --persona halfway --max-turns 5
```

查看生成的 `report.json` 里的 `tutorTokens`（导师消耗）和 `learnerTokens`（学习者模拟器消耗），核算费用满意后再跑全量：

```sh
rm -rf /tmp/dtutor-m1
sh tools/e2e/run-m1.sh --real --persona all
```

### 常用选项与环境变量

| 选项 / 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `--persona <name>` | `all` | 可选 `novice`、`halfway`、`overclaimer` 或 `all` |
| `--max-turns <N>` | `30` | 单个人设的学习者发言上限；达到上限停下时 `checks.completed` 记为 `stopped`、不算失败（退出码 0），仅卡住或出错算失败 |
| `--timeout-min <M>` | `20` | 单个人设的超时时间（分钟） |
| `--end-after <N>` | 不启用 | 答完 N 题后由学习者主动点「结束诊断」 |
| `--blueprint-fallback` | 不启用 | 仅限 `--mock`，用方式 A 同时启动骨架剧本和对应的检查 |
| `DTUTOR_MODEL` | `deepseek-flash` | 导师与学习者使用的模型名 |
| `DTUTOR_E2E_ROOT` | `/tmp/dtutor-m1` | 隔离目录，必须在 `/tmp` 下 |
| `DTUTOR_E2E_PORT` | `18742` | 隔离宿主监听端口 |
| `DTUTOR_MOCK_PORT` | `18749` | 假模型监听端口 |
| `DTUTOR_MOCK_HOST_QUESTION` | 未设置 | 设为 `1` 时假模型第一步先调用一次宿主 `ask_user_question`，用于测试代答与 `noHostQuestion` 检查 |

---

## 3. API key 怎么输入，以及为什么不会落盘

直接执行 `sh tools/e2e/run-m1.sh --real ...`（**不要**把 key 写进 `.env`、脚本或命令行参数）：

1. **隐藏输入**：环境里没有 `DEEPSEEK_API_KEY` 时，脚本会直接从 `/dev/tty` 使用 `read -rs` 隐藏读取。输入时终端不回显，也不会进入 shell 历史记录。
2. **不落盘、不进日志、不进 `ps` 参数**：
   - 启动前确认隔离目录内不存在 `.env` 与 `.credentials.yaml`。
   - 宿主以 `env -i` 白名单环境启动，`DEEPSEEK_API_KEY` 仅通过文件描述符管道送进宿主进程环境，不出现在命令行参数里；无头 Chrome 进程也不继承该变量。
   - 宿主启动 agent 子进程时会自动剥离名称含 `KEY|PASSWORD|SECRET|TOKEN` 的环境变量，模型无法在 shell 里读到 key。
   - `report.json` 与 `transcript.md` 写入前都会统一脱敏（替换启动 token 与 `DEEPSEEK_API_KEY`）。
3. **退出自动自查**：无论正常结束还是按 `Ctrl+C` 退出，`run-m1.sh` 的退出钩子都会先按 PID 停掉自己启动的进程，再通过管道向 `grep -rlF -f -` 扫描整个隔离目录与 `tools/e2e/m1-runs/`。只要有任何文件命中 key，脚本会列出文件名、大声报错并以非 0 码退出。

---

## 4. 跑完去哪看结果

每次运行、每个人设都会在 `tools/e2e/m1-runs/<时间>-<人设>/`（已加入 `.gitignore`，不会进 git）下生成：

- `transcript.md` 记录人设、问答原话、作答方式、判定与理由、误解、导师正文、诊断总结和知识点状态。「学习路线」按版列出版号、作者、课数和 `changeNote`。
- `report.json`：机器可读的验收报告，包含：
  - `completed`、`endReason`、`probes`、`learnerTurns`、`answerPaths`、`stuck` / `stuckAt`、`elapsedMs`。
  - `checks`：自动检查结果（`completed` 走完，因 `--max-turns` 提前停下时记为 `stopped` 且不算失败、`onePending` 一次一道、`repeatedQuestion` 是否重复题目原文、`exactQuotes` 原话逐字一致、`noPercent` 白板无百分比、`expandable` 结果页所有状态卡片都能点开看原话、`noProtocolLeak` 对话未泄露协议、`noHostQuestion` 整轮未使用宿主 `ask_user_question` 提问框）。
  - `tutorTokens`（来自宿主会话日志 `session.v4.jsonl`）与 `learnerTokens`（来自学习者 API 调用的 `usage`），均含 `input`、`cacheHit`、`output`、`calls`、`reportedCalls`。
- 完整流程有 6 张截图。
  - `01-diagnosing.png`：白板诊断中。
  - `02-chat-question.png`：对话流里的问题卡片。
  - `03-result.png`：诊断结果页总览。
  - `04-result-open.png`：结果页点开两张知识点卡片后的原话与理由。
  - `04-outline.png` 展示首版大纲，骨架场景还会显示程序生成说明。
  - `05-confirmed.png` 展示确认后的只读大纲。
- 中途出错时会多一张 `99-error.png`：出错那一刻的页面，`report.json` 的 `error` 里写着停在哪一步。

### M2 检查与排查

先看 `report.json` 里的 `checks.<检查名>.status`。每项为 `passed` 或 `failed`，失败原因在 `failures`。遇到「前序步骤未完成」时，先查 `error` 和 `99-error.png`。骨架场景省略 `replan`，诊断因发言上限提前停止时没有 M2 检查。

| 检查名 | 通过条件 | 失败时看哪里 |
| --- | --- | --- |
| `blueprintDrafted` | 白板版号、模块、课序、课名、时长和逐课知识点标签与首版一致。默认作者为 `tutor`，骨架作者为 `fallback` 且有说明 | `04-outline.png`、报告里的表格差异 |
| `blueprintRepaired` | 同一回合先倒序失败再写导师首版，或三次倒序后写骨架 | `attempts` 中每次的课时知识点顺序、错误、版号及作者。按 `callId` 对照隔离目录下 `dsh-home/sessions/<项目>/<sessionId>/session.v4.jsonl` 的 `tool/call` 和 `tool/result` |
| `blueprintCard` | 展开起草回合的工具行后，能看到保存成功且版号匹配的大纲卡片 | `99-error.png` 的对话栏、报告里的回合与版号 |
| `previewNoWrite` | 进入编辑后课名输入框都不窄于 200px、表格不横向滚动。四次试算的表格都反映了改动，存储版号和内容保持不变 | `layout` 里的最小宽度和溢出量、`previews` 里的每步版号、`99-error.png` 的行内报错 |
| `learnerEdit` | 保存只增加一版，作者为 `learner`，新版完整保留四项改动 | 报告里的版本或内容差异、「学习路线」中的 v2 |
| `replan` | 请求后导师只新增一版，作者为 `tutor`。新版本上屏后，「已发给导师」的提示收掉 | `99-error.png` 的重排提示、「学习路线」中的 v3、隔离目录里的 `mock-model.log` 或 `host.log` |
| `confirmReadOnly` | 阶段为 `confirmed`，确认版号等于最新版本号，白板没有编辑按钮，并写着路线已确认、逐课教学还没上线 | `confirmedRev`、`05-confirmed.png` 或 `99-error.png` |

---

## 5. 怎么收尾

- 如果你是分终端启动的 `run-m1.sh`，回到终端 1 按 `Ctrl+C`，等待脚本按 PID 停掉进程并打印「key 自查通过」（`--real` 模式）。
- 删除隔离目录：

```sh
rm -rf /tmp/dtutor-m1
```

- 如果不再需要本次运行记录和截图，也可按需清理 `tools/e2e/m1-runs/`。
