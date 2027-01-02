import katex from 'katex'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Line } from '../src/client/ui/words.js'
import { COURSE_PROTOCOL } from '../src/host/course/protocol.js'
import { REVIEW_PROTOCOL } from '../src/host/course/review-protocol.js'
import { findSnippet, parseInk, unitsOf } from '../src/model/lecture/ink.js'
import { dollared } from '../src/model/lecture/loose.js'
import { linesOf } from '../src/model/lecture/said.js'

const failed = (text: string): string[] => [...text.matchAll(/\$([^$]+)\$/g)].map(([, tex]) => tex!).filter((tex) => katex.renderToString(tex, { throwOnError: false, strict: 'ignore' }).includes('katex-error'))
/** 摸底题里的原话：μ0 的 0 和字母一样大，整条都是普通字。 */
const OPTION = '取距导线 r 处宽 dr 的窄条，用 B=μ0I/(2πr) 写 dΦ 再积分'

// 大半是从真课里找出来的
describe('没写 $，也没有 _ ^ \\ 的式子', () => {
  it('摸底题的选项：整条按公式排，话里的 r、dr、dΦ 也一样', () => {
    expect(dollared(OPTION)).toBe('取距导线 $r$ 处宽 $dr$ 的窄条，用 $B=μ_{0}I/(2πr)$ 写 $dΦ$ 再积分')
    const html = renderToStaticMarkup(<Line text={OPTION} />)
    expect(html.match(/class="dt2-math"/g)).toHaveLength(4)
    expect(html).toContain('<msub><mi>μ</mi><mn>0</mn></msub>')
    expect(html).not.toContain('katex-error')
  })
  it.each([
    ['χ²=(n−1)S²/σ0²', '$χ^{2}=(n-1)S^{2}/σ_{0}^{2}$'], ['Y=β0+β1x+ε', '$Y=β_{0}+β_{1}x+ε$'], ['F=S1²/S2²', '$F=S_{1}^{2}/S_{2}^{2}$'], ['n1sinθ1=n2sinθ2', '$n_{1}\\sin θ_{1}=n_{2}\\sin θ_{2}$'],
    ['dB=μ0Idl/(4πr²)', '$dB=μ_{0}Idl/(4πr^{2})$'], ['μ0I/(2πr)', '$μ_{0}I/(2πr)$'], ['$B$=μ0I/(2πr)', '$B=μ_{0}I/(2πr)$'], ['Φ=BScosθ', '$Φ=BS\\,\\cos θ$'],
    ['x=[−b±√(b²−4ac)]/(2a)', '$x=[-b±\\sqrt{b^{2}-4ac}]/(2a)$'], ["ds=√(1+(y')²)dx", "$ds=\\sqrt{1+(y')^{2}}dx$"], ['B=S⁻¹AS', '$B=S^{-1}AS$'], ['F=ma', '$F=ma$'], ['I1+I2=I3', '$I_{1}+I_{2}=I_{3}$'],
  ])('%s', (written, shown) => {
    expect(dollared(`由 ${written}，得`)).toBe(`由 ${shown}，得`)
    expect(dollared(`由 ${shown}，得`)).toBe(`由 ${shown}，得`)
    expect(failed(shown)).toEqual([])
  })
  it('单独提到的 μ0、β1，编号也放低', () => {
    expect(dollared('μ0 是真空磁导率，β1 是斜率')).toBe('$μ_{0}$ 是真空磁导率，$β_{1}$ 是斜率')
  })
  it('图纸上的直径 φ30 不是编号，相位 φ1 才是', () => {
    for (const text of ['先车 φ30 的外圆', '钻 4×φ6 的孔', '孔写成 φ8H7', '直径 φ6 mm']) expect(dollared(text)).toBe(text)
    expect(dollared('两束光的相位差 φ12=φ1−φ2')).toContain('φ_{1}')
    expect(dollared('φ1 是初相位')).toBe('$φ_{1}$ 是初相位')
  })
  it('RC 电路的截止频率是 R 乘 C，不是集电极电阻', () => {
    expect(dollared('截止频率 f = 1/(2πRC)')).toBe('截止频率 $f = 1/(2πRC)$')
    expect(dollared('输出电阻约等于 RC，接在集电极')).toContain('$R_C$')
  })
  it.each(['先执行 x5 = 10，再看 page=1', 'i=i+1', 'a = b*2', 'x = y == 3', 'url?a=b/c', 'TGF-β1 和 β1,4-糖苷键', '2H₂+O₂=2H₂O', 'C+O2=CO2', 'CaCO₃=CaO+CO₂↑', 'pH=7，Ka=1.75×10⁻⁵', 'g=10 m/s²', 'λ=500 nm', '选 A，不选 B', 'El valor de la x/2=y es'])('%s 不是式子，或者该用正体，不动', (text) => {
    expect(dollared(text)).toBe(text)
  })
  it('字幕不从中间切开，念得完整', () => {
    const [line] = linesOf('检验用 χ²=(n−1)S²/σ0²。')
    expect(line!.text).toBe('检验用 $χ^{2}=(n-1)S^{2}/σ_{0}^{2}$。')
    expect(linesOf('用 B=μ0I/(2πr) 求。')[0]!.aloud).toMatch(/B 等于缪\s?0 I 除以 2 派 r/)
  })
  it('板书里照原话圈得到', () => {
    const units = unitsOf(parseInk('磁场 B=μ0I/(2πr)，根是 x=[−b±√(b²−4ac)]/(2a)。'))
    for (const words of ['B=μ0I/(2πr)', 'μ0I', '2πr', '√(b²−4ac)', 'b²−4ac']) expect(findSnippet(units, words), words).not.toBeNull()
  })
  // issue 120：论文课的小测，题目里单独的 ∇u 和选项里的整条
  it.each([
    ['速度梯度 ∇u 应如何重构？', '速度梯度 $∇u$ 应如何重构？'], ['∇u = Gρu − u⊗Gρ', '$∇u = Gρu - u⊗Gρ$'], ['∇p = 0', '$∇p = 0$'], ['A⊗B = C', '$A⊗B = C$'],
    ['把 ∂u/∂t 和 u·∇u 加起来', '把 $∂u/∂t$ 和 $u\\cdot ∇u$ 加起来'], ['the gradient ∇u of the velocity', 'the gradient $∇u$ of the velocity'], ['∇²φ', '$∇^{2}φ$'],
  ])('梯度、偏导、张量积：%s', (written, shown) => {
    expect(dollared(written)).toBe(shown)
    expect(dollared(shown)).toBe(shown)
    expect(failed(shown)).toEqual([])
  })
  it.each(['∇ 是梯度算子', '∂ 读作偏', '(≧∇≦)', '真好（≧∇≦）a', '⊗ B 向里', '⊙ 出纸面    ⊗ 入纸面'])('%s 只是提到记号，不动', (text) => {
    expect(dollared(text)).toBe(text)
  })
  it('摸底和小测的说明都要求公式写在 $ 里', () => {
    expect(REVIEW_PROTOCOL).toContain('$B=\\mu_0 I/(2\\pi r)$')
    expect(COURSE_PROTOCOL).toContain('\\mathbf{G}_{\\rho u}')
  })
})
