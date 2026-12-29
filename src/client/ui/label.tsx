/** 图（SVG）里的一行字。`plainMath` 写成 `V_(CC)` 的下标，在这里真的放低、变小。 */
import type { ReactNode } from 'react'

import { piecesOf, SMALL } from '../../model/lecture/labels.js'

/** 离基线多远，按底下那个字的大小算。 */
const AWAY = { [-1]: 0.22, 0: 0, 1: -0.38 } as const

export function Label({ text }: { readonly text: string }): ReactNode {
  const pieces = piecesOf(text)
  if (pieces.every(({ shift }) => shift === 0)) return text
  let at = 0
  return pieces.map((piece, i) => {
    const move = AWAY[piece.shift] - at
    at = AWAY[piece.shift]
    const small = piece.shift !== 0
    // dy 按这一段自己的字号算
    return <tspan key={i} fontSize={small ? `${SMALL * 100}%` : undefined} dy={move === 0 ? undefined : `${Number((move / (small ? SMALL : 1)).toFixed(3))}em`}>{piece.text}</tspan>
  })
}
