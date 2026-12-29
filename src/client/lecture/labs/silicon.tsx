import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Doping} from './silicon-doping.js'
import {PnField} from './silicon-pnfield.js'
import {MosTube} from './silicon-mostube.js'

export const views:Record<string,ComponentType<SceneProps>>={doping:Doping,pnfield:PnField,mostube:MosTube}
