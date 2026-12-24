/**
 * 地图下面的面板：选中知识点时看前置、后续、对应的课和作答证据；选中一课时按课序前后走，看它为什么排在这里。
 *
 * - 贴在可视区底部，点地图上方的节点也马上看得见；内容长了在面板里滚动，第一行一直露着。
 * - 上一课、下一课只换选中的课，不记进度，不改任何数据。选中一课时面板高度固定，连续点时按钮不会跳。
 * - 按钮点完自己可能就不在了（换了内容、到头禁用），所以先把焦点放到面板上，键盘操作不会断。
 * - 换课时焦点留在按钮上，读屏靠 `aria-live` 听到换成了哪一课。只播报「第几课」和课名，不播报整个面板；
 *   刚打开时这两处是新插入的，一般不播报，由移到面板上的焦点念出课名。
 */
import type { ReactNode, RefObject } from 'react'
import { useEffect, useLayoutEffect } from 'react'

import { StatusGlyph } from '../board/graph-view.js'
import type { ConceptView } from '../../model/derive.js'
import type { Edge } from '../../model/schema.js'
import { blockedNoteLabel, fieldLabel, fill, statusLabel, useText } from '../text.js'
import { Icon } from '../ui/icons.js'
import { EvidenceItem } from './concept-card.js'
import { Fact, LessonWhy } from './lesson-why.js'
import type { MapLink } from './map-link.js'
import { InlineRichText } from './rich-text.js'
import type { RouteLesson } from './route-why.js'
import { activeEdges } from './route-why.js'

/** 选中的东西，已经确认它还在。 */
export type Picked =
  | { readonly kind: 'concept'; readonly concept: ConceptView }
  | { readonly kind: 'lesson'; readonly lesson: RouteLesson }

export interface MapPanelProps {
  readonly picked: Picked
  /** 包含归档的：历史版本的课可能还引用它们。 */
  readonly concepts: readonly ConceptView[]
  readonly edges: readonly Edge[]
  /** 正在显示的课表；还没有大纲时是 null。 */
  readonly lessons: readonly RouteLesson[] | null
  readonly link: MapLink
  readonly panelRef: RefObject<HTMLDivElement>
  readonly onClose: () => void
  /** 面板要消失了，焦点还在里面。 */
  readonly onFocusLost: () => void
}

export function MapPanel(props: MapPanelProps): ReactNode {
  const { picked, panelRef, onClose, onFocusLost } = props
  const copy = useText()
  const id = picked.kind === 'concept' ? picked.concept.id : picked.lesson.id
  useEffect(() => {
    if (panelRef.current !== null) panelRef.current.scrollTop = 0
  }, [picked.kind, id])
  // 选中的课或知识点在后台更新里没了，面板会直接消失。layout effect 的清理赶在节点移除之前，这时还看得到焦点在哪
  useLayoutEffect(() => () => {
    if (panelRef.current?.contains(document.activeElement)) onFocusLost()
  }, [])

  const keepFocus = (): void => panelRef.current?.focus({ preventScroll: true })
  const close = (
    <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="close-panel" aria-label={copy.close} title={copy.close} onClick={onClose}><Icon name="close" /></button>
  )
  const shell = {
    ref: panelRef,
    role: 'region',
    tabIndex: -1,
    'data-dt2-map-panel': picked.kind,
  }

  // 面板和里面的跳转按钮都标 id：面板标的是正在看的，按钮标的是点了会换成的
  if (picked.kind === 'concept') {
    return (
      <div {...shell} className="dt2-map-panel" aria-label={picked.concept.label} data-dt2-panel-concept={id}>
        <ConceptFacts {...props} concept={picked.concept} close={close} keepFocus={keepFocus} />
      </div>
    )
  }
  const { lesson } = picked
  return (
    <div
      {...shell}
      className="dt2-map-panel dt2-map-panel-lesson"
      aria-label={`${lesson.code} ${lesson.title}`}
      data-dt2-panel-lesson={id}
    >
      <LessonFacts {...props} lesson={lesson} close={close} keepFocus={keepFocus} />
    </div>
  )
}

interface FactsProps extends MapPanelProps {
  readonly close: ReactNode
  readonly keepFocus: () => void
}

