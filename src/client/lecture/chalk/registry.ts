import { View as matter } from './matter.js'
import { View as signal } from './signal.js'
import { View as solid } from './solid.js'
import { View as graph } from './graph.js'
import { View as math } from './math.js'
import { View as circuit } from './circuit.js'
import { View as motion } from './motion.js'
import type { ChalkDomain, ChalkViewProps } from '../../../model/lecture/chalk/types.js'
import type { ComponentType } from 'react'

export const renderers:Partial<Record<ChalkDomain,ComponentType<ChalkViewProps>>> = {
  motion,
  matter,
  signal,
  solid,
  graph,
  math,
  circuit,
}
