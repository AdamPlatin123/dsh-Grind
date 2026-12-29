import type {Collection} from './definitions.js'
import {doping} from './silicon-doping.js'
import {pnfield} from './silicon-pnfield.js'
import {mostube} from './silicon-mostube.js'
import {bjtload} from './silicon-bjtload.js'
import {logiccmos} from './silicon-logiccmos.js'

export const models:Collection={doping,pnfield,mostube,bjtload,logiccmos}
