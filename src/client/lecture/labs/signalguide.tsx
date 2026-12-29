import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {HalfRect} from './signalguide-half.js'
import {InvAmp} from './signalguide-inv.js'

export const views={halfrect:HalfRect,invamp:InvAmp} satisfies Record<string,ComponentType<SceneProps>>
