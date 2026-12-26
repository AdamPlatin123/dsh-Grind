/** 走查用的一篇小论文，自己编的，每次现做：双栏，一张图、一张表、一条编了号的公式，文件名是一串数字。用系统里的 Chrome 打印成 PDF。 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { made } from './chrome.mjs'

export const TITLE = 'Looking Back Without Rereading: One Comparison Step for Long Text'
const SAY = {
  Abstract: ['A reader who meets the word "it" looks back for the thing it stands for. Models that read one word at a time have to carry everything along and lose what came early.', 'We let every word look at all the others directly, in one step. On three small tasks this answers more questions correctly than reading in order, and it trains in less time.'],
  '1 Introduction': ['Reading in order has a cost. The first word of a long passage must survive every step until it is needed, and each step mixes it with something new.', 'Earlier work made the memory larger. The passage still goes through it one word at a time, so nothing can be done in parallel.', 'We ask what happens when the memory is dropped altogether and every word may look wherever it wants.'],
  '2 The Comparison Step': ['Each word is turned into three short lists of numbers. The first says what it is looking for, the second says what it offers, and the third is what it hands over when somebody looks.', 'The score of a pair is the product of what one word looks for and what the other offers. The scores of one word are turned into shares that add up to one, and the shares decide how much of each word is taken along.'],
  '3 Results': ['We compare the step with a model that reads in order and has the same number of parameters. Both see the same passages, and each is trained three times.', 'The gap grows with the length of the passage. On short passages both models are about equally good.', 'We did not test passages longer than two thousand words.'],
  '4 Conclusion': ['One comparison step is enough to replace reading in order on the tasks we tried. Its cost grows with the square of the length, which remains the main open problem.'],
}
/** 凑够篇幅：同一段的意思换着顺序再说几遍，看起来像一篇论文就行。 */
const more = (title, times) => Array.from({ length: times }, (_, i) => `<p>${[...SAY[title].slice(i % SAY[title].length), ...SAY[title].slice(0, i % SAY[title].length)].join(' ')}</p>`).join('')
const box = (x, text, sub, color) => `<rect x="${x}" y="34" width="74" height="44" rx="5" fill="${color}" stroke="#456"/><text x="${x + 37}" y="54" font-size="12" text-anchor="middle">${text}</text><text x="${x + 37}" y="69" font-size="8.5" text-anchor="middle">${sub}</text>`
const FIGURE = `<figure><svg viewBox="0 0 320 130" width="100%">${box(6, 'Query', 'looking for', '#dfe8fb')}${box(122, 'Key', 'offers', '#e2f3df')}${box(238, 'Value', 'hands over', '#fbe6d6')}<path d="M43 78v18h116V78M159 96v14h116V78" fill="none" stroke="#456" stroke-width="1.4"/><text x="101" y="110" font-size="9">compare</text><text x="196" y="124" font-size="9">take along</text><text x="160" y="18" font-size="11" text-anchor="middle">one word looks at all the others</text></svg><figcaption>Figure 1: The three lists of one comparison step. The first two are compared, and the result decides how much of the third is taken along.</figcaption></figure>`
const FORMULA = '<div class="eq"><math display="block"><mrow><mi>A</mi><mo>(</mo><mi>Q</mi><mo>,</mo><mi>K</mi><mo>,</mo><mi>V</mi><mo>)</mo><mo>=</mo><mi>softmax</mi><mo>(</mo><mfrac><mrow><mi>Q</mi><msup><mi>K</mi><mi>T</mi></msup></mrow><msqrt><mi>d</mi></msqrt></mfrac><mo>)</mo><mi>V</mi></mrow></math><span>(1)</span></div>'
const TABLE = '<table><caption>Table 1: Questions answered correctly, in percent. Mean of three runs.</caption><tr><th>Model</th><th>Short</th><th>Long</th><th>Hours</th></tr><tr><td>Reads in order</td><td>81.4</td><td>62.0</td><td>9.5</td></tr><tr><td>Comparison step</td><td>82.1</td><td>74.3</td><td>3.1</td></tr></table>'
const STYLE = '@page{size:Letter;margin:.8in .75in}body{font:10pt/1.25 "Times New Roman",serif;margin:0;text-align:justify}h1{font-size:17pt;text-align:center;margin:0 0 6pt}.by{text-align:center;margin-bottom:12pt}.cols{column-count:2;column-gap:.25in}h2{font-size:12pt;margin:10pt 0 4pt;break-after:avoid}p{margin:0;text-indent:1em}figure,table{break-inside:avoid;margin:9pt 0}figcaption,caption,table,.ref{font-size:9pt}caption{padding-bottom:4pt;text-align:left}table{width:100%;border-top:1px solid;border-bottom:1px solid}td,th{text-align:left}.ref{text-indent:0}.eq{display:flex;align-items:center;margin:7pt 0}.eq math{flex:1}'
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>untitled</title><style>${STYLE}</style>
<h1>${TITLE}</h1><div class="by">A. Tester, B. Tester<br>A university that does not exist</div><div class="cols">
<h2>Abstract</h2>${more('Abstract', 1)}<h2>1 Introduction</h2>${more('1 Introduction', 12)}<h2>2 The Comparison Step</h2>${more('2 The Comparison Step', 4)}${FORMULA}${more('2 The Comparison Step', 3)}${FIGURE}${more('2 The Comparison Step', 4)}
<h2>3 Results</h2>${more('3 Results', 4)}${TABLE}${more('3 Results', 7)}<h2>4 Conclusion</h2>${more('4 Conclusion', 3)}
<h2>References</h2>${Array.from({ length: 14 }, (_, i) => `<p class="ref">[${i + 1}] A. Tester. A study that does not exist, part ${i + 1}. In Proceedings of Nothing, 2020.</p>`).join('')}</div></html>`

/** 在 `folder` 里做一篇，返回 PDF 的位置。 */
export async function printPaper(folder) {
  await mkdir(folder, { recursive: true })
  const [source, out] = [join(folder, 'paper.html'), join(folder, '2612.00001v2.pdf')]
  await writeFile(source, html)
  return made(out, folder, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(source).href)
}
