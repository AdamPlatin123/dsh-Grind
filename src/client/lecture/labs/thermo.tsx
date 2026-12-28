import type {ComponentType} from 'react'
import type {SceneProps} from './paper.js'
import {Carnot} from './p18-engine.js'
import {Entropy} from './p18-entropy.js'
import {HeatFlow} from './p18-contact.js'
import {Planck} from './p18-spectrum.js'
import {Capillary} from './p18-capillary.js'

export const views:Record<string,ComponentType<SceneProps>>={
  carnot:Carnot,entropy:Entropy,contactheat:HeatFlow,planck:Planck,capillary:Capillary,
}
