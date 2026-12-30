/** 多来源 TTS：URL 安全校验、本机配置与参考音频、GPT-SoVITS 托管与优先队列、OpenAI 兼容合成及冷启动阻塞。 */
import { EventEmitter } from 'node:events'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { remoteVoice } from '../../src/client/lecture/cloud-voice.js'
import type { Voice } from '../../src/client/lecture/voice.js'
import { GptSovitsRuntime } from '../../src/host/lecture/gptsovits.js'
import { patchInferYamlText, resolveGptSovitsDevice, syncInferYaml } from '../../src/host/lecture/gptsovits-device.js'
import { buildModelDownloadScript, pipMirrorArgs, torchIndexAttempts } from '../../src/host/lecture/gptsovits-install.js'
import { createVoiceHandler, openAiSpeechUrl, Speech, VOICE_PREFIX } from '../../src/host/lecture/speech.js'
import { buildCommunitySearchPrompt, inferLangFromPath, isSafeRepoPath, scanVoiceDirectory, TtsCommunity } from '../../src/host/lecture/tts-community.js'
import { buildGptSovitsPrompt, detectAudioFormat, TtsStore } from '../../src/host/lecture/tts-config.js'
import { inferVoiceVersion, isAllowedTtsUrl, parseVoiceChoice, VOICE_PREF_RE } from '../../src/model/tts.js'

