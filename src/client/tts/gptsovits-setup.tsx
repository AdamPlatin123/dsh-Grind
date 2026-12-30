/** 装 GPT-SoVITS 之前：先摆出这台电脑的情况、要下多少、念得多快，学习者看过再决定装不装。这一步不下载任何东西。 */
import type { ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'

import type { GptSovitsDevice, GptSovitsVersion, SetupCheckView } from '../../model/tts-types.js'
import { Icon } from '../ui/icons.js'
import { checkGptSovits } from './api.js'
import { closeVoiceSettings } from './store.js'
import { useTtsText } from './text.js'

/** 少于这么多，念的时候容易卡。GPT-SoVITS 官方没给数字，这是按它和 DSH 一起开着估的。 */
const MEMORY_GB = 16
const GPU_GB = 4

export function SetupCheck({ version, device, installDir, busy, onInstall, onAskDsh }: {
  readonly version: GptSovitsVersion
  readonly device: GptSovitsDevice
  readonly installDir: string
  readonly busy: boolean
  readonly onInstall: () => void
  readonly onAskDsh: () => void
}): ReactNode {
  const { gptsovits } = useTtsText()
  const text = gptsovits.check
  const [check, setCheck] = useState<SetupCheckView | 'failed' | undefined>(undefined)
  const [turn, setTurn] = useState(0)
  const again = useCallback(() => setTurn((now) => now + 1), [])

  useEffect(() => {
    let gone = false
    setCheck(undefined)
    // 安装文件夹是一个字一个字敲的，等停下来再看
    const wait = setTimeout(() => {
      checkGptSovits({ version, device, installDir }).then((found) => { if (!gone) setCheck(found.check) }, () => { if (!gone) setCheck('failed') })
    }, installDir ? 400 : 0)
    return () => { gone = true; clearTimeout(wait) }
  }, [version, device, installDir, turn])

  const later = <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-tts="gptsovits-later" onClick={closeVoiceSettings}>{text.later}</button>
  const retry = <button type="button" className="dt2-btn" data-dt2-tts="gptsovits-check-again" onClick={again}>{text.again}</button>
  if (!check) return <p className="dt2-set-note" role="status">{text.looking}</p>
  if (check === 'failed') return <><p className="dt2-tts-err" role="alert">{text.failed}</p><div className="dt2-tts-actions">{retry}{later}</div></>

  const { chip, memoryGb, freeGb, gpu, gpuMemoryGb = 0, device: used, downloadGb, diskGb, missing, system, blocked } = check
  const warnings = blocked === 'intel-mac' ? [text.intelMac] : blocked === 'disk' ? [text.noRoom(freeGb ?? 0, diskGb)] : [
    ...(memoryGb < MEMORY_GB ? [text.memoryLow(memoryGb)] : []),
    ...(used === 'cuda' && gpu && gpuMemoryGb < GPU_GB ? [text.gpuLow(gpuMemoryGb)] : []),
    ...(version === 'v4' || version === 'v5turbo' ? [text.heavier] : []),
  ]
  const ready = !blocked && missing.length === 0
  return (
    <div className="dt2-tts-form" data-dt2-tts="gptsovits-check">
      <dl className="dt2-tts-specs">
        <dt>{text.machine}</dt><dd>{text.machineIs(chip, memoryGb, gpu ? text.gpuIs(gpu, gpuMemoryGb) : '', freeGb === undefined ? '' : String(freeGb))}</dd>
        <dt>{text.size}</dt><dd>{text.sizeIs(downloadGb, diskGb)}</dd>
        {blocked !== 'intel-mac' && <><dt>{text.speed}</dt><dd>{text.speeds[used]}</dd></>}
      </dl>
      {warnings.map((warning) => <p key={warning} className="dt2-tts-warn" role="note">{warning}</p>)}
      {!blocked && missing.length > 0 && <div className="dt2-tts-warn" role="note">{text.missing}<ul>{missing.map((tool) => <li key={tool}>{text.tools[tool][system]}</li>)}</ul></div>}
      <div className="dt2-tts-actions">
        {ready && <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-tts="gptsovits-script-install" disabled={busy} onClick={onInstall}><Icon name="down" size={14} />{text.install(downloadGb)}</button>}
        {!ready && retry}
        {blocked !== 'intel-mac' && <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-tts="gptsovits-dsh-install" disabled={busy} onClick={onAskDsh}>{gptsovits.dshInstallLink}</button>}
        {later}
      </div>
    </div>
  )
}
