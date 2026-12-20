/**
 * 「为什么排在这里」：地图面板和大纲表格共用。内容由 `route-why.ts` 算，这里只负责写成句子。
 */
import type { ReactNode } from 'react'

import type { ConceptView } from '../../model/derive.js'
import type { Edge } from '../../model/schema.js'
import type { Copy } from '../text.js'
import { fill, statusLabel, useText } from '../text.js'
import { InlineRichText } from './rich-text.js'
import type { PrerequisitePlace, RouteLesson } from './route-why.js'
import { explainLesson } from './route-why.js'

/** 「学完才能接着学」最多列几课，再多只写总数。 */
const MAX_LEADS_TO = 4

/** 一行「标签：内容」，放在 `<dl className="dt2-facts">` 里。 */
export function Fact({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactNode {
  return (
    <div className="dt2-fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function placeText(copy: Copy, place: PrerequisitePlace): string {
  switch (place.kind) {
    case 'known': return copy.whyKnown
    case 'reviewed': return fill(copy.whyKnownTaughtIn, { code: place.code })
    case 'before': return fill(copy.whyTaughtIn, { code: place.code })
    case 'after': return fill(copy.whyComesLater, { code: place.code })
    case 'missing': return copy.whyNotInOutline
  }
}

export function LessonWhy({ lesson, lessons, concepts, edges }: {
  readonly lesson: RouteLesson
  readonly lessons: readonly RouteLesson[]
  /** 包含归档的：历史版本的课可能还引用它们。 */
  readonly concepts: readonly ConceptView[]
  readonly edges: readonly Edge[]
}): ReactNode {
  const copy = useText()
  const { covers, prerequisites, leadsTo } = explainLesson(lesson, lessons, concepts, edges)
  return (
    <div className="dt2-why">
      <p className="dt2-why-title">{copy.whyTitle}</p>
      {covers.length === 0 ? <p className="dt2-muted">{copy.whyNoConcepts}</p> : (
        <dl className="dt2-facts">
          <Fact label={copy.whyCovers}>
            <ul className="dt2-fact-items">
              {covers.map(({ id, label, status }) => (
                <li key={id}>
                  {label} <span className={`dt2-badge dt2-status-${status}`}>{statusLabel(copy, status)}</span>
                </li>
              ))}
            </ul>
          </Fact>
          <Fact label={copy.prerequisitesLabel}>
            {prerequisites.length === 0 ? copy.whyNoPrerequisites : (
              <ul className="dt2-fact-items">
                {prerequisites.map(({ id, label, place }) => (
                  <li key={id}>
                    {label}<span className="dt2-fact-note">{fill(copy.reasonSuffix, { reason: placeText(copy, place) })}</span>
                  </li>
                ))}
              </ul>
            )}
          </Fact>
          {leadsTo.length > 0 && (
            <Fact label={copy.whyLeadsTo}>
              <ul className="dt2-fact-items">
                {leadsTo.slice(0, MAX_LEADS_TO).map((next) => (
                  <li key={next.id}><span className="dt2-mono">{next.code}</span> <InlineRichText text={next.title} /></li>
                ))}
                {leadsTo.length > MAX_LEADS_TO && (
                  <li className="dt2-fact-note">{fill(copy.whyMoreLessons, { n: leadsTo.length })}</li>
                )}
              </ul>
            </Fact>
          )}
        </dl>
      )}
    </div>
  )
}
