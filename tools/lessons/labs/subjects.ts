// node tools/lessons/labs/index.mjs
import * as statistics from './statistics.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = statistics.subject
export const examples: Record<string, Example> = { ...statistics.examples, }
