import { Conditions, none } from './bind-core.js'
import { normalise } from './bind-quantity.js'

const controls = {
  load:[0,1,true], dest:[0,1,true], forward:[0,1,true],
  first:[-10,25,true], second:[-10,25,true], imm:[-9,9,true]
} as const

// These three rows are fixed on the teaching sheet. Match their *entire*
// printed forms, never interpret a program or search arbitrary source for
// constants. In row two, 0(x0) is an address, never the loaded value.
const row1 = /^addi +x1 *, *x0 *, *([+-]?\d+)$/
const row2 = /^addi +x([14]) *, *x0 *, *([+-]?\d+)$/
const fetch = /^lw +x([14]) *, *0\(x0\)$/
const row3 = /^addi +x2 *, *x1 *, *([+-]?\d+)$/

// Natural-language counterparts use the role of each operand, not the
// position of a number in a sentence. No result is used to infer an input.
const writes = [
  /^前两条加法(?:指令)?先后把([+-]?\d+)[、,]([+-]?\d+)写(?:入|进|到)x1$/,
  /^twoaddswrite([+-]?\d+)then([+-]?\d+)tox1$/,
]
const first = [/^第一条addi把([+-]?\d+)写入x1$/, /^thefirstaddiwrites([+-]?\d+)tox1$/]
const second = [/^第二条addi把([+-]?\d+)写入x([14])$/, /^thesecondaddiwrites([+-]?\d+)tox([14])$/]
const load = [
  /^第二条lw从地址0(?:取出|读入|读)([+-]?\d+),?写入x([14])$/,
  /^thesecondlwloads([+-]?\d+)fromaddress0intox([14])$/,
]
const third = [
  /^第三条(?:紧接着|addi)把x1加(?:上)?([+-]?\d+),?写(?:到|入)x2$/,
  /^the(?:next|lastaddi)adds([+-]?\d+)tox1andwritesx2$/,
]
function match(phrases: RegExp[], s: string) {
  for (const pattern of phrases) {
    const parts = pattern.exec(s)
    if (parts) return parts
  }
}

type Timing = 'five'|'order'|'single'|'cycle'|'writeFirst'|'ex'|'zero'|'memory'
function assumptions(c: Conditions, flags: Set<Timing>, s: string) {
  const pipe = /^(顺序单发射|按序单发射|(?:an)?in-?ordersingle-?issue)?(?:五级流水线|5级流水线|(?:a)?five-stagepipeline)(.*)$/.exec(s)
  if (pipe) {
    flags.add('five')
    if (pipe[1]) flags.add('order').add('single')
    s = pipe[2]!
  }
  if (!s) return true
  if (/^(?:固定三条risc-v指令|threefixedrisc-vinstructions|无缓存缺失|nocachemisses|第一行先执行|toprowfirst)$/.test(s)) return true
  if (s === '顺序五级') flags.add('order').add('five')
  else if (s === 'fivestages') flags.add('five')
  else if (s === '五级各一拍') flags.add('five').add('cycle')
  else if (/^(?:顺序单发射|按序单发射|in-?ordersingle-?issue)$/.test(s)) flags.add('order').add('single')
  else if (/^(?:按序|顺序执行|in-?order)$/.test(s)) flags.add('order')
  else if (/^(?:单发射|single-?issue)$/.test(s)) flags.add('single')
  else if (/^(?:各级(?:各占|占用|占)?[一1]拍|每级[一1]拍|onecycleperstage|eachstagetakesonecycle)$/.test(s)) flags.add('cycle')
  else if (/^(?:(?:寄存器|寄存器堆)?同拍先写后读|writebeforeread(?:inthesamecycle)?)$/.test(s)) flags.add('writeFirst')
  else if (/^(?:寄存器初值(?:都|全|均)?(?:是|为)?0|初值全0|初始寄存器全0|registersstartat(?:zero|0))$/.test(s)) flags.add('zero')
  else if (/^(?:加载数据在访存结束时就绪|访存结束才有加载数据|loaddatareadyafterm(?:em)?)$/.test(s)) flags.add('memory')
  else if (/^(?:(?:数据)?旁路送入ex|(?:bypass|forwarding)intoex)$/.test(s)) {
    flags.add('ex')
    c.add('forward',1)
  } else if (/^(?:(?:有|带|开启)旁路|旁路开(?:启)?|(?:has|with)forwarding|(?:bypass|forwarding)(?:is)?on)$/.test(s)) c.add('forward',1)
  else if (/^(?:(?:无|没有|关闭|禁用)旁路|旁路关(?:闭)?|(?:hasno|no|without)forwarding|(?:bypass|forwarding)(?:is)?off)$/.test(s)) c.add('forward',0)
  else return false
  return true
}

