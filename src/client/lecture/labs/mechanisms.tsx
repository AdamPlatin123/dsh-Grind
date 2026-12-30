import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {SliderCrank} from './mechanisms-crank.js'
import {JointTruss} from './mechanisms-truss.js'

export const views={slidercrank:SliderCrank,jointtruss:JointTruss} satisfies Record<string,ComponentType<SceneProps>>
