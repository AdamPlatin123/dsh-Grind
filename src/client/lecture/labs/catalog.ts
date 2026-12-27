// node tools/lessons/labs/index.mjs
import type { ComponentType } from 'react'
import type { SceneProps } from '../../../model/lecture/physics/types.js'
import { views as language } from './language.js'
export const scenes: Record<string,ComponentType<SceneProps>> = { ...language, }
