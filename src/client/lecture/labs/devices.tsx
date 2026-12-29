import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {OpAmp} from './devices-opamp.js'
import {DiodeLoad} from './devices-diode.js'
import {CmosGate} from './devices-cmos.js'

export const views:Record<string,ComponentType<SceneProps>>={opamp:OpAmp,diodeload:DiodeLoad,cmosgate:CmosGate}
