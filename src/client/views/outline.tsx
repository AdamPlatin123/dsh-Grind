/**
 * 白板上的课程大纲区（M2）：起草中的占位、表头信息条、骨架说明、规则提示、表格、修改、请导师重排、
 * 版本历史和确认。
 *
 * - 只显示服务端给的 `view.blueprint`。修改时本地只累积 `LearnerOp` 列表，每次改动都用全部 ops 调试算接口，
 *   表格和提示都用试算结果渲染；界面不自己推导改动后的大纲，也不自己算规则。
 * - 同一时间只跑一个请求。编辑中的改动排队按顺序试算，被拒的那一项不保留，说明写在那一行下面。
 * - 提示只是提醒，不拦确认。确认要先经过一步内联确认；`confirmed` 阶段整块只读，隐藏所有修改入口。
 */
import type { ReactNode } from 'react'
import { useRef, useState } from 'react'

import type { GoalView } from '../../model/derive.js'
import type { Blueprint, LearnerOp } from '../../model/schema.js'
import { ApiError, refreshGoal } from '../data.js'
import type { BlueprintPreview } from '../data-blueprint.js'
import { confirmBlueprint, editBlueprint, fetchBlueprintRev, previewBlueprint, replanBlueprint } from '../data-blueprint.js'
import { authorLabel, countLabel, durationLabel, fill, outlineCountsLabel, timeLabel, useLocale, useText } from '../text.js'
import { issueText, opRowId, warningTexts } from './outline-ops.js'
import { OutlineTable } from './outline-table.js'

/** 大纲区的界面状态。测试和预览可以用 `initialUi` 直接给出初始状态（例如编辑中、带着试算结果）。 */
export interface OutlineUi {
  readonly editing: boolean
  readonly ops: readonly LearnerOp[]
  readonly preview: BlueprintPreview | null
  readonly note: string
  /** 正在只读查看的历史版本。 */
  readonly viewing: Blueprint | null
  readonly replanOpen: boolean
  readonly replanText: string
  readonly confirming: boolean
  readonly message: { readonly tone: 'error' | 'info'; readonly text: string } | null
  readonly rowError: { readonly id: string; readonly text: string } | null
}

const IDLE: OutlineUi = {
  editing: false, ops: [], preview: null, note: '', viewing: null,
  replanOpen: false, replanText: '', confirming: false, message: null, rowError: null,
}

