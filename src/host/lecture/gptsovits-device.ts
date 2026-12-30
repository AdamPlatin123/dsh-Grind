/**
 * GPT-SoVITS 推理加速设备解析与 `GPT_SoVITS/configs/tts_infer.yaml` 同步工具。
 *
 * GPT-SoVITS 默认生成的 `tts_infer.yaml` 在所有版本下都写死了 `device: cpu` / `is_half: false`，
 * 若启动前不主动同步，macOS Apple Silicon（MPS）和 NVIDIA（CUDA）都会静默退化到 CPU 推理。
 */
import { execFile } from 'node:child_process'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { GptSovitsDevice, GptSovitsVersion } from '../../model/tts-types.js'

export type ResolvedGptSovitsDevice = 'cuda' | 'mps' | 'cpu'

const exists = (path: string): Promise<boolean> => access(path).then(() => true, () => false)

const VENV_PYTHONS = [
  ['.venv', 'bin', 'python'],
  ['venv', 'bin', 'python'],
  ['.venv', 'Scripts', 'python.exe'],
  ['venv', 'Scripts', 'python.exe'],
  ['runtime', 'python.exe'],
  ['runtime', 'python'],
] as const

const PROBE_CODE = [
  'import torch',
  'if torch.cuda.is_available(): print("cuda")',
  'elif getattr(getattr(torch, "backends", None), "mps", None) and torch.backends.mps.is_available(): print("mps")',
  'else: print("cpu")',
].join('\n')

function extractPythonFromCommand(command: string): string | null {
  const trimmed = command.trim()
  if (!trimmed) return null
  const quoted = /^"([^"]+)"/.exec(trimmed) ?? /^'([^']+)'/.exec(trimmed)
  const first = (quoted ? quoted[1] : trimmed.split(/\s+/)[0]) ?? ''
  return /python(\d+(\.\d+)*)?(\.exe)?$/i.test(first) ? first : null
}

async function resolvePythonBin(installDir: string, command: string): Promise<string | null> {
  const fromCmd = extractPythonFromCommand(command)
  if (fromCmd && (await exists(fromCmd))) return fromCmd
  for (const parts of VENV_PYTHONS) {
    const candidate = join(installDir, ...parts)
    if (await exists(candidate)) return candidate
  }
  return null
}

function probeTorchDevice(pythonBin: string, cwd: string): Promise<ResolvedGptSovitsDevice | null> {
  return new Promise((resolve) => {
    execFile(pythonBin, ['-c', PROBE_CODE], { cwd, timeout: 6_000 }, (err, stdout) => {
      if (err) { resolve(null); return }
      const out = stdout.trim().split(/\r?\n/).at(-1)?.trim()
      if (out === 'cuda' || out === 'mps' || out === 'cpu') resolve(out)
      else resolve(null)
    })
  })
}

/** 将 `auto` 解析为当前环境真正可用的 PyTorch 加速设备（优先实测 venv 里的 torch）。 */
export async function resolveGptSovitsDevice(
  requested: GptSovitsDevice,
  installDir: string,
  command = '',
  platform: NodeJS.Platform = process.platform,
  arch: string = process.arch,
): Promise<ResolvedGptSovitsDevice> {
  if (requested !== 'auto') return requested
  const py = await resolvePythonBin(installDir, command)
  if (py) {
    const detected = await probeTorchDevice(py, installDir)
    if (detected) return detected
  }
  if (platform === 'darwin' && arch === 'arm64') return 'mps'
  return 'cpu'
}

/** 更新 `tts_infer.yaml` 文本里的 `device` 与 `is_half`（CUDA 开半精度，MPS/CPU 保持 FP32 防音频异常）。 */
export function patchInferYamlText(raw: string, device: ResolvedGptSovitsDevice): string {
  const isHalf = device === 'cuda' ? 'true' : 'false'
  return raw
    .replace(/^(\s*device:\s*).*$/gm, `$1${device}`)
    .replace(/^(\s*is_half:\s*).*$/gm, `$1${isHalf}`)
}

async function pickDefaultVersion(installDir: string, requested: GptSovitsVersion): Promise<string> {
  if (requested !== 'auto') return requested
  const root = join(installDir, 'GPT_SoVITS', 'pretrained_models')
  if (await exists(join(root, 'gsv-v5-pretrained', 's2Gv5turbo.pth'))) return 'v5turbo'
  if (await exists(join(root, 'v2Pro', 's2Gv2Pro.pth'))) return 'v2Pro'
  if (await exists(join(root, 'gsv-v4-pretrained', 's2Gv4.pth'))) return 'v4'
  return 'v2'
}

/**
 * 同步 `GPT_SoVITS/configs/tts_infer.yaml` 的推理设备：
 * - 文件已存在：保留全部权重路径，只更新各配置节的 `device` 和 `is_half`。
 * - 文件尚不存在（首次启动）：若 `GPT_SoVITS/` 目录存在，则写入最小 `custom` 节让 `api_v2.py` 首次启动即用上加速设备。
 */
export async function syncInferYaml(
  installDir: string,
  device: ResolvedGptSovitsDevice,
  preferredVersion: GptSovitsVersion = 'v5turbo',
): Promise<boolean> {
  const gsvDir = join(installDir, 'GPT_SoVITS')
  if (!(await exists(gsvDir))) return false
  const cfgDir = join(gsvDir, 'configs')
  const yamlPath = join(cfgDir, 'tts_infer.yaml')
  if (await exists(yamlPath)) {
    const before = await readFile(yamlPath, 'utf8')
    const after = patchInferYamlText(before, device)
    if (after !== before) await writeFile(yamlPath, after, 'utf8')
    return true
  }
  await mkdir(cfgDir, { recursive: true })
  const version = await pickDefaultVersion(installDir, preferredVersion)
  const isHalf = device === 'cuda' ? 'true' : 'false'
  const initial = `custom:\n  device: ${device}\n  is_half: ${isHalf}\n  version: ${version}\n`
  await writeFile(yamlPath, initial, 'utf8')
  return true
}
