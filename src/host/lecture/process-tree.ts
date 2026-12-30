/** 停掉自己起的程序。Windows 上它又起了别的程序，只停它自己的话，那些会一直留着占显存。 */
import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'

export function stopTree(child: ChildProcess, force = false, platform: NodeJS.Platform = process.platform): void {
  try {
    if (platform === 'win32' && child.pid) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }).on('error', () => child.kill())
    else child.kill(force ? 'SIGKILL' : 'SIGTERM')
  } catch { /* 已经停了 */ }
}
