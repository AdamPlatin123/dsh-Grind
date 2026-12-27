// node tools/lessons/labs/index.mjs
import * as history from './history.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = history.subject
export const examples: Record<string, Example> = { ...history.examples, }
