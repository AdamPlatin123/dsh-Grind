#!/usr/bin/env node
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { openBrowser, until } from './lib/cdp.mjs'
import { startSession, goalView, sendChat, answerHostQuestion, target, card, sampleBoard, inspectResults } from './lib/m1-board.mjs'
import { Journal } from './lib/m1-journal.mjs'
import { checks, diagnosisDone, transcript, kindNames, verdictNames } from './lib/m1-report.mjs'
import { inspectOutline } from './lib/m2-outline.mjs'
import { inspectDiagnosingMap, inspectMap } from './lib/m3-map.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const { values } = parseArgs({ options: {
  mock: { type: 'boolean' }, real: { type: 'boolean' },
  persona: { type: 'string', default: 'all' },
  'max-turns': { type: 'string', default: '30' },
  'timeout-min': { type: 'string', default: '20' },
  'end-after': { type: 'string' },
  'blueprint-fallback': { type: 'boolean' },
} })
if (values.real && values.mock) throw new Error('请选择一种运行模式')
const mode = values.real ? 'real' : 'mock'
const fallback = Boolean(values['blueprint-fallback'])
if (mode === 'real' && fallback) throw new Error('--blueprint-fallback 仅限 --mock')
const root = resolve(process.env.DTUTOR_E2E_ROOT ?? '/tmp/dtutor-m1')
const personas = ['novice', 'halfway', 'overclaimer']
if (values.persona !== 'all' && !personas.includes(values.persona)) throw new Error('人设名称无效')
function positive(name, whole = true) {
  const n = Number(values[name])
  if (!Number.isFinite(n) || n <= 0 || (whole && !Number.isSafeInteger(n))) throw new Error(`--${name} 必须为正数`)
  return n
}
const maxTurns = positive('max-turns')
const timeout = positive('timeout-min', false) * 60000
const endAfter = values['end-after'] ? positive('end-after') : Infinity
if (mode === 'real' && !process.env.DEEPSEEK_API_KEY) throw new Error('请用 run-m1.sh --real --persona … 隐藏输入 key')
const interrupt = new AbortController()
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => interrupt.abort())

