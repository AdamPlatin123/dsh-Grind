/**
 * 大纲表格里的一课：第一行课名、知识点、时长，第二行目标（编辑时还有标签和操作按钮），
 * 查看时选中了再多一行「为什么排在这里」。几行之间没有分隔线，一起高亮。
 *
 * - 查看时课名和知识点标签是按钮，点了和地图联动；编辑时课名是输入框，标签是普通文字，只跟着高亮。
 * - 归档的知识点不在地图上，它的标签不能点（历史版本里可能有）。
 */
import type { ReactNode } from 'react'

import type { ConceptView } from '../../model/derive.js'
import type { Edge } from '../../model/schema.js'
import { fill, useText } from '../text.js'
import { Icon } from '../ui/icons.js'
import { LessonWhy } from './lesson-why.js'
import type { MapLink } from './map-link.js'
import type { OutlineEditProps } from './outline-cells.js'
import { CellInput, RowActions, RowError } from './outline-cells.js'
import type { Modules } from './outline-ops.js'
import { lessonMoveOp } from './outline-ops.js'
import { InlineRichText } from './rich-text.js'
import type { RouteLesson } from './route-why.js'

export function LessonRows({ lesson, last, route, lessons, modules, concepts, edges, edit, link }: {
  readonly lesson: Modules[number]['lessons'][number]
  /** 这个模块的最后一课：左边那条路画到这里为止。 */
  readonly last: boolean
  /** 这一课在整份课表里的位置和编号。 */
  readonly route: RouteLesson
  readonly lessons: readonly RouteLesson[]
  readonly modules: Modules
  readonly concepts: readonly ConceptView[]
  readonly edges: readonly Edge[]
  readonly edit: OutlineEditProps | undefined
  readonly link: MapLink
}): ReactNode {
  const copy = useText()
  const { code } = route
  const { selection } = link
  const conceptById = new Map(concepts.map((c) => [c.id, c]))
  const onMap = (id: string): boolean => {
    const concept = conceptById.get(id)
    return concept !== undefined && !concept.archived
  }

  const picked = selection?.kind === 'lesson' && selection.id === lesson.id
  const pickedConcept = selection?.kind === 'concept' && onMap(selection.id) ? selection.id : null
  const linked = picked || (pickedConcept !== null && lesson.conceptIds.includes(pickedConcept))
  const showWhy = picked && edit === undefined
  const hasGoal = lesson.goal.trim() !== ''
  const hasSecond = hasGoal || edit !== undefined
  const rows = 1 + (hasSecond ? 1 : 0) + (showWhy ? 1 : 0)
  const rowClass = (base: string, joined: boolean): string =>
    [base, joined && 'dt2-ol-joined', linked && 'dt2-ol-linked', picked && 'dt2-ol-picked'].filter(Boolean).join(' ')

  const tags = lesson.conceptIds.map((id) => {
    const label = conceptById.get(id)?.label ?? id
    if (edit !== undefined || !onMap(id)) return <span key={id} className="dt2-ol-tag" data-dt2-concept-tag={id}>{label}</span>
    return (
      <button
        key={id}
        type="button"
        className="dt2-ol-tag"
        data-dt2-concept-tag={id}
        aria-pressed={pickedConcept === id}
        onClick={() => link.toggle({ kind: 'concept', id })}
      >
        {label}
      </button>
    )
  })

  return (
    <>
      <tr className={rowClass(last ? 'dt2-ol-lesson dt2-ol-last' : 'dt2-ol-lesson', rows > 1)} data-dt2-lesson={lesson.id} data-dt2-linked={linked ? '' : undefined}>
        <td className="dt2-ol-code" rowSpan={rows > 1 ? rows : undefined}><span className="dt2-ol-no">{code}</span></td>
        <td className="dt2-ol-title">
          {edit ? (
            <CellInput
              key={edit.resetKey}
              value={lesson.title}
              label={fill(copy.lessonTitleLabel, { code })}
              locked={edit.busy}
              onCommit={(title) => edit.onOp({ op: 'rename-lesson', lessonId: lesson.id, title })}
            />
          ) : (
            <button
              type="button"
              className="dt2-ol-pick"
              data-dt2-action="select-lesson"
              aria-pressed={picked}
              onClick={() => link.toggle({ kind: 'lesson', id: lesson.id })}
            >
              <span className="dt2-ol-lesson-title"><InlineRichText text={lesson.title} /></span>
            </button>
          )}
        </td>
        {!edit && <td>{tags}</td>}
        <td className="dt2-ol-min">
          {edit ? (
            <CellInput
              key={edit.resetKey}
              numeric
              value={String(lesson.minutes)}
              label={fill(copy.minutesInputLabel, { code })}
              locked={edit.busy}
              onCommit={(minutes) => edit.onOp({ op: 'set-minutes', lessonId: lesson.id, minutes: Number(minutes) })}
            />
          ) : fill(copy.durationM, { m: lesson.minutes })}
        </td>
      </tr>
      {hasSecond && (
        <tr className={rowClass('dt2-ol-lesson-goal', showWhy)} data-dt2-lesson-goal={lesson.id}>
          <td colSpan={edit ? 2 : 3}>
            {hasGoal && <p className="dt2-ol-goal"><InlineRichText text={lesson.goal} /></p>}
            {edit && (
              <div className="dt2-ol-foot">
                {lesson.conceptIds.length > 0 && (
                  <div role="group" aria-label={`${copy.colConcepts} ${code}`}>{tags}</div>
                )}
                <RowActions
                  code={code}
                  edit={edit}
                  ops={{
                    up: lessonMoveOp(modules, lesson.id, 'up'),
                    down: lessonMoveOp(modules, lesson.id, 'down'),
                    delete: lessons.length > 1 ? { op: 'delete-lesson', lessonId: lesson.id } : null,
                  }}
                />
              </div>
            )}
          </td>
        </tr>
      )}
      {showWhy && (
        <tr className={rowClass('dt2-ol-why-row', false)} data-dt2-lesson-why={lesson.id}>
          <td colSpan={3}>
            <LessonWhy lesson={route} lessons={lessons} concepts={concepts} edges={edges} />
            {concepts.some((c) => !c.archived) && (
              <button type="button" className="dt2-btn" data-dt2-action="show-on-map" onClick={() => link.jumpTo('panel')}>
                <Icon name="route" size={16} />{copy.showOnMap}
              </button>
            )}
          </td>
        </tr>
      )}
      <RowError id={lesson.id} edit={edit} columns={3} />
    </>
  )
}
