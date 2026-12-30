import { describe, expect, it } from 'vitest'
import { bind } from '../../src/model/lecture/visual/bind-sysarch.js'
import { bypass, bypassAt, bypassPlan } from '../../src/model/lecture/labs/sysarch-bypass.js'
import { examples } from '../../tools/lessons/labs/sysarch.js'

const ex=examples.bypassmux!, [zh,en]=ex.setup!
const standard={first:7,second:12,imm:3,load:0,dest:0,forward:1}
const timing='顺序单发射五级流水线，各级一拍。寄存器初值全为 0，同拍先写后读，旁路送入 EX。'
const first='第一条 ADDI 把 7 写入 x1。'
const last='第三条 ADDI 把 x1 加 3 写入 x2。'
const lw='第二条 LW 从地址 0 取出 12 写入 x1。'
const loadQuestion=timing+'加载数据在访存结束时就绪。'+first+lw+last+'为什么要停一拍？'
const english='An in-order single-issue five-stage pipeline, one cycle per stage. Registers start at zero. Write before read in the same cycle. Forwarding into EX. Load data ready after MEM. The first ADDI writes 7 to x1. The second LW loads 12 from address 0 into x1. The last ADDI adds 3 to x1 and writes x2. Why is a stall necessary?'
const sequence='addi x1,x0,7; lw x1,0(x0); addi x2,x1,3'
const loadTimes=timing+'访存结束才有加载数据。'
const print=loadTimes+'M[0]=12。'+sequence
function setup(text: string, expected: typeof standard) {
  const result=bind('bypassmux',text)
  expect(result.status,text+' / '+JSON.stringify(result)).toBe('ready')
  const p=Object.fromEntries(result.params.map(x=>[x.key,x.value]))
  expect(p).toEqual(expected)
  return p
}
function status(lines: string[], want:'partial'|'conflict'|'none') {
  for(const line of lines) {
    const result=bind('bypassmux',line)
    expect(result.status,line+' / '+JSON.stringify(result)).toBe(want)
    if(want!=='partial') expect(result.params).toEqual([])
  }
}
describe('bypassmux · bind only the fixed classroom stream',()=>{
  it('binds the complete Chinese and English value questions without using the narrated answer',()=>{
    for(const i of [0,1] as const) {
      const text=ex.setup![i]+' '+ex.ask![i]
      const p=setup(text,standard)
      expect(bypassAt(p,5)).toMatchObject({selected:'EX/MEM',operand:12,sum:15,x2:0})
      expect(bypassAt(p,7)).toMatchObject({x2:15,stalls:0})
      setup(text+'\n'+ex.lecture[0]![i],standard)
    }
    setup(zh.replace('7、12','−5、20').replace('加 3','加负 4'),{...standard,first:-5,second:20,imm:-4})
    setup(en.replace('7 then 12','0 then -10').replace('adds 3','adds -9'),{...standard,first:0,second:-10,imm:-9})
  })
  it('tolerates the lesson title and a spoken and written copy of the same prompt, not an extra instruction',()=>{
    for(const i of [0,1] as const) {
      const heading=i?bypass.spec.en:bypass.spec.title
      const title=i?bypass.study.whyEn:bypass.study.why
      const src=ex.setup![i]
      const request=i?'Draw the pipeline forwarding diagram.':'请画出流水线旁路图。'
      const context=[heading,title,ex.ask![i],src+'。'+src,request,ex.lecture[0]![i]].join('\n')
      setup(context,standard)
      setup(src+'\n'+ex.lecture[0]![i].replace('15','17').replace('12','14'),standard)
      status([context.replace('12','14'),src+'\n'+src.replace('12','15')],'conflict')
    }
    status([print+'。'+sequence,print+'\n'+sequence,print+'; lw x1,0(x0)',
      zh+'画出乱序双发射流水线图。',zh+'M[0]=12。'],'conflict')
  })
  it('separates an address from a load value and distinguishes three sources at EX',()=>{
    for(const text of [loadQuestion,english,print]) {
      const p=setup(text,{...standard,load:1})
      expect(bypassAt(p,5)).toMatchObject({bubble:true,stalls:1,selected:null})
      expect(bypassAt(p,6)).toMatchObject({selected:'MEM/WB',operand:12})
      expect(bypassAt(p,8).x2).toBe(15)
    }
    const different=setup(loadQuestion.replace('12 写入 x1','12 写入 x4').replace('为什么要停一拍？',''),
      {...standard,load:1,dest:1})
    expect(bypassAt(different,5)).toMatchObject({selected:'MEM/WB',sum:10,stalls:0})
    const stopped=setup(print.replace('旁路送入 EX','关闭旁路'),{...standard,load:1,forward:0})
    expect(bypassAt(stopped,7)).toMatchObject({selected:'ID/EX',stalls:2,sum:15})
    setup(timing+first+'第二条 ADDI 把 −10 写入 x4。'+last,{...standard,second:-10,dest:1})
  })
  it('takes both timing descriptions and printed rows directly from the lesson',()=>{
    for(const cn of [true,false]) for(const load of [0,1]) {
      const p={...standard,load,first:-2,second:-4,imm:8}
      const rules=cn?bypass.study!.assumption:bypass.study!.assumptionEn
      const text=bypass.given!(p,cn)+'\n'+bypassPlan(p).code.join('\n')
      setup(rules+'\n'+text,p)
      status([text],'partial')
    }
  })
  it('restores the literal rows printed by the model, including signs, equal inputs and endpoint values',()=>{
    for(const forward of [0,1]) for(const dest of [0,1]) for(const load of [0,1])
    for(const n of [-10,0,25]) for(const imm of [-9,0,9]) {
      const p={load,dest,forward,first:n,second:n===0?0:15-n,imm}
      const label=(forward?timing:timing.replace('旁路送入 EX','无旁路'))+(load?'访存结束才有加载数据。内存地址 0 处存 '+p.second+'。':'')
      const text=label+bypassPlan(p).code.join('\n')
      setup(text,p)
    }
  })
  it('keeps gaps explicit and does not infer a memory value, timing or an addend from readouts',()=>{
    status([zh.replace('五级流水线有旁路','五级流水线'),zh.replace('寄存器初值都为 0',''),
      en.replace('pipeline has forwarding','pipeline'),en.replace('Registers start at 0.',''),
      zh.replace('有旁路','无旁路'),zh+'需要停几拍？',loadTimes+sequence,loadTimes+sequence+'。图上显示 M[0]=12。',
      print.replace('各级一拍',''),print.replace('同拍先写后读',''),print.replace('访存结束才有加载数据。',''),
      print.replace('旁路送入 EX','有旁路'),print.replace('顺序单发射',''),timing+first,
      timing+'addi x1,x0,7; addi x1,x0,12。最后写进 x2 的是 15。',
      timing+first+last,loadQuestion.replace(first,''),print.replace('lw x1,0(x0); ',''),
      loadTimes+sequence+'。The display shows M[0]=12.',
      loadTimes+sequence+'。最后写进 x2 的是 15。M[0]=12。'],'partial')
    const missing=bind('bypassmux',loadTimes+sequence)
    expect(missing.params.map(x=>x.key)).not.toContain('second')
    status(['旁路是什么意思？','五级流水线中，旁路是什么意思？','x2 的最后读数为 15。','Only the adder output is known.'],'none')
  })
  it('rejects changes to the stream, initial conditions, latency, order, forwarding or data domains',()=>{
    status([zh.replace('加 3','加 10'),zh.replace('7、12','7、26'),zh.replace('7、12','−11、12'),
      zh.replace('写进 x1','写进 x3'),zh.replace('x1 加','x4 加'),zh.replace('写到 x2','写到 x1'),
      zh+'禁用旁路。',zh+ex.lecture[3]![0],en+ex.lecture[3]![1],zh.replace('初值都为 0','初值都为 1'),
      loadQuestion.replace('各级一拍','访存两拍'),loadQuestion.replace('先写后读','先读后写'),
      loadQuestion.replace('地址 0','地址 4'),loadQuestion.replace('取出 12','取出 12.5'),
      loadQuestion.replace('送入 EX','只进 ID'),loadQuestion.replace('顺序单发射','乱序双发射'),
      print+'; nop',print+'。此时旁路关闭。',print+'。图上显示 M[0]=12，关闭旁路。',
      print.replace('addi x1','a_ddi x1'),print.replace('addi x2','**addi** x2'),
      print.replace('addi x1','addi x1,x0,0; addi x1'),print+'; li x5,3',
      print.replace('x1,x0,7','x1,x0,010'),print.replace('M[0]=12','M[0]=010'),
      print.replace('x1,x0,7','x1,x0,0x7'),print.replace('M[0]=12','M[0]=0xc'),
      print.replace('0(x0)','0(x0) + 4'),print+'; add x3,x1,x2',print+'; addi x2,x1,3',print.replace('x1,x0,7','x1,x3,7'),
      print.replace('lw x1,0(x0)','lw x1,4(x0)'),print.replace('lw x1,0(x0)','lw x1,0(x1)'),
      print.replace('addi x2,x1,3','addi x2,x1,1+2'),print.replace('x2,x1,3','x2,x1,x3'),
      print.replace('lw x1,0(x0)','sub x1,x2,x0'),print+'; M[0]=0',print.replace('M[0]','M[1]'),
      print.replace('lw x1','extra; lw x1'),print.replace('lw x1','lw x1 # comment'),
      print.replace('7; lw','7; addi x1,x0,12; lw')],'conflict')
  })
})
