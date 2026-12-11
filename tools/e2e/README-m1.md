# M1 实跑工具使用说明

这套工具在**完全隔离**的 DeepSeek Harness（`/tmp/dtutor-m1`）里启动诊断导师插件，由无头 Chrome 自动扮演三种中文学习者（`novice` 零基础、`halfway` 学了一半、`overclaimer` 自称很会），从「填写学习目标」一路跑到「诊断结果页」，并输出可读记录、结构化报告和截图。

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

# 只跑某一种人设（novice / halfway / overclaimer）
sh tools/e2e/run-m1.sh --mock --persona halfway

# 测试「学习者答完 1 题后主动点击结束诊断」
sh tools/e2e/run-m1.sh --mock --persona halfway --end-after 1

# 测试「导师误用宿主自带提问框 ask_user_question」时的自动代答与告警
DTUTOR_MOCK_HOST_QUESTION=1 sh tools/e2e/run-m1.sh --mock --persona halfway
```

> 每次运行需要一个全新的隔离目录（默认 `/tmp/dtutor-m1`）。再次运行前请先清理旧目录（`rm -rf /tmp/dtutor-m1`），或用 `DTUTOR_E2E_ROOT=/tmp/dtutor-m1-xxx` 指定新目录。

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

- `transcript.md`：给人读的中文完整记录，包含人设摘要、按时间穿插的每道题 / 学习者原话 / 作答方式（对话或卡片）/ 导师判定与理由 / 误解 / 导师对话正文 / 导师最后总结 / 最终各状态知识点（含暂不测原因）。
- `report.json`：机器可读的验收报告，包含：
  - `completed`、`endReason`、`probes`、`learnerTurns`、`answerPaths`、`stuck` / `stuckAt`、`elapsedMs`。
  - `checks`：自动检查结果（`completed` 走完，因 `--max-turns` 提前停下时记为 `stopped` 且不算失败、`onePending` 一次一道、`repeatedQuestion` 是否重复题目原文、`exactQuotes` 原话逐字一致、`noPercent` 白板无百分比、`expandable` 结果页所有状态卡片都能点开看原话、`noProtocolLeak` 对话未泄露协议、`noHostQuestion` 整轮未使用宿主 `ask_user_question` 提问框）。
  - `tutorTokens`（来自宿主会话日志 `session.v4.jsonl`）与 `learnerTokens`（来自学习者 API 调用的 `usage`），均含 `input`、`cacheHit`、`output`、`calls`、`reportedCalls`。
- 4 张截图：
  - `01-diagnosing.png`：白板诊断中。
  - `02-chat-question.png`：对话流里的问题卡片。
  - `03-result.png`：诊断结果页总览。
  - `04-result-open.png`：结果页点开两张知识点卡片后的原话与理由。
- 中途出错时会多一张 `99-error.png`：出错那一刻的页面，`report.json` 的 `error` 里写着停在哪一步。

---

## 5. 怎么收尾

- 如果你是分终端启动的 `run-m1.sh`，回到终端 1 按 `Ctrl+C`，等待脚本按 PID 停掉进程并打印「key 自查通过」（`--real` 模式）。
- 删除隔离目录：

```sh
rm -rf /tmp/dtutor-m1
```

- 如果不再需要本次运行记录和截图，也可按需清理 `tools/e2e/m1-runs/`。
