import { open, readdir } from 'node:fs/promises'
import { join, relative, isAbsolute } from 'node:path'
import { blueprintIssue } from './m2-results.mjs'

// 每个人设新建的 rc.5 会话只有一个 v4 日志。只取正文、计数和验收用的工具字段。
export class Journal {
  constructor(root, id) {
    this.root = root
    this.id = id
    this.offset = 0
    this.messages = []
    this.turn = null
    this.end = null
    this.calls = 0
    this.usage = { input: 0, cacheHit: 0, output: 0, reportedCalls: 0 }
    this.pendingHostQuestions = new Map()
    this.hostQuestions = []
    this.blueprints = []
  }

  get pendingHostQuestion() {
    return this.pendingHostQuestions.values().next().value ?? null
  }

  async refresh() {
    if (!this.path) {
      const base = join(this.root, 'dsh-home/sessions')
      const projects = await readdir(base, { withFileTypes: true }).catch(missing)
      for (const p of projects) {
        if (!p.isDirectory()) continue
        const dir = join(base, p.name, this.id)
        if ((await readdir(dir).catch(missing)).includes('session.v4.jsonl')) {
          this.path = join(dir, 'session.v4.jsonl')
          break
        }
      }
      if (!this.path) return
    }
    const fd = await open(this.path, 'r')
    try {
      const length = (await fd.stat()).size - this.offset
      if (!length) return
      const buf = Buffer.alloc(length)
      const { bytesRead } = await fd.read(buf, 0, length, this.offset)
      const cut = buf.subarray(0, bytesRead).lastIndexOf(10) + 1
      if (!cut) return
      for (const line of buf.toString('utf8', 0, cut).trimEnd().split('\n')) {
        if (!line.trim()) continue
        this.consume(JSON.parse(line))
      }
      this.offset += cut
    } finally { await fd.close() }
  }

  consume(event) {
    const { type, data } = event
    if (type === 'session') {
      const cwd = typeof event.cwd === 'string' ? relative(this.root, event.cwd) : '..'
      if (event.id !== this.id || cwd === '..' || cwd.startsWith('../') || isAbsolute(cwd)) {
        throw new Error('宿主会话或工作目录与隔离配置不符')
      }
    } else if (type === 'turn/start') {
      this.turn = data.turn
    } else if (type === 'turn/end') {
      this.end = { turn: data.turn, seq: event.seq, kind: data?.reason?.kind ?? 'unknown', code: data?.reason?.error?.code }
    } else if (type === 'tool/call') {
      if (data?.name === 'tutor_blueprint') {
        const args = typeof data.arguments === 'string' ? tryJson(data.arguments) : data.arguments
        this.blueprints.push({
          callId: data.callId, turn: data.turn, expectedRev: args?.expectedRev,
          concepts: Array.isArray(args?.modules) ? args.modules.flatMap(m => Array.isArray(m?.lessons)
            ? m.lessons.map(l => Array.isArray(l?.conceptIds) ? l.conceptIds : []) : []) : [],
        })
      }
      if (data?.name === 'ask_user_question' && data?.callId) {
        const parsed = typeof data.arguments === 'string' ? tryJson(data.arguments) : data.arguments
        const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : []
        const questions = rawQuestions.map(q => ({
          id: q?.id ?? null,
          header: typeof q?.header === 'string' ? q.header : '',
          question: typeof q?.question === 'string' ? q.question : '',
          options: Array.isArray(q?.options)
            ? q.options.map(o => ({
                label: typeof o?.label === 'string' ? o.label : String(o ?? ''),
                description: typeof o?.description === 'string' ? o.description : '',
              }))
            : [],
        }))
        const time = typeof event.time === 'number' ? event.time : Date.parse(event.time)
        const entry = {
          callId: data.callId,
          turn: data.turn ?? this.turn,
          time: Number.isFinite(time) ? time : Date.now(),
          questions,
        }
        this.pendingHostQuestions.set(data.callId, entry)
        if (!this.hostQuestions.some(item => item.callId === data.callId)) {
          this.hostQuestions.push(entry)
        }
      }
    } else if (type === 'tool/result') {
      const callId = data?.message?.source?.callId ?? data?.callId
      if (callId) this.pendingHostQuestions.delete(callId)
      const attempt = this.blueprints.find(a => a.callId === callId)
      if (attempt) {
        const text = data.message.content.filter(b => b.type === 'text').map(b => b.text).join('\n')
        const result = tryJson(text)
        if (result?.ok === true) attempt.saved = { rev: result.rev, author: result.author }
        else attempt.issue = blueprintIssue(text) ?? text.slice(0, 200)
      }
    } else if (type === 'assistant/message' || type === 'assistant/attempt') {
      this.calls++
      // 成功的 message 已带最终用量，失败 attempt 可能只在最后一个 usage chunk 里有计数。
      const usage = data?.usage ?? data?.stream?.findLast(row => row.chunk?.type === 'usage')?.chunk?.usage
      if (usage && Number.isFinite(usage.inputTokens) && Number.isFinite(usage.outputTokens)) {
        this.usage.reportedCalls++
        this.usage.input += usage.inputTokens + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
        this.usage.cacheHit += usage.cacheReadTokens ?? 0
        this.usage.output += usage.outputTokens
      }
      if (type === 'assistant/message' && event.surfaceOp === 'append' && Array.isArray(data?.message?.content)) {
        const time = typeof event.time === 'number' ? event.time : Date.parse(event.time)
        const stamp = Number.isFinite(time) ? time : 0
        for (const block of data.message.content) {
          if (block.type === 'text' && block.text.trim()) {
            this.messages.push({ time: stamp, turn: data.turn, text: block.text })
          }
        }
      }
    }
  }

  tokens() {
    const counts = this.usage.reportedCalls ? this.usage : { input: null, cacheHit: null, output: null, reportedCalls: 0 }
    return { ...counts, calls: this.calls }
  }
}

function tryJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function missing(err) {
  if (err.code === 'ENOENT') return []
  throw err
}
