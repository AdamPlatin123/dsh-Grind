/** 新出的题在保存前检查。旧题没有图，读回时不再用今天的出题规则筛。 */
import { num, resistive, units } from './plan.js';
import { givenErrors, measured, solveDC } from './solve.js';
// “地图中的城市”和 “current branch” 也会出现在别的课里。只把离了图就答不了的问法退回。
const refers = /(?:^|[，。？！\s])图中|如(?:下|右|左|上|附|电路|接线)?图|(?:看|读|观察|根据|由|按|在|所示|上|下|右|左|电路|接线|附)图(?:中|可|所|示|判断|[，。？：\s]|$)|图(?:中|示)(?:电路|元件|开关|电阻|灯泡)|\b(?:circuit (?:shown|below|above|in the figure)|as shown(?:[.,?]|$| (?:above|below|in the (?:figure|diagram)))|in (?:this|the) (?:circuit diagram|figure|diagram|schematic)|see (?:fig\.?|the diagram))\b/i;
const named = /(?<![a-zA-Z])[RLSKAVE]\d{1,2}(?![a-zA-Z0-9])/;
const asked = /电流|电压|功率|阻值|电阻|开关|读数|示数|支路|亮度|通路|两端|闭合|断开|[ΩΩ]|\b(?:current|voltage|power|resistance|read(?:s|ing)?|closed?|open|branch)\b/i;
const definition = /什么是|的(?:国际|基本|常用|法定)?单位|定义|单位是|指的是|哪种物理量|英文全称|\b(?:unit of|is defined as|definition of|what is an? (?:ammeter|voltmeter))\b/i;
const plainText = (q) => q.replace(/[_{}$]/g, '');
/** 这些元件题图画不出来，条件只能写在题干里。逼着附图，导师就永远交不上去。 */
const beyond = /电容|电感|线圈|绕组|二极管|三极管|晶体管|MOS|场效应|运放|放大器|变压器|电(?:动)?机|交流|相量|逻辑门|触发器|capacitor|inductor|coil|diode|transistor|op[ -]?amp|amplifier|transformer|motor|\bAC\b/i;
const lettered = /(?:开关|灯泡|电流表|电压表|[Ss]witch|[Bb]ulb|[Aa]mmeter|[Vv]oltmeter)\s*[A-Z](?![a-zA-Z])|(?<![a-zA-Z])[SK]\s*(?:已|闭合|合上|断开|打开)/;
/** 题干自己把每个电阻多大、串还是并都说全了，不看图也能算。 */
function saidInFull(q) {
    const text = plainText(q).replace(/\\Omega|欧姆?|ohms?/gi, 'Ω').replace(/\\[,;! ]|\\(?:mathrm|text)/g, '');
    if (!/串联|并联|\b(?:series|parallel)\b/i.test(text) || lettered.test(text) || /(?<![a-zA-Z])[LSKAV]\d/.test(text))
        return false;
    const names = [...new Set([...text.matchAll(/(?<![a-zA-Z])R\d{1,2}(?!\d)/g)].map(([r]) => r))];
    return names.length > 0 && names.every(r => new RegExp(r + '(?!\\d)\\s*(?:=|是|为|[（(:：])?\\s*[\\d.]+\\s*[kKM]?Ω|[\\d.]+\\s*[kKM]?Ω\\s*(?:的\\s*)?(?:电阻\\s*)?' + r + '(?!\\d)').test(text));
}
/** 离了图就答不了的才算：说了「如图」，或者点名问某个标了号的元件。说得清的道理、条件写全的计算，附不附图由导师定。 */
export function needsDiagram(q) {
    if (refers.test(q))
        return true;
    if (definition.test(q) || beyond.test(q))
        return false;
    const text = plainText(q);
    return (named.test(text) || lettered.test(text)) && asked.test(q) && !saidInFull(q);
}
function numeric(s) {
    const clean = s.replace(/\\Omega|Ω|欧姆?|ohms?/gi, 'Ω').replace(/[−–]/g, '-').replace(/\\(?:mathrm|text|operatorname)|[{}$\s]|\\[,;!]/g, '');
    const m = clean.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(m|u|µ|μ|k|M)?(A|V|W|Ω|安培?|伏特?|瓦特?)?$/);
    if (!m)
        return;
    const factor = m[2] === 'm' ? .001 : m[2] === 'k' ? 1000 : m[2] === 'M' ? 1e6 : m[2] ? 1e-6 : 1;
    const unit = m[3]?.replace(/安培?/, 'A').replace(/伏特?/, 'V').replace(/瓦特?/, 'W').toUpperCase();
    return { x: Number(m[1]) * factor, unit };
}
function referenced(q) {
    const plain = plainText(q);
    const refs = new Set();
    for (const [v] of plain.matchAll(/(?<![a-zA-Z])[RLSKAVE]\d{1,2}(?![a-zA-Z0-9])/g))
        refs.add(v);
    for (const m of plain.matchAll(/(?:节点|接点|开关|电阻|灯泡|电流表|电压表|端点|node|terminal|switch|resistor|bulb|voltmeter|ammeter)\s*([A-Z]\d?)(?![a-zA-Z\d])/g))
        refs.add(m[1]);
    for (const m of plain.matchAll(/([A-Z])\s*[,，、与和到-]?\s*([A-Z])\s*(?:两点|两端|之间|间的|两节点|的电压|的电位差)/g)) {
        refs.add(m[1]);
        refs.add(m[2]);
    }
    for (const m of plain.matchAll(/\bbetween (?:nodes? )?([A-Z]\d?) and ([A-Z]\d?)\b/g)) {
        refs.add(m[1]);
        refs.add(m[2]);
    }
    return refs;
}
const onOff = (choice) => /^(?:(?:开关|switch)\s*)?(?:[SK]\d?\s*)?(?:闭合|合上|接通|closed|on)$/i.test(choice.trim()) ? true :
    /^(?:(?:开关|switch)\s*)?(?:[SK]\d?\s*)?(?:断开|未闭合|open|off)$/i.test(choice.trim()) ? false : undefined;
