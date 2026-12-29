import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {BjtGuide} from './bjtguide-principles.js'
import {CeEquiv,EmitterFollower} from './bjtguide-ac.js'
import {DiffPair} from './bjtguide-pair.js'

export const views:Record<string,ComponentType<SceneProps>>={bjtguide:BjtGuide,ceequiv:CeEquiv,emfollower:EmitterFollower,diffpair:DiffPair}
