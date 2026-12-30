// 审一个投稿来的音色：下载、检查、试听，点头了才写进名单。
//
//   node tools/voices/review.mjs <魔搭仓库> <仓库里的 zip>
//
// 例：node tools/voices/review.mjs someone/my-voices 温柔女声.zip
// 什么都不会自动通过：要下载先问，听完再问一次。写进名单以后照常提交，随下一个版本发出去。
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'

import { downloadKnown } from '../../src/host/lecture/known-download.ts'
import { checkWeights, unpackVoice } from '../../src/host/lecture/voice-pack.ts'

const LIST = new URL('../../src/model/voice-packs.ts', import.meta.url)
const MARK = '  // 审过的投稿加在这一行上面\n'
const [repo, path] = process.argv.slice(2)
if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? '') || !/\.zip$/i.test(path ?? '')) {
  console.error('用法：node tools/voices/review.mjs <魔搭仓库> <仓库里的 zip>')
  process.exit(1)
}

const api = `https://www.modelscope.cn/api/v1/models/${repo}`
const json = async (url) => {
  const reply = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!reply.ok) throw new Error(`魔搭回了 ${reply.status}：${url}`)
  return (await reply.json()).Data
}
const talk = createInterface({ input: process.stdin, output: process.stdout })
const yes = async (question) => /^y(es)?$/i.test((await talk.question(`${question} 要的话输入 y：`)).trim())

const dir = await mkdtemp(join(tmpdir(), 'grind-voice-'))
try {
  // 锁在现在这一版：之后仓库里换了文件，插件也不会跟着变
  const [commit] = (await json(`${api}/commits?Ref=master&PageNumber=1&PageSize=1`)).Commit ?? []
  const revision = commit?.Id
  if (!/^[0-9a-f]{40}$/.test(revision ?? '')) throw new Error('查不到这个仓库现在是哪一版')
  const folder = path.split('/').slice(0, -1).join('/')
  const found = (await json(`${api}/repo/files?Revision=${revision}&Recursive=false${folder ? `&Root=${encodeURIComponent(folder)}` : ''}`)).Files?.find((one) => one.Path === path)
  if (!found) throw new Error(`仓库里没有 ${path}`)
  const { Size: size, Sha256: sha256 } = found
  console.log(`\n仓库：https://www.modelscope.cn/models/${repo}\n文件：${path}，${(size / 1e6).toFixed(0)} MB\n版本：${revision}\nSHA-256：${sha256}\n`)
  if (!(await yes('下载下来看看？'))) process.exit(0)

  const zip = join(dir, 'pack.zip')
  await downloadKnown([`${api}/repo?Revision=${revision}&FilePath=${encodeURIComponent(path)}`], { size, sha256 }, zip, {
    onBytes: (got) => process.stdout.write(`\r正在下载 ${Math.round((got / size) * 100)}%`),
  })
  console.log('\n')
  const voice = await unpackVoice(zip, dir)
  console.log('✓ 文件完整，和魔搭上登记的一样')
  for (const file of [voice.gptWeights, voice.sovitsWeights].filter(Boolean)) console.log(`✓ ${file.split(/[\\/]/).at(-1)} 里只有模型参数：${(await checkWeights(file)).globals.join('、')}`)
  if (!voice.sovitsWeights) console.log('! 没有 .pth 权重，只能照参考录音仿，不算训练过的声音')
  console.log(`  版本：${voice.version ?? '没写（多半是 v2）'}\n  录音里说的话：${voice.promptText || '文件名里没写，要让投稿的人改名'}\n  参考录音：${voice.refAudio}\n`)
  if (process.platform === 'darwin' && (await yes('现在放一遍参考录音？'))) await new Promise((done) => spawn('afplay', [voice.refAudio], { stdio: 'inherit' }).on('close', done).on('error', done))

  console.log('\n收之前自己看一眼：\n  · 投稿里写清了声音是谁的，凭据对得上\n  · 不是明星、游戏或动画角色，也不像偷录的\n  · 说的话没有冒犯人的内容\n')
  if (!(await yes('收进名单？'))) process.exit(0)
  const ask = async (label) => { for (;;) { const said = (await talk.question(`${label}：`)).trim(); if (said) return said } }
  const entry = {
    name: await ask('音色叫什么'), by: await ask('投稿的人怎么署名'), lang: await ask('参考录音说的话（zh / en / ja / ko / yue）'), license: await ask('许可，比如 CC BY-NC 4.0'),
    repo, revision, path, size, sha256, reviewed: new Date().toISOString().slice(0, 10),
  }
  if (!['zh', 'en', 'ja', 'ko', 'yue'].includes(entry.lang)) throw new Error(`不认识这种话：${entry.lang}`)
  const before = await readFile(LIST, 'utf8')
  if (before.split(MARK).length !== 2) throw new Error('名单文件变了样子，找不到该加在哪')
  if (before.includes(sha256)) throw new Error('这个音色已经在名单里了')
  await writeFile(LIST, before.replace(MARK, () => `  ${JSON.stringify(entry)},\n${MARK}`))
  console.log('\n已经写进 src/model/voice-packs.ts。提交以后，随下一个版本出现在「社区音色」里。')
} catch (error) {
  console.error(`\n没通过：${error.message}`)
  process.exitCode = 1
} finally {
  talk.close()
  await rm(dir, { recursive: true, force: true })
}