function wav(samples = 160): Buffer {
  const buf = Buffer.alloc(44 + samples)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(0xffffffff, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(16000, 24)
  buf.writeUInt32LE(32000, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(0xffffffff, 40)
  return buf
}

describe('模型与安全校验', () => {
  it('只放行 HTTPS 与本机/局域网 HTTP，拒绝公网明文 HTTP 和 file://', () => {
    expect(isAllowedTtsUrl('https://api.openai.com/v1')).toBe(true)
    expect(isAllowedTtsUrl('http://127.0.0.1:9880')).toBe(true)
    expect(isAllowedTtsUrl('http://localhost:8880/v1')).toBe(true)
    expect(isAllowedTtsUrl('http://192.168.1.50:9880')).toBe(true)
    expect(isAllowedTtsUrl('http://10.0.0.8:9880')).toBe(true)
    expect(isAllowedTtsUrl('http://gpu-box.local:9880')).toBe(true)
    expect(isAllowedTtsUrl('http://example.com/v1')).toBe(false)
    expect(isAllowedTtsUrl('file:///etc/passwd')).toBe(false)
    expect(isAllowedTtsUrl('not-a-url')).toBe(false)
  })

  it('正确解析多种来源的音色选择并校验偏好格式', () => {
    expect(parseVoiceChoice('')).toEqual({ provider: 'system' })
    expect(parseVoiceChoice('system:Tingting')).toEqual({ provider: 'system', name: 'Tingting' })
    expect(parseVoiceChoice('deepseek:stella')).toEqual({ provider: 'deepseek', voice: 'stella' })
    expect(parseVoiceChoice('gptsovits:gs-abc123')).toEqual({ provider: 'gptsovits', voiceId: 'gs-abc123' })
    expect(parseVoiceChoice('openai:oa-1:v-2')).toEqual({ provider: 'openai', endpointId: 'oa-1', voiceId: 'v-2' })
    expect(parseVoiceChoice('gptsovits:../bad')).toEqual({ provider: 'system' })

    expect(VOICE_PREF_RE.test('gptsovits:gs-abc123')).toBe(true)
    expect(VOICE_PREF_RE.test('openai:oa-1:v-2')).toBe(true)
    expect(VOICE_PREF_RE.test('gptsovits:../bad')).toBe(false)

    expect(inferVoiceVersion({ sovitsWeights: '/w/s2Gv2Pro.pth' }, 'v5turbo')).toBe('v2Pro')
    expect(inferVoiceVersion({ sovitsWeights: '/m/v4/ami_e10.pth' }, 'v5turbo')).toBe('v4')
    expect(inferVoiceVersion({ modelVersion: 'v2ProPlus', sovitsWeights: '/m/custom.pth' }, 'v5turbo')).toBe('v2ProPlus')
    expect(inferVoiceVersion({}, 'v5turbo')).toBe('v5turbo')
  })

  it('规范化 OpenAI 兼容 /audio/speech 地址', () => {
    expect(openAiSpeechUrl('https://api.openai.com')).toBe('https://api.openai.com/v1/audio/speech')
    expect(openAiSpeechUrl('https://api.openai.com/v1/')).toBe('https://api.openai.com/v1/audio/speech')
    expect(openAiSpeechUrl('http://127.0.0.1:8880/v1/audio/speech')).toBe('http://127.0.0.1:8880/v1/audio/speech')
  })
})

describe('TtsStore 配置、外部热重载与参考音频管理', () => {
  it('原子保存配置、掩码 API Key，并在外部会话修改 tts.json 后自动重载', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dt2-tts-store-'))
    const store = await new TtsStore(dir).open()
    const ep = await store.upsertOpenAiEndpoint({
      name: 'My Gateway',
      baseUrl: 'https://tts.example.com/v1',
      apiKey: 'sk-super-secret',
      model: 'tts-1',
      responseFormat: 'mp3',
      voices: [{ name: 'Alloy', voice: 'alloy' }],
    })
    const views = store.toOpenAiViews()
    expect(views).toHaveLength(1)
    expect(views[0]!.hasKey).toBe(true)
    expect(JSON.stringify(views)).not.toContain('sk-super-secret')

    // 编辑时不传 apiKey 应保留原密钥
    await store.upsertOpenAiEndpoint({
      id: ep.id,
      name: 'My Gateway v2',
      baseUrl: 'https://tts.example.com/v1',
      model: 'tts-1-hd',
      responseFormat: 'wav',
      voices: [{ id: ep.voices[0]!.id, name: 'Alloy', voice: 'alloy' }],
    })
    expect(store.config.openai[0]!.apiKey).toBe('sk-super-secret')

    // 模拟 DSH 安装会话直接写 tts.json
    const external = {
      ...store.config,
      gptsovits: {
        ...store.config.gptsovits,
        enabled: true,
        command: '/opt/venv/bin/python api_v2.py -a 127.0.0.1 -p 9880',
        version: 'v5turbo',
      },
    }
    await new Promise((r) => setTimeout(r, 20))
    await writeFile(store.configPath, JSON.stringify(external, null, 2))
    await store.reload()
    expect(store.config.gptsovits.enabled).toBe(true)
    expect(store.config.gptsovits.command).toContain('api_v2.py')
  })

  it('校验参考音频魔数并支持保存、回读和删音色时清理托管文件', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dt2-tts-audio-'))
    const store = await new TtsStore(dir).open()
    expect(detectAudioFormat(Buffer.from('hello world, not audio'))).toBeNull()
    await expect(store.saveRefAudio(Buffer.from('not audio at all'))).rejects.toThrow('unsupported-audio')

    const saved = await store.saveRefAudio(wav())
    expect(saved.refAudio).toMatch(/^ref-[0-9a-f]{16}\.wav$/)
    expect(saved.mime).toBe('audio/wav')
    expect((await store.readManagedAudio(saved.refAudio))?.bytes.length).toBeGreaterThan(44)
    expect(store.resolveRefAudio('../escape.wav')).toBeNull()

    const voice = await store.upsertGptSovitsVoice({
      name: '小满',
      refAudio: saved.refAudio,
      promptText: '你好，我是参考音频。',
      promptLang: 'zh',
      textLang: 'auto',
    })
    await store.deleteGptSovitsVoice(voice.id)
    expect(await store.readManagedAudio(saved.refAudio)).toBeNull()
  })

  it('生成包含魔搭优先、v5turbo 与排错日志的 DSH 安装/修复提示词', () => {
    const install = buildGptSovitsPrompt({
      mode: 'install',
      locale: 'zh',
      configPath: '/tmp/tts.json',
      installDir: '/tmp/gpt-sovits',
      baseUrl: 'http://127.0.0.1:9880',
      version: 'v5turbo',
      command: '',
    })
    expect(install).toContain('ModelScope')
    expect(install).toContain('v5turbo')
    expect(install).toContain('v2Pro')
    expect(install).toContain('/tmp/tts.json')

    const repair = buildGptSovitsPrompt({
      mode: 'repair',
      locale: 'zh',
      configPath: '/tmp/tts.json',
      installDir: '/tmp/gpt-sovits',
      baseUrl: 'http://127.0.0.1:9880',
      version: 'v5turbo',
      command: 'python api_v2.py',
      lastError: 'ModuleNotFoundError: torch',
      logs: ['Traceback...', 'ModuleNotFoundError: torch'],
    })
    expect(repair).toContain('排查并修复')
    expect(repair).toContain('ModuleNotFoundError: torch')
  })
})

