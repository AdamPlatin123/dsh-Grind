import type { Collection } from './definitions.js'
import { atpcoupling, glycolysis } from './bioenergetics-transfer.js'

export const models: Collection = {
  atpcoupling: atpcoupling,
  glycolysis: glycolysis,
}
