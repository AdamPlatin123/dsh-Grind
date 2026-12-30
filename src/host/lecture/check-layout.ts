import type { Step } from '../../model/lecture/types.js'
import { seriesSetup } from '../../model/lecture/visual/series-setup.js'
import { terminalNames } from '../../model/lecture/visual/terminal-names.js'
import { staticPush } from '../../model/lecture/visual/static-push.js'
import { mirrorCheck } from './mirror-check.js'

/** Only the opening problem can identify these givens. A follow-up may
 * change the circuit or change the physical setup. Never reapply the old layout. */
export function checkedLayout(steps:Step[],topic:string|undefined,details:string[]) {
  if(!topic)return steps
  const layout=seriesSetup(topic,steps)??mirrorCheck(steps,topic)??staticPush(topic,steps)
  if(!layout){
    const named=terminalNames(steps)
    if(named!==steps)details.push('Referred to the actual two shared junctions instead of assuming a screen orientation.')
    return named
  }
  if(layout.issue)throw new Error('rejected, nothing was shown to the learner. Fix the items below:\n- step '+layout.issue.step+': '+layout.issue.message)
  details.push(...layout.details)
  return layout.steps
}
