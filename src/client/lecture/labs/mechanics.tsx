import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Action} from './p18-action.js'
import {PhaseSpace} from './p18-phase.js'
import {Noether} from './p18-noether.js'
import {pendulumViews} from './mechanics-pendula.js'

export const views:Record<string,ComponentType<SceneProps>>={
  actionpath:Action,phasespace:PhaseSpace,noether:Noether,...pendulumViews,
}
