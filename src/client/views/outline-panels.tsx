/**
 * 大纲表格下面的几块展示：内联确认、请导师重排、版本历史。
 * 只负责显示和把点击交给上层；请求、版本锁定和冲突处理都在 `outline.tsx`。
 */
import type { ReactNode } from 'react'

import type { GoalView } from '../../model/derive.js'
import { authorLabel, countLabel, durationLabel, fill, timeLabel, useLocale, useText } from '../text.js'
import { InlineRichText } from './rich-text.js'

/** 二次确认。`rev` 是点「确认这条路线」时锁定的版本，确认的就是这一版。 */
export function ConfirmPanel({ rev, openNotes, busy, onConfirm, onCancel }: {
  readonly rev: number
  readonly openNotes: number
  readonly busy: boolean
  readonly onConfirm: () => void
  readonly onCancel: () => void
}): ReactNode {
  const copy = useText()
  return (
    <div className="dt2-ol-panel" role="group" data-dt2-confirm-step={rev}>
      <p className="dt2-line">{copy.confirmPrompt}</p>
      {openNotes > 0 && <p className="dt2-muted">{fill(copy.confirmWarnings, { n: openNotes })}</p>}
      <div className="dt2-row">
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="confirm-cancel" disabled={busy} onClick={onCancel}>
          {copy.cancel}
        </button>
        <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="confirm-yes" disabled={busy} onClick={onConfirm}>
          {copy.confirmYes}
        </button>
      </div>
    </div>
  )
}

/** 写一句要求，请导师重排。 */
export function ReplanPanel({ text, busy, onChange, onSend, onCancel }: {
  readonly text: string
  readonly busy: boolean
  readonly onChange: (text: string) => void
  readonly onSend: () => void
  readonly onCancel: () => void
}): ReactNode {
  const copy = useText()
  return (
    <div className="dt2-ol-panel" data-dt2-replan="">
      <label className="dt2-field">
        <span className="dt2-label">{copy.replanLabel}</span>
        <textarea
          className="dt2-input dt2-ol-textarea"
          value={text}
          readOnly={busy}
          maxLength={500}
          placeholder={copy.replanPlaceholder}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <div className="dt2-row">
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="cancel-replan" disabled={busy} onClick={onCancel}>
          {copy.cancel}
        </button>
        <button
          type="button"
          className="dt2-btn dt2-btn-accent"
          data-dt2-action="send-replan"
          disabled={busy || text.trim() === ''}
          onClick={onSend}
        >
          {copy.replanSend}
        </button>
      </div>
    </div>
  )
}

/** 版本历史，新的在前；点一版只读查看。 */
export function VersionHistory({ versions, shownRev, disabled, onOpen }: {
  readonly versions: NonNullable<GoalView['blueprint']>['versions']
  readonly shownRev: number
  readonly disabled: boolean
  readonly onOpen: (rev: number) => void
}): ReactNode {
  const copy = useText()
  const locale = useLocale()
  return (
    <details className="dt2-ol-history" data-dt2-history="">
      <summary>{fill(copy.historyTitle, { n: versions.length })}</summary>
      <ol className="dt2-ol-versions">
        {[...versions].reverse().map((v) => (
          <li key={v.rev}>
            <button
              type="button"
              className="dt2-ol-version"
              data-dt2-version={v.rev}
              aria-current={v.rev === shownRev ? 'true' : undefined}
              disabled={disabled}
              onClick={() => onOpen(v.rev)}
            >
              <span className="dt2-ol-version-line">
                {[
                  `v${v.rev}`,
                  authorLabel(copy, v.author),
                  timeLabel(locale, v.createdAt),
                  countLabel(copy.countLessons, v.lessonCount),
                  durationLabel(copy, v.totalMinutes, true),
                ].join(' · ')}
              </span>
              {v.changeNote.trim() !== '' && (
                <span className="dt2-ol-version-note"><InlineRichText text={v.changeNote} /></span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </details>
  )
}
