/**
 * 白板上的知识点地图区（M3）：区头、图例、画布和选中后的面板。只画没归档的知识点和两端都没归档的边。
 *
 * - 状态用服务端算好的 `concept.status`；「第几课」和对应的课用大纲表格正在显示的那份课表（`modules`）。
 * - 高亮：选中的知识点或课里的知识点是目标，`prerequisiteClosure` 得到的全部前置是前置链，其余变淡。
 *   课没有对应的知识点时什么都不变淡。
 * - 白板每隔几秒换一个内容相同的新 `view`：布局按内容缓存，选中按 id 记，都不受影响。
 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'

import type { MapNode, NodeRole } from '../board/graph-view.js'
import { GraphView, StatusGlyph } from '../board/graph-view.js'
import { layoutGraph } from '../board/layout.js'
import type { ConceptStatus, GoalView } from '../../model/derive.js'
import { prerequisiteClosure } from '../../model/graph.js'
import { fill, statusLabel, useText } from '../text.js'
import { Icon } from '../ui/icons.js'
import type { MapLink } from './map-link.js'
import { scrollToView, useJump } from './map-link.js'
import type { Picked } from './map-panel.js'
import { MapPanel } from './map-panel.js'
import type { Modules } from './outline-ops.js'
import { activeEdges, routeLessons } from './route-why.js'

/** 量不到宽度时（静态渲染、jsdom、没有 ResizeObserver）按这个宽度画。 */
const FALLBACK_WIDTH = 640

const LEGEND_ORDER: readonly ConceptStatus[] = ['shown', 'partial', 'gap', 'misconception', 'claimed', 'unprobed']

/**
 * 画布可用宽度。用 ref 回调量，展开地图、重新挂载时都会在显示出来之前量好，不会先闪一下默认宽度。
 * 量到 0 说明白板被藏起来了（窄屏切到对话标签），保留原来的宽度。
 */
function useCanvasWidth(): readonly [(el: HTMLElement | null) => void, number] {
  const [width, setWidth] = useState(FALLBACK_WIDTH)
  const observer = useRef<ResizeObserver | null>(null)
  const measure = useCallback((el: HTMLElement | null): void => {
    observer.current?.disconnect()
    observer.current = null
    if (el === null || typeof ResizeObserver === 'undefined') return
    const update = (): void => {
      if (el.clientWidth > 0) setWidth(el.clientWidth)
    }
    update()
    observer.current = new ResizeObserver(update)
    observer.current.observe(el)
  }, [])
  return [measure, width]
}

