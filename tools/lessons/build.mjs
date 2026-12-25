/**
 * 把示范课做成双击就能听的网页：node tools/lessons/build.mjs <放哪个文件夹> <DSH 数据目录>/diagnostic-tutor/pictures
 * 雪花那节要用一张真照片，照片和它的出处从第二个文件夹里读。
 * 第三个参数可以不给：真导师讲过的一节课（{ topic, parts: [{ title, steps }] }），给了就能在网页里两种讲法对着看。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const [out, photos, old] = process.argv.slice(2)
if (!out) throw new Error('要写放在哪个文件夹')
const root = resolve(import.meta.dirname, '../..')
const require = createRequire(join(root, 'package.json'))
const { build } = await import(createRequire(require.resolve('tsdown')).resolve('rolldown'))
const { output } = await build({
  input: join(import.meta.dirname, 'play.tsx'), platform: 'browser', cwd: root, write: false, logLevel: 'warn',
  // 封面只带自己那一张（写在课的数据里），别的大画用不上，不带进去
  plugins: [{ name: 'only-faces', load: (id) => (/\/ui\/art\/(?!(?:tutor-(?:calm|talk|think)|(?:react|thing)-\w+)\.webp)[\w-]+\.webp$/.test(id) ? { code: "export default ''", moduleType: 'js' } : null) }],
  moduleTypes: { '.webp': 'dataurl', '.woff2': 'dataurl' }, transform: { define: { 'process.env.NODE_ENV': '"production"' } }, output: { format: 'iife', minify: true, codeSplitting: false },
})
const code = output[0].code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')
const LESSONS = [
  { name: 'snow', file: '示范课一-雪花为什么总是六个角.html', picks: ['p6f0921d47c-960x768'], cover: 'physics' },
  { name: 'cost', file: '示范课二-免费的演唱会真的免费吗.html', picks: [], cover: 'economy' },
  { name: 'model', file: '示范课程-零基础搞懂大模型.html', picks: [], cover: 'other' },
  { name: 'reach', file: '示范课-两个按钮能走到任何地方吗.html', picks: [], cover: 'math', before: old },
]
mkdirSync(out, { recursive: true })
for (const { name, file, picks, cover: art, before } of LESSONS) {
  const pictures = Object.fromEntries(picks.map((pick) => [pick, JSON.parse(readFileSync(join(photos ?? '', `${pick}.json`), 'utf8'))]))
  const cover = `data:image/webp;base64,${readFileSync(join(root, 'src/client/ui/art', `${art}.webp`)).toString('base64')}`
  const data = JSON.stringify({ name, pictures, cover, ...(before ? { before: JSON.parse(readFileSync(before, 'utf8')) } : {}) }).replace(/</g, '\\u003c')
  const page = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${file.slice(file.indexOf('-') + 1, -5)}</title>
<style>html, body { height: 100%; margin: 0; } body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif; } #app { height: 100%; height: 100dvh; }</style></head>
<body><div id="app"></div><script type="application/json" id="lesson">${data}</script><script>${code}</script></body></html>
`
  writeFileSync(join(out, file), page)
  console.log(file, `${(page.length / 1e6).toFixed(1)} MB`)
}
