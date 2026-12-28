import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {RC,RLC} from './p18-circuits.js'
import {Meter} from './p18-meter.js'
import {Field} from './p18-field.js'

export const views:Record<string,ComponentType<SceneProps>>={rcflow:RC,rlcprobe:RLC,currentprobe:Meter,gaussball:Field}
