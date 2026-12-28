import type { ComponentType } from 'react'
import type { SceneProps } from './paper.js'
import { HoleOffset } from './cad-offset.js'
import { BoreDepth } from './cad-depth.js'

export const views:Record<string,ComponentType<SceneProps>>={holeoffset:HoleOffset,boredepth:BoreDepth}
