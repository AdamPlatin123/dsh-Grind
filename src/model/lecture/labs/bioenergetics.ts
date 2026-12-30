import type { Collection } from './definitions.js'
import { atpcoupling, glycolysis } from './bioenergetics-transfer.js'
import { citriccycle } from './bioenergetics-cycle.js'

export const models: Collection = {
  atpcoupling: atpcoupling,
  glycolysis: glycolysis,
  citriccycle: citriccycle,
}
