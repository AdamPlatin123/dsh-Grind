/** 举手提问、点现成的问话时选推理等级：这一句让导师想多深。选过的记着，下次举手还是它；上课和备课不受影响。 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { AskEffortReply } from '../../../model/own-model.js'
import type { LectureApi } from '../api.js'
import { setBoardPrefs, useBoardPrefs } from '../prefs.js'
import { useText } from '../text.js'

/**
 * 有哪几档。开讲（`started`）就先问好，到时候不会晚一步冒出来把按钮顶走；轮到选了（`open`）再问一次：学习者可能刚在 DSH 里给这门课换了模型。
 * 问不到就不摆出来，照常提问。
 */
export function useEfforts(api: LectureApi, started: boolean, open: boolean): AskEffortReply | undefined {
  const [found, setFound] = useState<AskEffortReply>()
  useEffect(() => {
    if (!api.efforts || !(open || (started && !found))) return undefined
    let here = true
    api.efforts().then((next) => { if (here) setFound(next) }, () => { /* 不耽误提问 */ })
    return () => { here = false }
    // 问到了不用再跑一遍，只看是不是开讲了、轮到选了
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, started, open])
  return found
}

/** `onFocus`：手停在这儿了，用键盘的也算。 */
export function EffortPick({ choices, disabled, onFocus }: { readonly choices: AskEffortReply | undefined; readonly disabled: boolean; readonly onFocus?: () => void }): ReactNode {
  const copy = useText()
  const { effort } = useBoardPrefs()
  if (!choices || choices.efforts.length < 2) return null
  // 以前选的那一档，这个模型没有：照这门课的来，也照实显示
  const value = choices.efforts.some(({ id }) => id === effort) ? effort : ''
  return (
    <label className="dt2-wb-effort" title={copy.effortTip}>
      <span>{copy.effort}</span>
      <select className="dt2-input" data-dt2-wb-effort="" value={value} disabled={disabled} onFocus={onFocus} onChange={({ target }) => setBoardPrefs({ effort: target.value })}>
        <option value="">{copy.effortSame(choices.now, choices.answers)}</option>
        {choices.efforts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      <small>{copy.effortTip}</small>
    </label>
  )
}