async function host(signal) {
  const tmp = await realpath('/tmp')
  return until(async () => {
    if (!existsSync(root)) return null
    const actual = await realpath(root)
    if (!actual.startsWith(tmp + '/')) throw new Error('宿主须位于 /tmp 的隔离目录')
    if (existsSync(join(actual, 'stopped'))) throw new Error('隔离宿主已退出，请查看宿主或假模型日志')
    if (!existsSync(join(actual, 'm1-mode'))) return null
    const [activeMode, model, port, pidText] = (await readFile(join(actual, 'm1-mode'), 'utf8')).trimEnd().split('\n')
    if (mode !== activeMode) throw new Error('模拟器模式与隔离宿主不一致')
    const pid = Number(pidText)
    if (Number.isSafeInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0)
      } catch (err) {
        if (err.code === 'ESRCH') throw new Error('隔离宿主进程已退出，请查看宿主或假模型日志')
      }
    }
    if (!existsSync(join(actual, 'host.log'))) return null
    const log = (await readFile(join(actual, 'host.log'), 'utf8')).replace(/\x1b\[[0-9;]*m/g, '')
    const match = log.match(/dsh web:\s*(http:\/\/(?:127\.0\.0\.1|localhost):\d+\/[^\s"'<>]*)/)
    if (!match) return null
    if (new URL(match[1]).port !== port) throw new Error('宿主启动端口与配置不一致')
    return { root: actual, model, url: match[1] }
  }, '隔离宿主启动', signal, 60000)
}

function matchChoice(text, options) {
  if (options.includes(text)) return text
  const clean = value => value.trim()
    .replace(/^(?:[A-Ea-e]|[1-5])[\.\)、:：]\s*/, '')
    .replace(/^["'`「『【（(]+|["'`」』】）)。.！!？?；;]+$/g, '')
    .trim()
  const normalized = clean(text)
  const exact = options.find(opt => clean(opt) === normalized)
  if (exact) return exact
  const hits = options.filter(opt => text.includes(opt))
  return hits.length === 1 ? hits[0] : null
}

async function reply(persona, probe, latest, model, tokens, signal) {
  const isHostQuestion = probe?.kind === 'host-question'
  const options = probe?.kind === 'choice' && probe?.options?.length ? probe.options : null
  const hostOptions = isHostQuestion && probe?.options?.length ? probe.options : null
  if (mode === 'mock') {
    if (isHostQuestion) return persona.mock.intake
    if (options) return options.includes(persona.mock.choice) ? persona.mock.choice : options[0]
    if (!probe) return persona.mock.intake
    return /max-age/i.test(probe.question) ? persona.mock.maxAge : persona.mock.unknown
  }
  const instructions = [
    '你在扮演一位中文学习者，必须严格按下面的知识画像用第一人称回答，不可跳出角色，也不要指导导师。',
    '核心规则：',
    '1. 画像里写明的误解或错误理解，就是你真心相信的事实；即使导师的题干、选项或措辞有所暗示，也要坚定地按自己的误解回答，绝对不要动摇、改口或自我纠正。',
    '2. 画像里没有写到的知识，你就是不会，直接说不知道、没学过或拿不准，绝对不要临场推理、补全或突然学会。',
    `背景自述：${persona.background}`,
    `实际知识与误解：${persona.knowledge}`,
    `说话风格：${persona.style}`,
    options
      ? '选择题只返回一个选项的完整原文，不添加编号或标点；按你的画像（含误解）选，不会就按画像里的误解或感觉选。'
      : isHostQuestion
        ? '结合下面给出的问题和参考选项，用你自己的话回答一到两句话，不要照抄选项编号。'
        : '只回答一到三句话。',
  ].join('\n')
  const prompt = [
    `学习目标：${persona.goal}`,
    latest && `导师刚说：\n${latest}`,
    isHostQuestion && probe.header && `提问主题：${probe.header}`,
    probe?.question && `${isHostQuestion ? '导师提问' : '当前诊断题'}：\n${probe.question}`,
    options && `选项：\n${options.map((opt, i) => `${i + 1}. ${opt}`).join('\n')}`,
    hostOptions && `参考选项：\n${hostOptions.map((opt, i) => `${i + 1}. ${opt.label}${opt.description ? `（${opt.description}）` : ''}`).join('\n')}`,
  ].filter(Boolean).join('\n\n')
  // 和宿主的导师走同一个接口（rc.5 dsh-llm-deepseek/src/config.ts:116、adapter.ts:142），模型名才一定通用。
  // 学习者只需要照人设说话，关掉思考，省用量。
  const res = await fetch('https://api.deepseek.com/anthropic/v1/messages', {
    method: 'POST', redirect: 'error', signal,
    headers: { 'x-api-key': process.env.DEEPSEEK_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: 1024, thinking: { type: 'disabled' }, system: instructions,
      messages: [{ role: 'user', content: prompt }] }),
  })
  tokens.calls++
  if (!res.ok) throw new Error(`学习者模型 HTTP ${res.status}`)
  const data = await res.json()
  const u = data.usage
  if (u && Number.isFinite(u.input_tokens) && Number.isFinite(u.output_tokens)) {
    tokens.reportedCalls++
    tokens.input += u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
    tokens.cacheHit += u.cache_read_input_tokens ?? 0
    tokens.output += u.output_tokens
  }
  const raw = data.content?.filter(block => block.type === 'text').map(block => block.text).join('').trim()
  if (!raw) throw new Error('学习者模型没有返回有效作答')
  if (!options) return raw
  const matched = matchChoice(raw, options)
  if (!matched) throw new Error('学习者模型没有返回有效选项')
  return matched
}

function progress(view) {
  return JSON.stringify([view.phase, view.missingIntake, view.goal.text, view.goal.intake && Object.values(view.goal.intake).map(v => v?.text),
    view.mapRev, view.probes.map(p => [p.id, p.judgment?.verdict])])
}

async function run(id) {
  const persona = JSON.parse(await readFile(join(here, 'personas', id + '.json'), 'utf8'))
  const started = Date.now()
  const out = join(here, 'm1-runs', new Date(started).toISOString().replace(/:/g, '-') + '-' + id)
  await mkdir(out, { recursive: true, mode: 0o700 })
  const signal = AbortSignal.any([interrupt.signal, AbortSignal.timeout(Math.ceil(timeout))])
  const sent = []
  const samples = { count: 0, percent: false }
  const outlineChecks = {}
  const learnerTokens = { calls: 0, reportedCalls: 0, input: 0, cacheHit: 0, output: 0 }
  const report = { persona: id, mode, startedAt: new Date(started).toISOString(), sessionId: null, completed: false,
    endReason: 'error', stuck: false, stuckAt: null, screenshots: [] }
  let page, journal, view, details, connection
  let stage = '等待隔离宿主'
  const shot = async file => { await page.shot(join(out, file)); report.screenshots.push(file) }

  try {
    connection = await host(signal)
    report.model = mode === 'mock' ? 'mock-tutor' : connection.model
    stage = '新建会话并填写开始表单'
    // 浏览器偶尔启动超时。这时还没建会话、没调模型，重开一个就行，免得白输一次 key。
    for (let attempt = 1; !page; attempt++) {
      try { page = await openBrowser(connection.root, connection.url, signal) }
      catch (err) {
        if (signal.aborted || attempt === 3) throw err
        console.log(`${id} 浏览器没启动好，重试第 ${attempt} 次…`)
      }
    }
    report.sessionId = await startSession(page, persona, signal)
    console.log(`${id} 已开始，等导师出题…`)
    journal = new Journal(connection.root, report.sessionId)
    let previousEnd = -1
    let previousProgress
    let unchanged = 0
    let reminded = false
    const answeredHostCalls = new Set()
    const reportedJudgments = new Set()
    while (true) {
      stage = '等待导师结束新回合'
      const waitStarted = Date.now()
      let waitTicks = 0
      const event = await until(async () => {
        await journal.refresh()
        const elapsed = Date.now() - waitStarted
        if (elapsed >= (waitTicks + 1) * 30000) {
          waitTicks = Math.floor(elapsed / 30000)
          console.log(`${id} 仍在等导师（已等 ${waitTicks * 30} 秒）`)
        }
        const pendingHost = journal.pendingHostQuestion
        if (pendingHost && !answeredHostCalls.has(pendingHost.callId)) {
          return { kind: 'host-question', call: pendingHost }
        }
        if (journal.end?.seq > previousEnd && journal.turn === journal.end.turn) {
          return { kind: 'turn-end', end: journal.end }
        }
        return null
      }, stage, signal)
      if (event.kind === 'host-question') {
        if (sent.length >= maxTurns) {
          report.endReason = 'max-turns'
          console.log(`${id} 已达发言上限（${maxTurns} 轮），停止继续作答`)
          break
        }
        answeredHostCalls.add(event.call.callId)
        stage = '生成宿主提问框回答'
        const lastText = journal.messages.at(-1)?.text ?? ''
        const qs = event.call.questions.length ? event.call.questions : [{ header: '', question: '', options: [] }]
        const answers = []
        for (const q of qs) {
          const ans = await reply(persona, { kind: 'host-question', ...q }, lastText, connection.model, learnerTokens, signal)
          answers.push(ans.replace(/\r?\n+/g, ' ').trim() || persona.mock.intake)
        }
        stage = '填写宿主提问框'
        const time = Date.now()
        await answerHostQuestion(page, answers, signal)
        const recordedText = answers.length === 1
          ? answers[0]
          : qs.map((q, idx) => `${q.question ? `${idx + 1}. ${q.question}\n` : `${idx + 1}. `}${answers[idx]}`).join('\n')
        sent.push({ time, text: recordedText, via: 'host-question', probeId: null })
        console.log(`${id} 导师用了宿主提问框，已代答`)
        continue
      }
      const end = event.end
      previousEnd = end.seq
      stage = '读取回合结束后的白板'
      view = await goalView(page, report.sessionId)
      if (!view) throw new Error('开始后未读到学习目标')
      await sampleBoard(page, samples)
      for (const item of [...view.probes].sort((a, b) => a.seq - b.seq)) {
        if (item.judgment && !reportedJudgments.has(item.id)) {
          reportedJudgments.add(item.id)
          console.log(`${id} 第 ${item.seq} 题判定：${verdictNames[item.judgment.verdict] ?? item.judgment.verdict}`)
        }
      }
      if (end.kind !== 'completed') throw new Error(`导师回合结束：${end.kind}${end.code ? ' / ' + end.code : ''}`)
      const probe = view.pendingProbe
      if (diagnosisDone(view)) break
      if (view.probes.filter(p => p.answer).length >= endAfter) {
        stage = '学习者点击结束诊断'
        console.log(`${id} 已答满 ${endAfter} 题，主动结束诊断`)
        await target(page, '[data-dt2-board="embedded"] [data-dt2-action="end-diagnosis"]', signal)
        view = await until(async () => {
          const next = await goalView(page, report.sessionId)
          return diagnosisDone(next) && next
        }, stage, signal, 15000)
        // /diagnosis/end 先更新阶段，导师会被唤醒另开一个回合起草。
        continue
      }
      if (sent.length >= maxTurns) {
        report.endReason = 'max-turns'
        console.log(`${id} 已达发言上限（${maxTurns} 轮），停止继续作答`)
        break
      }
      const state = progress(view)
      unchanged = state === previousProgress ? unchanged + 1 : 0
      if (!unchanged) reminded = false
      previousProgress = state
      if (unchanged >= 2 && reminded) {
        report.stuck = true
        report.stuckAt = { turn: end.turn, phase: view.phase, pending: probe?.id ?? null, unjudged: view.unjudgedProbe?.id ?? null }
        report.endReason = 'stuck'
        console.log(`${id} 连续无进展，判定卡住`)
        break
      }
      const lastText = journal.messages.findLast(m => m.turn === end.turn)?.text ?? ''
      const newProbe = probe && !sent.some(s => s.probeId === probe.id)
      if (newProbe && !report.screenshots.length) {
        stage = '拍摄诊断白板与对话问题卡片'
        await target(page, `[data-dt2-board="embedded"] [data-dt2-pending="${probe.id}"]`, signal, false)
        await inspectDiagnosingMap(page, view, signal)
        await shot('01-diagnosing.png')
        await target(page, card(probe.id), signal, false)
        await shot('02-chat-question.png')
      }
      stage = '生成学习者回答'
      let text = await reply(persona, newProbe ? probe : null, lastText, connection.model, learnerTokens, signal)
      if (unchanged && !newProbe) {
        text += ' 请查看白板上的进度，继续诊断。'
        reminded = true
      }
      const via = newProbe && probe.kind === 'choice' && probe.options?.length ? 'card' : 'chat'
      stage = via === 'card' ? '点击对话卡片选项' : '发送对话原话'
      const time = Date.now()
      if (via === 'card') {
        const choice = probe.options.indexOf(text)
        if (choice < 0) throw new Error('未在题目选项中匹配到学习者选择')
        const clicked = await target(page, `${card(probe.id)} [data-dt2-option="${choice}"]`, signal)
        text = clicked.text.trim()
      } else await sendChat(page, text, signal)
      sent.push({ time, text, via, probeId: newProbe ? probe.id : null })
      if (newProbe) {
        const labels = new Map(view.concepts.map(c => [c.id, c.label]))
        const conceptText = probe.conceptIds.map(cid => labels.get(cid) ?? cid).join('、')
        const kindText = kindNames[probe.kind] ?? probe.kind
        console.log(`${id} 第 ${probe.seq} 题（${kindText}${conceptText ? ' · ' + conceptText : ''}）→ 已作答`)
      } else {
        console.log(`${id} 已回复导师${reminded ? '（已提醒看白板继续诊断）' : ''}`)
      }
    }
    if (diagnosisDone(view)) {
      report.endReason = view.diagnosisCompleteReason
      report.diagnosisTurn = journal.end.turn
      stage = '检查并拍摄结果页'
      details = await inspectResults(page, view, signal, shot, samples)
      stage = '检查学习路线'
      await inspectOutline({ page, journal, signal, shot, fallback, checks: outlineChecks, edges: view.edges, mode })
      stage = '检查知识点地图'
      await inspectMap({ page, journal, signal, shot, checks: outlineChecks })
    }
  } catch (err) {
    if (interrupt.signal.aborted) report.endReason = 'interrupted'
    else if (signal.aborted) report.endReason = 'timeout'
    report.error = { stage, message: signal.aborted ? report.endReason : err.message }
    if (page && !interrupt.signal.aborted) await page.shot(join(out, '99-error.png')).then(() => report.screenshots.push('99-error.png'), () => {})
  } finally {
    // 超时、卡住和宿主错误也交出已观察到的材料。
    if (page && report.sessionId && !signal.aborted) {
      try { view = (await goalView(page, report.sessionId)) ?? view } catch { /* 保留上次状态 */ }
    }
    try { await journal?.refresh() } finally { await page?.close() }
    const messages = journal?.messages ?? []
    const hostQuestions = journal?.hostQuestions ?? []
    report.completed = diagnosisDone(view)
    report.probes = view?.probeCount ?? 0
    report.learnerTurns = sent.length
    report.answerPaths = [...new Set(sent.filter(s => s.probeId).map(s => s.via))]
    report.checks = { ...checks(view, sent, messages, samples, details, hostQuestions, report.endReason), ...outlineChecks }
    report.tutorTokens = journal?.tokens() ?? { input: null, cacheHit: null, output: null, calls: 0, reportedCalls: 0 }
    report.learnerTokens = learnerTokens
    report.elapsedMs = Date.now() - started
    const hide = value => {
      let safe = value.replace(/([?&]token=)[^\s&#"<>]+/gi, '$1[已隐藏]')
      const secret = mode === 'real' && process.env.DEEPSEEK_API_KEY
      if (secret) safe = safe.replaceAll(secret, '[已隐藏]')
      return safe
    }
    await writeFile(join(out, 'report.json'), hide(JSON.stringify(report, null, 2)) + '\n')
    await writeFile(join(out, 'transcript.md'), hide(transcript(persona, report, view, sent, messages, hostQuestions)))
    const t = report.tutorTokens
    const fmt = value => (typeof value === 'number' && Number.isFinite(value) ? String(value) : '-')
    console.log(
      `${id} 结束：${report.probes} 题 · 原因 ${report.endReason} · 导师 token（输入 ${fmt(t.input)} / 缓存命中 ${fmt(t.cacheHit)} / 输出 ${fmt(t.output)}）· ${relative(here, out)}/report.json`,
    )
  }
  const stoppedByMaxTurns = !report.completed && report.endReason === 'max-turns'
  if (stoppedByMaxTurns) {
    return !report.error && !report.stuck && Object.values(report.checks).every(c => c.status !== 'failed')
  }
  return report.completed && !report.error && Object.values(report.checks).every(c => c.status === 'passed' || c.status === 'warning')
    && (mode !== 'mock' || endAfter < Infinity || ['card', 'chat'].every(p => report.answerPaths.includes(p)))
}

for (const persona of values.persona === 'all' ? personas : [values.persona]) {
  if (!await run(persona)) process.exitCode = 1
  if (interrupt.signal.aborted) break
}
