// node tools/lessons/labs/index.mjs
import * as economics from './economics.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = economics.subject
export const examples: Record<string, Example> = { ...economics.examples, }
