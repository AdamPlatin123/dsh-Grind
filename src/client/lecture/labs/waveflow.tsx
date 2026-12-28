import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Standing} from './p18-string.js'
import {Doppler} from './p18-fronts.js'
import {Pipe} from './p18-pipe.js'
import {Box} from './p18-molecules.js'

export const views:Record<string,ComponentType<SceneProps>>={standing:Standing,doppler:Doppler,bernoulli:Pipe,kineticbox:Box}
