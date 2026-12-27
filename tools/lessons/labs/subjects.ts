// node tools/lessons/labs/index.mjs
import * as music from './music.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = music.subject
export const examples: Record<string, Example> = { ...music.examples, }
