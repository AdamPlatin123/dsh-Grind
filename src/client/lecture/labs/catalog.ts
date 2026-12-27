// node tools/lessons/labs/index.mjs
import type { ComponentType } from 'react'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { views as ai } from './ai.js'
import { views as biology } from './biology.js'
import { views as chemistry } from './chemistry.js'
import { views as computer } from './computer.js'
import { views as economics } from './economics.js'
import { views as geo } from './geo.js'
import { views as history } from './history.js'
import { views as language } from './language.js'
import { views as math } from './math.js'
import { views as statistics } from './statistics.js'
export const scenes: Record<string,ComponentType<SceneProps>> = { ...ai, ...biology, ...chemistry, ...computer, ...economics, ...geo, ...history, ...language, ...math, ...statistics, }
