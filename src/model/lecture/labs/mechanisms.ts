import type {Collection} from './definitions.js'
import {slidercrank} from './mechanisms-crank.js'
import {jointtruss} from './mechanisms-truss.js'

export const models={slidercrank,jointtruss} satisfies Collection
