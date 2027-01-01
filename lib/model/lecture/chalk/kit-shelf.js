import { MATH } from './kit-math.js';
import { BASICS } from './kit-basics.js';
import { CURVES } from './kit-curves.js';
import { RUNS } from './kit-runs.js';
import { TREES } from './kit-trees.js';
import { WIRES } from './kit-wires.js';
import { CALCULUS } from './kit-calculus.js';
import { CHANCE } from './kit-chance.js';
import { FORCE } from './kit-force.js';
import { CODE } from './kit-code.js';
import { SYSTEM } from './kit-system.js';
import { NET } from './kit-net.js';
import { MOVES } from './kit-moves.js';
import { MACHINE } from './kit-machine.js';
import { LINEAR } from './kit-linear.js';
import { DISCRETE } from './kit-discrete.js';
import { FIELD } from './kit-field.js';
import { LIGHT } from './kit-light.js';
import { ATOMS } from './kit-atoms.js';
import { REACT } from './kit-react.js';
import { ORGANIC } from './kit-organic.js';
import { ASSAY } from './kit-assay.js';
import { GENES } from './kit-genes.js';
import { CELL } from './kit-cell.js';
import { BODY } from './kit-body.js';
import { DOSE } from './kit-dose.js';
import { SCRIPT } from './kit-script.js';
import { LEARN } from './kit-learn.js';
import { ANALOG } from './kit-analog.js';
import { DIGITAL } from './kit-digital.js';
import { HEAT } from './kit-heat.js';
import { QUANTUM } from './kit-quantum.js';
import { SIGNAL } from './kit-signal.js';
import { CONTROL } from './kit-control.js';
import { POWER } from './kit-power.js';
import { DRAFT } from './kit-draft.js';
import { STRUCT } from './kit-struct.js';
import { FLOW } from './kit-flow.js';
import { METAL } from './kit-metal.js';
import { SKY } from './kit-sky.js';
import { EARTH } from './kit-earth.js';
import { GATES } from './kit-gates.js';
let all;
export const materials = () => (all ??= [...BASICS, ...MATH, ...CURVES, ...CALCULUS, ...CHANCE, ...FORCE, ...CODE, ...SYSTEM, ...NET, ...MOVES, ...MACHINE, ...TREES, ...RUNS, ...WIRES,
    ...LINEAR, ...DISCRETE, ...FIELD, ...LIGHT, ...ATOMS, ...REACT, ...ORGANIC, ...ASSAY, ...GENES, ...CELL, ...BODY, ...DOSE, ...SCRIPT, ...LEARN, ...ANALOG, ...DIGITAL, ...HEAT, ...QUANTUM, ...SIGNAL, ...CONTROL, ...POWER, ...DRAFT, ...STRUCT, ...FLOW, ...METAL, ...SKY, ...EARTH, ...GATES]);
export const materialOf = (name) => materials().find((one) => one.name === name);
/** 一段话里说到了哪几样素材，按先后。 */
export function materialsIn(texts, most = 4) {
    const out = [];
    for (const text of texts) {
        if (!text)
            continue;
        const found = materials().flatMap((one) => { const at = text.search(one.cue); return at < 0 ? [] : [{ one, at }]; }).sort((a, b) => a.at - b.at);
        for (const { one } of found)
            if (!out.includes(one))
                out.push(one);
        if (out.length >= most)
            break;
    }
    return out.slice(0, most);
}
/** 每一步图上多出什么，照零件自己算出来：停在哪一步不会把结果先说出去，导师填的时候就看得见。 */
function stages({ parts, inputs, end }) {
    if (typeof end !== 'number' || end < 1)
        return '';
    const made = parts(Object.fromEntries(Object.entries(inputs).map(([key, { value }]) => [key, value])), (_, en) => en);
    const at = (step) => made.filter(({ show, kind }) => show === step && kind !== 'let').map(({ id, kind, text }) => (kind === 'read' ? 'the value of ' + String(text ?? id) : id)).slice(0, 6).join(', ');
    const steps = Array.from({ length: end }, (_, i) => [i + 1, at(i + 1)]).filter(([, what]) => what);
    return '. Steps 0 to ' + String(end) + (steps.length ? ' (' + steps.map(([step, what]) => String(step) + ' adds ' + what).join('; ') + ')' : '');
}
/** 一样素材怎么填，一行说完。 */
export function materialLine(material) {
    const { name, shows, inputs, end } = material;
    const fields = Object.entries(inputs).map(([key, { value, opt, pick, is, unit }]) => {
        const sample = pick ? pick.join('|') : Array.isArray(value) ? '[' + value.slice(0, 3).join(',') + ',…]' : typeof value === 'number' ? 'number' : 'text';
        return key + (opt ? '?' : '') + ':' + sample + (is || unit ? ' (' + [is, unit].filter(Boolean).join(', ') + ')' : '');
    });
    return '- ' + name + ': ' + shows + '. ' + fields.join(', ') + (typeof end === 'number' ? stages(material) : end ? '. Goes step by step' : '');
}
/** 按课程排的目录，只写名字，常驻在讲课规则里。 */
export function shelfIndex() {
    const byCourse = new Map();
    for (const { course, name } of materials())
        byCourse.set(course, [...(byCourse.get(course) ?? []), name]);
    return [...byCourse].map(([course, names]) => course + ': ' + names.join(', ')).join('\n');
}
//# sourceMappingURL=kit-shelf.js.map