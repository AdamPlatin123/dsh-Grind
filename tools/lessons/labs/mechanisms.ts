import type {Example,Pair} from './cases.js'
import {crankLesson} from './mechanisms-crank.js'
import {trussLesson} from './mechanisms-truss.js'

export const subject:Pair=['机械与工程力学','Machines and engineering mechanics']
export const examples:Record<string,Example>={slidercrank:crankLesson,jointtruss:trussLesson}
