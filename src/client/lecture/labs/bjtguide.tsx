import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {BjtGuide} from './bjtguide-principles.js'

export const views:Record<string,ComponentType<SceneProps>>={bjtguide:BjtGuide}
