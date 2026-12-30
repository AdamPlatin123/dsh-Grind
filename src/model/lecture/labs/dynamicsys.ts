import type {Collection} from './definitions.js'
import {pidclamp} from './dynamicsys-pid.js'
import {foldsum} from './dynamicsys-fold.js'

export const models:Collection={pidclamp,foldsum}
