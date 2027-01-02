/** 编程和数据库：对象、生成器、正则、锁、缓存、子查询、接口、设计模式。 */
import { line, neat, num, p, range, wordWide } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const

/** 正则一个字一个字走：只认字母数字、`.`、`[abc]`、`\d \w`，后面可以跟 `* + ?`。贪心，能往后退。 */
interface Piece { readonly text: string; readonly fits: (c: string) => boolean; readonly least: number; readonly most: number }
export function pieces(pattern: string): Piece[] | undefined {
  const out: Piece[] = [], source = pattern.replace(/^\^|\$$/g, '')
  for (let i = 0; i < source.length;) {
    let text = source[i]!, fits: (c: string) => boolean
    if (text === '\\') { const c = source[i + 1]; if (!c || !/[dw.]/.test(c)) return undefined; text += c; const test = c === 'd' ? /\d/ : c === 'w' ? /\w/ : /\./; fits = (x) => test.test(x) } else if (text === '[') { const end = source.indexOf(']', i); if (end < 0 || end === i + 1) return undefined; text = source.slice(i, end + 1); const inner = text.slice(1, -1); if (!/^\^?[\w-]+$/.test(inner)) return undefined; const test = new RegExp(text); fits = (x) => test.test(x) } else if (text === '.') fits = () => true; else if (/[\w@\-_ ]/.test(text)) { const c = text; fits = (x) => x === c } else return undefined
    i += text.length
    const many = source[i], least = many === '*' || many === '?' ? 0 : 1, most = many === '*' || many === '+' ? Number.POSITIVE_INFINITY : 1
    if (many === '*' || many === '+' || many === '?') { text += many; i += 1 }
    out.push({ text, fits, least, most })
  }
  return out.length ? out : undefined
}
/** 每一截吃掉几个字。整串要吃完才算对上；对不上就说停在第几截。 */
export function regexRun(list: readonly Piece[], text: string): { took: number[]; ok: boolean } {
  let best: number[] = []
  const go = (k: number, at: number, took: number[]): number[] | undefined => {
    if (took.length > best.length) best = took
    if (k === list.length) return at === text.length ? took : undefined
    let n = 0; while (at + n < text.length && n < list[k]!.most && list[k]!.fits(text[at + n]!)) n += 1
    for (let t = n; t >= list[k]!.least; t -= 1) { const done = go(k + 1, at + t, [...took, t]); if (done) return done }
    return undefined
  }
  const done = go(0, 0, [])
  return { took: done ?? best, ok: !!done }
}

/** 图上的字里，反斜杠会被当成公式的开头去掉，换成长得一样的另一个字。 */
const slash = (text: string): string => text.replace(/\\/g, '∖')