function ConceptFacts({ concept, concepts, edges, lessons, link, close, keepFocus }: FactsProps & {
  readonly concept: ConceptView
}): ReactNode {
  const copy = useText()
  const byId = new Map(concepts.map((c) => [c.id, c]))
  const links = activeEdges(concepts, edges)
  const before = links.filter((e) => e.to === concept.id).map((e) => e.from)
  const after = links.filter((e) => e.from === concept.id).map((e) => e.to)
  const taughtIn = lessons?.filter((l) => l.conceptIds.includes(concept.id))
  const blockedBy = concept.blockedBy ?? []

  const chips = (ids: readonly string[]): ReactNode => ids.flatMap((id) => byId.get(id) ?? []).map((c) => (
    <button
      key={c.id}
      type="button"
      className="dt2-chip"
      aria-label={[c.label, statusLabel(copy, c.status)].join(copy.clauseSeparator)}
      data-dt2-panel-concept={c.id}
      onClick={() => { keepFocus(); link.select({ kind: 'concept', id: c.id }) }}
    >
      <StatusGlyph status={c.status} />
      <span>{c.label}</span>
    </button>
  ))

  return (
    <>
      <div className="dt2-panel-head">
        <strong className="dt2-panel-name">{concept.label}</strong>
        <span className={`dt2-badge dt2-status-${concept.status}`}>{statusLabel(copy, concept.status)}</span>
        {close}
      </div>
      <div className="dt2-panel-body">
        {concept.summary ? <p className="dt2-line">{concept.summary}</p> : null}
        {blockedBy.length > 0 && (
          <p className="dt2-muted">{blockedNoteLabel(copy, blockedBy.map((id) => byId.get(id)?.label ?? id))}</p>
        )}
        <dl className="dt2-facts">
          {before.length > 0 && <Fact label={copy.prerequisitesLabel}><div className="dt2-row">{chips(before)}</div></Fact>}
          {after.length > 0 && <Fact label={copy.neededForLabel}><div className="dt2-row">{chips(after)}</div></Fact>}
          {taughtIn !== undefined && (
            <Fact label={copy.conceptLessonsLabel}>
              {taughtIn.length === 0 ? copy.conceptNoLesson : (
                <div className="dt2-row">
                  {taughtIn.map((lesson) => (
                    <button
                      key={lesson.id}
                      type="button"
                      className="dt2-chip"
                      data-dt2-action="select-lesson"
                      data-dt2-panel-lesson={lesson.id}
                      onClick={() => { link.select({ kind: 'lesson', id: lesson.id }); link.jumpTo('lesson') }}
                    >
                      <span><span className="dt2-mono">{lesson.code}</span> <InlineRichText text={lesson.title} /></span>
                    </button>
                  ))}
                </div>
              )}
            </Fact>
          )}
        </dl>
        <p className="dt2-muted">{fieldLabel(copy, copy.answersLabel)}</p>
        {concept.evidence.length === 0
          ? <p className="dt2-line">{copy.evidenceEmpty}</p>
          : concept.evidence.map((ev) => <EvidenceItem key={ev.id} ev={ev} copy={copy} />)}
      </div>
    </>
  )
}

function LessonFacts({ lesson, concepts, edges, lessons, link, close, keepFocus }: FactsProps & {
  readonly lesson: RouteLesson
}): ReactNode {
  const copy = useText()
  const route = lessons ?? []
  const step = (action: string, label: string, to: RouteLesson | undefined): ReactNode => (
    <button
      type="button"
      className="dt2-btn"
      data-dt2-action={action}
      disabled={to === undefined}
      onClick={() => {
        if (to === undefined) return
        // 走到头这个按钮就禁用了，焦点不能留在上面
        if (to.index === 0 || to.index === route.length - 1) keepFocus()
        link.select({ kind: 'lesson', id: to.id })
      }}
    >
      {label}
    </button>
  )
  return (
    <>
      <div className="dt2-panel-head">
        <span className="dt2-panel-name dt2-mono" aria-live="polite" aria-atomic="true">
          {fill(copy.lessonPosition, { i: lesson.index + 1, n: route.length })}
        </span>
        {step('walk-prev', copy.previousLesson, route[lesson.index - 1])}
        {step('walk-next', copy.nextLesson, route[lesson.index + 1])}
        {close}
      </div>
      <div className="dt2-panel-body">
        <p className="dt2-panel-title" aria-live="polite" aria-atomic="true">
          <span className="dt2-mono">{lesson.code}</span> <InlineRichText text={lesson.title} />
        </p>
        <LessonWhy lesson={lesson} lessons={route} concepts={concepts} edges={edges} />
      </div>
    </>
  )
}
