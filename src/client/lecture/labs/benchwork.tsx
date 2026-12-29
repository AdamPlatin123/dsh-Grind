import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {NetFold} from './benchwork-netfold.js'
import {NodeWalk} from './benchwork-nodewalk.js'

export const views:Record<string,ComponentType<SceneProps>>={netfold:NetFold,nodewalk:NodeWalk}
