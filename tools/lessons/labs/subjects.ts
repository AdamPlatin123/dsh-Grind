// node tools/lessons/labs/index.mjs
import * as ai from './ai.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = ai.subject
export const examples: Record<string, Example> = { ...ai.examples, }