export function MapSection({ view, modules, link }: {
  readonly view: GoalView
  /** 大纲表格正在显示的课表（试算中的、历史版本或最新版）；还没有大纲时是 null。 */
  readonly modules: Modules | null
  readonly link: MapLink
}): ReactNode {
  const copy = useText()
  const [open, setOpen] = useState(true)
  const sectionRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [measure, width] = useCanvasWidth()

  const concepts = view.concepts.filter((c) => !c.archived)
  const edges = activeEdges(concepts, view.edges)
  const contentKey = JSON.stringify([concepts.map((c) => [c.id, c.label]), edges])
  const layout = useMemo(() => layoutGraph(concepts, edges, width), [contentKey, width])

  // 收起着就先展开，等面板渲染出来再过去
  useJump(link, 'panel', () => {
    if (!open) {
      setOpen(true)
      return false
    }
    if (sectionRef.current !== null) scrollToView(sectionRef.current, 'start')
    panelRef.current?.focus({ preventScroll: true })
    return true
  })

  if (concepts.length === 0) return null

  const lessons = modules === null ? null : routeLessons(modules)
  const byId = new Map(concepts.map((c) => [c.id, c]))
  const { selection } = link
  const pick = (): Picked | null => {
    if (selection === null) return null
    if (selection.kind === 'concept') {
      const concept = byId.get(selection.id)
      return concept === undefined ? null : { kind: 'concept', concept }
    }
    const lesson = lessons?.find((l) => l.id === selection.id)
    return lesson === undefined ? null : { kind: 'lesson', lesson }
  }
  const picked = pick()

  const targets = new Set(picked === null ? []
    : picked.kind === 'concept' ? [picked.concept.id] : picked.lesson.conceptIds.filter((id) => byId.has(id)))
  const prerequisites = prerequisiteClosure(targets, edges)
  const roleOf = (id: string): NodeRole | undefined => {
    if (targets.size === 0) return undefined
    return targets.has(id) ? 'target' : prerequisites.has(id) ? 'prereq' : 'dim'
  }
  // 起草后诊断可能又变回没问完，但那时不再催答，也就不标「正在问」
  const asking = modules === null ? view.pendingProbe?.conceptIds ?? [] : []
  const nodes = concepts.map(({ id, label, status }): MapNode => {
    const before = edges.filter((e) => e.to === id).map((e) => byId.get(e.from)?.label ?? e.from)
    const isAsking = asking.includes(id)
    return {
      id,
      label,
      status,
      role: roleOf(id),
      pressed: picked?.kind === 'concept' && picked.concept.id === id,
      asking: isAsking,
      description: [
        label,
        statusLabel(copy, status),
        ...(isAsking ? [copy.mapAsking] : []),
        ...(before.length > 0 ? [fill(copy.mapNodePrerequisites, { names: before.join(copy.listSeparator) })] : []),
      ].join(copy.clauseSeparator),
    }
  })

  const focusOn = (selector: string): boolean => {
    const target = sectionRef.current?.querySelector<HTMLElement>(selector)
    target?.focus({ preventScroll: true })
    return target != null
  }
  /** 面板没了、焦点又在里面时的去处：「按路线走一遍」，还没有大纲就是「收起地图」。 */
  const focusHeader = (): void => {
    if (!focusOn('[data-dt2-action="walk-route"]')) focusOn('[data-dt2-action="toggle-map"]')
  }
  /** 焦点在面板里时，关掉之后还给选中的节点；看课时还给区头的按钮。 */
  const close = (): void => {
    if (panelRef.current?.contains(document.activeElement)) {
      if (picked?.kind === 'concept') focusOn(`[data-dt2-node="${picked.concept.id}"]`)
      else focusHeader()
    }
    link.select(null)
  }
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || picked === null) return
    // 这一下已经用来取消选中，不再传给宿主
    event.stopPropagation()
    close()
  }

  const first = lessons?.[0]
  return (
    <section ref={sectionRef} className="dt2-map" data-dt2-map={open ? layout.kind : 'collapsed'} onKeyDown={onKeyDown}>
      <div className="dt2-map-head">
        <h2 className="dt2-title">{copy.mapTitle}</h2>
        <div className="dt2-row">
          {first !== undefined && (
            <button
              type="button"
              className="dt2-btn dt2-btn-quiet"
              data-dt2-action="walk-route"
              onClick={() => { link.select({ kind: 'lesson', id: first.id }); link.jumpTo('panel') }}
            >
              <Icon name="route" size={16} />{copy.walkRoute}
            </button>
          )}
          <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="toggle-map" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? copy.mapHide : copy.mapShow}
          </button>
        </div>
      </div>
      <p className="dt2-map-hint">{lessons === null ? copy.mapHintAnswers : copy.mapHintOutline}</p>
      {open && (
        <div className="dt2-map-frame">
          <ul className="dt2-map-legend" aria-label={copy.mapLegend}>
            {LEGEND_ORDER.filter((status) => concepts.some((c) => c.status === status)).map((status) => (
              <li key={status} data-dt2-legend={status}><StatusGlyph status={status} />{statusLabel(copy, status)}</li>
            ))}
          </ul>
          <div className="dt2-map-canvas">
            <div ref={measure} role="group" aria-label={copy.mapTitle}>
              <GraphView result={layout} nodes={nodes} onPick={(id) => link.toggle({ kind: 'concept', id })} />
            </div>
          </div>
          {picked !== null && (
            <MapPanel
              picked={picked}
              concepts={view.concepts}
              edges={view.edges}
              lessons={lessons}
              link={link}
              panelRef={panelRef}
              onClose={close}
              onFocusLost={focusHeader}
            />
          )}
        </div>
      )}
    </section>
  )
}
