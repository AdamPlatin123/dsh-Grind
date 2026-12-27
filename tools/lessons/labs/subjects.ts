// node tools/lessons/labs/index.mjs
import * as math from './math.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = math.subject
export const examples: Record<string, Example> = { ...math.examples, }
