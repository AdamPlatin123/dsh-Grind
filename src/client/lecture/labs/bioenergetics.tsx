import type { ComponentType } from 'react'
import type { SceneProps } from './paper.js'
import { Coupling } from './bioenergetics-coupling.js'
import { Glycolysis } from './bioenergetics-glycolysis.js'
import { Cycle } from './bioenergetics-cycle.js'
import { Chain } from './bioenergetics-chain.js'

export const views: Record<string,ComponentType<SceneProps>> = {
  atpcoupling: Coupling,
  glycolysis: Glycolysis,
  citriccycle: Cycle,
  respchain: Chain,
}
