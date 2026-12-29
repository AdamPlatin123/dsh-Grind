import { Conditions, none, type Binding } from './bind-core.js'
import { differential, smallSignal } from './bind-small.js'
import { grounded } from './bind-bjt.js'
import { amplifier } from './bind-amplifier.js'
import { diodeLoad, rectifier } from './bind-diode.js'

/** Input is the current problem and explanation, not the entire course.
 * Only ready suffices for a replacement. Partial parameters are evidence for
 * checking an existing demonstration, never a request to fill in defaults. */
export function bindVisual(model: string, text: string): Binding {
  if (!text.trim()) return none()
  switch (model) {
    case 'bjtload':
    case 'cescope': return grounded(new Conditions(text), model === 'cescope')
    case 'ceequiv':
    case 'emfollower': return smallSignal(new Conditions(text), model === 'emfollower')
    case 'diffpair': return differential(new Conditions(text))
    case 'opamp':
    case 'invamp': return amplifier(new Conditions(text), model === 'invamp')
    case 'diodeload': return diodeLoad(new Conditions(text))
    case 'rectcap':
    case 'halfrect': return rectifier(new Conditions(text), model === 'halfrect')
    default: return none()
  }
}
