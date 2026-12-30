/** 装 GPT-SoVITS 之前先看看这台电脑：带不带得动，放不放得下，还缺什么。只看，不下载。 */
import { execFile } from 'node:child_process'
import { statfs } from 'node:fs/promises'
import { arch, cpus, platform, totalmem } from 'node:os'
import { dirname, join } from 'node:path'

import type { GptSovitsDevice, GptSovitsVersion, SetupCheckView } from '../../model/tts-types.js'
import { installable, modelBytes } from './gptsovits-models.js'

/** 跑一个小命令，拿它打印的字；没有这个命令、报错、太久，都回空。 */
export type Ask = (cmd: string, args: readonly string[]) => Promise<string | undefined>
const ask: Ask = (cmd, args) => new Promise((done) => {
  execFile(cmd, [...args], { timeout: 8_000, windowsHide: true }, (error, stdout, stderr) => done(error ? undefined : `${stdout}${stderr}`.trim()))
})

/** PyTorch 和别的依赖要下多少、装好以后除了模型还占多少。按官方的安装包估的，不是逐台量的。 */
const PARTS_GB = { cuda: { download: 4, disk: 8 }, mps: { download: 1, disk: 4 }, cpu: { download: 1, disk: 4 } } as const
const GB = 1e9

export interface Machine { readonly platform: NodeJS.Platform; readonly arch: string }
export const thisMachine = (): Machine => ({ platform: platform(), arch: arch() })

/** GPT-SoVITS 的依赖要 Python 3.10～3.12。电脑上可能装了好几个，挑一个能用的。 */
export async function findPython({ platform: os }: Machine, run: Ask = ask): Promise<readonly [string, ...string[]] | undefined> {
  const each: readonly (readonly [string, ...string[]])[] = os === 'win32'
    ? [['py', '-3.10'], ['py', '-3.11'], ['py', '-3.12'], ['python']]
    : [['python3.10'], ['python3.11'], ['python3.12'], ['python3']]
  for (const [cmd, ...args] of each) {
    const found = await run(cmd, [...args, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])'])
    if (found && /^3\.1[0-2]$/.test(found)) return [cmd, ...args]
  }
  return undefined
}

async function hasCompiler({ platform: os }: Machine, run: Ask): Promise<boolean> {
  if (os === 'darwin') return Boolean(await run('xcode-select', ['-p']))
  if (os !== 'win32') return Boolean(await run('c++', ['--version']))
  const vswhere = join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe')
  return Boolean(await run(vswhere, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath']))
}

export interface Graphics { readonly name: string; readonly memoryGb: number }
export async function graphics(run: Ask = ask): Promise<Graphics | undefined> {
  const [name, mib] = (await run('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits']))?.split('\n')[0]?.split(',') ?? []
  return name && Number(mib) > 0 ? { name: name.trim(), memoryGb: Math.round(Number(mib) / 1024) } : undefined
}

/** 装的地方可能还没建，往上找到第一个有的文件夹，看那块盘还剩多少。 */
async function freeGb(dir: string): Promise<number | undefined> {
  for (let at = dir; ; at = dirname(at)) {
    const disk = await statfs(at).catch(() => undefined)
    if (disk) return Math.floor((disk.bavail * disk.bsize) / GB)
    if (dirname(at) === at) return undefined
  }
}

export async function checkComputer(
  { version, device, installDir }: { readonly version: GptSovitsVersion; readonly device: GptSovitsDevice; readonly installDir: string },
  { machine = thisMachine(), run = ask }: { readonly machine?: Machine; readonly run?: Ask } = {},
): Promise<SetupCheckView> {
  const [git, uv, python, compiler, gpu, free] = await Promise.all([run('git', ['--version']), run('uv', ['--version']), findPython(machine, run), hasCompiler(machine, run), graphics(run), freeGb(installDir)])
  const apple = machine.platform === 'darwin' && machine.arch === 'arm64'
  const used = device !== 'auto' ? device : apple ? 'mps' : gpu ? 'cuda' : 'cpu'
  const models = modelBytes(installable(version)) / GB
  const disk = Math.ceil(models + PARTS_GB[used].disk)
  const missing = [...(git ? [] : ['git' as const]), ...(uv || python ? [] : ['python' as const]), ...(compiler ? [] : ['compiler' as const])]
  return {
    chip: cpus()[0]?.model.trim() ?? machine.arch,
    memoryGb: Math.round(totalmem() / 2 ** 30),
    ...(free === undefined ? {} : { freeGb: free }),
    ...(gpu ? { gpu: gpu.name, gpuMemoryGb: gpu.memoryGb } : {}),
    system: machine.platform === 'darwin' ? 'mac' : machine.platform === 'win32' ? 'windows' : 'linux',
    device: used,
    downloadGb: Math.ceil(models + PARTS_GB[used].download),
    diskGb: disk,
    missing,
    // PyTorch 新版本不再给 Intel 的 Mac 出安装包；装到一半没地方了，前面的也白下
    ...(machine.platform === 'darwin' && !apple ? { blocked: 'intel-mac' as const } : free !== undefined && free < disk + 2 ? { blocked: 'disk' as const } : {}),
  }
}
