import type { Step } from '../../model/lecture/types.js'
import { seriesSetup } from '../../model/lecture/visual/series-setup.js'
import { mirrorCheck } from './mirror-check.js'

/** Only the opening problem can identify these givens. A follow-up may
 * change the circuit or move the mirror. Never reapply the old layout. */
export function checkedLayout(steps:Step[],topic:string|undefined,details:string[]) {
  if(!topic)return steps
  const layout=seriesSetup(topic,steps)??mirrorCheck(steps,topic)
  if(!layout)return steps
  if(layout.issue)throw new Error('rejected, nothing was shown to the learner. Fix the items below:\n- step '+layout.issue.step+': '+layout.issue.message)
  details.push(...layout.details)
  return layout.steps
}
