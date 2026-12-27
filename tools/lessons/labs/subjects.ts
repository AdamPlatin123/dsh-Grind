// node tools/lessons/labs/index.mjs
import * as logic from './logic.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = logic.subject
export const examples: Record<string, Example> = { ...logic.examples, }
