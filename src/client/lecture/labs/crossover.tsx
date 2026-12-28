import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Plasma} from './p18-plasma.js'
import {Voltage} from './p18-voltage.js'
import {Earth} from './p18-seismic.js'
import {Runs,ErrorBars} from './crossover-errors.js'

export const views:Record<string,ComponentType<SceneProps>>={
  plasma:Plasma,channelvoltage:Voltage,seismic:Earth,longrun:Runs,uncertainty:ErrorBars,
}