// Titles, opening questions and explicit drawing requests can accompany the
// givens. They provide no parameters, even when they name a bypass path.
function caption(s: string) {
  return /^(?:题设|已知条件|计算机组成(?:原理)?|计算机体系结构|计算机系统|computer(?:organization|architecture|systems)|givens?|dataforwarding)$/.test(s) ||
    /^(?:流水线旁路(?:选择(?:与停顿)?)?|双重数据冒险|pipelinebypassandforwardingpriority|forwardingpriority)$/.test(s) ||
    /^(?:两个地方都说自己有x1,该接哪一根线|twopathsbothofferx1|whichwireshouldfeedtheadder)$/.test(s) ||
    /^(?:请?画出?(?:流水线旁路(?:选择)?)?(?:示意)?图|(?:please)?(?:draw|show)(?:the)?(?:pipeline)?(?:forwarding|bypass)diagram)$/.test(s)
}

const incompatible = ['仅支持课本指定的三条连续指令和五级时序', 'Only the three fixed consecutive instructions and five-stage timing are supported'] as const

export function bypassMux(input: string) {
  // Read entire clauses here. The shared readout filter may also strip
  // "此时旁路关闭", which changes this circuit, not just the displayed value.
  const text = normalise(input).toLowerCase()
  if (!/(?:前两条加法|two adds|第三条紧接着|\b(?:addi|lw)\b)/.test(text)) return none()
  const c = new Conditions(input)
  // Do not let formatting normalization turn a code block or an expression
  // into one of the three literal rows.
  if (/[`{}$\\#*_]|\/\//.test(input.normalize('NFKC'))) {
    c.fail(...incompatible)
    return c.finish(controls)
  }

  const flags = new Set<Timing>()
  let rows = 0, literal = false, compact = false, asksTiming = false
  let memory: number | undefined
  const unknown: string[] = []
  function next(position: number, printed: boolean) {
    // The same numbered givens can be spoken and written. Conditions.add
    // still compares every operand. A printed fourth instruction always fails.
    if (!printed && !literal && position === 0 && rows === 3) rows = 0
    if (position < rows || rows > 0 && printed !== literal) c.fail(...incompatible)
    if (position > rows) c.incomplete('three consecutive instructions')
    literal = printed
    rows = position + 1
  }
  function confirm() {
    if (memory !== undefined) {
      if (c.value('load') === 1) c.add('second',memory)
      else if (c.value('load') === 0) c.fail(...incompatible)
    }
    for (const key of Object.keys(controls)) if (c.value(key) === undefined) c.incomplete(key)
    if (rows !== 3) c.incomplete('three consecutive instructions')
    if (!flags.has('five')) c.incomplete('five-stage pipeline')
    if (!flags.has('zero')) c.incomplete('initial registers')
    // The textbook's short value question has two consecutive ADDs and
    // forwarding. The last sum does not depend on WB/ID half-cycle order.
    // Timing questions, LW and disabled forwarding require explicit timing.
    if (!compact || c.value('forward') !== 1 || asksTiming) {
      for (const key of ['order','single','cycle','writeFirst'] as const) if (!flags.has(key)) c.incomplete(key)
      if (c.value('forward') === 1 && !flags.has('ex')) c.incomplete('EX forwarding')
      if (c.value('load') === 1 && !flags.has('memory')) c.incomplete('load availability')
    }
  }
  const statements = text
    .replace(/,(?= *第[二三]条(?: *addi| *lw|紧接着))/g,';')
    .split(/[。;!?\n]|\.(?!\d)/)
  for (const original of statements) {
    const line = original.trim()
    if (!line) continue
    // Require one unambiguous decimal spelling per operand. In particular,
    // never join adjacent values or guess a radix for a literal such as 010.
    if (/\d +\d|(?<!\d)0\d/.test(line)) { c.fail(...incompatible); continue }
    const s = line.replace(/ /g,'')
    if (caption(s)) continue
    let m: RegExpExecArray | undefined | null
    if (/^(?:addi|lw)\b/.test(line)) {
      if (!rows && (m = row1.exec(line))) {
        next(0,true)
        c.add('first',Number(m[1]))
      } else if ((m = row2.exec(line) ?? fetch.exec(line))) {
        next(1,true)
        c.add('dest',Number(m[1] === '4'))
        c.add('load',Number(m[2] === undefined))
        if (m[2] !== undefined) c.add('second',Number(m[2]))
      } else if ((m = row3.exec(line))) {
        next(2,true)
        c.add('imm',Number(m[1]))
      } else c.fail(...incompatible)
    } else if ((m = match(writes,s))) {
      next(0,false)
      next(1,false)
      compact = true
      c.add('load',0)
      c.add('dest',0)
      c.add('first',Number(m[1]))
      c.add('second',Number(m[2]))
    } else if ((m = match(first,s))) {
      next(0,false)
      c.add('first',Number(m[1]))
    } else if ((m = match(second,s) ?? match(load,s))) {
      next(1,false)
      c.add('load',Number(s.includes('lw')))
      c.add('dest',Number(m[2] === '4'))
      c.add('second',Number(m[1]))
    } else if ((m = match(third,s))) {
      next(2,false)
      c.add('imm',Number(m[1]))
    } else if ((m = /^(?:内存地址0处存|(?:memory|m)\[0\]=)([+-]?\d+)$/.exec(s))) {
      const n = Number(m[1])
      if (memory !== undefined && memory !== n) c.fail('地址 0 的内容前后矛盾', 'Conflicting values for memory address 0')
      memory = n
    } else if (/^(?:第三条(?:最后|最终)?写(?:进|入)x2的(?:数|值)是多少|x2(?:最后|最终)?(?:是多少|等于几)|whatvaluedoesthethirdinstructionwritetox2|whatisthefinalvalue(?:of|in)x2)$/.test(s)) {
      continue
    } else if (/^(?:为什么要停一拍|需要停几拍|第几拍写回x2|whyisastallnecessary|howmanystallsarerequired)$/.test(s)) {
      asksTiming = true
    } else if (/^(?:最后写进x2的是|thefinalvalueinx2is)[+-]?\d+$/.test(s) ||
               /^(?:看选择器里接通的线|加法器拿到的是第二条算出的[+-]?\d+|tracetheconnectedswitch|theadderreceived[+-]?\d+fromthesecondinstruction)$/.test(s) ||
               /^(?:图上显示|(?:the)?displayshows)(?:memory|m)\[0\]=[+-]?\d+$/.test(s)) {
      // A spoken result ends the givens. Later commentary cannot fill gaps.
      confirm()
    } else {
      // Keep the IF → ID → EX → M → W enumeration together across commas.
      const timing = s.replace(/(^|,)if[,、]id[,、]ex[,、](?:m|mem)(?:[,、]|and)(?:w|wb)(?:各[一1]拍|takeonecycleeach)(?=,|$)/g,'$1五级各一拍')
      for (const part of timing.split(',')) if (!assumptions(c,flags,part)) unknown.push(part)
    }
  }
  if (!rows && !flags.size) return c.finish(controls)
  if (unknown.length) {
    if (literal || unknown.some(s => /[=\d]|寄存器|指令|旁路|流水线|先读|先写|改成|改为|访存|乱序|发射|转发|停顿|nop|forward|bypass|pipeline|instruction|stage|cycle|load|write|read|cache|change|switchto/.test(s)))
      c.fail(...incompatible)
    else c.incomplete('setup')
  }
  confirm()
  return c.finish(controls)
}
