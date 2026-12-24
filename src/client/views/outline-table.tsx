/**
 * 学习路线：一条从上往下走的路，每个模块换一支笔。DOM 还是表格（读屏能按行列读），样子全靠样式，表头只给读屏听。
 * 列宽固定，内容放不下就换行，不撑宽。
 * 课的行在 `outline-lesson.tsx`，编辑用的格子在 `outline-cells.tsx`。
 *
 * - 编号 `1` / `1.1` 和时长用等宽数字。每课第二行横跨课时到最右一列，写这课的目标
 *   （纠正误解的课写在这里），两行之间没有分隔线，悬停时一起变色。
 * - 查看模式四列：编号、课时、知识点、时长。没写目标的课没有第二行。课名和知识点标签能点，和地图联动。
 * - 编辑模式三列：去掉知识点列，把宽度让给课名输入框；知识点标签和上移、下移、删除放进第二行。
 *   模块的操作按钮跟在模块名输入框后面，窄的时候换到下一行。
 * - 课名、模块名、时长在失焦或回车时提交一项改动；上移、下移、删除换算成学习者操作交给上层。
 *   表格本身不改数据，也不推导改动后的样子。有请求在跑时，输入框和按钮都锁住。
 */
import type { ReactNode } from 'react'
import { useRef } from 'react'

import type { ConceptView } from '../../model/derive.js'
import type { Edge } from '../../model/schema.js'
import { durationLabel, fill, useText } from '../text.js'
import type { MapLink } from './map-link.js'
import { scrollToView, useJump } from './map-link.js'
import type { OutlineEditProps } from './outline-cells.js'
import { CellInput, RowActions, RowError } from './outline-cells.js'
import { LessonRows } from './outline-lesson.js'
import type { Modules } from './outline-ops.js'
import { moduleCode, moduleMinutes, moduleMoveOp } from './outline-ops.js'
import { InlineRichText } from './rich-text.js'
import { routeLessons } from './route-why.js'

export function OutlineTable({ modules, concepts, edges, edit, link }: {
  readonly modules: Modules
  readonly concepts: readonly ConceptView[]
  readonly edges: readonly Edge[]
  readonly edit?: OutlineEditProps | undefined
  readonly link: MapLink
}): ReactNode {
  const copy = useText()
  const tableRef = useRef<HTMLTableElement>(null)
  const lessons = routeLessons(modules)
  const routeById = new Map(lessons.map((l) => [l.id, l]))
  const columns = edit ? 3 : 4

  // 从地图面板点「对应的课」过来：滚到这一课，焦点落在课名上
  useJump(link, 'lesson', () => {
    const row = tableRef.current?.querySelector(`[data-dt2-lesson="${link.selection?.id ?? ''}"]`)
    if (row) {
      row.querySelector<HTMLElement>('.dt2-ol-title button, .dt2-ol-title input')?.focus({ preventScroll: true })
      scrollToView(row, 'center')
    }
    return true
  })

  return (
    <table ref={tableRef} className="dt2-ol-table">
      <colgroup>
        <col className="dt2-ol-col-code" />
        <col />
        {!edit && <col className="dt2-ol-col-tags" />}
        <col className="dt2-ol-col-min" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col" className="dt2-ol-code">#</th>
          <th scope="col">{copy.colLesson}</th>
          {!edit && <th scope="col">{copy.colConcepts}</th>}
          <th scope="col" className="dt2-ol-min">{copy.colMinutes}</th>
        </tr>
      </thead>
      {modules.map((mod, mi) => {
        const code = moduleCode(mi)
        return (
          <tbody key={mod.id} className={`dt2-tone-${mi % 4}`} data-dt2-module={mod.id}>
            <tr className="dt2-ol-mod-row">
              <th scope="rowgroup" className="dt2-ol-code"><span className="dt2-ol-mod-code">{mi + 1}</span></th>
              <td colSpan={columns - 2} className="dt2-ol-mod-title">
                {edit ? (
                  <div className="dt2-ol-mod-edit">
                    <CellInput
                      key={edit.resetKey}
                      value={mod.title}
                      label={fill(copy.moduleTitleLabel, { code })}
                      locked={edit.busy}
                      onCommit={(title) => edit.onOp({ op: 'rename-module', moduleId: mod.id, title })}
                    />
                    <RowActions
                      code={code}
                      edit={edit}
                      ops={{
                        up: moduleMoveOp(modules, mod.id, 'up'),
                        down: moduleMoveOp(modules, mod.id, 'down'),
                        delete: modules.length > 1 ? { op: 'delete-module', moduleId: mod.id } : null,
                      }}
                    />
                  </div>
                ) : <InlineRichText text={mod.title} />}
              </td>
              <td className="dt2-ol-min">{durationLabel(copy, moduleMinutes(mod))}</td>
            </tr>
            <RowError id={mod.id} edit={edit} columns={columns} />
            {mod.lessons.map((lesson, li) => (
              <LessonRows
                key={lesson.id}
                lesson={lesson}
                last={li === mod.lessons.length - 1}
                route={routeById.get(lesson.id)!}
                lessons={lessons}
                modules={modules}
                concepts={concepts}
                edges={edges}
                edit={edit}
                link={link}
              />
            ))}
          </tbody>
        )
      })}
    </table>
  )
}
