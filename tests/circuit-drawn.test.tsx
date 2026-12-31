import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Drawing } from '../src/client/circuit/drawing.js'
import { AC_PATH, COMMON_EMITTER } from '../src/host/lecture/demo-guidance.js'
import { checkDrawing, diagramFacts } from '../src/model/circuit/lesson.js'
import type { Circuit } from '../src/model/circuit/plan.js'
import { BoardCircuitSchema, CircuitSchema } from '../src/model/circuit/schema.js'
import { solveDC } from '../src/model/circuit/solve.js'

const check = (circuit: Circuit, trace?: string): string[] => checkDrawing({ type: 'schematic', id: 'ce', circuit, ...(trace ? { trace } : {}) })
const without = (id: string): Circuit => ({ ...COMMON_EMITTER, parts: COMMON_EMITTER.parts.filter((p) => p.id !== id) })

describe('只画接线的电路图', () => {
  it('给导师照抄的两张都能画，也都收得下', () => {
    for (const circuit of [COMMON_EMITTER, AC_PATH]) {
      expect(BoardCircuitSchema.safeParse(circuit).success).toBe(true)
      expect(check(circuit)).toEqual([])
    }
    expect(check(COMMON_EMITTER, 'C1-Q1-C2')).toEqual([])
  })
  it('不假装算得出读数，也不进小测的题库', () => {
    expect(solveDC(COMMON_EMITTER).ok).toBe(false)
    expect(diagramFacts(COMMON_EMITTER)).toMatch(/Q1 npn .*supply VCC=D1.*no values are computed/)
    expect(CircuitSchema.safeParse(COMMON_EMITTER).success).toBe(false)
  })
  it('线头悬空、三极管摆错、名字对不上，都说清哪里不对', () => {
    // 拿掉 C2，输出端就没接东西了
    expect(check(without('C2')).join()).toMatch(/nothing is connected at E2/)
    expect(check({ ...COMMON_EMITTER, ends: COMMON_EMITTER.ends!.filter(({ name }) => name !== 'vi') }).join()).toMatch(/Loose ends at A3/)
    const skew = COMMON_EMITTER.parts.map((p) => (p.id === 'Q1' ? { ...p, c: 'D5' } : p))
    expect(check({ ...COMMON_EMITTER, parts: skew }).join()).toMatch(/one empty row between them/)
    expect(check(COMMON_EMITTER, 'C9').join()).toMatch(/C9 is not in this drawing/)
  })
  it('穿过三极管身子的线退回去', () => {
    expect(check({ ...COMMON_EMITTER, wires: [...COMMON_EMITTER.wires!, 'C3-E3', 'E3-E4'] }).join()).toMatch(/inside|crosses|overlaps/)
  })
  it('图上名字的下标都放低，地和电源端画出来', () => {
    const html = renderToStaticMarkup(<Drawing circuit={COMMON_EMITTER} pins={[]} />)
    expect(html.match(/data-end="ground"/g)).toHaveLength(2)
    expect(html).toMatch(/V<tspan[^>]*>CC<\/tspan>|<tspan[^>]*>V<\/tspan><tspan[^>]*>CC<\/tspan>/)
    expect(html).not.toMatch(/textLength/)
  })
})