/** 只反推明确问的输入量。求等效电阻时，题图当然要留着支路阻值。 */
function requested(d, question, answer) {
    const plain = plainText(question);
    const state = onOff(answer);
    const namedPart = (p) => new RegExp('(?<![a-zA-Z0-9])' + p.id + '(?![a-zA-Z0-9])').test(plain);
    if (state !== undefined && /开关|闭合|断开|switch|\b[SK]\d?\b/i.test(plain)) {
        const switches = d.parts.filter(p => p.kind === 'switch');
        return switches.length === 1 ? switches[0] : switches.find(namedPart);
    }
    const unit = numeric(answer)?.unit;
    if ((!unit || unit === 'V') && /(?:电源|电池)(?:\s*[A-Z]\d?)?(?:的|两端的?)?(?:电压|电动势)(?:是|为|有|等于|应为)?\s*(?:多少|几|多大|[?？])|求(?:出)?(?:电源|电池)电压|(?:find|calculate|what is|determine) (?:the )?(?:supply|source|battery) voltage/i.test(plain))
        return d.parts.find(p => p.kind === 'source');
    if (unit && unit !== 'Ω')
        return;
    if (/等效|总电阻|合成|比值|调节|equivalent|total|adjust/i.test(plain))
        return;
    const possible = d.parts.filter(p => resistive(p) && namedPart(p));
    if (!possible.length)
        return;
    if (!/电阻值|阻值|电阻是|电阻为|resistance of|value of R/i.test(plain) && unit !== 'Ω')
        return;
    if (possible.length === 1)
        return possible[0];
    return possible.find(p => new RegExp('(?:求|计算|resistance of|value of)\\s*' + p.id + '(?![0-9])|' + p.id + '\\s*的?\\s*(?:电阻|阻值)\\s*(?:是|为)?\\s*(?:多少|多大|[?？])', 'i').test(plain));
}
export function circuitProblems(q) {
    const d = q.circuit;
    if (!d)
        return needsDiagram(q.question) ? ['This question cannot be answered without seeing a figure. Attach its own circuit (circuit.parts, wires, nodes), not a previous picture, or reword it so that every condition is in the words and nothing points at a figure.'] : [];
    const errors = givenErrors(d).map(r => r[1]);
    const visible = new Set([...d.parts.map(p => p.id), ...(d.nodes ?? []).map(n => n.name)]);
    for (const k of referenced(q.question))
        if (!visible.has(k))
            errors.push(`${k} in the question is missing from circuit.parts / nodes`);
    const s = solveDC(d);
    if (!s.ok) {
        if (!errors.includes(s.issue[1]))
            errors.push(s.issue[1]);
        return errors;
    }
    // 只校验题面明确写出的原状态。“如果断开……”允许学生在原图上推演。
    for (const p of d.parts.filter(p => p.kind === 'switch')) {
        const stated = plainText(q.question).match(new RegExp('(?:^|[，。,.；;\\s])(?:开关\\s*|switch\\s+)?' + p.id + '\\s*(?:(?:已|已经|处于|现在|现在是)\\s*(闭合|断开)|is (closed|open)\\b)', 'i'));
        const state = stated?.[1] ?? stated?.[2];
        if (state !== undefined && onOff(state) !== p.closed)
            errors.push(`The stated position of ${p.id} disagrees with the starting circuit.`);
    }
    const hidden = requested(d, q.question, q.answer);
    if (hidden && d.hide !== hidden.id)
        errors.push(`Set circuit.hide to ${hidden.id} so the requested value or switch position is not printed on the diagram.`);
    if (hidden?.kind === 'switch' && onOff(q.answer) !== hidden.closed)
        errors.push(`The key and the actual state of ${hidden.id} differ.`);
    if (d.find?.quantity === 'voltage' && s.source.id === d.find.id && d.hide !== s.source.id && !hidden)
        errors.push('This asks for the printed supply voltage. Hide the supply value or ask about a different quantity.');
    if (!d.find && hidden?.value === undefined)
        return errors;
    const correct = d.find ? measured(d, s) : hidden.value;
    const unit = d.find ? units[d.find.quantity] : hidden.kind === 'source' ? 'V' : 'Ω';
    const target = d.find ? d.find.id + ' ' + d.find.quantity : hidden.id;
    const ans = numeric(q.answer);
    if (ans) {
        const close = (y) => Math.abs(correct - y) <= Math.max(1e-11, Math.abs(correct) * .005);
        if ((ans.unit && ans.unit !== unit) || !close(ans.x))
            errors.push(`${target} is ${num(correct)} ${unit} on the given circuit. Check the key, units and wiring together.`);
        else if (q.options.some(o => {
            if (o === q.answer)
                return false;
            const p = numeric(o);
            return p && (!p.unit || p.unit === unit) && Math.abs(ans.x - p.x) < Math.max(1e-12, Math.abs(ans.x) * 1e-9);
        }))
            errors.push('Two choices give the same physical value after converting units.');
    }
    return errors;
}
//# sourceMappingURL=quiz.js.map