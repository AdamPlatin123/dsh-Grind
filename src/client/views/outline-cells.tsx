/**
 * 大纲表格编辑时用的格子：行内输入框、上移下移删除按钮、改动被拒时的说明行。模块行和课的行共用。
 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { LearnerOp } from '../../model/schema.js'
import { useText } from '../text.js'
import { Icon } from '../ui/icons.js'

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
export function CellInput({ value, label, locked, numeric = false, onCommit }: {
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

const ROW_ACTIONS = [['up', 'up'], ['down', 'down'], ['delete', 'trash']] as const

/** 编辑模式每个模块、每课的上移、下移、删除；换算不出操作（到头了、只剩一课）时按钮禁用。 */
export function RowActions({ code, ops, edit }: {
  readonly code: string
  readonly ops: Readonly<Record<'up' | 'down' | 'delete', LearnerOp | null>>
  readonly edit: OutlineEditProps
}): ReactNode {
  const copy = useText()
  const labels = { up: copy.moveUp, down: copy.moveDown, delete: copy.deleteRow }
  return (
    <div className="dt2-ol-actions" role="group" aria-label={`${copy.colActions} ${code}`}>
      {ROW_ACTIONS.map(([key, icon]) => {
        const op = ops[key]
        return (
          <button
            key={key}
            type="button"
            className="dt2-ol-icon"
            data-dt2-op={key}
            aria-label={`${labels[key]} ${code}`}
            title={labels[key]}
            disabled={edit.busy || op === null}
            onClick={() => { if (op !== null) edit.onOp(op) }}
          >
            <Icon name={icon} size={16} />
          </button>
        )
      })}
    </div>
  )
}

/** 改动被拒的说明，放在出错的那个模块或那一课下面。 */
export function RowError({ id, edit, columns }: {
  readonly id: string
  readonly edit: OutlineEditProps | undefined
  readonly columns: number
}): ReactNode {
  const error = edit?.rowError
  return error?.id === id && (
    <tr className="dt2-ol-error-row" data-dt2-row-error={id}>
      <td colSpan={columns}><p className="dt2-error" role="alert">{error.text}</p></td>
    </tr>
  )
}
