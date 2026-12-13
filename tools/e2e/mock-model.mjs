#!/usr/bin/env node
/**
 * M0 本机假模型服务（OpenAI Chat Completions 兼容，只监听 127.0.0.1，零 API key）。
 *
 * 功能：
 *   1. 把每次请求收到的 system prompt、runtime context 和消息数记录到 `--log` 并提供
 *      `GET /__mock/records`，用于验证第 2 条门控（学习会话有协议、普通会话没有）。
 *   2. 按剧本推进 5 题诊断，覆盖聊天与卡片作答、被阻断知识点的生活化出题和选择题降级。
 *   3. 对没有收到导师协议的普通会话，直接返回普通文本，不调用任何工具。
 *
 * 用法：
 *   node tools/e2e/mock-model.mjs [--port 18739] [--log /tmp/dtutor-m0/mock-records.json] [--host-question]
 */
import { createServer } from 'node:http'
import { writeFile } from 'node:fs/promises'

const PROTOCOL_MARKER = 'DIAGNOSTIC TUTOR PROTOCOL'
const STATE_MARKER = '[Diagnostic Tutor State]'

const concepts = [
  ['http-requests', 'HTTP requests and responses'],
  ['saved-copy', 'Reusing a saved copy'],
  ['refresh', 'Refreshing a page'],
  ['content-check', 'Checking for changes'],
  ['etag', 'ETag'],
  ['shared-cache', 'Shared cache'],
]

const script = [
  {
    ask: { conceptIds: ['http-requests'], kind: 'explain', question: 'When a browser opens a page, what does the browser send and what does it receive?', intent: 'Check the prerequisite' },
    judge: { verdict: 'gap', reason: 'The request and response roles were not explained.' },
  },
  {
    everyday: true,
    ask: {
      conceptIds: ['saved-copy'], kind: 'choice',
      question: 'A picture on a page shows up instantly the second time you visit. Where might your browser get it from?',
      options: ['A copy it saved earlier', 'The page you visited just before this one', 'A new picture made by the browser'],
      intent: 'Check reuse in a familiar situation',
    },
    judge: { verdict: 'solid', reason: 'Selected the saved copy on the question card.' },
  },
  {
    ask: { conceptIds: ['saved-copy'], kind: 'explain', question: 'If you close the browser and open it again, what might happen to that saved picture? Why?', intent: 'Follow up on reuse with an open question' },
    judge: { verdict: 'gap', reason: 'No explanation of what happens to the copy.' },
  },
  {
    everyday: true,
    ask: { conceptIds: ['refresh'], kind: 'predict', question: 'You refresh a page that you just opened. Which parts, if any, do you expect the browser to fetch again?', intent: 'Check what the learner expects from a refresh' },
    judge: { verdict: 'gap', reason: 'No prediction about what gets fetched.' },
  },
  {
    everyday: true,
    ask: { conceptIds: ['content-check'], kind: 'explain', question: 'You revisit a page with a shop menu. How might your browser tell whether the menu has changed since yesterday?', intent: 'Check how the learner thinks changes are detected' },
    judge: { verdict: 'gap', reason: 'No explanation of how changes are detected.' },
  },
]

function parseArgs(argv) {
  const opts = { port: 18739, log: undefined, hostQuestion: false }
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--port') opts.port = Number(argv[++i])
    else if (argv[i] === '--log') opts.log = argv[++i]
    else if (argv[i] === '--host-question') opts.hostQuestion = true
  }
  return opts
}

function contentToString(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map((part) => (part && typeof part === 'object' && typeof part.text === 'string' ? part.text : ''))
    .join('\n')
}

function tryJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** 根据对话历史里的工具结果决定下一步剧本动作。 */
function decideAction(messages, hasProtocol, hostQuestion = false) {
  if (!hasProtocol) {
    return { kind: 'text', text: 'Ordinary session mock reply (no tutor protocol).' }
  }

  // 把 tool_call_id -> tool name 建索引，再统计已执行的工具结果
  const callNameById = new Map()
  const toolResults = []
  let lastRole = ''

  for (const msg of messages) {
    lastRole = msg.role
    if (msg.role === 'assistant' && Array.isArray(msg.tool_calls)) {
      for (const tc of msg.tool_calls) {
        if (tc?.id && tc?.function?.name) callNameById.set(tc.id, tc.function.name)
      }
    }
    if (msg.role === 'tool') {
      const name = msg.name ?? callNameById.get(msg.tool_call_id) ?? ''
      const parsed = tryJson(contentToString(msg.content))
      toolResults.push({ name, parsed })
    }
  }

  const hasHostQuestion = toolResults.some((r) => r.name === 'ask_user_question')
  const hasIntake = toolResults.some((r) => r.name === 'tutor_intake' && r.parsed?.ok === true)
  const hasMap = toolResults.some((r) => r.name === 'tutor_map' && r.parsed?.ok === true)
  const asks = toolResults.filter((r) => r.name === 'tutor_ask' && typeof r.parsed?.probeId === 'string')
  const judges = toolResults.filter((r) => r.name === 'tutor_judge' && r.parsed?.ok === true)

  // 刚出完一道题：按协议停下来等学习者回答，不要立刻 judge。
  // 宿主每一步都会把状态摘要（systemPrompt.context）以 user 角色的 <system-reminder> 插进来，
  // 所以「最后一条是 user」不代表学习者回答了：只认最后一次 tutor_ask 结果之后、不是 system-reminder 的 user 消息。
  let lastAskIndex = -1
  messages.forEach((msg, index) => {
    if (msg.role === 'tool' && (msg.name ?? callNameById.get(msg.tool_call_id)) === 'tutor_ask') lastAskIndex = index
  })
  const learnerReplied = messages.slice(lastAskIndex + 1).some((msg) => {
    if (msg.role !== 'user') return false
    const text = contentToString(msg.content).trim()
    return text.length > 0 && !text.startsWith('<system-reminder>')
  })
  const awaitingAnswer = lastAskIndex >= 0 && !learnerReplied && asks.length > judges.length
  if (awaitingAnswer && lastRole !== 'assistant') {
    const isChoice = asks[asks.length - 1]?.parsed?.kind === 'choice'
    return {
      kind: 'text',
      text: isChoice
        ? 'Please pick an option on the question card above.'
        : 'Please answer the question card above in the chat.',
    }
  }

  // 工具被拒（ok:false / isError）时停下来报告，别原地重试：上一轮实跑就因为 tutor_judge 被拒后重试了 400 次。
  const lastResult = toolResults[toolResults.length - 1]
  if (lastRole === 'tool' && lastResult && lastResult.parsed?.ok !== true && lastResult.name !== 'tutor_ask' && lastResult.name !== 'ask_user_question') {
    return { kind: 'text', text: `Mock stopped: ${lastResult.name} was rejected (${JSON.stringify(lastResult.parsed)?.slice(0, 300)}).` }
  }

  if (hostQuestion && !hasHostQuestion) {
    return {
      kind: 'tool',
      name: 'ask_user_question',
      args: {
        questions: [
          {
            id: 'q-background',
            header: '背景了解',
            question: '你之前在项目里接触过 HTTP 缓存吗？',
            options: [
              { label: '完全没接触过', description: '刚入门，还没配置过缓存响应头' },
              { label: '用过一点', description: '写过接口或调过 max-age、ETag' },
            ],
          },
          {
            id: 'q-goal',
            header: '学习目标',
            question: '这次学 HTTP 缓存，你最想解决什么问题？',
            options: [
              { label: '理解基本概念', description: '弄清 Cache-Control、ETag 和 304 的关系' },
              { label: '排查线上问题', description: '搞懂浏览器缓存和 CDN 怎么配合' },
            ],
          },
        ],
      },
    }
  }

  if (!hasIntake) {
    return {
      kind: 'tool',
      name: 'tutor_intake',
      args: {
        goal: 'Learn HTTP caching',
        background: 'Built simple REST APIs before',
        purpose: 'M0 verification',
      },
    }
  }

  if (!hasMap) {
    return {
      kind: 'tool',
      name: 'tutor_map',
      args: {
        expectedRev: 0,
        ops: [
          ...concepts.map(([id, label]) => ({ op: 'add', id, label })),
          ...concepts.slice(1).map(([to], index) => ({ op: 'link', from: concepts[index][0], to })),
        ],
      },
    }
  }

  if (asks.length > judges.length) {
    return {
      kind: 'tool',
      name: 'tutor_judge',
      args: {
        probeId: asks[judges.length].parsed.probeId,
        ...script[judges.length].judge,
      },
    }
  }

  const lastJudgment = judges.at(-1)?.parsed
  if (judges.length === 2 && (lastJudgment.storedVerdict !== 'partial' || lastJudgment.choiceDowngraded !== true)) {
    return { kind: 'text', text: 'Mock stopped: expected the choice verdict to be downgraded to partial.' }
  }

  const step = script[asks.length]
  if (step) {
    const next = lastJudgment?.next ?? ''
    if (step.everyday && (!next.includes(`"${step.ask.conceptIds[0]}"`) || !next.includes('reason: everyday-check'))) {
      return { kind: 'text', text: 'Mock stopped: expected the next focus to be the nearest blocked concept.' }
    }
    return { kind: 'tool', name: 'tutor_ask', args: step.ask }
  }

  return {
    kind: 'text',
    text: 'Five diagnostic probes are recorded on your whiteboard. The remaining concepts were held off because of prerequisite gaps.',
  }
}

