import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Compact} from './p18-compact-star.js'
import {Background} from './p18-lastscatter.js'
import {Strain} from './p18-strain.js'
import {Points} from './p18-lagrange.js'

export const views:Record<string,ComponentType<SceneProps>>={
  compactstar:Compact,lastscatter:Background,strain:Strain,lagrange:Points,
}
