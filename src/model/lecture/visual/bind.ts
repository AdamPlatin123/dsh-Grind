import { lensInput } from './bind-lens.js'
import { Conditions, none, type Binding } from './bind-core.js'
import { loadBeam, seriesAC } from './bind-series.js'
import { riemannSum, unitSine } from './bind-fields-math.js'
import { vectorFOC } from './bind-fields-foc.js'
import { timerPWM } from './bind-fields-pwm.js'
import { rotatingField, slipMotor } from './bind-fields.js'
import { secant } from './bind-secant.js'
import { differential, smallSignal } from './bind-small.js'
import { buoyancy } from './bind-buoyancy.js'
import { motion, projectile, spring } from './bind-mechanics.js'
import { coupled, cycleStart, electronPair, rotor } from './bind-metabolism.js'
import { bind as proteinInput } from './bind-biomol.js'
import { bind as systemsInput } from './bind-sysarch.js'
import { bind as energyInput } from './bind-bioenergetics.js'
import { bind as mathInput } from './bind-mathlens.js'
import { bind as signalsInput } from './bind-dynamicsys.js'
import { bind as structuresInput } from './bind-mechanisms.js'
import { grounded } from './bind-bjt.js'
import { amplifier } from './bind-amplifier.js'
import { diodeLoad, rectifier } from './bind-diode.js'

/** Input is the current problem and explanation, not the entire course.
 * Only ready suffices for a replacement. Partial parameters are evidence for
 * checking an existing demonstration, never a request to fill in defaults. */
export function bindVisual(model: string, text: string, byLabel: () => Binding = none): Binding {
  if (!text.trim()) return none()
  switch (model) {
    case 'aminocharge': case 'bufferpair': case 'oxybind': case 'enzrate': return proteinInput(model,text)
    case 'bypassmux': case 'clockpage': case 'prioritylock': case 'iicwrite': case 'packettrain': return systemsInput(model,text)
    case 'atpcoupling': return coupled(text)
    case 'citriccycle': return cycleStart(text)
    case 'respchain': return electronPair(text)
    case 'atprotor': return rotor(text)
    case 'glycolysis': return energyInput(model,text)
    case 'pidclamp': case 'pulseconv': case 'iqdecision': case 'foldsum': return signalsInput(model,text)
    case 'pitothead': case 'shafttwist': case 'slidercrank': case 'jointtruss': return structuresInput(model,text)
    case 'rankfiber': case 'zerocov': case 'jointslice': case 'hessiancut': case 'polarcell': return mathInput(model,text)
    case 'acphasor':return seriesAC(new Conditions(text))
    case 'simplebeam':return loadBeam(new Conditions(text))
    case 'vectorfoc': return vectorFOC(text)
    case 'pwm': return timerPWM(text)
    case 'rotatingfield': return rotatingField(text)
    case 'slipmotor': return slipMotor(text)
    case 'riemann': return riemannSum(text)
    case 'sine': return unitSine(text)
    case 'secant': return secant(text)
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
    case 'lens': return lensInput(text)
    case 'motion': return motion(new Conditions(text))
    case 'projectile': return projectile(new Conditions(text))
    case 'spring': return spring(new Conditions(text))
    case 'buoyancy': return buoyancy(new Conditions(text))
    default: return byLabel()
  }
}
