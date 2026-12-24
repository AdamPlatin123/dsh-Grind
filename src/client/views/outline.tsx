/**
 * 白板上的课程大纲区（M2）：表头信息条、骨架说明、规则提示、表格、修改、请导师重排、版本历史和确认
 * （后三块的展示在 `outline-panels.tsx`）。还没有大纲时的占位在 `outline-drafting.tsx`。
 *
 * - 只显示服务端给的 `view.blueprint`。修改时本地只累积 `LearnerOp` 列表，每次改动都用全部 ops 调试算接口，
 *   表格和提示都用试算结果渲染；界面不自己推导改动后的大纲，也不自己算规则。
 * - 同一时间只跑一个请求，期间表格锁住。改动按顺序试算，有一项被拒就停下：它和排在后面的都不保留，
 *   说明写在那一行下面。保存、确认、重排期间不收改动，免得事后重放。
 * - 修改和确认都锁定点下时看到的版本号。后台来了新版本，就收起确认、提示重看；没保存的改动作废并说明。
 * - 知识地图由白板通过 `renderMap` 放在路线下面，拿到的就是正在显示的那份课表，两边不会对不上。
 * - 提示只是提醒，不拦确认。确认要先经过一步内联确认；`confirmed` 阶段整块只读，隐藏所有修改入口，
 *   接下来能做什么写在最上面的结果卡里（`diagnosis-result.tsx`）。
 * - 要拿主意的按钮贴着屏幕下沿，一次只问一件事：确认、请导师重排打开时，原来那排按钮先收起来。
 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { GoalView } from '../../model/derive.js'
import type { Blueprint, LearnerOp } from '../../model/schema.js'
import type { BlueprintPreview } from '../data-blueprint.js'
import { confirmBlueprint, editBlueprint, fetchBlueprintRev, previewBlueprint, replanBlueprint } from '../data-blueprint.js'
import { refreshGoal } from '../goal-store.js'
import { ApiError } from '../request.js'
import { authorLabel, durationLabel, fill, outlineCountsLabel, useText } from '../text.js'
import { Cover } from '../ui/cover.js'
import { Icon } from '../ui/icons.js'
import type { MapLink } from './map-link.js'
import { OutlineDrafting } from './outline-drafting.js'
import type { Modules } from './outline-ops.js'
import { issueText, opRowId, warningTexts } from './outline-ops.js'
import { ConfirmPanel, ReplanPanel, VersionHistory } from './outline-panels.js'
import { OutlineTable } from './outline-table.js'
import { InlineRichText } from './rich-text.js'

/** 大纲区的界面状态。测试和预览可以用 `initialUi` 直接给出初始状态（例如编辑中、带着试算结果）。 */
export interface OutlineUi {
  /** 正在修改哪一版（点「修改大纲」时锁定）；null 表示没在修改。 */
  readonly editingBaseRev: number | null
  readonly ops: readonly LearnerOp[]
  readonly preview: BlueprintPreview | null
  readonly note: string
  /** 正在只读查看的历史版本。 */
  readonly viewing: Blueprint | null
  readonly replanOpen: boolean
  readonly replanText: string
  /** 等待二次确认的版本（点「确认这条路线」时锁定）；null 表示没在确认。 */
  readonly confirmingRev: number | null
  /** `sentAtRev` 只有「已发给导师」这条提示带：发送时的最新版本号。之后来了不是学习者存的版本，就收掉提示。 */
  readonly message: { readonly tone: 'error' | 'info'; readonly text: string; readonly sentAtRev?: number } | null
  readonly rowError: { readonly id: string; readonly text: string } | null
}

const IDLE: OutlineUi = {
  editingBaseRev: null, ops: [], preview: null, note: '', viewing: null,
  replanOpen: false, replanText: '', confirmingRev: null, message: null, rowError: null,
}

