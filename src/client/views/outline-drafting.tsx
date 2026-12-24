/**
 * 答完了、还没有学习路线时：一幅正在搭起来的画，加一句导师在做什么。
 *
 * - 导师在跑：显示起草中，还有回答没判时显示等导师看回答。
 * - 导师没在跑：说明还没有起草，给「请导师起草」按钮。叫到导师后马上变回起草中。
 * - 上层给的说明（没叫到导师、诊断已经在别处结束）优先显示；没在跑时按钮照样给。
 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { GoalView } from '../../model/derive.js'
import { requestDraft } from '../data-blueprint.js'
import { refreshGoal } from '../goal-store.js'
import { ApiError } from '../request.js'
import { useText } from '../text.js'
import { Hero } from '../ui/hero.js'

export function OutlineDrafting({ sessionId, view, tutorRunning, notice }: {
  readonly sessionId: string
  readonly view: GoalView
  readonly tutorRunning: boolean
  readonly notice: string | null
}): ReactNode {
  const copy = useText()
  const [asking, setAsking] = useState(false)
  /** 上一次点按钮的结果：叫到了就不再显示上层的旧说明，没叫到就说明该怎么办。 */
  const [outcome, setOutcome] = useState<'sent' | 'not-prompted' | null>(null)
  const [error, setError] = useState<string | null>(null)

  // 导师跑起来了（不管是谁叫的），「没叫到」和报错就过时了
  useEffect(() => {
    if (!tutorRunning) return
    setOutcome((prev) => (prev === 'not-prompted' ? null : prev))
    setError(null)
  }, [tutorRunning])

  const ask = async (): Promise<void> => {
    setAsking(true)
    setError(null)
    try {
      const { prompted } = await requestDraft(sessionId)
      setOutcome(prompted ? 'sent' : 'not-prompted')
    } catch (err: unknown) {
      // 阶段不对，说明大纲已经有了或目标变了：换成最新状态
      if (err instanceof ApiError && err.code === 'phase-error') await refreshGoal(sessionId)
      else setError(err instanceof Error ? err.message : String(err))
    } finally {
      setAsking(false)
    }
  }

  const said = outcome === 'not-prompted' ? copy.draftNotPrompted : outcome === 'sent' ? null : notice
  const say = said ?? (!tutorRunning ? copy.outlineNotDrafted : view.unjudgedProbe ? copy.outlineReviewing : copy.outlineDrafting)
  const state = said !== null ? { 'data-dt2-draft-notice': '' } : tutorRunning ? { 'data-dt2-drafting': '' } : { 'data-dt2-draft-idle': '' }
  return (
    <section className="dt2-outline" data-dt2-outline={view.phase}>
      <Hero topic={view.goal.text} title={copy.outlineTitle} say={<span {...state}>{say}</span>} building={tutorRunning} mood={tutorRunning ? 'think' : 'calm'}>
        {error !== null && <p className="dt2-error" role="alert">{error}</p>}
        {!tutorRunning && <button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-action="request-draft" disabled={asking} onClick={() => { void ask() }}>{copy.requestDraft}</button>}
      </Hero>
    </section>
  )
}
