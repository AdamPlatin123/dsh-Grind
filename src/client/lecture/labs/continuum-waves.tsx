import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Group} from './p18-packet.js'
import {Radiation} from './p18-radiation.js'

export const waveViews:Record<string,ComponentType<SceneProps>>={
  groupwave:Group,radiation:Radiation,
}
