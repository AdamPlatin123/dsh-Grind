const SIGN = { and: '∧', or: '∨', xor: '⊕', if: '→', iff: '↔' };
/** `A'B+C` 是电路的写法，相乘省掉了符号；别的照逻辑的写法。 */
export const circuitStyle = (source) => /['+·*]|[A-Z]{2}/.test(source.replace(/\b(?:AND|OR|NOT|XOR|NAND|NOR|IFF|IMPLIES)\b/gi, ' '));
export function readLogic(source) {
    const circuit = circuitStyle(source);
    const text = source.replace(/<->|<=>|⇔|↔|\biff\b/gi, '≡').replace(/->|=>|⇒|→|\bimplies\b/gi, '>').replace(/⊕|\^(?!\s*$)|\bxor\b/gi, '#').replace(/&&?|∧|·|\*|\band\b/gi, '&').replace(/\|\|?|∨|\+|\bor\b/gi, '|').replace(/~|¬|!|\bnot\b/gi, '!').replace(/\s+/g, '');
    let at = 0;
    const fail = () => { throw new Error(`cannot read "${source}"`); };
    const level = (sign, op, next) => { let a = next(); while (text[at] === sign) {
        at += 1;
        a = { op, a, b: next() };
    } return a; };
    const iff = () => { let a = then(); while (text[at] === '≡') {
        at += 1;
        a = { op: 'iff', a, b: then() };
    } return a; };
    const then = () => { const a = or(); if (text[at] !== '>')
        return a; at += 1; return { op: 'if', a, b: then() }; };
    const or = () => level('|', 'or', xor), xor = () => level('#', 'xor', and);
    const and = () => { let a = not(); for (;;) {
        if (text[at] === '&')
            at += 1;
        else if (!(circuit && /[A-Za-z(!]/.test(text[at] ?? '')))
            return a;
        a = { op: 'and', a, b: not() };
    } };
    const not = () => { if (text[at] === '!') {
        at += 1;
        return { op: 'not', a: not() };
    } let a = atom(); while (/['’]/.test(text[at] ?? '')) {
        at += 1;
        a = { op: 'not', a };
    } return a; };
    const atom = () => {
        if (text[at] === '(') {
            at += 1;
            const a = iff();
            if (text[at] !== ')')
                fail();
            at += 1;
            return a;
        }
        const name = (circuit ? /^[A-Za-z]\d?/ : /^[A-Za-z]\d?/).exec(text.slice(at))?.[0] ?? fail();
        at += name.length;
        return { op: 'var', name };
    };
    const out = iff();
    return at < text.length ? fail() : out;
}
export function truth(one, row) {
    if (one.op === 'var')
        return row[one.name] === true;
    if (one.op === 'not')
        return !truth(one.a, row);
    const [a, b] = [truth(one.a, row), truth(one.b, row)];
    return one.op === 'and' ? a && b : one.op === 'or' ? a || b : one.op === 'xor' ? a !== b : one.op === 'if' ? !a || b : a === b;
}
export const namesIn = (one) => [...new Set(one.op === 'var' ? [one.name] : one.op === 'not' ? namesIn(one.a) : [...namesIn(one.a), ...namesIn(one.b)])].sort();
const RANK = { var: 9, not: 8, and: 5, xor: 4, or: 3, if: 2, iff: 1 };
/** 写回式子，照原来那种写法。 */
export function wordLogic(one, circuit) {
    if (one.op === 'var')
        return one.name;
    if (one.op === 'not') {
        const inner = wordLogic(one.a, circuit), plain = one.a.op === 'var' || one.a.op === 'not';
        return circuit ? (plain ? inner : `(${inner})`) + '′' : '¬' + (plain ? inner : `(${inner})`);
    }
    const side = (part, right) => { const text = wordLogic(part, circuit); return RANK[part.op] < RANK[one.op] || (RANK[part.op] === RANK[one.op] && (right || one.op === 'if')) ? `(${text})` : text; };
    return side(one.a, false) + (circuit && one.op === 'and' ? '' : circuit && one.op === 'or' ? ' + ' : ` ${SIGN[one.op]} `) + side(one.b, true);
}
/** 从里到外一列列算出来的式子，一样的只算一次，最后一个就是整条。 */
export function piecesIn(one) {
    const out = [], seen = new Set();
    const walk = (part) => { if (part.op === 'var')
        return; walk(part.a); if (part.op !== 'not')
        walk(part.b); const key = JSON.stringify(part); if (!seen.has(key)) {
        seen.add(key);
        out.push(part);
    } };
    walk(one);
    return out;
}
export const rowsOf = (names) => Array.from({ length: 2 ** names.length }, (_, i) => Object.fromEntries(names.map((name, k) => [name, Boolean(i >> (names.length - 1 - k) & 1)])));
export function blocksOf(n, ones, free = []) {
    const good = new Set([...ones, ...free]), all = [];
    const masks = Array.from({ length: 2 ** n }, (_, i) => i).sort((a, b) => bits(b) - bits(a) || a - b);
    for (const mask of masks)
        for (let value = 0; value < 2 ** n; value += 1) {
            if (value & mask)
                continue;
            const cells = Array.from({ length: 2 ** n }, (_, i) => i).filter((i) => (i & ~mask) === value);
            if (cells.every((i) => good.has(i)) && cells.some((i) => ones.includes(i)) && !all.some((big) => cells.every((i) => big.cells.includes(i))))
                all.push({ mask, value, cells });
        }
    const left = new Set(ones), picked = [];
    const take = (block) => { picked.push(block); for (const i of block.cells)
        left.delete(i); };
    for (const i of ones) {
        const over = all.filter(({ cells }) => cells.includes(i));
        if (over.length === 1 && !picked.includes(over[0]))
            take(over[0]);
    }
    // 剩下的试着用最少的块盖住：变量最多四个，块不多，直接从少到多试
    if (left.size) {
        const rest = all.filter((block) => !picked.includes(block) && block.cells.some((i) => left.has(i)));
        const need = [...left];
        const best = fewest(rest, need);
        for (const block of best)
            take(block);
    }
    return picked;
}
function fewest(blocks, need) {
    for (let size = 1; size <= Math.min(6, blocks.length); size += 1) {
        const found = pickFrom(blocks, size, need);
        if (found)
            return found;
    }
    return [...blocks];
}
function pickFrom(blocks, size, need, from = 0, held = []) {
    if (held.length === size)
        return need.every((i) => held.some(({ cells }) => cells.includes(i))) ? [...held] : undefined;
    for (let i = from; i < blocks.length; i += 1) {
        const found = pickFrom(blocks, size, need, i + 1, [...held, blocks[i]]);
        if (found)
            return found;
    }
    return undefined;
}
function bits(n) { let out = 0; for (let v = n; v; v >>= 1)
    out += v & 1; return out; }
/** 一块对应的乘积项：`A′B`。整张图都是 1 时就是 1。 */
export const termOf = ({ mask, value }, names) => names.flatMap((name, k) => { const bit = 1 << (names.length - 1 - k); return mask & bit ? [] : [name + (value & bit ? '' : '′')]; }).join('') || '1';
//# sourceMappingURL=kit-logic.js.map