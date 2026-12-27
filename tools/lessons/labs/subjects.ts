// node tools/lessons/labs/index.mjs
import * as physics from './physics.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = physics.subject
export const examples: Record<string, Example> = { ...physics.examples, }
