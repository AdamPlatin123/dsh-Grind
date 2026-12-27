// node tools/lessons/labs/index.mjs
import * as computer from './computer.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = computer.subject
export const examples: Record<string, Example> = { ...computer.examples, }
