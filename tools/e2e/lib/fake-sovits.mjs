/**
 * 假的 GPT-SoVITS：`node fake-sovits.mjs <端口> <启动几秒> <念一句几秒> [记在哪]`。
 * 和真的一样，一次只做一件事：正念着一句时，别的请求都要等它念完才回话。念出来的是听不见的声音，长短按字数来。
 */
import { appendFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'

const [port, boot, each, log] = process.argv.slice(2)
const RATE = 16_000
function wav(seconds) {
  const count = Math.round(seconds * RATE)
  const out = Buffer.alloc(44 + count * 2)
  out.write('RIFF', 0); out.writeUInt32LE(36 + count * 2, 4); out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22)
  out.writeUInt32LE(RATE, 24); out.writeUInt32LE(RATE * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34)
  out.write('data', 36); out.writeUInt32LE(count * 2, 40)
  for (let i = 0; i < count; i += 1) out.writeInt16LE((i * 7919) % 3 - 1, 44 + i * 2)
  return out
}
const note = (line) => { if (log) appendFileSync(log, `${JSON.stringify({ at: Date.now(), ...line })}\n`) }
note({ what: 'boot' })
await sleep(Number(boot) * 1000)
let line = Promise.resolve()
createServer((req, res) => {
  const chunks = []
  req.on('data', (chunk) => chunks.push(chunk))
  req.on('end', () => {
    line = line.then(async () => {
      if (!req.url.startsWith('/tts')) { res.end('{}'); return }
      const { text } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      note({ what: 'say', text })
      await sleep(Number(each) * 1000)
      res.setHeader('content-type', 'audio/wav')
      res.end(wav(Math.max(2, text.length / 5)))
    })
  })
}).listen(Number(port), '127.0.0.1', () => note({ what: 'up' }))
