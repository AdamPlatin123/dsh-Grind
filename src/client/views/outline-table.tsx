/**
 * 大纲表格（样稿 B「仪器」的课程大纲）：编号、课时、知识点、时长，编辑模式多一列操作。
 *
 * - 编号 `M01` / `1.1` 和时长用等宽数字；课名下一行用浅色小字写这课的目标（纠正误解的课写在这里）。
 * - 编辑模式：课名、模块名、时长在失焦或回车时提交一项改动；上移、下移、删除换算成学习者操作交给上层。
 *   表格本身不改数据，也不推导改动后的样子。有请求在跑时，输入框和按钮都锁住。
 */
import type { ReactNode } from 'react'
import { Fragment, useEffect, useState } from 'react'

import type { ConceptView } from '../../model/derive.js'
import type { LearnerOp } from '../../model/schema.js'
import { durationLabel, fill, useText } from '../text.js'
import type { Modules } from './outline-ops.js'
import { lessonCode, lessonMoveOp, moduleCode, moduleMinutes, moduleMoveOp } from './outline-ops.js'

export interface OutlineEditProps {
  readonly busy: boolean
  /** 改动被拒后加一：重新挂载输入框，丢掉没通过的草稿。 */
  readonly resetKey: number
  readonly rowError: { readonly id: string; readonly text: string } | null
  readonly onOp: (op: LearnerOp) => void
}

/**
 * 失焦或回车时提交；空白、没变、时长不是 5–120 的整数时恢复原值。
 * 锁住用 `readOnly` 不用 `disabled`：禁用会让刚按 Tab 移过来的焦点掉出表格。
 * 但 `readOnly` 只挡打字，锁住的格子仍能聚焦、失焦、按回车，也挡不住自动填充，所以每个回调都要先查 `locked`，
 * 否则试算途中回到刚改过的格子再离开，同一项改动会提交两次。
 */
function CellInput({ value, label, locked, numeric = false, onCommit }: {
  readonly value: string
  readonly label: string
  readonly locked: boolean
  readonly numeric?: boolean
  readonly onCommit: (next: string) => void
}): ReactNode {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = (): void => {
    if (locked) return
    const next = draft.trim()
    const n = Number(next)
    const valid = numeric ? next !== '' && Number.isInteger(n) && n >= 5 && n <= 120 : next.length > 0
    const changed = numeric ? n !== Number(value) : next !== value
    if (valid && changed) onCommit(numeric ? String(n) : next)
    else setDraft(value)
  }
  return (
    <input
      className={numeric ? 'dt2-ol-input dt2-ol-input-num' : 'dt2-ol-input'}
      aria-label={label}
      value={draft}
      readOnly={locked}
      onChange={(e) => { if (!locked) setDraft(e.target.value) }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (locked) return
        // 输入法组词时的回车是选字，不是提交（有的浏览器只给 keyCode 229）
        if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) e.currentTarget.blur()
      }}
      {...(numeric ? { type: 'number', min: 5, max: 120, step: 5 } : { maxLength: 120 })}
    />
  )
}

const ROW_ACTIONS = [['up', '↑'], ['down', '↓'], ['delete', '✕']] as const

