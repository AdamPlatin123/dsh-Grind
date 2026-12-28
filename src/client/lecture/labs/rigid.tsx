import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Race,SpinWork} from './p18-inertia.js'
import {CartRun,Response} from './p18-energy.js'
import {Orbit} from './p18-orbit.js'
import {Turn} from './p18-frames.js'

export const views:Record<string,ComponentType<SceneProps>>={rollrace:Race,spinwork:SpinWork,energytrack:CartRun,forceddrive:Response,equalarea:Orbit,turntable:Turn}
