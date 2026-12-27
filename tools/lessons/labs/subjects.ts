// node tools/lessons/labs/index.mjs
import * as biology from './biology.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = biology.subject
export const examples: Record<string, Example> = { ...biology.examples, }
