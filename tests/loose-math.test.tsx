import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Line } from '../src/client/ui/words.js'
import { findSnippet, parseInk, unitsOf } from '../src/model/lecture/ink.js'
import { dollared } from '../src/model/lecture/loose.js'
import { linesOf, mended, sayProblem } from '../src/model/lecture/said.js'

describe('导师忘了写 $ 的式子', () => {
  it.each([
    ['升高 v_id/2', String.raw`升高 $v_{\mathrm{id}}$/2`],
    ['i_Rtail = v_E/R_tail = 0/10 kΩ = 0', String.raw`$i_{\mathrm{Rtail}}$ = $v_E$/$R_{\mathrm{tail}}$ = 0/10 kΩ = 0`],
    ['差模输入：r_e≈25 Ω，R_C=R_tail=10 kΩ', String.raw`差模输入：$r_e$≈25 Ω，$R_C$=$R_{\mathrm{tail}}$=10 kΩ`],
    ['x^2 + y_1^2', '$x^2$ + $y_1^2$'], ['10^-3 mol', '$10^{-3}$ mol'], ['V_{CC} 接这里', '$V_{CC}$ 接这里'], [String.raw`等于 \frac{1}{2}`, String.raw`等于 $\frac{1}{2}$`], [String.raw`相位 \theta_1`, String.raw`相位 $\theta_1$`],
  ])('%s', (written, shown) => { expect(dollared(written)).toBe(shown); expect(dollared(shown)).toBe(shown) })

  it.each(['snake_case', 'max_len = 3', '打开 a_b.py', 'f_x(1)', '`v_id`', '$v_{id}$', '```\nv_id\n```', '__init__', 'C:\\temp\\new', 'user_id', '5^', 'x_train_set'])('%s 不动', (text) => { expect(dollared(text)).toBe(text) })

  it('表格和卡片里不露下划线', () => {
    const html = renderToStaticMarkup(<Line text="升高 v_id/2" />)
    expect(html).toContain('dt2-math')
    expect(html.replace(/<annotation[\s\S]*?<\/annotation>/g, '').replace(/<[^>]+>/g, '')).not.toContain('_')
  })
  it('板书里照原话圈得到', () => {
    const units = unitsOf(parseInk('降低 v_id/2，R_tail 不变'))
    expect(units.filter(({ kind }) => kind === 'math')).toHaveLength(2)
    for (const snippet of ['v_id/2', 'R_tail 不变', '$v_{id}$']) expect(findSnippet(units, snippet)).not.toBeNull()
  })
  it('配音也念得出来', () => { expect(linesOf('所以 i_E = v_E/R_tail。')[0]!.aloud).toBe('所以 i E 等于 v E 除以 R tail。') })
})

describe('LaTeX 的各种写法都认', () => {
  it.each([
    [String.raw`动能 \(E = \frac{1}{2}mv^2\) 是标量`, String.raw`动能 $E = \frac{1}{2}mv^2$ 是标量`],
    [String.raw`所以 \[a^2+b^2=c^2\] 成立`, '所以 $a^2+b^2=c^2$ 成立'],
    [String.raw`\[\int_0^1 x\,dx\]`, String.raw`$$\int_0^1 x\,dx$$`],
    [String.raw`动能是 E = \frac{1}{2}mv^2，是标量`, String.raw`动能是 $E = \frac{1}{2}mv^2$，是标量`],
    [String.raw`\frac{\sqrt{x+1}}{2}`, String.raw`$\frac{\sqrt{x+1}}{2}$`],
    [String.raw`\lim_{x \to 0} \frac{\sin x}{x} = 1`, String.raw`$\lim_{x \to 0} \frac{\sin x}{x} = 1$`],
    [String.raw`速度 v = 5\ \text{m/s}。`, String.raw`速度 $v = 5\ \text{m/s}$。`],
    [String.raw`The angle \theta is small`, String.raw`The angle $\theta$ is small`],
    ['矩阵 \\begin{pmatrix}1 & 0\\\\\n0 & 1\\end{pmatrix}', String.raw`矩阵 $\begin{pmatrix}1 & 0\\ 0 & 1\end{pmatrix}$`],
    [String.raw`**重点** \Delta x \ne 0`, String.raw`**重点** $\Delta x \ne 0$`],
  ])('%s', (written, shown) => { expect(dollared(written)).toBe(shown); expect(dollared(shown)).toBe(shown) })
  it.each([
    [String.raw`幂的运算规则：((a^m)^n=a^{m\times n}\)`, String.raw`幂的运算规则：$(a^m)^n=a^{m\times n}$`],
    [String.raw`幂的运算规则：\((a^m)^n=a^{m\times n})`, String.raw`幂的运算规则：$(a^m)^n=a^{m\times n}$`],
    [String.raw`规则：(a^m)^n=a^{m\times n}\)，记住`, String.raw`规则：$(a^m)^n=a^{m\times n}$，记住`],
    [String.raw`规则：\((a^m)^n=a^{m\times n}`, String.raw`规则：$(a^m)^n=a^{m\times n}$`],
    [String.raw`规则：[\frac{1}{2}\]`, String.raw`规则：$\frac{1}{2}$`],
    [String.raw`The rule ((a^m)^n=a^{m\times n}\) holds`, String.raw`The rule $(a^m)^n=a^{m\times n}$ holds`],
    [String.raw`规则：((a^m)^n=a^{mn}\)`, String.raw`规则：$(a^{m})^{n}=a^{mn}$`],
  ])('两头的括号有一头少了反斜杠：%s', (written, shown) => { expect(dollared(written)).toBe(shown); expect(renderToStaticMarkup(<Line text={written} />)).not.toContain('katex-error') })
  it.each([String.raw`正则里 \( 是左括号`, String.raw`用 \(abc) 来匹配`, String.raw`\( 和 \frac{1}{2} \(`])('落单的括号不像公式的，不排成红字：%s', (text) => { expect(renderToStaticMarkup(<Line text={text} />)).not.toContain('katex-error') })
  it.each([String.raw`正则 \d+\w`, String.raw`C:\temp\data`, '`\\frac{1}{2}`', String.raw`\frac{1}{2`, '```\n\\(x\\)\n```'])('不是公式的不动：%s', (text) => { expect(dollared(text)).toBe(text) })
  it('标题、列表开头的记号留在外面', () => {
    expect(parseInk('# \\frac{1}{2}\n- \\alpha + 1\n1. \\beta = 2').map(({ kind, units }) => `${kind}:${units.map((unit) => unit.kind).join()}`)).toEqual(['heading:math', 'bullet:math', 'number:math'])
  })
  it('板书里单独一行的排成一整行', () => {
    expect(parseInk('先看\n\\[\nE = mc^2\n\\]\n再看').map(({ kind }) => kind)).toEqual(['text', 'math', 'text'])
  })
  it('导师说的话里写了，不用退回重写', () => {
    const say = mended(String.raw`动能 \(\frac{1}{2}mv^2\) 是标量。`)
    expect(sayProblem(say, () => null)).toBeNull()
    expect(linesOf(say)[0]!.aloud).toContain('2 分之 1')
  })
})