describe('GptSovitsRuntime 托管进程、串行优先队列与权重切换', () => {
  it('串行执行推理且 play 任务插队到 prefetch 前面', async () => {
    const runtime = new GptSovitsRuntime()
    const order: string[] = []
    let releaseFirst!: () => void
    const first = runtime.enqueue('prefetch', () => new Promise<string>((resolve) => {
      order.push('first-start')
      releaseFirst = () => { order.push('first-end'); resolve('first') }
    }))
    const p2 = runtime.enqueue('prefetch', async () => { order.push('prefetch-2'); return 'p2' })
    const urgent = runtime.enqueue('play', async () => { order.push('play-urgent'); return 'urgent' })
    releaseFirst()
    expect(await Promise.all([first, urgent, p2])).toEqual(['first', 'urgent', 'p2'])
    expect(order).toEqual(['first-start', 'first-end', 'play-urgent', 'prefetch-2'])
  })

  it('按需拉起本地进程、按需切换自定义权重、合成 WAV 并在 stop 时回收子进程', async () => {
    const installDir = await mkdtemp(join(tmpdir(), 'dt2-gs-dir-'))
    let serverUp = false
    const fakeChild = Object.assign(new EventEmitter(), {
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      exitCode: null as number | null,
      killed: false,
      kill: vi.fn(() => {
        fakeChild.killed = true
        fakeChild.exitCode = 0
        fakeChild.emit('exit', 0, null)
        return true
      }),
    })
    const spawnMock = vi.fn(() => {
      setTimeout(() => { serverUp = true }, 20)
      return fakeChild as never
    })
    const calls: string[] = []
    const send = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input)
      calls.push(`${init?.method ?? 'GET'} ${url}`)
      if (url.endsWith('/openapi.json') || url.endsWith('/')) {
        if (!serverUp) throw new Error('ECONNREFUSED')
        return new Response('{}', { status: 200 })
      }
      if (url.includes('/set_gpt_weights') || url.includes('/set_sovits_weights')) {
        return new Response('ok', { status: 200 })
      }
      if (url.endsWith('/tts')) {
        return new Response(new Uint8Array(wav()), { status: 200, headers: { 'content-type': 'audio/wav' } })
      }
      return new Response('not found', { status: 404 })
    })

    const runtime = new GptSovitsRuntime({ send, spawnProcess: spawnMock as never, pollMs: 10, startTimeoutMs: 2000 })
    const cfg = {
      enabled: true,
      mode: 'local' as const,
      baseUrl: 'http://127.0.0.1:9880',
      installDir,
      command: 'python api_v2.py',
      version: 'v5turbo' as const,
      device: 'auto' as const,
      mirror: 'modelscope-first' as const,
      pipMirror: 'tuna' as const,
      repoUrl: 'https://github.com/RVC-Boss/GPT-SoVITS.git',
      repoBranch: '',
      idleMinutes: 15,
      voices: [],
    }
    const voice = {
      id: 'gs-1',
      name: '角色A',
      refAudio: 'ref-a.wav',
      promptText: '你好',
      promptLang: 'zh' as const,
      textLang: 'auto' as const,
      gptWeights: '/models/a.ckpt',
      sovitsWeights: '/models/a.pth',
    }
    const audio1 = await runtime.synthesize(cfg, installDir, voice, '/tmp/ref-a.wav', '第一句', 'zh', 'play')
    expect(audio1.length).toBeGreaterThan(44)
    expect(spawnMock).toHaveBeenCalledTimes(1)
    expect(calls.filter((c) => c.includes('/set_gpt_weights'))).toHaveLength(1)
    expect(calls.filter((c) => c.includes('/set_sovits_weights'))).toHaveLength(1)

    // 同一音色第二句不再重复切换权重或重新启动进程
    await runtime.synthesize(cfg, installDir, voice, '/tmp/ref-a.wav', '第二句', 'zh', 'play')
    expect(spawnMock).toHaveBeenCalledTimes(1)
    expect(calls.filter((c) => c.includes('/set_gpt_weights'))).toHaveLength(1)

    await runtime.stop()
    expect(fakeChild.kill).toHaveBeenCalledWith('SIGTERM')
  })

  it('仅有 api_v2.py 但没有虚拟环境和启动命令的半成品目录不会被误判为已安装', async () => {
    const bareDir = await mkdtemp(join(tmpdir(), 'dt2-gs-bare-'))
    await writeFile(join(bareDir, 'api_v2.py'), '# stub')
    const runtime = new GptSovitsRuntime({ send: async () => { throw new Error('ECONNREFUSED') } })
    const status = await runtime.status({
      enabled: false, mode: 'local', baseUrl: 'http://127.0.0.1:9880', installDir: bareDir, command: '',
      version: 'v5turbo', device: 'auto', mirror: 'modelscope-first', pipMirror: 'tuna', repoUrl: '', repoBranch: '', idleMinutes: 15, voices: [],
    }, bareDir)
    expect(status.phase).toBe('uninstalled')
  })
})

