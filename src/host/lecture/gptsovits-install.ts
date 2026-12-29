/**
 * GPT-SoVITS 内置脚本安装器：优先由插件直接完成克隆、建虚拟环境、装依赖、魔搭拉底模并写回配置；
 * 任一步骤失败时保留完整日志与错误，交给 DSH 会话一键接手排查。
 */
import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { access, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import { PIP_MIRROR_URLS } from '../../model/tts-types.js'
import type {
  GptSovitsConfig,
  GptSovitsDevice,
  GptSovitsInstallJobView,
  GptSovitsMirror,
  GptSovitsPipMirror,
  GptSovitsVersion,
} from '../../model/tts-types.js'
import { syncInferYaml } from './gptsovits-device.js'
import type { TtsStore } from './tts-config.js'

const MAX_LOGS = 120
const exists = (p: string): Promise<boolean> => access(p).then(() => true, () => false)

/** 生成 pip / uv pip 的镜像参数（默认使用清华源，官方源返回空数组）。 */
export function pipMirrorArgs(pipMirror: GptSovitsPipMirror): string[] {
  const url = PIP_MIRROR_URLS[pipMirror]
  return url ? ['--index-url', url] : []
}

/** 生成 PyTorch 安装参数：CUDA 下国内镜像优先走镜像 wheel 源并附带常规 pip 镜像作 extra-index，失败时回退官方源。 */
export function torchIndexAttempts(device: 'cuda' | 'mps' | 'cpu', pipMirror: GptSovitsPipMirror): string[][] {
  const base = pipMirrorArgs(pipMirror)
  if (device !== 'cuda') return [base]
  const extra = PIP_MIRROR_URLS[pipMirror] ? ['--extra-index-url', PIP_MIRROR_URLS[pipMirror]] : []
  const official = ['--index-url', 'https://download.pytorch.org/whl/cu124', ...extra]
  if (pipMirror === 'pypi') return [official]
  const cuMirror = pipMirror === 'aliyun'
    ? 'https://mirrors.aliyun.com/pytorch-wheels/cu124'
    : 'https://mirror.sjtu.edu.cn/pytorch-wheels/cu124'
  return [['--index-url', cuMirror, ...extra], official]
}

/** 构建下载底模的短 Python 脚本：严格优先 ModelScope，按 `mirror` 决定是否回退 hf-mirror。 */
export function buildModelDownloadScript(version: GptSovitsVersion, mirror: GptSovitsMirror): string {
  const allowHf = mirror !== 'modelscope-only' ? 'True' : 'False'
  const preferMs = mirror !== 'hf-mirror' ? 'True' : 'False'
  return [
    'import os, shutil, sys',
    `VERSION = ${JSON.stringify(version)}`,
    `PREFER_MS = ${preferMs}`,
    `ALLOW_HF = ${allowHf}`,
    'TARGET = os.path.join(os.getcwd(), "GPT_SoVITS", "pretrained_models")',
    'os.makedirs(TARGET, exist_ok=True)',
    'os.makedirs(os.path.join(TARGET, "fast_langdetect"), exist_ok=True)',
    'def copy_tree(src, dst):',
    '  for root, _, files in os.walk(src):',
    '    rel = os.path.relpath(root, src)',
    '    if rel.startswith(".git"): continue',
    '    out_dir = dst if rel == "." else os.path.join(dst, rel)',
    '    os.makedirs(out_dir, exist_ok=True)',
    '    for f in files:',
    '      if f.startswith("."): continue',
    '      sp, dp = os.path.join(root, f), os.path.join(out_dir, f)',
    '      if not os.path.exists(dp): shutil.copy2(sp, dp)',
    'def try_ms():',
    '  from modelscope import snapshot_download',
    '  repos = ["AI-ModelScope/GPT-SoVITS", "aihobbyist/GPT-SoVITS-Inference"]',
    '  if VERSION in ("v2Pro", "v2ProPlus"):',
    '    repos.insert(0, "LeeAPeng/GPT-SoVITS-v2pro-20250604")',
    '  ok = False',
    '  for repo in repos:',
    '    try:',
    '      print(f"[modelscope] downloading {repo} ...", flush=True)',
    '      p = snapshot_download(repo)',
    '      copy_tree(p, TARGET)',
    '      ok = True',
    '      break',
    '    except Exception as e:',
    '      print(f"[modelscope] {repo} skipped: {e}", flush=True)',
    '  return ok',
    'def try_hf():',
    '  os.environ.setdefault("HF_ENDPOINT", "https://hf-mirror.com")',
    '  from huggingface_hub import snapshot_download',
    '  print("[hf-mirror] downloading lj1995/GPT-SoVITS ...", flush=True)',
    '  p = snapshot_download("lj1995/GPT-SoVITS")',
    '  copy_tree(p, TARGET)',
    '  return True',
    'done = False',
    'if PREFER_MS:',
    '  done = try_ms()',
    'if not done and ALLOW_HF:',
    '  done = try_hf()',
    'if not done:',
    '  sys.exit("failed to download pretrained weights from configured mirror")',
    'def ensure_nltk():',
    '  import zipfile',
    '  base = os.path.join(os.path.expanduser("~"), "nltk_data")',
    '  pkgs = [("corpora", "cmudict"), ("taggers", "averaged_perceptron_tagger"), ("taggers", "averaged_perceptron_tagger_eng")]',
    '  for sub, name in pkgs:',
    '    dst = os.path.join(base, sub)',
    '    if os.path.exists(os.path.join(dst, name)): continue',
    '    os.makedirs(dst, exist_ok=True)',
    '    try:',
    '      import requests',
    '      r = requests.get(f"https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/{sub}/{name}.zip", timeout=60)',
    '      if r.ok:',
    '        zp = os.path.join(dst, f"{name}.zip")',
    '        with open(zp, "wb") as f: f.write(r.content)',
    '        with zipfile.ZipFile(zp) as zf: zf.extractall(dst)',
    '    except Exception as e:',
    '      print(f"[nltk] {name} skipped: {e}", flush=True)',
    'ensure_nltk()',
    'print(f"[done] pretrained models ready in {TARGET} (version={VERSION})", flush=True)',
  ].join('\n')
}

export interface InstallerDeps {
  readonly spawnProcess?: typeof spawn
  readonly platform?: NodeJS.Platform
  readonly arch?: string
}

export class GptSovitsInstaller {
  readonly #spawn: typeof spawn
  readonly #platform: NodeJS.Platform
  readonly #arch: string
  #job: GptSovitsInstallJobView = { state: 'idle', step: '', progress: 0, logs: [] }
  #logs: string[] = []
  #child: ChildProcess | null = null
  #cancelled = false

  constructor(deps: InstallerDeps = {}) {
    this.#spawn = deps.spawnProcess ?? spawn
    this.#platform = deps.platform ?? process.platform
    this.#arch = deps.arch ?? process.arch
  }

  view(): GptSovitsInstallJobView {
    return { ...this.#job, logs: [...this.#logs] }
  }

  #log(text: string): void {
    const lines = text.replace(/\r/g, '\n').split('\n').map((l) => l.trimEnd()).filter(Boolean)
    if (lines.length === 0) return
    this.#logs.push(...lines)
    if (this.#logs.length > MAX_LOGS) this.#logs = this.#logs.slice(-MAX_LOGS)
  }

  #set(step: string, progress: number): void {
    this.#job = { ...this.#job, step, progress, logs: [...this.#logs] }
  }

  #run(cmd: string, args: readonly string[], cwd: string, env: NodeJS.ProcessEnv = {}): Promise<void> {
    if (this.#cancelled) return Promise.reject(new Error('cancelled'))
    return new Promise((resolve, reject) => {
      this.#log(`$ ${cmd} ${args.join(' ')}`)
      const child = this.#spawn(cmd, args, {
        cwd,
        env: { ...process.env, PYTHONUNBUFFERED: '1', ...env },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      this.#child = child
      child.stdout?.on('data', (chunk: Buffer) => this.#log(chunk.toString('utf8')))
      child.stderr?.on('data', (chunk: Buffer) => this.#log(chunk.toString('utf8')))
      child.once('error', (err) => {
        if (this.#child === child) this.#child = null
        reject(err)
      })
      child.once('exit', (code, signal) => {
        if (this.#child === child) this.#child = null
        if (this.#cancelled) reject(new Error('cancelled'))
        else if (code === 0) resolve()
        else reject(new Error(`${cmd} exited with ${signal ? `signal ${signal}` : `code ${code ?? 'unknown'}`}`))
      })
    })
  }

  async #hasBin(name: string, cwd: string): Promise<boolean> {
    try { await this.#run(name, ['--version'], cwd); return true } catch { return false }
  }

  async #detectDevice(requested: GptSovitsDevice, cwd: string): Promise<'cuda' | 'mps' | 'cpu'> {
    if (requested !== 'auto') return requested
    if (this.#platform === 'darwin' && this.#arch === 'arm64') return 'mps'
    if (await this.#hasBin('nvidia-smi', cwd)) return 'cuda'
    return 'cpu'
  }

  start(store: TtsStore): GptSovitsInstallJobView {
    if (this.#job.state === 'running') return this.view()
    this.#cancelled = false
    this.#logs = []
    this.#job = { state: 'running', step: 'env', progress: 5, logs: [] }
    void this.#execute(store)
    return this.view()
  }

  cancel(): GptSovitsInstallJobView {
    if (this.#job.state !== 'running') return this.view()
    this.#cancelled = true
    this.#log('[dsh-grind] cancelling installation…')
    try { this.#child?.kill('SIGTERM') } catch { /* ignore */ }
    this.#job = { state: 'cancelled', step: this.#job.step, progress: this.#job.progress, logs: [...this.#logs] }
    return this.view()
  }

  reset(): void {
    this.cancel()
    this.#logs = []
    this.#job = { state: 'idle', step: '', progress: 0, logs: [] }
  }

  async #execute(store: TtsStore): Promise<void> {
    try {
      await store.reload()
      const cfg: GptSovitsConfig = store.config.gptsovits
      const installDir = store.effectiveInstallDir(cfg)
      const parentDir = join(installDir, '..')
      await mkdir(parentDir, { recursive: true, mode: 0o700 })

      // 1. 环境检查
      this.#set('env', 10)
      if (!(await this.#hasBin('git', parentDir))) throw new Error('git is not installed on PATH')
      const hasUv = await this.#hasBin('uv', parentDir)
      const pyBin = this.#platform === 'win32' ? 'python' : 'python3'
      if (!hasUv && !(await this.#hasBin(pyBin, parentDir))) throw new Error(`${pyBin} / uv is not installed on PATH`)
      const device = await this.#detectDevice(cfg.device, parentDir)
      this.#log(`[dsh-grind] platform=${this.#platform}/${this.#arch} device=${device} version=${cfg.version} mirror=${cfg.mirror} pipMirror=${cfg.pipMirror}`)

      // 2. 克隆或更新仓库
      this.#set('repo', 24)
      const repoUrl = cfg.repoUrl.trim() || 'https://github.com/RVC-Boss/GPT-SoVITS.git'
      if (await exists(join(installDir, '.git'))) {
        await this.#run('git', ['pull', '--ff-only'], installDir).catch(() => this.#log('[dsh-grind] git pull skipped (local changes or detached HEAD)'))
      } else if (!(await exists(join(installDir, 'api_v2.py')))) {
        const cloneArgs = ['clone', '--depth', '1']
        if (cfg.repoBranch.trim()) cloneArgs.push('--branch', cfg.repoBranch.trim())
        cloneArgs.push(repoUrl, installDir)
        await this.#run('git', cloneArgs, parentDir)
      }

      // 3. 创建隔离虚拟环境
      this.#set('venv', 40)
      const venvDir = join(installDir, '.venv')
      const venvPy = this.#platform === 'win32'
        ? join(venvDir, 'Scripts', 'python.exe')
        : join(venvDir, 'bin', 'python')
      if (!(await exists(venvPy))) {
        if (hasUv) await this.#run('uv', ['venv', '.venv', '--python', '3.10'], installDir).catch(() => this.#run('uv', ['venv', '.venv'], installDir))
        else await this.#run(pyBin, ['-m', 'venv', '.venv'], installDir)
      }

      // 4. 安装 PyTorch、项目依赖与 modelscope（按所选 pip 镜像站加速）
      this.#set('deps', 58)
      const pipBase = pipMirrorArgs(cfg.pipMirror)
      const pipEnv: NodeJS.ProcessEnv = PIP_MIRROR_URLS[cfg.pipMirror]
        ? { PIP_INDEX_URL: PIP_MIRROR_URLS[cfg.pipMirror], UV_DEFAULT_INDEX: PIP_MIRROR_URLS[cfg.pipMirror] }
        : {}
      const pipInstall = (pkgs: readonly string[], extra: readonly string[] = pipBase): Promise<void> =>
        hasUv
          ? this.#run('uv', ['pip', 'install', '--python', venvPy, ...extra, ...pkgs], installDir, pipEnv)
          : this.#run(venvPy, ['-m', 'pip', 'install', ...extra, ...pkgs], installDir, pipEnv)
      const attempts = torchIndexAttempts(device, cfg.pipMirror)
      let torchOk = false
      let lastTorchErr: unknown
      for (const extra of attempts) {
        try { await pipInstall(['torch', 'torchaudio'], extra); torchOk = true; break } catch (e) { lastTorchErr = e }
      }
      if (!torchOk) throw lastTorchErr
      const extraReq = join(installDir, 'extra-req.txt')
      if (await exists(extraReq)) await pipInstall(['-r', 'extra-req.txt'], [...pipBase, '--no-deps']).catch(() => undefined)
      if (await exists(join(installDir, 'requirements.txt'))) await pipInstall(['-r', 'requirements.txt'])
      await pipInstall(['modelscope', 'huggingface_hub', 'resampy', 'torchcodec'])

      // 5. 下载预训练底模（魔搭优先）
      this.#set('models', 78)
      const env: NodeJS.ProcessEnv = cfg.mirror === 'hf-mirror' ? { HF_ENDPOINT: 'https://hf-mirror.com' } : {}
      await this.#run(venvPy, ['-c', buildModelDownloadScript(cfg.version, cfg.mirror)], installDir, env)

      // 6. 同步推理设备配置并写回插件配置
      this.#set('config', 92)
      await syncInferYaml(installDir, device, cfg.version).catch(() => undefined)
      const parsed = (() => { try { return new URL(cfg.baseUrl) } catch { return new URL('http://127.0.0.1:9880') } })()
      const host = parsed.hostname || '127.0.0.1'
      const port = parsed.port || '9880'
      const command = `"${venvPy}" api_v2.py -a ${host} -p ${port}`
      await store.updateGptSovits({ enabled: true, mode: 'local', installDir, command })

      this.#job = { state: 'done', step: 'done', progress: 100, logs: [...this.#logs] }
    } catch (error) {
      if (this.#cancelled) {
        this.#job = { state: 'cancelled', step: this.#job.step, progress: this.#job.progress, logs: [...this.#logs] }
        return
      }
      const message = error instanceof Error ? error.message : String(error)
      this.#log(`[error] ${message}`)
      this.#job = { state: 'failed', step: this.#job.step, progress: this.#job.progress, error: message, logs: [...this.#logs] }
    }
  }
}
