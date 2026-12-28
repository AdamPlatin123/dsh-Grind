import type {ComponentType} from 'react'
import {AreaRate,Limit} from './m17-calculus.js'
import {Series,Regression} from './m17-series-fit.js'
import {Tail} from './limits-m17.js'
import type {SceneProps} from './paper.js'

export const views:Record<string,ComponentType<SceneProps>>={
  epsilon:Limit,series:Series,movinglimit:AreaRate,leverage:Regression,testtail:Tail,
}
