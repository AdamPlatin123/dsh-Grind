import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Band,Junction} from './starlight-carriers.js'
import {HR} from './p18-hr.js'
import {Rotation} from './p18-rotation.js'
import {Expansion} from './p18-expansion.js'

export const views:Record<string,ComponentType<SceneProps>>={
  bandflow:Band,junction:Junction,hrtrack:HR,rotationdata:Rotation,expanding:Expansion,
}
