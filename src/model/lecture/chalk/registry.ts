import { engine as graph, conflict as graphConflict } from './graph.js'
import { engine as math, conflict as mathConflict } from './math.js'
import { engine as circuit, conflict as circuitConflict } from './circuit.js'
import { engine as motion } from './motion.js'
import type { ChalkDomain, Engine } from './types.js'

export const engines:readonly Engine[] = [
  motion,
  {...graph,conflict:graphConflict},
  {...math,conflict:mathConflict},
  {...circuit,conflict:circuitConflict},
]
export const engineOf = (domain:ChalkDomain):Engine|undefined => engines.find(engine=>engine.domain===domain)
