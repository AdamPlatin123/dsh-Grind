import { Conditions, none } from './bind-core.js'

// The diagram fixes the four frames clockwise as ABCD. Its controls encode
// initial masks (A is the high bit), not the bits left after the hand moves.
const ring = 'ABCD'
const requests = 'EABCD'
const controls = { reference:[0,15,true], dirty:[0,15,true], head:[0,3,true], request:[0,4,true], write:[0,1,true] } as const

function bits(c: Conditions, key: 'reference' | 'dirty') {
  let known = 0, word = 0
  function put(mask: number, value: number) {
    if ((word ^ value) & known & mask) c.fail('同一页的初始位互相矛盾', 'Contradictory initial page bits')
    known |= mask
    word |= mask & value
    if (known === 15) c.add(key, word)
  }
  return {
    all: (value: number) => put(15, value),
    one(page: string, set: boolean, only = false) {
      const index = ring.indexOf(page)
      if (index < 0) return c.fail('该页不在四个初始页框内', 'Page outside the four initial frames')
      const bit = 8 >> index
      put(only ? 15 : bit, set ? bit : 0)
    },
    get given() { return known !== 0 }
  }
}

// Protect lists before separating clauses. Never convert 0010 to decimal 10.
function clauses(text: string) {
  return text.toUpperCase()
    .replace(/(?:重试后|重试成功|清位后|写回后|执行后|AFTER (?:THE )?(?:RETRY|WRITEBACK|SCAN))[^。.;!?\n]*/g,'')
    .replace(/([01]{4}) +(?=[RD] *[=:])/g,'$1,')
    .replace(/(?<![A-Z])[A-F](?: *[,、→] *[A-F]){3,}(?![A-Z]| *=)/g, s => s.replace(/[,、→ ]/g,''))
    .replace(/(?<![A-Z])([A-F]{4,})(?![A-Z])/g,'[$1]')
    .replace(/(?<!\d)[01](?: *[,、] *[01]){3}(?!\d)/g, s => s.replace(/[,、 ]/g,''))
    .split(/[。;!?\n,]|\.(?=\s|$)| +AND +(?=ONLY|ALL |[RD] *=|(?:THE )?HAND)/)
    .map(s => s.replace(/ /g,'').replace(/^(?:初始(?:的)?|起始|INITIAL)/,''))
}

