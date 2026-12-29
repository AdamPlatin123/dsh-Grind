/**
 * GPT-SoVITS 模型版本速度与资源耗费对比浮层（点击版本徽标旁的 `?` 图标弹出，支持点击外部与 Esc 关闭）。
 */
import type { CSSProperties, ReactNode } from 'react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { GptSovitsVersion } from '../../model/tts-types.js'
import { Icon } from '../ui/icons.js'
import { useTtsText } from './text.js'

interface GuidePlacement {
  readonly host: HTMLElement
  readonly style: CSSProperties
}

export function VersionSpeedGuide({ activeVersion }: { readonly activeVersion?: GptSovitsVersion | undefined }): ReactNode {
  const copy = useTtsText()
  const guide = copy.gptsovits.versionGuide
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<GuidePlacement | null>(null)
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)
  const popId = useId()

  const computePlacement = useCallback((): GuidePlacement | null => {
    const el = btnRef.current
    if (!el || typeof window === 'undefined') return null
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return null
    const dialog = el.closest('dialog') as HTMLElement | null
    const host = dialog ?? (el.closest('[data-dt2-root]') as HTMLElement | null)
    if (!host) return null

    const gap = 6
    const pad = 12
    const width = Math.min(404, window.innerWidth - pad * 2)
    if (dialog) {
      const hostRect = dialog.getBoundingClientRect()
      const rightEdge = rect.right - hostRect.left - dialog.clientLeft
      const minLeft = pad - hostRect.left - dialog.clientLeft
      const maxLeft = hostRect.width - dialog.clientLeft * 2 - width - pad
      const left = Math.max(minLeft, Math.min(rightEdge - width, maxLeft))
      return {
        host: dialog,
        style: {
          position: 'absolute',
          zIndex: 70,
          top: rect.bottom - hostRect.top - dialog.clientTop + gap,
          left,
          width,
        },
      }
    }
    const left = Math.max(pad, Math.min(rect.right - width, window.innerWidth - width - pad))
    return {
      host,
      style: {
        position: 'fixed',
        zIndex: 210,
        top: rect.bottom + gap,
        left,
        width,
      },
    }
  }, [])

  useEffect(() => {
    if (!open) { setPlacement(null); return undefined }
    setPlacement(computePlacement())
    const onPointer = (event: PointerEvent): void => {
      const target = event.target as Node
      if (!btnRef.current?.contains(target) && !popRef.current?.contains(target)) setOpen(false)
    }
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
      }
    }
    const onReflow = (): void => setPlacement(computePlacement())
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onReflow)
    document.addEventListener('scroll', onReflow, true)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onReflow)
      document.removeEventListener('scroll', onReflow, true)
    }
  }, [open, computePlacement])

  const card = open ? (
    <div
      ref={popRef}
      id={popId}
      role="dialog"
      aria-label={guide.title}
      className="dt2-tts-guide"
      data-dt2-tts="version-guide-popover"
      style={placement?.style}
    >
      <div className="dt2-tts-guide-head">
        <b>{guide.title}</b>
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.close} onClick={() => setOpen(false)}>
          <Icon name="close" size={13} />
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
  ) : null

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="dt2-tts-help"
        data-dt2-tts="version-guide-btn"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-haspopup="dialog"
        aria-label={guide.triggerLabel}
        title={guide.triggerLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="quiz" size={14} />
      </button>
      {placement ? createPortal(card, placement.host) : card}
    </>
  )
}