describe('多来源 HTTP 路由与合成集成', () => {
  const invoke = async (
    handler: ReturnType<typeof createVoiceHandler>,
    method: string,
    path: string,
    body?: Buffer | object,
  ) => {
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      body: undefined as unknown,
      setHeader(name: string, value: string) { this.headers[name.toLowerCase()] = value },
      end(value: unknown) { this.body = value },
    }
    const chunk = body === undefined ? undefined : Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body))
    const req = Object.assign((async function* () { if (chunk) yield chunk })(), { method, url: VOICE_PREFIX + path })
    await handler(req as never, res as never, {})
    return res
  }

  it('支持 OpenAI 兼容与 GPT-SoVITS 配置、上传音频、合成与 DSH 会话提示词触发', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'dt2-tts-http-'))
    const cacheDir = await mkdtemp(join(tmpdir(), 'dt2-tts-cache-'))
    const store = await new TtsStore(dataDir).open()
    const send = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url.endsWith('/openapi.json')) return new Response('{}', { status: 200 })
      if (url.endsWith('/tts')) return new Response(new Uint8Array(wav()), { status: 200 })
      if (url.endsWith('/v1/audio/speech')) return new Response(new Uint8Array(wav()), { status: 200, headers: { 'content-type': 'audio/wav' } })
      return new Response('not found', { status: 404 })
    })
    const runtime = new GptSovitsRuntime({ send })
    const speech = new Speech({ ready: async () => false, key: async () => undefined }, send, cacheDir, 0, { store, runtime })
    const prompted: Array<[string, string]> = []
    const handler = createVoiceHandler(speech, {
      store,
      runtime,
      prompt: (sid, text) => { prompted.push([sid, text]); return { prompted: true } },
    })

    // 1. 上传参考音频并添加 GPT-SoVITS 音色
    const up = await invoke(handler, 'POST', '/gptsovits/audio', wav())
    expect(up.statusCode).toBe(200)
    const { refAudio } = JSON.parse(String(up.body)) as { refAudio: string }
    const addGs = await invoke(handler, 'POST', '/gptsovits/voice', {
      name: '小鲸',
      refAudio,
      promptText: '测试台词',
      promptLang: 'zh',
      textLang: 'auto',
    })
    expect(addGs.statusCode).toBe(200)
    const gsVoiceId = (JSON.parse(String(addGs.body)) as { voice: { id: string } }).voice.id

    // 2. 用 GPT-SoVITS 音色合成，并校验 /gptsovits/ready 与 /gptsovits/prepare
    const readyBefore = await invoke(handler, 'GET', `/gptsovits/ready?voiceId=${gsVoiceId}`)
    expect(readyBefore.statusCode).toBe(200)
    expect(JSON.parse(String(readyBefore.body))).toEqual({ ok: true, ready: true })
    const prep = await invoke(handler, 'POST', '/gptsovits/prepare', { voiceId: gsVoiceId })
    expect(prep.statusCode).toBe(200)
    const gsSpeak = await invoke(handler, 'POST', '/speak', { text: '你好世界', voice: `gptsovits:${gsVoiceId}`, locale: 'zh', priority: 'play' })
    expect(gsSpeak.statusCode).toBe(200)
    expect(gsSpeak.headers['content-type']).toBe('audio/wav')

    // 3. 添加 OpenAI 兼容端点并合成
    const addOa = await invoke(handler, 'POST', '/openai/endpoint', {
      name: '本地语音',
      baseUrl: 'http://127.0.0.1:8880/v1',
      apiKey: 'secret-oa-key',
      model: 'kokoro',
      responseFormat: 'wav',
      voices: [{ name: '女声', voice: 'af_bella' }],
    })
    expect(addOa.statusCode).toBe(200)
    const oaBody = JSON.parse(String(addOa.body)) as { endpoint: { id: string; hasKey: boolean; voices: { id: string }[] } }
    expect(oaBody.endpoint.hasKey).toBe(true)
    expect(String(addOa.body)).not.toContain('secret-oa-key')

    const oaSpeak = await invoke(handler, 'POST', '/speak', { text: '你好世界', voice: `openai:${oaBody.endpoint.id}:${oaBody.endpoint.voices[0]!.id}` })
    expect(oaSpeak.statusCode).toBe(200)
    expect(oaSpeak.headers['content-type']).toBe('audio/wav')

    // 4. 触发 DSH 安装会话
    const sess = await invoke(handler, 'POST', '/gptsovits/session', { sessionId: 'session-1', mode: 'install', locale: 'zh' })
    expect(sess.statusCode).toBe(200)
    expect(prompted).toHaveLength(1)
    expect(prompted[0]![0]).toBe('session-1')
    expect(prompted[0]![1]).toContain('ModelScope')
  })
})

