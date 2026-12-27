// node tools/lessons/labs/index.mjs
import type { Collection } from './definitions.js'
import { models as computer } from './computer.js'
import { models as math } from './math.js'
export const subjects: Collection = { ...computer, ...math, }