export function OutlineSection({ sessionId, view, initialUi }: {
  readonly sessionId: string
  readonly view: GoalView
  readonly initialUi?: Partial<OutlineUi>
}): ReactNode {
  const copy = useText()
  const locale = useLocale()
  const [ui, setUi] = useState<OutlineUi>(() => ({ ...IDLE, ...initialUi }))
  const [busy, setBusy] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const busyRef = useRef(false)
  const opsRef = useRef<readonly LearnerOp[]>(ui.ops)
  const baseRevRef = useRef<number | null>(null)
  const queueRef = useRef<LearnerOp[]>([])
  const patch = (next: Partial<OutlineUi>): void => setUi((prev) => ({ ...prev, ...next }))
  const bp = view.blueprint

  if (bp === null) {
    return (
      <section className="dt2-outline" data-dt2-outline={view.phase}>
        <h2 className="dt2-title">{copy.outlineTitle}</h2>
        <p className="dt2-ol-drafting dt2-pulse" role="status">{copy.outlineDrafting}</p>
      </section>
    )
  }

  const setBusyNow = (next: boolean): void => {
    busyRef.current = next
    setBusy(next)
  }

  const reset = (extra: Partial<OutlineUi> = {}): void => {
    opsRef.current = []
    baseRevRef.current = null
    queueRef.current = []
    patch({ editing: false, ops: [], preview: null, note: '', rowError: null, ...extra })
  }

  /** 版本冲突、阶段变了：放弃本地改动并刷新；其余按出错的字段给本地化说明。 */
  const fail = (err: unknown, conflictText: string, rowId?: string): void => {
    const code = err instanceof ApiError ? err.code : undefined
    if (code === 'revision-conflict' || code === 'phase-error') {
      const text = code === 'phase-error' ? copy.phaseChangedNotice : conflictText
      reset({ confirming: false, message: { tone: 'info', text } })
      void refreshGoal(sessionId)
      return
    }
    const text = err instanceof ApiError && err.issues.length > 0
      ? issueText(copy, err.issues[0])
      : err instanceof Error ? err.message : String(err)
    setResetKey((key) => key + 1)
    patch(rowId === undefined ? { message: { tone: 'error', text } } : { rowError: { id: rowId, text } })
  }

  /** 保存、确认、重排、读历史：同一时间只跑一个请求。 */
  const run = (task: () => Promise<void>, conflictText = copy.conflictNotice): void => {
    if (busyRef.current) return
    setBusyNow(true)
    patch({ message: null, rowError: null })
    void task().catch((err: unknown) => fail(err, conflictText)).finally(() => setBusyNow(false))
  }

  /** 改动排队，按顺序用「已接受的全部改动 + 这一项」试算；被拒的那一项不保留。 */
  const applyOp = (op: LearnerOp): void => {
    queueRef.current.push(op)
    if (busyRef.current) return
    setBusyNow(true)
    patch({ message: null, rowError: null })
    void (async () => {
      for (let next = queueRef.current.shift(); next !== undefined; next = queueRef.current.shift()) {
        const ops = [...opsRef.current, next]
        const basedOnRev = baseRevRef.current ?? bp.latestRev
        try {
          const preview = await previewBlueprint({ sessionId, basedOnRev, ops })
          opsRef.current = ops
          baseRevRef.current = basedOnRev
          patch({ ops, preview, rowError: null })
        } catch (err: unknown) {
          fail(err, copy.conflictNotice, opRowId(next))
        }
      }
      setBusyNow(false)
    })()
  }

  const save = (): void => run(async () => {
    const basedOnRev = baseRevRef.current ?? bp.latestRev
    await editBlueprint({ sessionId, basedOnRev, ops: opsRef.current, note: ui.note.trim() })
    reset()
  })

  const sendReplan = (): void => run(async () => {
    const res = await replanBlueprint(sessionId, ui.replanText.trim())
    const reason = res.promptReason ? fill(copy.reasonSuffix, { reason: res.promptReason }) : ''
    patch(res.prompted
      ? { replanOpen: false, replanText: '', message: { tone: 'info', text: copy.replanSent } }
      : { message: { tone: 'info', text: copy.replanNotPrompted + reason } })
  })

  const confirm = (): void => run(async () => {
    await confirmBlueprint(sessionId, bp.latestRev)
    patch({ confirming: false })
  }, copy.confirmConflictNotice)

  const openVersion = (rev: number): void => {
    if (rev === bp.latestRev) patch({ viewing: null })
    else run(async () => patch({ viewing: await fetchBlueprintRev(sessionId, rev), confirming: false, replanOpen: false }))
  }

  const draft = view.phase === 'blueprint-draft'
  const { viewing } = ui
  const editable = draft && viewing === null
  const editing = editable && ui.editing
  const preview = editing ? ui.preview : null
  const modules = viewing?.modules ?? preview?.modules ?? bp.latest.modules
  const notes = editable ? warningTexts(copy, preview?.warnings ?? bp.warnings, modules, view.concepts) : []
  const shownRev = viewing?.rev ?? bp.latestRev
  const version = bp.versions.find((v) => v.rev === shownRev)
  const meta = [
    viewing ? `v${viewing.rev}` : fill(draft ? copy.outlineDraftRev : copy.outlineConfirmedRev, { rev: bp.latestRev }),
    preview ? copy.outlineEditing : authorLabel(copy, (viewing ?? bp.latest).author),
    outlineCountsLabel(copy, modules.length, preview?.lessonCount ?? version?.lessonCount ?? 0),
    durationLabel(copy, preview?.totalMinutes ?? version?.totalMinutes ?? 0, true),
  ].join(' · ')
  const replanBlocked = editing && ui.ops.length > 0

  const replanButton = (
    <button
      type="button"
      className="dt2-btn"
      data-dt2-action="open-replan"
      aria-expanded={ui.replanOpen && !replanBlocked}
      disabled={busy || replanBlocked}
      onClick={() => patch({ replanOpen: !ui.replanOpen, confirming: false })}
    >
      {copy.replanButton}
    </button>
  )

  return (
    <section className="dt2-outline" data-dt2-outline={view.phase} data-dt2-rev={bp.latestRev}>
      <h2 className="dt2-title">{copy.outlineTitle}</h2>
      {editable && bp.latest.author === 'fallback' && (
        <p className="dt2-ol-notice" data-dt2-fallback="">{copy.fallbackNotice}</p>
      )}
      {viewing !== null && (
        <div className="dt2-ol-viewing" data-dt2-viewing={viewing.rev}>
          <span>{fill(copy.historyViewing, { rev: viewing.rev })}</span>
          <button type="button" className="dt2-btn" data-dt2-action="back-to-latest" onClick={() => patch({ viewing: null })}>
            {copy.backToLatest}
          </button>
        </div>
      )}
      {notes.length > 0 && (
        <div className="dt2-ol-warnings" data-dt2-warnings={notes.length}>
          <p className="dt2-line"><strong>{copy.warningsTitle}</strong> <span className="dt2-muted">{copy.warningsHint}</span></p>
          <ul>{notes.map((text, i) => <li key={i}>{text}</li>)}</ul>
        </div>
      )}
      <div className="dt2-ol-frame">
        <p className="dt2-ol-meta" data-dt2-outline-meta="">{meta}</p>
        <div className="dt2-ol-scroll">
          <OutlineTable
            modules={modules}
            concepts={view.concepts}
            edit={editing ? { busy, resetKey, rowError: ui.rowError, onOp: applyOp } : undefined}
          />
        </div>
        {ui.message !== null && (
          <p
            className={ui.message.tone === 'error' ? 'dt2-error dt2-ol-message' : 'dt2-muted dt2-ol-message'}
            role={ui.message.tone === 'error' ? 'alert' : 'status'}
            data-dt2-outline-message={ui.message.tone}
          >
            {ui.message.text}
          </p>
        )}
        {editing && (
          <div className="dt2-ol-bar" data-dt2-outline-bar="edit">
            {(busy || ui.ops.length > 0) && (
              <p className="dt2-muted dt2-ol-wide" role="status">
                {busy ? copy.previewing : fill(copy.editPending, { n: ui.ops.length })}
              </p>
            )}
            <input
              className="dt2-input dt2-ol-wide"
              value={ui.note}
              maxLength={300}
              aria-label={copy.saveNoteLabel}
              placeholder={copy.saveNoteLabel}
              onChange={(e) => patch({ note: e.target.value })}
            />
            <div className="dt2-row">
              {replanButton}
              {replanBlocked && <span className="dt2-muted" data-dt2-replan-blocked="">{copy.replanBlocked}</span>}
            </div>
            <div className="dt2-row">
              <button type="button" className="dt2-btn" data-dt2-action="discard-edits" disabled={busy} onClick={() => reset()}>
                {copy.discardChanges}
              </button>
              <button
                type="button"
                className="dt2-btn dt2-btn-accent"
                data-dt2-action="save-version"
                disabled={busy || ui.ops.length === 0}
                onClick={save}
              >
                {copy.saveVersion}
              </button>
            </div>
          </div>
        )}
        {editable && !editing && (
          <div className="dt2-ol-bar" data-dt2-outline-bar="view">
            <div className="dt2-row">
              <button
                type="button"
                className="dt2-btn"
                data-dt2-action="edit-outline"
                disabled={busy}
                onClick={() => patch({ editing: true, confirming: false, replanOpen: false, message: null })}
              >
                {copy.editOutline}
              </button>
              {replanButton}
            </div>
            {!ui.confirming && (
              <button
                type="button"
                className="dt2-btn dt2-btn-accent"
                data-dt2-action="confirm-outline"
                disabled={busy}
                onClick={() => patch({ confirming: true, replanOpen: false })}
              >
                {copy.confirmRoute}
              </button>
            )}
          </div>
        )}
        {editable && !editing && ui.confirming && (
          <div className="dt2-ol-panel" role="group" data-dt2-confirm-step="">
            <p className="dt2-line">{copy.confirmPrompt}</p>
            {notes.length > 0 && <p className="dt2-muted">{fill(copy.confirmWarnings, { n: notes.length })}</p>}
            <div className="dt2-row">
              <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="confirm-yes" disabled={busy} onClick={confirm}>
                {copy.confirmYes}
              </button>
              <button
                type="button"
                className="dt2-btn"
                data-dt2-action="confirm-cancel"
                disabled={busy}
                onClick={() => patch({ confirming: false })}
              >
                {copy.cancel}
              </button>
            </div>
          </div>
        )}
        {editable && ui.replanOpen && !replanBlocked && (
          <div className="dt2-ol-panel" data-dt2-replan="">
            <label className="dt2-field">
              <span className="dt2-label">{copy.replanLabel}</span>
              <textarea
                className="dt2-input dt2-ol-textarea"
                value={ui.replanText}
                maxLength={500}
                placeholder={copy.replanPlaceholder}
                onChange={(e) => patch({ replanText: e.target.value })}
              />
            </label>
            <div className="dt2-row">
              <button
                type="button"
                className="dt2-btn dt2-btn-accent"
                data-dt2-action="send-replan"
                disabled={busy || ui.replanText.trim() === ''}
                onClick={sendReplan}
              >
                {copy.replanSend}
              </button>
              <button
                type="button"
                className="dt2-btn"
                data-dt2-action="cancel-replan"
                disabled={busy}
                onClick={() => patch({ replanOpen: false })}
              >
                {copy.cancel}
              </button>
            </div>
          </div>
        )}
      </div>
      <details className="dt2-ol-history" data-dt2-history="">
        <summary>{fill(copy.historyTitle, { n: bp.versions.length })}</summary>
        <ol className="dt2-ol-versions">
          {[...bp.versions].reverse().map((v) => (
            <li key={v.rev}>
              <button
                type="button"
                className="dt2-ol-version"
                data-dt2-version={v.rev}
                aria-current={v.rev === shownRev ? 'true' : undefined}
                disabled={busy || editing}
                onClick={() => openVersion(v.rev)}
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
                {v.changeNote.trim() !== '' && <span className="dt2-ol-version-note">{v.changeNote}</span>}
              </button>
            </li>
          ))}
        </ol>
      </details>
    </section>
  )
}