export function clockPage(c: Conditions) {
  const text = c.text
  if (!/页框|页面置换|访问位|脏位|\b(?:clock|frames?|reference bits?)\b/i.test(text)) return none()
  const r = bits(c,'reference'), d = bits(c,'dirty')
  let ordered = false, operations = 0
  for (const s of clauses(text)) {
    const frames = /(?:四|4|FOUR)(?:个?页框|FRAMES)|^(?:页框|FRAMES)/.test(s)
    if (frames || /位串|顺序|ORDER/.test(s)) {
      for (const order of s.matchAll(/\[([A-F]+)\]/g)) {
        if (order[1] !== ring) c.fail('页框与位串都须按 ABCD 顺序', 'Both frames and bit strings must be in ABCD order')
        else if (frames && /顺时针|CLOCKWISE/.test(s)) ordered = true
      }
    }

    const head = /^(?:(?:时钟)?指针(?:指向|在|从|位于|=)|从|(?:THE)?(?:CLOCK)?HAND(?:STARTS)?(?:AT|ON|POINTSTO|ISON|=)|STARTAT)(?:页|PAGE)?([A-Z])(?:开始)?$/.exec(s)
    if (head) c.add('head',ring.indexOf(head[1]!))

    const mask = s.replace(/^(?:访问位|引用位|REFERENCEBITS?)R?/,'R').replace(/^(?:脏位|修改位|DIRTYBITS?)D?/,'D')
    const binary = /^([RD])(?:=|:|是|为|依次为|分别为|ARE)?([+-]?\d+)(.*)$/.exec(mask)
    if (binary) {
      const key = binary[1] === 'R' ? 'reference' : 'dirty'
      if (/^[01]{4}$/.test(binary[2]!) && /^(?:按\[ABCD\]顺序|INTHATORDER)?$/.test(binary[3]!))
        (key === 'reference' ? r : d).all(parseInt(binary[2]!,2))
      else if (/^[01]$/.test(binary[2]!) && !binary[3]) {
        // A retry reports one page's bits. It cannot change the four-frame masks.
        if (!operations || /^[RD]=/.test(s)) c.incomplete(key)
      }
      else c.fail('请按 ABCD 顺序给出四位二进制初态', 'Use four initial bits in ABCD order')
    }
    const all = /^([RD])(?:全|均|都)(?:为|是)?([01])$/.exec(mask)
    if (all) (all[1] === 'R' ? r : d).all(all[2] === '1' ? 15 : 0)
    if (/^(?:EVERYREFERENCEBITIS|ALLREFERENCEBITSARE)(?:SET|1)$/.test(s)) r.all(15)
    if (/^(?:EVERYREFERENCEBITIS|ALLREFERENCEBITSARE)(?:CLEAR|0)$/.test(s)) r.all(0)
    if (/^(?:没有脏页|无脏页|全是干净页|所有页均干净|ALLPAGESARECLEAN|NODIRTYPAGES)$/.test(s)) d.all(0)
    const page = /^(只有|仅有|仅|ONLY)?(?:页|PAGE)?([A-Z])(?:也?是|为|IS)?(脏页?|干净页?|DIRTY|CLEAN)$/.exec(s)
    if (page) {
      const dirty = /脏|DIRTY/.test(page[3]!)
      if (page[1] && !dirty) c.incomplete('dirty')
      else d.one(page[2]!,dirty,!!page[1])
    }
    const field = /^(?:页|PAGE)?([A-D])(?:的)?(访问位|脏位|R|D)(?:=|是|为)([01])$/.exec(s)
    if (field) (/访问位|R/.test(field[2]!) ? r : d).one(field[1]!,field[3] === '1')

    const access = /^(?:现在|当前|请求|请|NOW)?(?:要|执行)?(读取?|写入?|READ|WRITE)(?:页面?|PAGE)?([A-Z])(?![A-Z])(.*)$/.exec(s)
    if (access) {
      // A later explanation can report new R/D bits or a new hand position.
      // Only the state established before the request can initialize the lab.
      for (const key of ['reference','dirty','head']) if (c.value(key) === undefined) c.incomplete(key)
      const value = requests.indexOf(access[2]!)
      c.add('request',value)
      c.add('write',Number(/写|WRITE/.test(access[1]!)))
      operations++
      if (/(?:读|写|READ|WRITE)(?:入|取|页面?|PAGE)?[A-Z]|^(?:[、/→]|(?:和|与|及)(?:页面?)?[A-Z])/.test(access[3]!)) operations++
      if (value === 0 ? /^(?:命中|HIT)$/.test(access[3]!) : /^(?:缺页|发生缺页|FAULT)$/.test(access[3]!))
        c.fail('题面命中情况与驻留页矛盾', 'Hit or fault contradicts the resident pages')
    }
  }
  if (!ordered && !r.given && !d.given && c.value('head') === undefined && !operations)
    return c.finish(controls)
  if (!ordered) c.incomplete('ABCD clockwise')
  if (!/\bCLOCK\b|时钟(?:式|算法)?(?:页面)?置换|二次机会/i.test(text)) c.incomplete('CLOCK')
  c.reject(/(?:不采用|不使用|非|not |without ) *\bCLOCK\b|改进|增强|改良|双指针|反时针|逆时针|倒时针|(?:[1-35-9一二三五六七八九十]|\d{2,}) *个?页框|另有页框|(?:two|three|five|six|seven|eight|nine|[1-35-9]) frames|counter[ -]?clockwise|anticlockwise|enhanced|modified|WSClock|\b(?:FIFO|LRU|LFU|OPT|NRU)\b/i,
    '只支持基本 CLOCK 与四个顺时针页框', 'Only basic CLOCK with four clockwise frames is supported')
  if (operations > 1 || /改为|改成|改读|改写|换为|换成|再读|再写|依次访问|访问序列|默认|可选|或者|[A-E01] *或 *[A-E01]|\b(?:change|instead|then read|then write|switch to|default|or [A-E01]\b)/i.test(text))
    c.fail('需要一组明确的初态和一次读写请求', 'Specify one initial state and one read or write')
  return c.finish(controls)
}