export const CODING: readonly Material[] = [
  material<{ name: string; fields: string[]; methods: string[]; objects: string[] }>({
    name: 'class-objects', title: ['类是图纸，对象是照着做出来的', 'A class is the plan, objects are made from it'], course: 'programming and databases',
    cue: /对象与类|类(?:和|与)对象|实例化|构造函数|成员(?:变量|方法)|面向对象|class(?:es)? and objects?|object[- ]oriented|instance of a class|constructor/i,
    shows: 'the class on the left with its fields and methods, and the objects made from it on the right, each with values of its own but sharing the methods',
    inputs: { name: { value: 'Dog', is: 'name of the class' }, fields: { value: ['name', 'age'], most: 3, is: 'fields' }, methods: { value: ['bark()'], most: 2, is: 'methods' }, objects: { value: ['a: Rex, 3', 'b: Mia, 5'], most: 3, is: 'objects as "variable: value, value"' } }, end: ({ objects }) => objects.length,
    check: ({ fields, objects }) => (objects.some((one) => !/[:：]/.test(one) || one.split(/[:：]/)[1]!.split(/[,，]/).length !== fields.length) ? 'every object is "variable: value, value" with one value for each field' : undefined),
    parts: ({ name, fields, methods, objects }, z) => {
      const rows = [...fields, ...methods], h = 0.66, top = (rows.length * h) / 2, each = (fields.length + 1) * h, n = objects.length, gap = 0.45, H = Math.max(rows.length * h + h, n * each + (n - 1) * gap), y0 = H / 2
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-H / 2 - 1.15, H / 2 + 0.4] }), p('box', 'head', { x: -3, y: neat(top), w: 3.2, h, square: true, text: z(`类 ${name}`, `class ${name}`), tone: 'violet', fill: true }), ...rows.map((text, i) => p('box', `f${i}`, { x: -3, y: neat(top - (i + 1) * h), w: 3.2, h, square: true, text, tone: i < fields.length ? 'blue' : 'green' })),
        ...objects.flatMap((one, k) => { const [v, rest] = one.split(/[:：]/) as [string, string], values = rest.split(/[,，]/).map((x) => x.trim()), y = y0 - k * (each + gap) - h / 2; return [p('box', `o${k}`, { x: 2.7, y: neat(y), w: 3.9, h, square: true, text: z(`对象 ${v.trim()}`, `object ${v.trim()}`), tone: 'hot', fill: true, show: k + 1 }), ...fields.map((f, i) => p('box', `v${k}_${i}`, { x: 2.7, y: neat(y - (i + 1) * h), w: 3.9, h, square: true, text: `${f} = ${values[i]}`, tone: 'blue', show: k + 1 })), p('arrow', `a${k}`, { x: -1.35, y: neat(top), x2: 0.7, y2: neat(y), tone: 'hot', show: k + 1 })] }),
        line(0, 0, -H / 2 - 0.75, z('类只说有哪些东西，还没有具体的值', 'the class only says what there is, no values yet')), ...objects.map((_, k) => line(k + 1, 0, -H / 2 - 0.75, k ? z('各有各的值，改一个不动另一个', 'own values: changing one leaves the others alone') : z('照着造一个，填上它自己的值', 'make one and fill in its own values'), k + 1 === n)), p('read', 'copies', { is: 1, text: z('方法的代码存几份', 'copies of the method code'), show: n, ask: true }),
      ]
    },
  }),
  material<{ values: string[]; stop: number }>({
    name: 'yield-turns', title: ['生成器：要一个给一个，停在原地等', 'A generator: one value each time you ask'], course: 'programming and databases',
    cue: /生成器|迭代器|\byield\b|惰性(?:求值|计算)|generator (?:function|object|expression)|python generators?|\biterators?\b|lazy evaluation/i,
    shows: 'the caller and the generator as two lanes: next() goes over, one value comes back, and the generator stands still where it was until the next call',
    inputs: { values: { value: ['0', '1', '4', '9'], most: 6, is: 'the values it would give' }, stop: num(3, 1, 6, ['拿几个', 'times next() is called'], INT) }, end: ({ stop }) => stop,
    check: ({ values, stop }) => (stop > values.length + 1 ? 'one more call than there are values at most' : undefined),
    parts: ({ values, stop }, z) => {
      const h = stop > 4 ? 1.4 : 1.65, low = -stop * h - 0.35
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [low - 0.95, 1.15] }), p('box', 'caller', { x: -2.7, y: 0.65, w: 2.5, h: 0.7, text: z('用的人', 'caller'), tone: 'blue', fill: true }), p('box', 'maker', { x: 2.7, y: 0.65, w: 2.5, h: 0.7, text: z('生成器', 'generator'), tone: 'green', fill: true }), p('line', 'laneA', { x: -2.7, y: 0.3, x2: -2.7, y2: low, tone: 'muted', dash: true }), p('line', 'laneB', { x: 2.7, y: 0.3, x2: 2.7, y2: low, tone: 'muted', dash: true }),
        ...range(stop).flatMap((k) => { const y = neat(-k * h - 0.25), over = k >= values.length; return [p('arrow', `go${k}`, { x: -2.62, y, x2: 2.45, y2: neat(y - 0.2), tone: 'blue', text: 'next()', show: k + 1 }), p('arrow', `back${k}`, { x: 2.45, y: neat(y - 0.62), x2: -2.62, y2: neat(y - 0.82), tone: over ? 'hot' : 'green', text: over ? z('没有了', 'no more') : `yield ${values[k]}`, show: k + 1 }), p('line', `run${k}`, { x: 2.7, y: neat(y - 0.18), x2: 2.7, y2: neat(y - 0.64), tone: 'green', thick: true, show: k + 1 })] }),
        line(0, 0, low - 0.55, z('先不算，等人来要', 'nothing is computed until somebody asks')), ...range(stop).map((k) => line(k + 1, 0, low - 0.55, k >= values.length ? z('给完了，再要就说没有了', 'all given: the next call says so') : z(`算出 ${values[k]} 交出去，停在 yield 这里`, `hands over ${values[k]} and waits at the yield`), k + 1 === stop)),
        p('read', 'made', { is: Math.min(stop, values.length), text: z('一共算了几个', 'values computed'), show: stop, ask: true }), ...(values.length > stop ? [p('read', 'saved', { is: values.length - stop, text: z('没要就没算的', 'never computed'), show: stop })] : []),
      ]
    },
  }),
  material<{ pattern: string; text: string }>({
    name: 'regex-walk', title: ['正则表达式：一截一截地对', 'A regular expression, piece by piece'], course: 'programming and databases',
    cue: /正则(?:表达式|匹配)|通配符匹配|\bregex(?:p)?\b|regular expressions?/i,
    shows: 'the pattern cut into pieces over the text; each step one piece takes as many characters as it can, in its own colour, and the whole text has to be used up',
    inputs: { pattern: { value: '[a-z]+\\d*@\\w+', is: 'letters, digits, . [a-z] \\d \\w with * + ? after them' }, text: { value: 'bob42@mail', is: 'the text, up to 16 characters' } }, end: ({ pattern, text }) => { const list = pieces(pattern); return list ? Math.max(1, regexRun(list, text).took.length + (regexRun(list, text).ok ? 0 : 1)) : 1 },
    check: ({ pattern, text }) => { const list = pieces(pattern); return !list ? 'this pattern uses something the picture cannot walk through; keep to letters, digits, . [a-z] \\d \\w and * + ?' : list.length > 7 ? 'seven pieces at most' : text.length < 1 || text.length > 16 ? 'the text is 1 to 16 characters' : undefined },
    parts: ({ pattern, text }, z) => {
      const list = pieces(pattern)!, { took, ok } = regexRun(list, text), n = text.length, w = Math.min(0.9, 9 / n), tones = ['blue', 'hot', 'green', 'violet', 'ink'] as const, x = (i: number): number => neat((i - (n - 1) / 2) * w), from = took.map((_, k) => took.slice(0, k).reduce((a, b) => a + b, 0)), end = Math.max(1, took.length + (ok ? 0 : 1)), wide = list.map(({ text: t }) => wordWide([t]) + 0.5), all = wide.reduce((a, b) => a + b, 0) + (list.length - 1) * 0.15, left = wide.map((_, k) => -all / 2 + wide.slice(0, k).reduce((a, b) => a + b + 0.15, 0)), ate = took.reduce((a, b) => a + b, 0)
      return [
        p('space', 'sheet', { x: [-Math.max(4.7, all / 2 + 0.2), Math.max(4.7, all / 2 + 0.2)], y: [-2.9, 2.05] }), ...list.map(({ text: t }, k) => p('box', `p${k}`, { x: neat(left[k]! + wide[k]! / 2), y: 1.4, w: neat(wide[k]!), h: 0.74, square: true, text: slash(t), tone: tones[k % 5]!, fill: true })),
        ...[...text].flatMap((c, i) => { const k = took.findIndex((t, j) => i >= from[j]! && i < from[j]! + t); return [p('box', `c${i}`, { x: x(i), y: -0.4, w: neat(w * 0.95), h: 0.82, square: true, text: c === ' ' ? '␣' : c, tone: 'muted', ...(k >= 0 ? { hide: k + 1 } : {}) }), ...(k >= 0 ? [p('box', `d${i}`, { x: x(i), y: -0.4, w: neat(w * 0.95), h: 0.82, square: true, text: c === ' ' ? '␣' : c, tone: tones[k % 5]!, fill: true, show: k + 1 })] : [])] }),
        ...took.flatMap((t, k) => (t > 0 ? [p('line', `l${k}`, { x: neat(left[k]! + wide[k]! / 2), y: 1, x2: neat((x(from[k]!) + x(from[k]! + t - 1)) / 2), y2: 0.05, tone: tones[k % 5]!, show: k + 1 })] : [])), ...(ok ? [] : [p('text', 'stop', { x: x(Math.min(ate, n - 1)), y: -1.25, text: '✗', big: true, tone: 'hot', show: end })]),
        line(0, 0, -2.4, z('上面是规矩，下面是要对的字', 'the rule above, the text below')), ...took.map((t, k) => line(k + 1, 0, -2.4, t ? z(`${slash(list[k]!.text)} 吃掉 ${t} 个字`, `${slash(list[k]!.text)} takes ${t} character${t === 1 ? '' : 's'}`) : z(`${slash(list[k]!.text)} 一个都不要也行`, `${slash(list[k]!.text)} may take none`), ok && k + 1 === took.length)), ...(ok ? [] : [line(end, 0, -2.4, took.length < list.length ? z(`轮到 ${slash(list[took.length]!.text)}，对不上`, `${slash(list[took.length]!.text)} does not fit here`) : z('规矩用完了，字还有剩', 'the pattern is used up but text is left'), true)]),
        p('read', 'ok', { is: ok ? 1 : 0, text: z('整串对上了吗', 'does the whole text match'), options: z('没有|对上了', 'no|yes').split('|'), show: end, ask: true }),
      ]
    },
  }),
  material<{ order: string }>({
    name: 'lock-cross', title: ['死锁：各拿一把，又等对方那把', 'A deadlock: each holds what the other needs'], course: 'programming and databases',
    cue: /锁(?:与|和)死锁|(?:线程|事务|数据库|并发).{0,6}死锁|互相等待.{0,4}锁|(?:行|表)锁|加锁顺序|deadlock|lock order/i,
    shows: 'two transactions or threads and two locks over time: each takes one lock and then asks for the other. Taking them in the same order avoids it',
    inputs: { order: { value: 'crossed', pick: ['crossed', 'same order'] } }, end: 4,
    parts: ({ order }, z) => {
      const bad = order === 'crossed', box = (id: string, x: number, y: number, text: string, tone: string, k: number, more: object = {}): Part => p('box', id, { x, y, w: 3.5, h: 0.72, square: true, text, tone, fill: true, show: k, ...more }), y = (k: number): number => neat(0.55 - k * 0.95)
      const two = bad ? [z('锁住 B', 'locks B'), z('要 A：等着', 'wants A: waits')] : [z('要 A：等着', 'wants A: waits'), z('拿到 A，再拿 B', 'gets A, then B')]
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [-4.1, 2.2] }), p('text', 'n1', { x: -2.4, y: 1.5, text: z('甲', 'one'), tone: 'blue' }), p('text', 'n2', { x: 2.4, y: 1.5, text: z('乙', 'two'), tone: 'violet' }),
        box('a1', -2.4, y(0), z('锁住 A', 'locks A'), 'blue', 1), box('b1', 2.4, y(1), two[0]!, bad ? 'violet' : 'hot', 2), box('a2', -2.4, y(2), bad ? z('要 B：等着', 'wants B: waits') : z('拿到 B，做完都放开', 'gets B, done, frees both'), bad ? 'hot' : 'blue', 3), box('b2', 2.4, y(3), two[1]!, bad ? 'hot' : 'violet', 4),
        ...(bad ? [p('arrow', 'w1', { x: -0.6, y: y(2), x2: 0.6, y2: y(1) - 0.1, tone: 'hot', dash: true, show: 3 }), p('arrow', 'w2', { x: 0.6, y: y(3), x2: -0.6, y2: y(0) - 0.25, tone: 'hot', dash: true, show: 4 })] : [p('arrow', 'w1', { x: -0.6, y: y(2), x2: 0.6, y2: y(3) + 0.1, tone: 'green', show: 4 })]),
        line(0, 0, -3.65, z('A、B 两把锁，两边都要用', 'two locks A and B, both are needed')), line(1, 0, -3.65, z('甲先拿到 A', 'one takes A')), line(2, 0, -3.65, bad ? z('乙先拿的是 B', 'two takes B first') : z('乙也从 A 开始拿，只好等', 'two starts with A as well and has to wait')), line(3, 0, -3.65, bad ? z('B 在乙手里，甲等', 'two holds B, so one waits') : z('没人占着 B，甲顺利做完', 'B is free, so one finishes')), line(4, 0, -3.65, bad ? z('A 在甲手里，乙也等：谁都动不了', 'one holds A, so two waits as well: stuck') : z('放开以后轮到乙，不会卡死', 'once they are free two goes on: no deadlock'), true),
        p('read', 'stuck', { is: bad ? 1 : 0, text: z('会不会卡死', 'deadlock'), options: z('不会|会', 'no|yes').split('|'), show: 4, ask: true }),
      ]
    },
  }),
  material<{ asks: number; exists: number; fix: string }>({
    name: 'cache-through', title: ['缓存穿透：查不存在的，每次都打到数据库', 'Cache penetration'], course: 'programming and databases',
    cue: /缓存(?:穿透|击穿|雪崩|未命中)|布隆过滤器|\bredis\b.{0,8}缓存|cache (?:penetration|breakdown|avalanche|aside)|bloom filter/i,
    shows: 'requests going through the cache to the database with a count on each arrow: things that do not exist are never in the cache, unless the empty answer is stored or a filter stops them',
    inputs: { asks: num(1000, 1, 1e6, ['多少次查询', 'requests'], { step: 100 }), exists: num(90, 0, 100, ['查的东西真有的占', 'of things that exist'], { step: 5, unit: '%' }), fix: { value: 'none', pick: ['none', 'store the empty answer', 'bloom filter'] } },
    parts: ({ asks, exists, fix }, z) => {
      const ghost = Math.round(asks * (1 - exists / 100)), real = asks - ghost, filter = fix === 'bloom filter', past = fix === 'none' ? ghost : 0, box = (id: string, x: number, text: string, tone: string): Part => p('box', id, { x, y: 0, w: 1.9, h: 1.1, square: true, text, tone, fill: true }), xs = filter ? [-3.9, -1.3, 1.3, 3.9] : [-3.6, 0, 3.6]
      return [
        p('space', 'sheet', { x: [-5, 5], y: [-2.6, 1.8] }), box('ask', xs[0]!, z('请求', 'requests'), 'blue'), ...(filter ? [box('filter', xs[1]!, z('过滤器', 'filter'), 'violet')] : []), box('cache', xs.at(-2)!, z('缓存', 'cache'), 'green'), box('base', xs.at(-1)!, z('数据库', 'database'), 'hot'),
        p('arrow', 'in', { x: xs[0]! + 0.98, y: 0, x2: xs[1]! - 1, y2: 0, tone: 'ink', thick: true }), p('text', 'nIn', { x: neat((xs[0]! + xs[1]!) / 2), y: 0.72, side: 'above', text: String(asks), tone: 'ink' }), ...(filter ? [p('arrow', 'mid', { x: xs[1]! + 0.98, y: 0, x2: xs[2]! - 1, y2: 0, tone: 'ink', thick: true }), p('text', 'nMid', { x: 0, y: 0.72, side: 'above', text: String(real), tone: 'ink' }), p('arrow', 'drop', { x: xs[1]!, y: -0.58, x2: xs[1]!, y2: -1.35, tone: 'violet' }), p('text', 'nDrop', { x: xs[1]! + 0.15, y: -1.05, side: 'right', text: z(`${ghost} 次拦下`, `${ghost} stopped`), tone: 'violet' })] : []),
        p('arrow', 'out', { x: xs.at(-2)! + 0.98, y: 0, x2: xs.at(-1)! - 1, y2: 0, tone: past ? 'hot' : 'muted', thick: past > 0, dash: past === 0 }), p('text', 'nOut', { x: neat((xs.at(-2)! + xs.at(-1)!) / 2), y: 0.72, side: 'above', text: String(past), tone: past ? 'hot' : 'muted', secret: true }),
        p('text', 'say', { x: 0, y: -2.15, text: fix === 'none' ? z('数据库里也没有，就没东西可存进缓存', 'the database has nothing either, so nothing gets cached') : filter ? z('肯定没有的，在门口就拦掉', 'what surely does not exist is stopped at the door') : z('把「没有」也存下来，下次就不用再问', 'store "nothing there" too, so nobody asks again'), tone: 'muted' }),
        p('read', 'past', { is: past, text: z('存在的都缓存好了，还打到数据库的', 'still reaching the database'), ask: true }),
      ]
    },
  }),
  material<{ rows: string[]; how: string }>({
    name: 'sub-query', title: ['子查询：里面那句先算出一个数', 'A subquery: the inner one runs first'], course: 'programming and databases',
    cue: /子查询|嵌套查询|subquer(?:y|ies)|nested (?:query|select)/i,
    shows: 'a small table of names and numbers: the inner query works out the average or the largest, then the outer one keeps the rows that pass',
    inputs: { rows: { value: ['Ann 82', 'Bob 95', 'Cid 70', 'Dan 91'], most: 7, is: 'rows "name number"' }, how: { value: 'above average', pick: ['above average', 'the largest'] } }, end: 2,
    check: ({ rows }) => (rows.some((one) => !/^\s*\S+\s+-?\d+(?:\.\d+)?\s*$/.test(one)) ? 'rows look like "Ann 82"' : undefined),
    parts: ({ rows, how }, z) => {
      const list = rows.map((one) => { const [a, b] = one.trim().split(/\s+/); return { a: a!, b: Number(b) } }), top = how === 'the largest', inner = neat(top ? Math.max(...list.map(({ b }) => b)) : list.reduce((sum, { b }) => sum + b, 0) / list.length), keep = list.map(({ b }) => (top ? b === inner : b > inner)), n = list.length, h = 0.72, low = -n * h - 0.35
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [low - 1.1, 1.2] }), p('text', 'h1', { x: -3.7, y: 0.7, text: z('姓名', 'name'), tone: 'muted' }), p('text', 'h2', { x: -2, y: 0.7, text: z('分数', 'score'), tone: 'muted' }),
        ...list.flatMap(({ a, b }, i) => [a, String(b)].flatMap((text, c) => { const at = { x: -3.7 + c * 1.7, y: neat(-i * h), w: 1.66, h: 0.68, square: true, text }; return [p('box', `r${i}_${c}`, { ...at, tone: 'blue', ...(keep[i] ? { hide: 2 } : {}) }), ...(keep[i] ? [p('box', `k${i}_${c}`, { ...at, tone: 'green', fill: true, show: 2 })] : [])] })),
        p('box', 'inner', { x: 2.5, y: 0.05, w: 4.2, h: 0.95, square: true, text: top ? 'SELECT MAX(score)' : 'SELECT AVG(score)', tone: 'hot', fill: true, show: 1 }), p('arrow', 'feed', { x: -1.1, y: 0.05, x2: 0.35, y2: 0.05, tone: 'hot', show: 1 }), p('text', 'value', { x: 2.5, y: -0.9, text: `= ${inner}`, big: true, tone: 'hot', show: 1 }), p('box', 'outer', { x: 2.5, y: -1.85, w: 4.2, h: 0.95, square: true, text: `WHERE score ${top ? '=' : '>'} ${inner}`, tone: 'green', fill: true, show: 2 }),
        line(0, 0, Math.min(low, -2.55) - 0.55, z('两句套在一起，从里面那句看起', 'one query inside another: start inside')), line(1, 0, Math.min(low, -2.55) - 0.55, top ? z(`里面先找出最高分 ${inner}`, `the inner one finds the largest: ${inner}`) : z(`里面先算出平均分 ${inner}`, `the inner one works out the average: ${inner}`)), line(2, 0, Math.min(low, -2.55) - 0.55, z('外面拿这个数去一行行比', 'the outer one compares every row with it'), true),
        p('read', 'rows', { is: keep.filter(Boolean).length, text: z('留下几行', 'rows kept'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ method: string; path: string; code: string }>({
    name: 'api-call', title: ['调一次接口：发什么过去，回来什么', 'One API call: what goes out, what comes back'], course: 'programming and databases',
    cue: /接口调用|调用接口|\bREST(?:ful)?\b|\bAPI\b.{0,8}(?:请求|调用|call|request)|状态码|status code|\bCRUD\b|(?:GET|POST|PUT|DELETE)\s*请求/i,
    shows: 'the page, the server and the database: the request with its verb and path goes over, the server does its part, and a status code with data comes back',
    inputs: { method: { value: 'GET', pick: ['GET', 'POST', 'PUT', 'DELETE'] }, path: { value: '/users/7', is: 'the path' }, code: { value: '200', pick: ['200', '201', '400', '401', '404', '500'] } }, end: 4,
    parts: ({ method, path, code: answer }, z) => {
      const code = Number(answer), reach = code === 200 || code === 201 || code === 404, xs = [-3.7, 0.2, 3.7], done = ({ GET: z('读出来', 'reads it'), POST: z('加一条', 'adds one'), PUT: z('改掉它', 'changes it'), DELETE: z('删掉它', 'deletes it') } as Record<string, string>)[method]!, means = ({ 200: z('成功', 'OK'), 201: z('建好了', 'created'), 400: z('发来的东西不对', 'bad request'), 401: z('没登录', 'not signed in'), 404: z('没有这个', 'not found'), 500: z('服务器自己出错', 'server error') } as Record<number, string>)[code]!
      return [
        p('space', 'sheet', { x: [-5, 5], y: [-4.3, 1.3] }), ...z('网页|服务器|数据库', 'page|server|database').split('|').flatMap((text, i) => [p('box', `h${i}`, { x: xs[i]!, y: 0.7, w: 2.1, h: 0.75, text, tone: (['blue', 'violet', 'green'] as const)[i]!, fill: true }), p('line', `l${i}`, { x: xs[i]!, y: 0.32, x2: xs[i]!, y2: -3.3, dash: true, tone: 'muted' })]),
        p('arrow', 'ask', { x: -3.62, y: -0.35, x2: 0.1, y2: -0.6, tone: 'blue', text: `${method} ${path}`, show: 1 }), ...(reach ? [p('arrow', 'do', { x: 0.28, y: -1.15, x2: 3.6, y2: -1.4, tone: 'violet', text: done, show: 2 }), p('arrow', 'got', { x: 3.6, y: -2.05, x2: 0.3, y2: -2.3, tone: 'green', text: code === 404 ? z('没找到', 'nothing there') : z('好了', 'done'), show: 3 })] : [p('text', 'halt', { x: 0.4, y: -1.35, side: 'right', text: z('到这就停了', 'stops here'), tone: 'hot', show: 2 })]),
        p('arrow', 'answer', { x: 0.1, y: -2.8, x2: -3.62, y2: -3.05, tone: code < 300 ? 'green' : 'hot', thick: true, text: `${code} ${means}`, show: 4 }),
        line(0, 0, -3.85, z('网页自己没有数据，要去问', 'the page has no data of its own')), line(1, 0, -3.85, z('动词说要干什么，路径说对谁干', 'the verb says what to do, the path to which thing')), line(2, 0, -3.85, reach ? z('服务器去数据库里办', 'the server asks the database') : z('服务器检查完就不往下走了', 'the server checks and goes no further')), line(3, 0, -3.85, reach ? z('结果先回到服务器', 'the result comes back to the server') : z('数据库根本没被问到', 'the database is never asked')), line(4, 0, -3.85, code < 300 ? z('2 开头：办成了', 'starts with 2: it worked') : code < 500 ? z('4 开头：发请求这边的问题', 'starts with 4: the request is at fault') : z('5 开头：服务器这边的问题', 'starts with 5: the server is at fault'), true),
        p('read', 'who', { is: code < 300 ? 0 : code < 500 ? 1 : 2, text: z('问题出在哪边', 'who is at fault'), options: z('没问题|发请求的|服务器', 'nobody|the request|the server').split('|'), show: 4, ask: true }),
      ]
    },
  }),
  material<{ pattern: string }>({
    name: 'pattern-shape', title: ['设计模式：几个类之间怎么连', 'How the classes of a design pattern connect'], course: 'programming and databases',
    cue: /设计模式|(?:观察者|工厂|单例|策略|适配器|装饰器?|代理)模式|发布.{0,2}订阅|design patterns?|(?:observer|factory|singleton|strategy|adapter|decorator|proxy) pattern|publish[-/ ]subscribe/i,
    shows: 'the boxes of one pattern and who calls whom: observer, factory, strategy, adapter, decorator or singleton',
    inputs: { pattern: { value: 'observer', pick: ['observer', 'factory', 'strategy', 'adapter', 'decorator', 'singleton'] } }, end: 1,
    parts: ({ pattern }, z) => {
      type Box = readonly [string, number, number, string, string]
      type Wire = readonly [string, string, string]
      const plan: Record<string, { boxes: Box[]; wires: Wire[]; say: [string, string]; how: [string, string] }> = {
        observer: { boxes: [['a', -3, 0, z('被看的', 'subject'), 'hot'], ['b', 2.9, 1.3, z('观察者 1', 'observer 1'), 'blue'], ['c', 2.9, 0, z('观察者 2', 'observer 2'), 'blue'], ['d', 2.9, -1.3, z('观察者 3', 'observer 3'), 'blue']], wires: [['a', 'b', ''], ['a', 'c', z('变了！', 'changed!')], ['a', 'd', '']], say: ['谁想知道，就先来登记', 'whoever wants to know signs up'], how: ['一变，挨个通知，不用知道他们是谁', 'on a change it tells each one, without knowing them'] },
        factory: { boxes: [['a', -3.4, 0, z('用的人', 'caller'), 'blue'], ['b', 0, 0, z('工厂', 'factory'), 'hot'], ['c', 3.4, 1, z('产品 A', 'product A'), 'green'], ['d', 3.4, -1, z('产品 B', 'product B'), 'green']], wires: [['a', 'b', z('要一个', 'one please')], ['b', 'c', ''], ['b', 'd', '']], say: ['用的人只说要哪种', 'the caller only says which kind'], how: ['怎么造都在工厂里，换产品不用改用的人', 'how it is made stays inside the factory'] },
        strategy: { boxes: [['a', -3, 0, z('要做事的', 'context'), 'blue'], ['b', 2.9, 1.3, z('做法 1', 'strategy 1'), 'muted'], ['c', 2.9, 0, z('做法 2', 'strategy 2'), 'hot'], ['d', 2.9, -1.3, z('做法 3', 'strategy 3'), 'muted']], wires: [['a', 'c', z('现在用这个', 'use this one')]], say: ['几种做法，插口都一样', 'several ways with the same plug'], how: ['随时换一种，做事的那边不用改', 'swap one for another, the context stays the same'] },
        adapter: { boxes: [['a', -3.4, 0, z('用的人', 'caller'), 'blue'], ['b', 0, 0, z('转接头', 'adapter'), 'hot'], ['c', 3.4, 0, z('老接口', 'old interface'), 'green']], wires: [['a', 'b', z('新叫法', 'new call')], ['b', 'c', z('老叫法', 'old call')]], say: ['两边的插口对不上', 'the two sides do not fit'], how: ['中间垫一层，把新的叫法翻成老的', 'a layer between them translates the call'] },
        decorator: { boxes: [['a', -3.4, 0, z('用的人', 'caller'), 'blue'], ['b', 0, 0, z('包装：加日志', 'wrapper: logs'), 'hot'], ['c', 3.4, 0, z('原来的', 'original'), 'green']], wires: [['a', 'b', ''], ['b', 'c', '']], say: ['想加点东西，又不想改原来的', 'add something without touching the original'], how: ['外面包一层，多做一件再交给里面', 'the wrapper does its bit and passes the call on'] },
        singleton: { boxes: [['a', -3, 1.2, z('模块 1', 'module 1'), 'blue'], ['b', -3, 0, z('模块 2', 'module 2'), 'blue'], ['c', -3, -1.2, z('模块 3', 'module 3'), 'blue'], ['d', 2.7, 0, z('唯一的那个', 'the only one'), 'hot']], wires: [['a', 'd', ''], ['b', 'd', ''], ['c', 'd', '']], say: ['几个地方都要用同一个', 'several places need the same one'], how: ['第一次才造，以后拿到的都是它', 'made on the first call, the same one ever after'] },
      }
      const { boxes, wires, say, how } = plan[pattern]!, at = new Map(boxes.map(([id, x, y]) => [id, { x, y }])), wide = (id: string): number => (pattern === 'decorator' && id === 'b' ? 2.9 : 2.3), few = new Set(wires.map(([a]) => a)).size
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-2.9, 2] }), ...boxes.map(([id, x, y, text, tone]) => p('box', `k_${id}`, { x, y, w: wide(id), h: 0.82, square: true, text, tone, fill: true })),
        ...wires.map(([a, b, text], i) => { const from = at.get(a)!, to = at.get(b)!; return p('arrow', `w${i}`, { x: neat(from.x + wide(a) / 2 + 0.03), y: from.y, x2: neat(to.x - wide(b) / 2 - 0.05), y2: to.y, tone: 'ink', thick: true, ...(text ? { text } : {}), show: 1 }) }), line(0, 0, -2.4, z(...say)), line(1, 0, -2.4, z(...how), true),
        p('read', 'callers', { is: few, text: z('谁会主动去叫别人（几个框）', 'boxes that call another'), show: 1, ask: true }),
      ]
    },
  }),
]