function sendSse(res, id, model, action, callSeq) {
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
  })
  const created = Math.floor(Date.now() / 1000)
  const emit = (chunk) => res.write(`data: ${JSON.stringify(chunk)}\n\n`)

  if (action.kind === 'tool') {
    const callId = `call_mock_${callSeq}`
    const argJson = JSON.stringify(action.args)
    emit({
      id,
      object: 'chat.completion.chunk',
      created,
      model,
      choices: [
        {
          index: 0,
          delta: {
            role: 'assistant',
            content: null,
            tool_calls: [{ index: 0, id: callId, type: 'function', function: { name: action.name, arguments: '' } }],
          },
          finish_reason: null,
        },
      ],
    })
    emit({
      id,
      object: 'chat.completion.chunk',
      created,
      model,
      choices: [
        {
          index: 0,
          delta: {
            tool_calls: [{ index: 0, function: { arguments: argJson } }],
          },
          finish_reason: null,
        },
      ],
    })
    emit({
      id,
      object: 'chat.completion.chunk',
      created,
      model,
      choices: [{ index: 0, delta: {}, finish_reason: 'tool_calls' }],
      usage: { prompt_tokens: 120, completion_tokens: 24, total_tokens: 144 },
    })
  } else {
    emit({
      id,
      object: 'chat.completion.chunk',
      created,
      model,
      choices: [{ index: 0, delta: { role: 'assistant', content: action.text }, finish_reason: null }],
    })
    emit({
      id,
      object: 'chat.completion.chunk',
      created,
      model,
      choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
      usage: { prompt_tokens: 100, completion_tokens: 16, total_tokens: 116 },
    })
  }
  res.end('data: [DONE]\n\n')
}

function sendJsonCompletion(res, id, model, action, callSeq) {
  const created = Math.floor(Date.now() / 1000)
  const message =
    action.kind === 'tool'
      ? {
          role: 'assistant',
          content: null,
          tool_calls: [
            {
              id: `call_mock_${callSeq}`,
              type: 'function',
              function: { name: action.name, arguments: JSON.stringify(action.args) },
            },
          ],
        }
      : { role: 'assistant', content: action.text }
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
  res.end(
    JSON.stringify({
      id,
      object: 'chat.completion',
      created,
      model,
      choices: [{ index: 0, message, finish_reason: action.kind === 'tool' ? 'tool_calls' : 'stop' }],
      usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
    }),
  )
}

const options = parseArgs(process.argv.slice(2))
const records = []
let seq = 0

async function persistLog() {
  if (!options.log) return
  await writeFile(options.log, `${JSON.stringify(records, null, 2)}\n`, 'utf8')
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  return Buffer.concat(chunks).toString('utf8')
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const method = (req.method ?? 'GET').toUpperCase()

  if (method === 'GET' && url.pathname === '/__mock/records') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ count: records.length, records }, null, 2))
    return
  }

  if (method === 'POST' && url.pathname === '/__mock/reset') {
    records.length = 0
    await persistLog()
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: true }))
    return
  }

  if (method === 'GET' && (url.pathname === '/v1/models' || url.pathname === '/models')) {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ object: 'list', data: [{ id: 'mock-tutor', object: 'model', owned_by: 'local' }] }))
    return
  }

  if (method === 'POST' && (url.pathname === '/v1/chat/completions' || url.pathname === '/chat/completions')) {
    const raw = await readBody(req)
    const body = tryJson(raw) ?? {}
    const messages = Array.isArray(body.messages) ? body.messages : []
    const systemTexts = messages
      .filter((m) => m.role === 'system' || m.role === 'developer')
      .map((m) => contentToString(m.content))
    const systemPrompt = systemTexts.join('\n\n')
    const allTexts = messages.map((m) => contentToString(m.content))
    const stateSnapshots = allTexts.filter((t) => t.includes(STATE_MARKER))
    const hasProtocol = systemPrompt.includes(PROTOCOL_MARKER)
    const hasStateSummary = stateSnapshots.length > 0
    const action = decideAction(messages, hasProtocol, options.hostQuestion)
    seq += 1

    const entry = {
      seq,
      at: new Date().toISOString(),
      model: body.model ?? 'mock-tutor',
      stream: Boolean(body.stream),
      hasProtocol,
      hasStateSummary,
      stateSnapshotCount: stateSnapshots.length,
      latestStateSnapshot: stateSnapshots[stateSnapshots.length - 1]?.slice(0, 4000) ?? null,
      systemPromptLength: systemPrompt.length,
      systemPromptPreview: systemPrompt.slice(0, 600),
      toolNames: Array.isArray(body.tools) ? body.tools.map((t) => t?.function?.name ?? t?.name ?? '') : [],
      messageCount: messages.length,
      action,
    }
    records.push(entry)
    await persistLog()
    console.log(
      `[mock-model] #${seq} protocol=${hasProtocol} state=${hasStateSummary} msgs=${messages.length} -> ${
        action.kind === 'tool' ? `tool:${action.name}` : 'text'
      }`,
    )

    const completionId = `chatcmpl-mock-${seq}`
    const model = typeof body.model === 'string' ? body.model : 'mock-tutor'
    if (body.stream) sendSse(res, completionId, model, action, seq)
    else sendJsonCompletion(res, completionId, model, action, seq)
    return
  }

  res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify({ error: { message: `not found: ${method} ${url.pathname}` } }))
})

server.listen(options.port, '127.0.0.1', () => {
  const addr = server.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : options.port
  console.log(`[mock-model] listening on http://127.0.0.1:${actualPort}/v1 (log=${options.log ?? 'memory-only'})`)
})
