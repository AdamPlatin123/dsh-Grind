// node tools/lessons/labs/index.mjs
import * as chemistry from './chemistry.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = chemistry.subject
export const examples: Record<string, Example> = { ...chemistry.examples, }
