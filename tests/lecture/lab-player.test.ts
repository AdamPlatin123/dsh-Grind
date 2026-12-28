import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import { lessonModels, lessonPlayer } from '../../src/host/lecture/player.js'
import { studies } from '../../src/model/lecture/physics/registry.js'

it('纯板书、单科、跨科和更正按需带实验，保留旧播放器兼容和脚本边界',()=>{
  const src=readFileSync('lib/share.js','utf8')
  const needed=lessonModels([{title:'题',steps:[{say:'',do:{type:'physics',id:'p',model:'projectile'}}],
    fixes:[{title:'改',step:0,steps:[{say:'',do:{type:'physics',id:'a',model:'attention'}}]}]}])
  expect(needed).toEqual(['projectile','attention'])
  const blank=lessonPlayer(src,[])
  expect(blank.length).toBeLessThan(src.length-200000)
  for (const key of ['projectile','attention','linked','repay','voyage']) expect(blank).not.toContain(studies[key]!.whyEn)
  expect(blank).not.toContain(studies.wave!.sketchEn!)
  const solo=lessonPlayer(src,['linked'])
  expect(solo).toContain(studies.linked!.whyEn)
  expect(solo).not.toContain(studies.recursion!.whyEn)
  const mixed=lessonPlayer(src,needed)
  for (const name of needed) expect(mixed).toContain(studies[name]!.whyEn)
  expect(mixed).not.toContain(studies.spring!.whyEn)
  expect(lessonPlayer(src,['__proto__','</script>'])).toBe(blank)
  expect(lessonPlayer('old()',[])).toBe('old()')
  expect(()=>lessonPlayer(' '+src,[])).toThrow(/Mismatched/)
  for (const js of [blank,solo,mixed]) new Script(js) // 仅检查构建产物的语法
})
