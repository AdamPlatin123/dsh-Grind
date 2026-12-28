import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Gyro} from './p18-gyro.js'
import {Beam} from './p18-beam.js'
import {Pipe} from './p18-poiseuille.js'
import {waveViews} from './continuum-waves.js'

export const views:Record<string,ComponentType<SceneProps>>={
  gyro:Gyro,beam:Beam,poiseuille:Pipe,...waveViews,
}