describe('前端 GPT-SoVITS 阻塞冷启动与预取策略', () => {
  let made: FakeAudio[]
  class FakeAudio {
    playbackRate = 1; duration = 2; currentTime = 0
    onplaying?: () => void; onended?: () => void; onerror?: () => void
    pause = vi.fn()
    constructor(readonly src: string) { made.push(this) }
    async play() { this.onplaying?.() }
  }
  const settle = async (): Promise<void> => { for (let i = 0; i < 10; i += 1) await Promise.resolve() }

  beforeEach(() => {
    made = []
    vi.stubGlobal('Audio', FakeAudio)
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${made.length + 1}`)
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('GPT-SoVITS 冷启动超过 12 秒时不提前降级系统语音，提示启动中并等就绪后播放；冷启动期间不发预取', async () => {
    vi.useFakeTimers()
    const requests: Array<{ text: string; priority?: string }> = []
    let resolveFirst!: () => void
    vi.stubGlobal('fetch', (_: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { text: string; priority?: string }
      requests.push(body)
      if (requests.length === 1) {
        return new Promise((resolve) => {
          resolveFirst = () => resolve({ ok: true, blob: async () => ({}) })
        })
      }
      return Promise.resolve({ ok: true, blob: async () => ({}) })
    })

    const statuses: string[] = []
    const backupSpoken: string[] = []
    const backup: Voice = { silent: false, speak: (t) => { backupSpoken.push(t); return () => {} } }
    const voice = remoteVoice('gptsovits:gs-1', {
      locale: 'zh',
      backup,
      onTrouble: () => {},
      onStatus: (s) => statuses.push(s),
    })

    // 冷启动前 prepare 不应发请求
    voice.prepare!(['预取1', '预取2'])
    expect(requests).toHaveLength(0)

    const events: string[] = []
    voice.speak('第一句', { rate: 1, onStart: () => events.push('start'), onProgress: () => {}, onEnd: () => events.push('end'), onFail: () => events.push('fail') })

    // 超过 1.5 秒提示 starting，超过 25 秒仍阻塞等待而不切系统语音
    vi.advanceTimersByTime(25_000)
    expect(statuses).toEqual(['starting'])
    expect(backupSpoken).toEqual([])

    resolveFirst()
    await settle()
    expect(statuses).toEqual(['starting', 'ready'])
    expect(made).toHaveLength(1)
    expect(events).toEqual(['start'])

    // 热起来后 prepare 会在防抖后于后台串行逐句预取后续多句，且新队列会替换旧段落
    expect(voice.prefetchCount).toBe(12)
    voice.prepare!(['下一句', '下下句'])
    vi.advanceTimersByTime(300)
    await settle()
    expect(requests.map((r) => [r.text, r.priority])).toEqual([['第一句', 'play'], ['下一句', 'prefetch'], ['下下句', 'prefetch']])
  })

  it('GPT-SoVITS 起不来：换电脑自带的声音接着讲，后面几句不再干等；花钱的服务只提前备两句', async () => {
    vi.useFakeTimers()
    const asked: string[] = []
    vi.stubGlobal('fetch', (_: string, init: RequestInit) => { asked.push((JSON.parse(String(init.body)) as { text: string }).text); return new Promise(() => {}) })
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => {} } }
    const trouble = vi.fn()
    const voice = remoteVoice('gptsovits:gs-1', { locale: 'zh', backup, onTrouble: trouble })
    const options = { rate: 1, onStart: () => {}, onProgress: () => {}, onEnd: () => {}, onFail: () => {} }
    voice.speak('一', options)
    vi.advanceTimersByTime(95_001)
    voice.speak('二', options)
    expect([said, asked, trouble.mock.calls.map(([problem]) => problem)]).toEqual([['一', '二'], ['一'], ['busy']])
    remoteVoice('openai:a:b', { locale: 'zh', backup, onTrouble: trouble }).prepare!(['甲', '乙', '丙'])
    expect(asked).toEqual(['一', '甲', '乙'])
  })

  it('当前句正在合成时暂不抢发预取，且跳段时新预取列表直接替换旧队列', async () => {
    vi.useFakeTimers()
    const requests: Array<{ text: string; priority?: string }> = []
    const pending = new Map<string, () => void>()
    vi.stubGlobal('fetch', (_: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { text: string; priority?: string }
      requests.push(body)
      return new Promise((resolve) => {
        pending.set(body.text, () => resolve({ ok: true, blob: async () => ({}) }))
      })
    })

    const voice = remoteVoice('gptsovits:gs-1', { locale: 'zh', warmed: true, onTrouble: () => {} })
    voice.speak('当前句', { rate: 1, onStart: () => {}, onProgress: () => {}, onEnd: () => {}, onFail: () => {} })
    // 当前句还在合成中，旧段落预取不应立刻发出
    voice.prepare!(['旧段落1', '旧段落2'])
    vi.advanceTimersByTime(500)
    await settle()
    expect(requests.map((r) => [r.text, r.priority])).toEqual([['当前句', 'play']])

    // 跳到新段落，新预取列表直接替换掉旧段落
    voice.prepare!(['新段落1', '新段落2'])
    pending.get('当前句')!()
    await settle()
    vi.advanceTimersByTime(300)
    await settle()
    expect(requests.map((r) => [r.text, r.priority])).toEqual([['当前句', 'play'], ['新段落1', 'prefetch']])

    pending.get('新段落1')!()
    await settle()
    expect(requests.map((r) => [r.text, r.priority])).toEqual([['当前句', 'play'], ['新段落1', 'prefetch'], ['新段落2', 'prefetch']])
  })
})

describe('脚本安装与社区音色模块', () => {
  it('模型下载脚本遵循魔搭优先与 modelscope-only 开关，pip 默认走清华镜像站', () => {
    const msFirst = buildModelDownloadScript('v5turbo', 'modelscope-first')
    expect(msFirst).toContain('PREFER_MS = True')
    expect(msFirst).toContain('ALLOW_HF = True')
    expect(msFirst).toContain('snapshot_download')
    expect(msFirst).toContain('fast_langdetect')

    const msOnly = buildModelDownloadScript('v2Pro', 'modelscope-only')
    expect(msOnly).toContain('PREFER_MS = True')
    expect(msOnly).toContain('ALLOW_HF = False')
    expect(msOnly).toContain('GPT-SoVITS-v2pro')

    expect(pipMirrorArgs('tuna')).toEqual(['--index-url', 'https://pypi.tuna.tsinghua.edu.cn/simple'])
    expect(pipMirrorArgs('pypi')).toEqual([])
    const cudaTuna = torchIndexAttempts('cuda', 'tuna')
    expect(cudaTuna).toHaveLength(2)
    expect(cudaTuna[0]).toContain('https://mirror.sjtu.edu.cn/pytorch-wheels/cu124')
    expect(cudaTuna[0]).toContain('--extra-index-url')
    expect(cudaTuna[1]).toContain('https://download.pytorch.org/whl/cu124')
  })

  it('卸载接口只删除插件托管目录并重置配置，绝不误删外部目录', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'dt2-tts-uninstall-'))
    const extDir = await mkdtemp(join(tmpdir(), 'dt2-tts-external-'))
    await writeFile(join(extDir, 'keep.txt'), 'safe')
    const store = await new TtsStore(dataDir).open()
    expect(store.config.gptsovits.pipMirror).toBe('aliyun')
    expect(store.config.gptsovits.idleMinutes).toBe(20)

    // 外部目录只断开配置，不删文件
    await store.updateGptSovits({ enabled: true, mode: 'local', installDir: extDir, command: 'python api_v2.py' })
    const resExt = await store.resetGptSovits({ deleteFiles: true })
    expect(resExt.deletedFiles).toBe(false)
    expect(store.config.gptsovits.enabled).toBe(false)
    expect(store.config.gptsovits.installDir).toBe('')

    // 默认托管目录允许安全删除
    const { mkdir } = await import('node:fs/promises')
    await mkdir(store.defaultGptSovitsDir, { recursive: true })
    await writeFile(join(store.defaultGptSovitsDir, 'api_v2.py'), '# local')
    expect(await store.hasManagedInstallDir()).toBe(true)
    const resManaged = await store.resetGptSovits({ deleteFiles: true })
    expect(resManaged.deletedFiles).toBe(true)
    expect(await store.hasManagedInstallDir()).toBe(false)
  })

  it('按 MPS/CUDA/CPU 正确同步 tts_infer.yaml 的 device 与 is_half（保留已有权重路径）', async () => {
    const sample = 'custom:\n  device: cpu\n  is_half: false\n  t2s_weights_path: /m/a.ckpt\nv2Pro:\n  device: cpu\n  is_half: false\n'
    const mpsPatched = patchInferYamlText(sample, 'mps')
    expect(mpsPatched).toContain('device: mps')
    expect(mpsPatched).toContain('is_half: false')
    expect(mpsPatched).toContain('t2s_weights_path: /m/a.ckpt')
    const cudaPatched = patchInferYamlText(sample, 'cuda')
    expect(cudaPatched).toContain('device: cuda')
    expect(cudaPatched).toContain('is_half: true')

    const dir = await mkdtemp(join(tmpdir(), 'dt2-gs-yaml-'))
    const { mkdir, readFile } = await import('node:fs/promises')
    await mkdir(join(dir, 'GPT_SoVITS', 'configs'), { recursive: true })
    await writeFile(join(dir, 'GPT_SoVITS', 'configs', 'tts_infer.yaml'), sample)
    await syncInferYaml(dir, 'mps', 'v5turbo')
    const updated = await readFile(join(dir, 'GPT_SoVITS', 'configs', 'tts_infer.yaml'), 'utf8')
    expect(updated).not.toContain('device: cpu')
    expect(updated).toContain('device: mps')
    expect(updated).toContain('is_half: false')

    expect(await resolveGptSovitsDevice('auto', dir, '', 'darwin', 'arm64')).toBe('mps')
    expect(await resolveGptSovitsDevice('cuda', dir, '', 'darwin', 'arm64')).toBe('cuda')
  })

  it('校验社区仓库路径、推断语种、扫描解压目录并构建 DSH 搜寻提示词', async () => {
    expect(isSafeRepoPath('原神/中文/角色.zip')).toBe(true)
    expect(isSafeRepoPath('../etc/passwd')).toBe(false)
    expect(inferLangFromPath('Genshin/JA/raiden_JA.zip')).toBe('ja')
    expect(inferLangFromPath('原神/中文/钟离_ZH.zip')).toBe('zh')

    const dir = await mkdtemp(join(tmpdir(), 'dt2-community-scan-'))
    await writeFile(join(dir, 'char_e15.ckpt'), 'ckpt')
    await writeFile(join(dir, 'char_e15.pth'), 'pth')
    await writeFile(join(dir, '你好世界，欢迎来到课堂.wav'), wav())
    const scanned = await scanVoiceDirectory(dir)
    expect(scanned.gptWeights).toMatch(/char_e15\.ckpt$/)
    expect(scanned.sovitsWeights).toMatch(/char_e15\.pth$/)
    expect(scanned.refAudio).toMatch(/\.wav$/)
    expect(scanned.promptText).toBe('你好世界，欢迎来到课堂')

    const community = new TtsCommunity(async () => new Response(JSON.stringify({
      Code: 200,
      Data: { Files: [{ Name: '原神', Path: '原神', Type: 'tree', Size: 0 }, { Name: '角色_ZH.zip', Path: '角色_ZH.zip', Type: 'blob', Size: 1024 }, { Name: '.gitattributes', Path: '.gitattributes', Type: 'blob', Size: 10 }] },
    })))
    const list = await community.browse('aihobbyist/GPT-SoVITS_Model_Collection')
    expect(list.map((e) => e.name)).toEqual(['原神', '角色_ZH.zip'])

    const prompt = buildCommunitySearchPrompt({
      character: '雷电将军',
      locale: 'zh',
      version: 'v2Pro',
      baseVersion: 'v5turbo',
      configPath: '/tmp/tts.json',
      communityDir: '/tmp/community',
    })
    expect(prompt).toContain('雷电将军')
    expect(prompt).toContain('`v2Pro`')
    expect(prompt).toContain('ModelScope')
    expect(prompt).toContain('GitHub')
    expect(prompt).toContain('HuggingFace')

    const autoPrompt = buildCommunitySearchPrompt({
      character: '千早爱音',
      locale: 'zh',
      version: 'auto',
      baseVersion: 'v2Pro',
      configPath: '/tmp/tts.json',
      communityDir: '/tmp/community',
    })
    expect(autoPrompt).toContain('`自动`')
    expect(autoPrompt).toContain('modelVersion')
  })
})
