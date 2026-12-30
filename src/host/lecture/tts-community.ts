/**
 * 第三方社区音色（魔搭 ModelScope 公开仓库浏览与安全解压导入）及「让 DSH 帮找音色」提示词构建。
 *
 * - 只有在学习者明确同意三方数据提示并触发浏览/导入后才访问 `modelscope.cn`。
 * - 解压 `.zip` 前逐条检查归档条目，拦截路径穿越（Zip Slip）。
 */
import { spawn } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

import { SAFE_MS_REPO } from '../../model/tts-types.js'
import type { CommunityEntry, CommunityJobView, GptSovitsLang, GptSovitsVersion } from '../../model/tts-types.js'
import { makeId } from './tts-config.js'
import type { TtsStore } from './tts-config.js'

const MS_API = 'https://www.modelscope.cn/api/v1/models'
const BROWSE_TIMEOUT_MS = 12_000
const DOWNLOAD_TIMEOUT_MS = 10 * 60_000
const MAX_ARCHIVE_BYTES = 1024 * 1024 * 1024 // 1 GB 上限

interface MsFile {
  readonly Name?: string
  readonly Path?: string
  readonly Type?: string
  readonly Size?: number
}

/** 仅允许合法的 `owner/repo` 仓库名和不含 `..` 的相对路径。 */
export function isSafeRepoPath(path: string): boolean {
  if (path.length > 400 || path.startsWith('/') || path.includes('\\')) return false
  return !path.split('/').some((seg) => seg === '..' || seg === '.')
}

/** 从路径/文件名推断语言提示。 */
export function inferLangFromPath(path: string): GptSovitsLang {
  const lower = path.toLowerCase()
  if (/中文|_zh\b|\/zh\b|cn/.test(lower)) return 'zh'
  if (/日语|日文|_ja\b|_jp\b|\/ja\b|\/jp\b/.test(lower)) return 'ja'
  if (/英语|英文|_en\b|\/en\b/.test(lower)) return 'en'
  if (/韩语|韩文|_ko\b|_kr\b|\/ko\b/.test(lower)) return 'ko'
  if (/粤语|_yue\b|\/yue\b/.test(lower)) return 'yue'
  return 'zh'
}

/** 递归扫描解压目录，自动匹配 `.ckpt`、`.pth`、参考音频与参考文本。 */
export async function scanVoiceDirectory(rootDir: string): Promise<{
  readonly gptWeights?: string | undefined
  readonly sovitsWeights?: string | undefined
  readonly refAudio?: string | undefined
  readonly promptText: string
}> {
  const files: string[] = []
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (depth > 5) return
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === '__MACOSX') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) await walk(full, depth + 1)
      else if (entry.isFile()) files.push(full)
    }
  }
  await walk(rootDir, 0)
  const byExt = (exts: readonly string[]): string[] => files.filter((f) => exts.includes(extname(f).toLowerCase()))
  const gptWeights = byExt(['.ckpt'])[0]
  const sovitsWeights = byExt(['.pth'])[0]
  const audios = byExt(['.wav', '.mp3', '.flac', '.ogg', '.m4a'])
  const refAudio = audios.find((f) => /ref|prompt|sample|default/i.test(basename(f))) ?? audios[0]

  let promptText = ''
  if (refAudio) {
    const stem = basename(refAudio, extname(refAudio))
    // 许多社区包直接把参考台词写在音频文件名里（去掉纯数字/通用前缀）
    if (stem.length >= 4 && !/^(ref|sample|audio|prompt|voice|default)[-_0-9]*$/i.test(stem)) {
      promptText = stem.replace(/^\[[^\]]+\]\s*/, '').replace(/_/g, ' ').trim().slice(0, 300)
    }
    const siblingTxt = files.find((f) => extname(f).toLowerCase() === '.txt' || extname(f).toLowerCase() === '.lab')
    if (siblingTxt) {
      const content = (await readFile(siblingTxt, 'utf8').catch(() => '')).trim()
      if (content && content.length <= 300 && !content.includes('\n\n\n')) promptText = content.split('\n')[0]!.trim()
    }
  }
  return { gptWeights, sovitsWeights, refAudio, promptText }
}