export function OutlineSection({ sessionId, view, link, renderMap, tutorRunning = true, draftNotice = null, initialUi }: {
  readonly sessionId: string
  readonly view: GoalView
  /** 和地图共用的选中状态。 */
  readonly link: MapLink
  /** 画在路线下面的地图；参数是正在显示的课表，还没有大纲时是 null。 */
  readonly renderMap?: (modules: Modules | null) => ReactNode
  /** 导师是不是正在跑；只影响还没有大纲时的占位。 */
  readonly tutorRunning?: boolean
  /** 没能自动叫到导师等情况的说明，优先于待判和起草提示。 */
  readonly draftNotice?: string | null
  readonly initialUi?: Partial<OutlineUi>
}): ReactNode {
  const copy = useText()
  const [ui, setUi] = useState<OutlineUi>(() => ({ ...IDLE, ...initialUi }))
  const [busy, setBusy] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  /** 正在跑的请求：试算改动（期间的新改动排队），或者保存、确认、重排、读历史（不收新改动）。 */
  const activeRef = useRef<'preview' | 'other' | null>(null)
  const opsRef = useRef<readonly LearnerOp[]>(ui.ops)
  const queueRef = useRef<LearnerOp[]>([])
  const patch = (next: Partial<OutlineUi>): void => setUi((prev) => ({ ...prev, ...next }))
  const bp = view.blueprint
  const latestRev = bp?.latestRev
  const draft = view.phase === 'blueprint-draft'

  const setActive = (next: 'preview' | 'other' | null): void => {
    activeRef.current = next
    setBusy(next !== null)
  }

  const reset = (extra: Partial<OutlineUi> = {}): void => {
    opsRef.current = []
    queueRef.current = []
    patch({ editingBaseRev: null, ops: [], preview: null, note: '', rowError: null, ...extra })
  }

  // 锁定的版本过时了就放手。自己的请求没回来时先不判断：新版本可能正是刚保存的那一版。
  useEffect(() => {
    if (busy || latestRev === undefined) return
    // 学习者自己在别处（例如右侧栏镜像）又存了一版，不算导师的回应，提示留着
    const sentAtRev = ui.message?.sentAtRev
    const answered = sentAtRev !== undefined && bp?.versions.some((v) => v.rev > sentAtRev && v.author !== 'learner')
    if (answered) patch({ message: null })
    const stale = (rev: number | null): boolean => rev !== null && (!draft || rev !== latestRev)
    const info = (text: string): Partial<OutlineUi> => (
      { message: { tone: 'info', text: draft ? text : copy.phaseChangedNotice } }
    )
    if (stale(ui.confirmingRev)) patch({ confirmingRev: null, ...info(copy.confirmConflictNotice) })
    if (stale(ui.editingBaseRev)) {
      if (ui.ops.length > 0) reset(info(copy.conflictNotice))
      else patch({ editingBaseRev: draft ? latestRev : null })
    }
  }, [busy, latestRev, draft])

  if (bp === null) {
    return (
      <>
        <OutlineDrafting sessionId={sessionId} view={view} tutorRunning={tutorRunning} notice={draftNotice} />
        {renderMap?.(null)}
      </>
    )
  }

  /** 版本冲突、阶段变了：放弃本地改动并刷新；其余按出错的字段给本地化说明。还在排队的改动一律不再重放。 */
  const fail = (err: unknown, conflictText: string, rowId?: string): void => {
    queueRef.current = []
    const code = err instanceof ApiError ? err.code : undefined
    if (code === 'revision-conflict' || code === 'phase-error') {
      const text = code === 'phase-error' ? copy.phaseChangedNotice : conflictText
      reset({ confirmingRev: null, message: { tone: 'info', text } })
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
    if (activeRef.current !== null) return
    setActive('other')
    patch({ message: null, rowError: null })
    void task().catch((err: unknown) => fail(err, conflictText)).finally(() => setActive(null))
  }

  // 只有没请求在跑时才会换基准版，所以一轮试算和一次保存从头到尾用的是同一版
  const basedOnRev = ui.editingBaseRev ?? bp.latestRev

  /** 改动按顺序用「已接受的全部改动 + 这一项」试算；有一项被拒就停下，报错留在那一行。 */
  const applyOp = (op: LearnerOp): void => {
    if (activeRef.current === 'other') {
      setResetKey((key) => key + 1)
      return
    }
    queueRef.current.push(op)
    if (activeRef.current === 'preview') return
    setActive('preview')
    patch({ message: null, rowError: null })
    void (async () => {
      for (let next = queueRef.current.shift(); next !== undefined; next = queueRef.current.shift()) {
        const ops = [...opsRef.current, next]
        try {
          const preview = await previewBlueprint({ sessionId, basedOnRev, ops })
          opsRef.current = ops
          patch({ ops, preview })
        } catch (err: unknown) {
          fail(err, copy.conflictNotice, opRowId(next))
        }
      }
      setActive(null)
    })()
  }

  const save = (): void => run(async () => {
    await editBlueprint({ sessionId, basedOnRev, ops: opsRef.current, note: ui.note.trim() })
    reset()
  })

  const sendReplan = (): void => run(async () => {
    const res = await replanBlueprint(sessionId, ui.replanText.trim())
    const reason = res.promptReason ? fill(copy.reasonSuffix, { reason: res.promptReason }) : ''
    patch(res.prompted
      ? { replanOpen: false, replanText: '', message: { tone: 'info', text: copy.replanSent, sentAtRev: bp.latestRev } }
      : { message: { tone: 'info', text: copy.replanNotPrompted + reason } })
  })

  const confirm = (rev: number): void => run(async () => {
    await confirmBlueprint(sessionId, rev)
    patch({ confirmingRev: null })
  }, copy.confirmConflictNotice)

  const openVersion = (rev: number): void => {
    if (rev === bp.latestRev) patch({ viewing: null })
    else run(async () => patch({ viewing: await fetchBlueprintRev(sessionId, rev), confirmingRev: null, replanOpen: false }))
  }

  const { viewing, confirmingRev } = ui
  const editable = draft && viewing === null
  const editing = editable && ui.editingBaseRev !== null
  const preview = editing ? ui.preview : null
  const modules = viewing?.modules ?? preview?.modules ?? bp.latest.modules
  const notes = editable ? warningTexts(copy, preview?.warnings ?? bp.warnings, modules, view.concepts) : []
  // 表头写的版本必须和表格内容一致：有试算结果时是正在修改的那一版，否则是查看中的或最新版
  const shownRev = viewing?.rev ?? (preview ? basedOnRev : bp.latestRev)
  const version = bp.versions.find((v) => v.rev === shownRev)
  const meta = [
    viewing ? `v${viewing.rev}` : fill(draft ? copy.outlineDraftRev : copy.outlineConfirmedRev, { rev: shownRev }),
    preview ? copy.outlineEditing : authorLabel(copy, (viewing ?? bp.latest).author),
    outlineCountsLabel(copy, modules.length, preview?.lessonCount ?? version?.lessonCount ?? 0),
    durationLabel(copy, preview?.totalMinutes ?? version?.totalMinutes ?? 0, true),
  ].join(' · ')
  const replanBlocked = editing && ui.ops.length > 0

  const replanButton = (
    <button
      type="button"
      className="dt2-btn dt2-btn-quiet"
      data-dt2-action="open-replan"
      aria-expanded={ui.replanOpen && !replanBlocked}
      disabled={busy || replanBlocked}
      onClick={() => patch({ replanOpen: !ui.replanOpen, confirmingRev: null })}
    >
      <Icon name="refresh" size={16} />{copy.replanButton}
    </button>
  )

  const outline = (
    <section className="dt2-outline" data-dt2-outline={view.phase} data-dt2-rev={bp.latestRev}>
      <header className="dt2-ol-head">
        <Cover title={view.goal.text} />
        <div>
          <h2 className="dt2-title">{copy.outlineTitle}</h2>
          <p className="dt2-ol-meta" data-dt2-outline-meta="">{meta}</p>
        </div>
      </header>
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
          <ul>{notes.map((text, i) => <li key={i}><InlineRichText text={text} /></li>)}</ul>
        </div>
      )}
      <div className="dt2-ol-frame">
        <div className="dt2-ol-scroll">
          <OutlineTable
            modules={modules}
            concepts={view.concepts}
            edges={view.edges}
            edit={editing ? { busy, resetKey, rowError: ui.rowError, onOp: applyOp } : undefined}
            link={link}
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
              readOnly={busy}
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
              <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="discard-edits" disabled={busy} onClick={() => reset()}>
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
        {editable && !editing && confirmingRev === null && !ui.replanOpen && (
          <div className="dt2-ol-bar" data-dt2-outline-bar="view">
            <div className="dt2-row">
              <button
                type="button"
                className="dt2-btn dt2-btn-quiet"
                data-dt2-action="edit-outline"
                disabled={busy}
                onClick={() => patch({ editingBaseRev: bp.latestRev, confirmingRev: null, replanOpen: false, message: null })}
              >
                <Icon name="edit" size={16} />{copy.editOutline}
              </button>
              {replanButton}
            </div>
            <button
              type="button"
              className="dt2-btn dt2-btn-accent dt2-btn-lg"
              data-dt2-action="confirm-outline"
              disabled={busy}
              onClick={() => patch({ confirmingRev: bp.latestRev, message: null })}
            >
              {copy.confirmRoute}
            </button>
          </div>
        )}
        {editable && !editing && confirmingRev !== null && (
          <ConfirmPanel
            rev={confirmingRev}
            openNotes={notes.length}
            busy={busy}
            onConfirm={() => confirm(confirmingRev)}
            onCancel={() => patch({ confirmingRev: null })}
          />
        )}
        {editable && ui.replanOpen && !replanBlocked && (
          <ReplanPanel
            text={ui.replanText}
            busy={busy}
            onChange={(replanText) => patch({ replanText })}
            onSend={sendReplan}
            onCancel={() => patch({ replanOpen: false })}
          />
        )}
      </div>
      <VersionHistory versions={bp.versions} shownRev={shownRev} disabled={busy || editing} onOpen={openVersion} />
    </section>
  )
  return <>{outline}{renderMap?.(modules)}</>
}
