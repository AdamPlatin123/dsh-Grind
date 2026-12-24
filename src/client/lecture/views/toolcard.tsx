/** 对话里显示导师写了哪段板书。只显示一行，内容看白板。 */
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ReactNode } from 'react'

import { STYLES } from '../styles.js'
import { useText } from '../text.js'

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined
function json(text: unknown): Record<string, unknown> | undefined {
  if (typeof text !== 'string' || !text.trim().startsWith('{')) return record(text)
  try { return record(JSON.parse(text)) } catch { return undefined }
}

export function ToolCard(props: PropsRuntime<'tool.call.toolview'> & { readonly onOpen: () => void }): ReactNode {
  const copy = useText()
  const phase = String(props.phase ?? '')
  const content = record(props.block)?.content
  const result = phase === 'result' && Array.isArray(content) ? content.map((item) => json(record(item)?.text)).find(Boolean) : undefined
  let label = copy.cardBusy
  if (phase === 'result') {
    const title = String(result?.title ?? '')
    label = result?.ok !== true ? copy.cardFailed : result.kind === 'answer' ? copy.cardAnswer(title) : copy.card(title, Number(result.steps ?? 0))
  }
  return (
    <div className="dt2-wb-toolcard" data-dt2-wb-toolcard={result?.ok === true ? 'ok' : phase === 'result' ? 'rejected' : 'busy'}>
      <style>{STYLES}</style>
      <span>{label}</span>
      {result?.ok === true && <button type="button" className="dt2-wb-btn" onClick={props.onOpen}>{copy.openBoard}</button>}
    </div>
  )
}
