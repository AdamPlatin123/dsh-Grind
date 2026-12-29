import type {Collection} from './definitions.js'
import {opamp} from './devices-opamp.js'
import {diodeload} from './devices-diode.js'
import {cmosgate} from './devices-cmos.js'

export const models:Collection={opamp,diodeload,cmosgate}
