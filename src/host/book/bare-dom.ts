/** pdf.js 一加载就要用到浏览器才有的 DOMMatrix。这里只取文字、不画图，给个空壳就够。要排在 pdf.js 前面加载。 */
class Blank {}
const scope = globalThis as unknown as Record<string, unknown>
for (const name of ['DOMMatrix', 'ImageData', 'Path2D']) scope[name] ??= Blank
