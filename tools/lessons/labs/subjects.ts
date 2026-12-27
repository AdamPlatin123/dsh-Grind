// node tools/lessons/labs/index.mjs
import * as ai from './ai.js'
import * as biology from './biology.js'
import * as chemistry from './chemistry.js'
import * as computer from './computer.js'
import * as economics from './economics.js'
import * as geo from './geo.js'
import * as history from './history.js'
import * as language from './language.js'
import * as logic from './logic.js'
import * as math from './math.js'
import * as music from './music.js'
import * as statistics from './statistics.js'
import type { Pair,Example } from './cases.js'
export const subject: Pair = ['学科白板','DSH-Grind']
export const examples: Record<string, Example> = { ...ai.examples, ...biology.examples, ...chemistry.examples, ...computer.examples, ...economics.examples, ...geo.examples, ...history.examples, ...language.examples, ...logic.examples, ...math.examples, ...music.examples, ...statistics.examples, }
