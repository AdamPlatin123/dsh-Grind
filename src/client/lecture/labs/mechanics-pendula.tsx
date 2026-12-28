import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Double} from './p18-twins.js'
import {Coupled} from './p18-modes.js'

export const pendulumViews:Record<string,ComponentType<SceneProps>>={doublebob:Double,normalmodes:Coupled}