/** 用 python3 zipfile 安全解压 `.zip`（严格拦截绝对路径与 `..` 穿越）。 */
async function safeUnzip(zipPath: string, targetDir: string): Promise<void> {
  const script = [
    'import os, sys, zipfile',
    'zp, out = sys.argv[1], os.path.abspath(sys.argv[2])',
    'with zipfile.ZipFile(zp, "r") as zf:',
    '  for info in zf.infolist():',
    '    dest = os.path.abspath(os.path.join(out, info.filename))',
    '    if not (dest == out or dest.startswith(out + os.sep)):',
    '      raise RuntimeError(f"unsafe zip path: {info.filename}")',
    '  zf.extractall(out)',
  ].join('\n')
  const py = process.platform === 'win32' ? 'python' : 'python3'
  await new Promise<void>((resolveOk, reject) => {
    const child = spawn(py, ['-c', script, zipPath, targetDir], { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr?.on('data', (c: Buffer) => { stderr += c.toString('utf8') })
    child.once('error', reject)
    child.once('exit', (code) => (code === 0 ? resolveOk() : reject(new Error(stderr.trim() || `unzip exited ${code}`))))
  })
}

export class TtsCommunity {
  readonly #send: typeof fetch
  #job: CommunityJobView = { state: 'idle', step: '', progress: 0 }

  constructor(send: typeof fetch = fetch) {
    this.#send = send
  }

  job(): CommunityJobView { return { ...this.#job } }

  /** 列出魔搭 ModelScope 公开仓库指定目录下的子目录与可下载音色包。 */
  async browse(repo: string, root = ''): Promise<CommunityEntry[]> {
    const cleanRepo = repo.trim()
    const cleanRoot = root.trim().replace(/^\/+|\/+$/g, '')
    if (!SAFE_MS_REPO.test(cleanRepo) || !isSafeRepoPath(cleanRoot)) {
      throw new Error('invalid-repo')
    }
    const qs = new URLSearchParams({ Revision: 'master', Recursive: 'false', ...(cleanRoot ? { Root: cleanRoot } : {}) })
    const res = await this.#send(`${MS_API}/${cleanRepo}/repo/files?${qs.toString()}`, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(BROWSE_TIMEOUT_MS),
      headers: { accept: 'application/json', 'user-agent': 'dsh-grind/0.4' },
    })
    if (!res.ok) throw new Error(`modelscope-http-${res.status}`)
    const data = (await res.json()) as { Code?: number; Data?: { Files?: MsFile[] } }
    const files = data.Data?.Files ?? []
    return files
      .filter((f) => typeof f.Name === 'string' && typeof f.Path === 'string' && !f.Name.startsWith('.') && (f.Type === 'tree' || /\.(zip|ckpt|pth|wav|mp3|flac)$/i.test(f.Name)))
      .map((f): CommunityEntry => ({
        name: f.Name!,
        path: f.Path!,
        type: f.Type === 'tree' ? 'tree' : 'blob',
        size: Number(f.Size ?? 0),
      }))
      .sort((a, b) => Number(b.type === 'tree') - Number(a.type === 'tree') || a.name.localeCompare(b.name, 'zh-CN'))
  }

  /** 启动异步下载、安全解压并自动注册为 GPT-SoVITS 自定义音色。 */
  startImport(store: TtsStore, repo: string, filePath: string, displayName?: string): CommunityJobView {
    if (this.#job.state === 'running') return this.job()
    const cleanRepo = repo.trim()
    const cleanPath = filePath.trim().replace(/^\/+/, '')
    if (!SAFE_MS_REPO.test(cleanRepo) || !cleanPath || !isSafeRepoPath(cleanPath)) {
      throw new Error('invalid-input')
    }
    const itemName = displayName?.trim() || basename(cleanPath, extname(cleanPath)).replace(/_(ZH|JA|EN|KO)$/i, '')
    this.#job = { state: 'running', repo: cleanRepo, item: itemName, step: 'downloading', progress: 10 }
    void this.#runImport(store, cleanRepo, cleanPath, itemName)
    return this.job()
  }

  async #runImport(store: TtsStore, repo: string, filePath: string, itemName: string): Promise<void> {
    const id = makeId('cm')
    const targetDir = resolve(store.dir, 'tts', 'community', id)
    try {
      await mkdir(targetDir, { recursive: true, mode: 0o700 })
      const url = `${MS_API}/${repo}/repo?Revision=master&FilePath=${encodeURIComponent(filePath)}`
      const res = await this.#send(url, {
        method: 'GET',
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
        headers: { 'user-agent': 'dsh-grind/0.4' },
      })
      if (!res.ok || !res.body) throw new Error(`download failed (HTTP ${res.status})`)
      const total = Number(res.headers.get('content-length') ?? 0)
      if (total > MAX_ARCHIVE_BYTES) throw new Error('file exceeds 1 GB limit')

      const fileName = basename(filePath)
      const destFile = join(targetDir, fileName)
      let received = 0
      const stream = Readable.fromWeb(res.body as never)
      stream.on('data', (chunk: Buffer) => {
        received += chunk.length
        if (total > 0) this.#job = { ...this.#job, progress: Math.min(72, 10 + Math.round((received / total) * 62)) }
      })
      await pipeline(stream, createWriteStream(destFile, { mode: 0o600 }))
      const info = await stat(destFile)
      if (info.size > MAX_ARCHIVE_BYTES) throw new Error('file exceeds 1 GB limit')

      if (extname(fileName).toLowerCase() === '.zip') {
        this.#job = { ...this.#job, step: 'extracting', progress: 78 }
        await safeUnzip(destFile, targetDir)
        await rm(destFile, { force: true }).catch(() => undefined)
      }

      this.#job = { ...this.#job, step: 'registering', progress: 90 }
      const scanned = await scanVoiceDirectory(targetDir)
      if (!scanned.refAudio) {
        throw new Error('no reference audio (.wav/.mp3/.flac) found inside archive; please add manually')
      }
      const lang = inferLangFromPath(filePath)
      const saved = await store.upsertGptSovitsVoice({
        name: itemName.slice(0, 80),
        refAudio: scanned.refAudio,
        refFileName: basename(scanned.refAudio),
        promptText: scanned.promptText,
        promptLang: lang,
        textLang: 'auto',
        gptWeights: scanned.gptWeights,
        sovitsWeights: scanned.sovitsWeights,
        source: `modelscope:${repo}/${filePath}`,
      })
      this.#job = { state: 'done', repo, item: itemName, step: 'done', progress: 100, voiceId: saved.id }
    } catch (error) {
      await rm(targetDir, { recursive: true, force: true }).catch(() => undefined)
      this.#job = {
        state: 'failed',
        repo,
        item: itemName,
        step: this.#job.step,
        progress: this.#job.progress,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }
}

/** 生成交给普通 DSH 会话在魔搭/GitHub/HuggingFace 搜寻角色音色并自动注册回插件的 Prompt。 */
export function buildCommunitySearchPrompt(input: {
  readonly character: string
  readonly locale: 'zh' | 'en'
  readonly version: GptSovitsVersion
  readonly baseVersion?: GptSovitsVersion | undefined
  readonly configPath: string
  readonly communityDir: string
}): string {
  const { character, locale, version, baseVersion, configPath, communityDir } = input
  const fallbackBase = baseVersion && baseVersion !== 'auto' ? baseVersion : 'v2Pro'
  if (locale === 'en') {
    const versionLine = version === 'auto'
      ? `- Preferred GPT-SoVITS version: \`auto\` (pick the best balance of speed and quality for the current hardware and installed base \`${fallbackBase}\`; prefer \`v2Pro\`/\`v2\` on Apple Silicon or CPU, or \`v2Pro\`/\`v4\`/\`v5turbo\` on NVIDIA CUDA, and write the matched \`modelVersion\` into the voice entry)`
      : `- Preferred GPT-SoVITS version: \`${version}\` (prioritize weights matching \`${version}\`; fall back to a compatible version such as \`v2Pro\`/\`v2\` or a clean 3–10s clip only if unavailable, and set \`modelVersion\` accordingly)`
    return [
      `Please help me find and import a GPT-SoVITS community voice for: "${character}".`,
      '',
      '## Target Setup',
      versionLine,
      `- Save downloaded voice files under: \`${communityDir}/<slug>/\``,
      `- Register the voice into plugin config: \`${configPath}\``,
      '',
      '## Steps',
      '1. Search **ModelScope (魔搭, prioritize first)**, **GitHub**, and **HuggingFace** (using `hf-mirror.com` if needed) for a public GPT-SoVITS voice pack for this character (weights `.ckpt` + `.pth` and/or clean 3–10s reference audio `.wav` + transcript).',
      '2. Download and extract into the community directory above. Verify the reference audio is valid and find its exact transcript (`promptText`) and language (`promptLang`).',
      `3. Read \`${configPath}\` (preserving all existing \`gptsovits\` settings, existing \`voices\`, and \`openai\` endpoints) and append a new entry to \`gptsovits.voices\` with \`id\`, \`name\`, \`refAudio\` (absolute path), \`promptText\`, \`promptLang\`, \`textLang: "auto"\`, optional \`gptWeights\` / \`sovitsWeights\`, \`modelVersion\`, and \`source\`.`,
      '4. Report the source URL, model version, license/third-party notice, and local paths so I can click "Refresh" in DSH-Grind Voice Settings and sample it right away.',
    ].join('\n')
  }
  const versionLine = version === 'auto'
    ? `- 优先查找版本：\`自动\`（请结合当前设备与已配置底模 \`${fallbackBase}\` 挑选流畅且可用的角色权重：Apple Silicon / CPU 优先 \`v2Pro\` / \`v2\`，独立 NVIDIA CUDA 显卡可优先 \`v2Pro\` / \`v4\` / \`v5turbo\`，并务必在注册音色时写入对应的 \`modelVersion\` 字段）`
    : `- 优先查找版本：\`${version}\`（优先搜索该版本的角色权重；若社区暂无对应版本再考虑兼容版本如 \`v2Pro\`/\`v2\` 或高质量 3–10 秒干音零样本克隆，并在注册音色时写入对应的 \`modelVersion\` 字段）`
  return [
    `请帮我在开源社区里搜寻并导入「${character}」的 GPT-SoVITS 音色到 DSH-Grind 插件。`,
    '',
    '## 目标参数',
    versionLine,
    `- 下载与解压保存目录：\`${communityDir}/<角色目录名>/\``,
    `- 完成后需合并写入的插件配置：\`${configPath}\``,
    '',
    '## 执行步骤',
    '1. 按 **魔搭 ModelScope（优先）→ GitHub → HuggingFace（必要时用 hf-mirror）** 的顺序搜索该角色的公开 GPT-SoVITS 音色权重（`.ckpt` + `.pth`）及清晰的 3–10 秒参考音频和对应参考台词。',
    '2. 下载并安全解压到上述目录，核对参考音频可读且时长合适，确认参考文本（`promptText`）与语种（`promptLang`）。',
    `3. 读取 \`${configPath}\`（务必保留已有 \`gptsovits\` 配置、已有 \`voices\` 以及 \`openai\` 端点），在 \`gptsovits.voices\` 中追加一条音色记录（含 \`id\`、\`name\`、\`refAudio\` 绝对路径、\`promptText\`、\`promptLang\`、\`textLang: "auto"\`、可选 \`gptWeights\` / \`sovitsWeights\`、\`modelVersion\` 与 \`source\` 来源标注）。`,
    '4. 完成后汇报找到的第三方来源链接、模型版本和本地路径，方便我回到「语音设置」点刷新并直接试听。',
  ].join('\n')
}
