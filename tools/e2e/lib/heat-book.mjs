/** 走查用的一本小课本，自己编的，每次现做：封面和目录不印页码，正文从 1 印起，所以「第几张」和「印的第几页」差 2。用系统里的 Chrome 打印成 PDF。 */
import { execFile } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const CHAPTERS = [
  ['第一章 温度和热', [['1.1 温度是什么', '温度说的是一个东西有多烫。微小的粒子动得越快，温度越高。'], ['1.2 热怎么跑', '热总是自己从烫的地方跑到凉的地方，直到两边一样烫。跑的办法有三种：传导、对流和辐射。']]],
  ['第二章 冷却', [['2.1 咖啡为什么先快后慢地变凉', '刚倒出来的咖啡和房间差得最多，所以凉得最快。差得越少，凉得越慢，最后停在室温。'], ['2.2 牛顿冷却定律', '变凉的快慢和「比周围烫多少」成正比。比例常数写作 k，单位是每分钟。']]],
  ['第三章 渗透', [['3.1 水往哪边走', '细胞膜只让水过，不让盐过。水会从稀的一边走到浓的一边。'], ['3.2 红细胞在盐水里', '放进太浓的盐水，红细胞会皱起来；放进清水，红细胞会胀大，甚至破掉。']]],
]
const CURVE = `<svg viewBox="0 0 420 230" width="420"><path d="M40 10V200H410" fill="none" stroke="#333"/><path d="M40 30 ${Array.from({ length: 37 }, (_, i) => `L${40 + i * 10} ${(180 - 150 * Math.exp(-i / 9)).toFixed(1)}`).join(' ')}" fill="none" stroke="#1d5fbf" stroke-width="2.5"/><path d="M40 180H410" stroke="#999" stroke-dasharray="5 5"/><text x="345" y="172" font-size="13">室温 20 ℃</text><text x="46" y="24" font-size="13">90 ℃</text><text x="380" y="218" font-size="13">分钟</text></svg><p class="cap">图 2-1 一杯咖啡的温度</p>`
const TABLE = '<table><tr><th>外面的盐水</th><th>水往哪边走</th><th>红细胞</th></tr><tr><td>0.9%</td><td>两边一样</td><td>不变</td></tr><tr><td>3%</td><td>往外</td><td>皱起来</td></tr><tr><td>清水</td><td>往里</td><td>胀大</td></tr></table><p class="cap">表 3-1 三种盐水里的红细胞</p>'
const MORE = {
  '1.1': '<p>量温度用温度计。常用的单位是摄氏度，冰水混在一起是 0 ℃，水烧开是 100 ℃。</p>', '1.2': '<p>铁勺放进热汤里，勺柄慢慢变烫，这是传导。锅里的水上下翻滚，这是对流。太阳晒得脸发热，这是辐射。</p>',
  '2.1': CURVE, '2.2': '<p class="eq">T(t) = 20 + 70 e<sup>−kt</sup></p><p>式子里的 20 是室温，70 是刚开始时比室温高出来的那一截。</p>',
  '3.1': '<p>两边一样浓时，水照样来回跑，只是跑过去的和跑回来的一样多，所以看起来不动。</p>', '3.2': TABLE,
}

function html() {
  const toc = []
  const pages = []
  for (const [chapter, parts] of CHAPTERS) {
    parts.forEach(([title, text], i) => {
      toc.push(`${i === 0 ? `<p class="toc"><b>${chapter}</b><i></i>${pages.length + 1}</p>` : ''}<p class="toc sub">${title}<i></i>${pages.length + 1}</p>`)
      pages.push(`${i === 0 ? `<h1>${chapter}</h1>` : ''}<h2>${title}</h2><p>${text}</p>${MORE[title.slice(0, 3)]}`)
      pages.push(`<h3>练一练</h3><ol><li>用自己的话说说：${title.slice(4)}。</li><li>举一个生活里的例子，说明「${text.split('。')[0]}」。</li><li>和同桌互相讲一遍，看看哪里讲不下去。</li></ol>`)
    })
  }
  const page = (body, no) => `<section>${body}${no ? `<footer>${no}</footer>` : ''}</section>`
  return `<!doctype html><html lang="zh"><meta charset="utf-8"><title>热学小课本</title><style>@page{size:176mm 250mm;margin:0}*{box-sizing:border-box}body{margin:0;font:16px/1.95 "Songti SC","Noto Serif CJK SC",serif;color:#222}section{position:relative;width:176mm;height:250mm;padding:22mm 20mm;break-after:page;overflow:hidden}h1,h2,h3{font-family:"PingFang SC","Noto Sans CJK SC",sans-serif}h1{font-size:27px}h2{font-size:20px;color:#1d4f91}h3{font-size:17px}svg{display:block;margin:auto}footer{position:absolute;bottom:12mm;left:0;right:0;text-align:center;font-size:13px}.eq{font:italic 24px "Times New Roman";text-align:center}.cap{text-align:center;font-size:13px;color:#555}table{border-collapse:collapse;margin:14px auto}td,th{border:1px solid #888;padding:6px 14px}.toc{display:flex;gap:8px;margin:6px 0}.toc i{flex:1;border-bottom:1px dotted #999}.sub{padding-left:2em}.cover{margin-top:62mm;text-align:center;font-size:40px}</style>
${page('<h1 class="cover">热学小课本</h1><p style="text-align:center">自己编的，只用来试</p>')}
${page(`<h1>目录</h1>${toc.join('')}`)}
${pages.map((body, i) => page(body, i + 1)).join('\n')}</html>`
}

/** 在 `folder` 里做一本《热学小课本》，返回 PDF 的位置。 */
export async function printBook(folder) {
  await mkdir(folder, { recursive: true })
  const [source, out] = [join(folder, 'book.html'), join(folder, '热学小课本.pdf')]
  await writeFile(source, html())
  await promisify(execFile)(process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(folder, 'chrome')}`, '--generate-pdf-document-outline', '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(source).href], { timeout: 40_000 })
  return out
}
