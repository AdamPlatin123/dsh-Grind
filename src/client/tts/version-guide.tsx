/**
 * GPT-SoVITS 模型版本速度与资源耗费对比弹窗（原生居中 modal dialog，避免定位偏移与层级遮挡）。
 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { GptSovitsVersion } from '../../model/tts-types.js'
import { Icon } from '../ui/icons.js'
import { useTtsText } from './text.js'

export function VersionSpeedGuide({ activeVersion }: { readonly activeVersion?: GptSovitsVersion | undefined }): ReactNode {
  const copy = useTtsText()
  const guide = copy.gptsovits.versionGuide
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) el.showModal?.()
    if (!open && el.open) el.close?.()
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open])

  return (
    <>
      <button
        type="button"
        className="dt2-tts-help"
        data-dt2-tts="version-guide-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={guide.triggerLabel}
        title={guide.triggerLabel}
        onClick={() => setOpen(true)}
      >
        <Icon name="quiz" size={14} />
      </button>
      {open && (
        <dialog
          ref={dialogRef}
          className="dt2-tts-guide"
          aria-label={guide.title}
          data-dt2-tts="version-guide-popover"
          onClose={() => setOpen(false)}
          onCancel={(e) => { e.preventDefault(); setOpen(false) }}
          onClick={(e) => { e.stopPropagation(); if (e.target === dialogRef.current) setOpen(false) }}
        >
          <div className="dt2-tts-guide-in">
            <div className="dt2-tts-guide-head">
              <b>{guide.title}</b>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.close} onClick={() => setOpen(false)}>
                <Icon name="close" size={14} />
              </button>
            </div>
            <ul className="dt2-tts-guide-list">
              {guide.rows.map((row) => {
                const isActive = activeVersion === row.version
                return (
                  <li key={row.version} className="dt2-tts-guide-item" data-active={isActive || undefined}>
                    <div className="dt2-tts-guide-top">
                      <span className="dt2-tts-guide-ver">
                        <b>{row.version}</b>
                        {isActive && <span className="dt2-tts-guide-cur">{guide.currentTag}</span>}
                      </span>
                      <span className="dt2-tts-guide-metrics">
                        <span className="dt2-tts-guide-pill" data-tier={row.tier}>{row.speed}</span>
                        <span className="dt2-tts-guide-pill">{row.memory}</span>
                      </span>
                    </div>
                    <small>{row.note}</small>
                  </li>
                )
              })}
            </ul>
            <p className="dt2-tts-guide-foot">{guide.footnote}</p>
          </div>
        </dialog>
      )}
    </>
  )
}
