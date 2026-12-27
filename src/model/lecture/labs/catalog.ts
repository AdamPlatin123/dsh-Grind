// node tools/lessons/labs/index.mjs
import type { Collection } from './definitions.js'
import { models as computer } from './computer.js'
export const subjects: Collection = { ...computer, }
