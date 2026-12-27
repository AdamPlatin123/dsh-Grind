// node tools/lessons/labs/index.mjs
import * as geo from './geo.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = geo.subject
export const examples: Record<string, Example> = { ...geo.examples, }
