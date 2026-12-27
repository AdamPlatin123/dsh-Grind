// node tools/lessons/labs/index.mjs
import * as language from './language.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = language.subject
export const examples: Record<string, Example> = { ...language.examples, }