export function OutlineTable({ modules, concepts, edit }: {
  readonly modules: Modules
  readonly concepts: readonly ConceptView[]
  readonly edit?: OutlineEditProps | undefined
}): ReactNode {
  const copy = useText()
  const labelById = new Map(concepts.map((c) => [c.id, c.label]))
  const lessonTotal = modules.reduce((n, m) => n + m.lessons.length, 0)
  const actionLabels = { up: copy.moveUp, down: copy.moveDown, delete: copy.deleteRow }

  /** 编辑模式每行末尾的上移、下移、删除；换算不出操作（到头了、只剩一课）时按钮禁用。 */
  const actions = (code: string, ops: Readonly<Record<'up' | 'down' | 'delete', LearnerOp | null>>): ReactNode => {
    if (edit === undefined) return null
    const { busy, onOp } = edit
    return (
      <td className="dt2-ol-actions">
        {ROW_ACTIONS.map(([key, glyph]) => {
          const op = ops[key]
          return (
            <button
              key={key}
              type="button"
              className="dt2-ol-icon"
              data-dt2-op={key}
              aria-label={`${actionLabels[key]} ${code}`}
              title={actionLabels[key]}
              disabled={busy || op === null}
              onClick={() => { if (op !== null) onOp(op) }}
            >
              {glyph}
            </button>
          )
        })}
      </td>
    )
  }

  const errorRow = (id: string): ReactNode => {
    const error = edit?.rowError
    return error?.id === id && (
      <tr className="dt2-ol-error-row" data-dt2-row-error={id}>
        <td colSpan={5}><p className="dt2-error" role="alert">{error.text}</p></td>
      </tr>
    )
  }

  return (
    <table className="dt2-ol-table">
      <thead>
        <tr>
          <th scope="col" className="dt2-ol-code">#</th>
          <th scope="col">{copy.colLesson}</th>
          <th scope="col">{copy.colConcepts}</th>
          <th scope="col" className="dt2-ol-min">{copy.colMinutes}</th>
          {edit && <th scope="col" className="dt2-ol-actions">{copy.colActions}</th>}
        </tr>
      </thead>
      {modules.map((mod, mi) => {
        const code = moduleCode(mi)
        return (
          <tbody key={mod.id} data-dt2-module={mod.id}>
            <tr className="dt2-ol-mod-row">
              <th scope="rowgroup" className="dt2-ol-code"><span className="dt2-ol-mod-code">{code}</span></th>
              <td colSpan={2} className="dt2-ol-mod-title">
                {edit ? (
                  <CellInput
                    key={edit.resetKey}
                    value={mod.title}
                    label={fill(copy.moduleTitleLabel, { code })}
                    locked={edit.busy}
                    onCommit={(title) => edit.onOp({ op: 'rename-module', moduleId: mod.id, title })}
                  />
                ) : mod.title}
              </td>
              <td className="dt2-ol-min">{durationLabel(copy, moduleMinutes(mod))}</td>
              {actions(code, {
                up: moduleMoveOp(modules, mod.id, 'up'),
                down: moduleMoveOp(modules, mod.id, 'down'),
                delete: modules.length > 1 ? { op: 'delete-module', moduleId: mod.id } : null,
              })}
            </tr>
            {errorRow(mod.id)}
            {mod.lessons.map((lesson, li) => {
              const lcode = lessonCode(mi, li)
              return (
                <Fragment key={lesson.id}>
                  <tr className="dt2-ol-lesson" data-dt2-lesson={lesson.id}>
                    <td className="dt2-ol-code">{lcode}</td>
                    <td className="dt2-ol-title">
                      {edit ? (
                        <CellInput
                          key={edit.resetKey}
                          value={lesson.title}
                          label={fill(copy.lessonTitleLabel, { code: lcode })}
                          locked={edit.busy}
                          onCommit={(title) => edit.onOp({ op: 'rename-lesson', lessonId: lesson.id, title })}
                        />
                      ) : (
                        <span className="dt2-ol-lesson-title">{lesson.title}</span>
                      )}
                      {lesson.goal.trim() !== '' && <span className="dt2-ol-goal">{lesson.goal}</span>}
                    </td>
                    <td className="dt2-ol-tags">
                      {lesson.conceptIds.map((id) => (
                        <span key={id} className="dt2-ol-tag" data-dt2-concept-tag={id}>{labelById.get(id) ?? id}</span>
                      ))}
                    </td>
                    <td className="dt2-ol-min">
                      {edit ? (
                        <CellInput
                          key={edit.resetKey}
                          numeric
                          value={String(lesson.minutes)}
                          label={fill(copy.minutesInputLabel, { code: lcode })}
                          locked={edit.busy}
                          onCommit={(minutes) => edit.onOp({ op: 'set-minutes', lessonId: lesson.id, minutes: Number(minutes) })}
                        />
                      ) : fill(copy.durationM, { m: lesson.minutes })}
                    </td>
                    {actions(lcode, {
                      up: lessonMoveOp(modules, lesson.id, 'up'),
                      down: lessonMoveOp(modules, lesson.id, 'down'),
                      delete: lessonTotal > 1 ? { op: 'delete-lesson', lessonId: lesson.id } : null,
                    })}
                  </tr>
                  {errorRow(lesson.id)}
                </Fragment>
              )
            })}
          </tbody>
        )
      })}
    </table>
  )
}
