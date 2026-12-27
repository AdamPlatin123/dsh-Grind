// node tools/lessons/labs/index.mjs
import type { Collection } from './definitions.js'
import { models as chemistry } from './chemistry.js'
export const subjects: Collection = { ...chemistry, }
